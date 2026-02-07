const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
    // Referrer - Jo refer karta hai (User A)
    referrer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true
    },
    // Referred - Jo refer hua hai (User B)
    referred: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true
    },
    // Referral Code used
    referralCode: {
        type: String,
        required: true,
        uppercase: true
    },
    // Status of referral
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'credited', 'reversed', 'expired'],
        default: 'pending'
        // pending - User signed up but no subscription yet
        // confirmed - Subscription purchased, payment verified
        // credited - Commission credited to referrer wallet
        // reversed - Commission reversed due to refund/chargeback
        // expired - Referral expired (no purchase within time limit)
    },
    // Subscription/Membership Details
    subscription: {
        subscriptionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'UserSubscription'
        },
        planId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SubscriptionPlan'
        },
        planName: String,
        planPrice: {
            type: Number,
            default: 0
        },
        purchaseDate: Date,
        paymentVerified: {
            type: Boolean,
            default: false
        }
    },
    // Commission Details
    commission: {
        percentage: {
            type: Number,
            default: 50 // 50% of subscription price
        },
        amount: {
            type: Number,
            default: 0
        },
        creditedAt: Date,
        transactionId: String
    },
    // Reversal Details (for refunds/chargebacks)
    reversal: {
        isReversed: {
            type: Boolean,
            default: false
        },
        reversedAt: Date,
        reason: String,
        reversalTransactionId: String
    },
    // Fraud Check
    fraudCheck: {
        passed: {
            type: Boolean,
            default: false
        },
        checkedAt: Date,
        notes: String
    },
    // Notification tracking
    notifications: {
        referrerNotified: {
            type: Boolean,
            default: false
        },
        notifiedAt: Date
    },
    // Expiry - Referral expires in 30 days if no subscription purchase
    expiresAt: {
        type: Date
    }
}, {
    timestamps: true
});

// Pre-save hook to set expiry date (async/await for Mongoose v6+)
referralSchema.pre('save', async function() {
    if (this.isNew && !this.expiresAt) {
        this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }
});

// Indexes
referralSchema.index({ referrer: 1 });
referralSchema.index({ referred: 1 });
referralSchema.index({ referralCode: 1 });
referralSchema.index({ status: 1 });
referralSchema.index({ 'subscription.subscriptionId': 1 });
referralSchema.index({ expiresAt: 1 });

// Method to calculate commission
referralSchema.methods.calculateCommission = function(planPrice, referralBonus) {
    this.subscription.planPrice = planPrice;
    this.commission.amount = referralBonus; // Direct referral bonus from subscription plan
    this.commission.percentage = null; // No percentage, using direct bonus amount
    return this.commission.amount;
};

module.exports = mongoose.model('Referral', referralSchema);
