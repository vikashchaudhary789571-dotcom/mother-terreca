const mongoose = require('mongoose');

const subscriptionWalletSchema = new mongoose.Schema({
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
    lifetimeSpent: {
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
            enum: ['subscription_benefit', 'monthly_credit', 'service_used', 'admin_bonus', 'admin_adjustment'],
            required: true
        },
        description: String,
        referenceId: String, // subscription ID, appointment ID, etc.
        balanceAfter: Number,
        date: {
            type: Date,
            default: Date.now
        }
    }],
    lockedBalance: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

// Method to add subscription benefits
subscriptionWalletSchema.methods.addBenefit = function(amount, source, description, referenceId) {
    this.balance += amount;
    this.lifetimeEarned += amount;
    
    this.transactions.push({
        type: 'credit',
        amount,
        source,
        description,
        referenceId,
        balanceAfter: this.balance
    });
    
    return this.save();
};

// Method to deduct for service usage
subscriptionWalletSchema.methods.deductForService = function(amount, description, referenceId) {
    if (this.balance < amount) {
        throw new Error('Insufficient balance');
    }
    
    this.balance -= amount;
    this.lifetimeSpent += amount;
    
    this.transactions.push({
        type: 'debit',
        amount,
        source: 'service_used',
        description,
        referenceId,
        balanceAfter: this.balance
    });
    
    return this.save();
};

// Index for faster queries
subscriptionWalletSchema.index({ user: 1 });

module.exports = mongoose.model('SubscriptionWallet', subscriptionWalletSchema);
