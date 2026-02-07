const mongoose = require('mongoose');

const referralWalletSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true,
        unique: true
    },
    balance: {
        type: Number,
        default: 0,
        min: [0, 'Balance cannot be negative']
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
            enum: ['referral_commission', 'withdrawal', 'admin_adjustment'],
            required: true
        },
        description: String,
        referenceId: String, // referral ID, withdrawal ID, etc.
        balanceAfter: Number,
        date: {
            type: Date,
            default: Date.now
        }
    }],
    // Withdrawal Requests
    withdrawalRequests: [{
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
            enum: ['upi', 'bank_transfer', 'paytm', 'phonepe', 'googlepay'],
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

// Method to add referral earnings
referralWalletSchema.methods.addEarnings = function(amount, description, referenceId) {
    this.balance += amount;
    this.lifetimeEarned += amount;
    
    this.transactions.push({
        type: 'credit',
        amount,
        source: 'referral_commission',
        description,
        referenceId,
        balanceAfter: this.balance
    });
    
    return this.save();
};

// Method to deduct for withdrawal
referralWalletSchema.methods.deductForWithdrawal = function(amount, description, referenceId) {
    if (this.balance < amount) {
        throw new Error('Insufficient balance');
    }
    
    this.balance -= amount;
    this.lifetimeWithdrawn += amount;
    
    this.transactions.push({
        type: 'debit',
        amount,
        source: 'withdrawal',
        description,
        referenceId,
        balanceAfter: this.balance
    });
    
    return this.save();
};

// Index for faster queries
referralWalletSchema.index({ user: 1 });

module.exports = mongoose.model('ReferralWallet', referralWalletSchema);
