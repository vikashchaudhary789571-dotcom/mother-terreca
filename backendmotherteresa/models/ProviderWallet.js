const mongoose = require('mongoose');

// Provider Wallet for Hospital, Clinic, Medical users
// This wallet receives coins from app users via QR payments
// and allows withdrawal requests to admin

const providerWalletSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Hospital/Clinic/Medical user
        required: true,
        unique: true
    },
    totalCoins: {
        type: Number,
        default: 0,
        min: [0, 'Coins cannot be negative']
    },
    availableCoins: {
        type: Number,
        default: 0,
        min: [0, 'Available coins cannot be negative']
    },
    lockedCoins: {
        type: Number,
        default: 0,
        min: [0, 'Locked coins cannot be negative']
    },
    lifetimeEarned: {
        type: Number,
        default: 0
    },
    lifetimeWithdrawn: {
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
        source: {
            type: String,
            enum: ['qr_payment', 'service_payment', 'withdrawal', 'admin_bonus', 'admin_adjustment', 'refund'],
            required: true
        },
        description: String,
        referenceId: String, // payment ID, withdrawal ID, etc.
        balanceAfter: Number,
        date: {
            type: Date,
            default: Date.now
        }
    }],
    // Withdrawal Requests
    withdrawals: [{
        amount: {
            type: Number,
            required: true,
            min: 1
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
        remarks: String
    }]
}, {
    timestamps: true
});

// Method to add coins (from QR payments)
providerWalletSchema.methods.addCoins = function(amount, source, description, referenceId) {
    this.totalCoins += amount;
    this.availableCoins += amount;
    this.lifetimeEarned += amount;
    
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

// Method to lock coins for pending withdrawal
providerWalletSchema.methods.lockCoins = function(amount) {
    if (this.availableCoins < amount) {
        throw new Error('Insufficient available coins');
    }
    this.availableCoins -= amount;
    this.lockedCoins += amount;
    return this.save();
};

// Method to unlock coins (withdrawal rejected)
providerWalletSchema.methods.unlockCoins = function(amount) {
    if (this.lockedCoins < amount) {
        throw new Error('Insufficient locked coins');
    }
    this.lockedCoins -= amount;
    this.availableCoins += amount;
    return this.save();
};

// Method to deduct coins (withdrawal approved)
providerWalletSchema.methods.deductCoins = function(amount, description, referenceId) {
    if (this.lockedCoins < amount) {
        throw new Error('Insufficient locked coins');
    }
    
    this.totalCoins -= amount;
    this.lockedCoins -= amount;
    this.lifetimeWithdrawn += amount;
    
    this.transactions.push({
        type: 'debit',
        amount,
        source: 'withdrawal',
        description,
        referenceId,
        balanceAfter: this.totalCoins
    });
    
    return this.save();
};

// Virtual for calculating withdrawal stats
providerWalletSchema.virtual('stats').get(function() {
    const pending = this.withdrawals.filter(w => w.status === 'pending').length;
    const completed = this.withdrawals.filter(w => w.status === 'completed').length;
    const rejected = this.withdrawals.filter(w => w.status === 'rejected').length;
    
    return {
        totalCoins: this.totalCoins,
        availableCoins: this.availableCoins,
        lockedCoins: this.lockedCoins,
        lifetimeEarned: this.lifetimeEarned,
        lifetimeWithdrawn: this.lifetimeWithdrawn,
        pendingWithdrawals: pending,
        completedWithdrawals: completed,
        rejectedWithdrawals: rejected
    };
});

providerWalletSchema.set('toJSON', { virtuals: true });
providerWalletSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('ProviderWallet', providerWalletSchema);
