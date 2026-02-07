const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'userModel',
        required: true,
        unique: true
    },
    userModel: {
        type: String,
        required: true,
        enum: ['AppUser', 'User'] // Support both AppUser (patients) and User (providers)
    },
    totalCoins: {
        type: Number,
        default: 0,
        min: [0, 'Coins cannot be negative']
    },
    // Rupee Balance (Digital Money)
    rupeeBalance: {
        type: Number,
        default: 0,
        min: [0, 'Rupee balance cannot be negative']
    },
    lifetimeRupeesEarned: {
        type: Number,
        default: 0
    },
    lifetimeRupeesWithdrawn: {
        type: Number,
        default: 0
    },
    transactions: [{
        type: {
            type: String,
            enum: ['credit', 'debit'],
            required: true
        },
        amount: {
            type: Number,
            required: true
        },
        currency: {
            type: String,
            enum: ['coins', 'rupees'],
            default: 'coins'
        },
        source: {
            type: String,
            enum: ['subscription', 'referral', 'purchase', 'bonus', 'admin', 'service_used', 'coin_exchange', 'withdrawal'],
            required: true
        },
        description: String,
        referenceId: String, // subscription ID, referral ID, etc.
        balanceAfter: Number,
        date: {
            type: Date,
            default: Date.now
        }
    }],
    lockedCoins: {
        type: Number,
        default: 0,
        min: 0
    },
    lifetimeEarned: {
        type: Number,
        default: 0
    },
    lifetimeSpent: {
        type: Number,
        default: 0
    },
    
    // ============ NEW EARNING TRACKING FIELDS ============
    // Today's earnings (resets daily at midnight)
    todayEarnings: {
        type: Number,
        default: 0
    },
    // Monthly earnings (resets at month end)
    monthlyEarnings: {
        type: Number,
        default: 0
    },
    // Lifetime earnings before settlement (cumulative)
    lifetimeEarnings: {
        type: Number,
        default: 0
    },
    // Track last reset dates
    lastDailyReset: {
        type: Date,
        default: Date.now
    },
    lastMonthlyReset: {
        type: Date,
        default: Date.now
    },
    // Withdrawal Requests
    withdrawals: [{
        amount: {
            type: Number,
            required: true
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'completed'],
            default: 'pending'
        },
        paymentMethod: {
            type: String,
            enum: ['upi', 'bank_transfer', 'cash'],
            required: true
        },
        upiId: String,
        bankDetails: {
            accountNumber: String,
            ifscCode: String,
            accountHolderName: String,
            bankName: String
        },
        requestedAt: {
            type: Date,
            default: Date.now
        },
        processedAt: Date,
        processedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        },
        transactionId: String,
        remarks: String,
        paymentProof: String  // Payment screenshot uploaded by admin
    }],
    // Coin Exchange Requests (User-initiated)
    coinExchangeRequests: [{
        coinsToExchange: {
            type: Number,
            required: true,
            min: 1
        },
        conversionRate: {
            type: Number,
            required: true
        },
        expectedRupees: {
            type: Number,
            required: true
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending'
        },
        requestedAt: {
            type: Date,
            default: Date.now
        },
        processedAt: Date,
        processedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        },
        actualRate: Number, // Rate at which admin approved
        actualRupees: Number, // Actual rupees credited
        remarks: String
    }]
}, {
    timestamps: true
});

// Method to add coins
walletSchema.methods.addCoins = function(amount, source, description, referenceId) {
    this.totalCoins += amount;
    this.lifetimeEarned += amount;
    
    // Update earning tracking fields
    this.todayEarnings += amount;
    this.monthlyEarnings += amount;
    this.lifetimeEarnings += amount;
    
    this.transactions.push({
        type: 'credit',
        amount,
        source,
        description,
        referenceId,
        balanceAfter: this.totalCoins
    });
    
    return this.save();
};

// Method to deduct coins
walletSchema.methods.deductCoins = function(amount, source, description, referenceId) {
    if (this.totalCoins < amount) {
        throw new Error('Insufficient coins');
    }
    
    this.totalCoins -= amount;
    this.lifetimeSpent += amount;
    
    this.transactions.push({
        type: 'debit',
        amount,
        currency: 'coins',
        source,
        description,
        referenceId,
        balanceAfter: this.totalCoins
    });
    
    return this.save();
};

// ============ NEW EARNING TRACKING METHODS ============

// Method to reset daily earnings
walletSchema.methods.resetDailyEarnings = function() {
    this.todayEarnings = 0;
    this.lastDailyReset = new Date();
    return this.save();
};

// Method to reset monthly earnings
walletSchema.methods.resetMonthlyEarnings = function() {
    this.monthlyEarnings = 0;
    this.lastMonthlyReset = new Date();
    return this.save();
};

// Method to get provider earnings summary
walletSchema.methods.getEarningsSummary = function() {
    return {
        today: this.todayEarnings || 0,
        monthly: this.monthlyEarnings || 0,
        lifetime: this.lifetimeEarnings || 0,
        walletBalance: this.totalCoins || 0,
        lastDailyReset: this.lastDailyReset,
        lastMonthlyReset: this.lastMonthlyReset
    };
};

// Static method to reset all provider daily earnings
walletSchema.statics.resetAllDailyEarnings = async function() {
    const now = new Date();
    const result = await this.updateMany(
        { 
            userModel: 'User',
            $or: [
                { lastDailyReset: { $lt: new Date(now.setHours(0,0,0,0)) } },
                { lastDailyReset: null }
            ]
        },
        { 
            $set: { 
                todayEarnings: 0, 
                lastDailyReset: new Date() 
            } 
        }
    );
    return result;
};

// Static method to reset all provider monthly earnings
walletSchema.statics.resetAllMonthlyEarnings = async function() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const result = await this.updateMany(
        { 
            userModel: 'User',
            $or: [
                { lastMonthlyReset: { $lt: startOfMonth } },
                { lastMonthlyReset: null }
            ]
        },
        { 
            $set: { 
                monthlyEarnings: 0, 
                lastMonthlyReset: new Date() 
            } 
        }
    );
    return result;
};

// Method to add rupees
walletSchema.methods.addRupees = function(amount, source, description, referenceId) {
    this.rupeeBalance += amount;
    this.lifetimeRupeesEarned += amount;
    
    // Also update earning tracking if this is from service revenue
    if (source === 'service_used' || source === 'appointment') {
        this.todayEarnings += amount;
        this.monthlyEarnings += amount;
        this.lifetimeEarnings += amount;
    }
    
    this.transactions.push({
        type: 'credit',
        amount,
        currency: 'rupees',
        source,
        description,
        referenceId,
        balanceAfter: this.rupeeBalance
    });
    
    return this.save();
};

// Method to deduct rupees
walletSchema.methods.deductRupees = function(amount, source, description, referenceId) {
    if (this.rupeeBalance < amount) {
        throw new Error('Insufficient rupee balance');
    }
    
    this.rupeeBalance -= amount;
    this.lifetimeRupeesWithdrawn += amount;
    
    this.transactions.push({
        type: 'debit',
        amount,
        currency: 'rupees',
        source,
        description,
        referenceId,
        balanceAfter: this.rupeeBalance
    });
    
    return this.save();
};

module.exports = mongoose.model('Wallet', walletSchema);

// Export methods for external use
module.exports.resetAllDailyEarnings = function() {
    return mongoose.model('Wallet').resetAllDailyEarnings();
};

module.exports.resetAllMonthlyEarnings = function() {
    return mongoose.model('Wallet').resetAllMonthlyEarnings();
};
