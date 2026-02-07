const mongoose = require('mongoose');

const referralSettingsSchema = new mongoose.Schema({
    // Commission percentage (% of subscription price)
    commissionPercentage: {
        type: Number,
        default: 50,
        min: [0, 'Commission cannot be negative'],
        max: [100, 'Commission cannot exceed 100%']
    },
    // Minimum subscription price for referral to be valid
    minSubscriptionPrice: {
        type: Number,
        default: 0
    },
    // System active/inactive
    isActive: {
        type: Boolean,
        default: true
    },
    // Referral expiry days (days after signup to purchase subscription)
    expiryDays: {
        type: Number,
        default: 30
    },
    // Refund reversal period (days within which refund will reverse commission)
    refundReversalDays: {
        type: Number,
        default: 7
    },
    // Auto credit or manual approval
    autoCredit: {
        type: Boolean,
        default: true
    },
    // Description for display
    description: {
        type: String,
        default: 'Refer a friend! When they purchase a membership, you earn 50% of their subscription price!'
    },
    // Last updated by
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('ReferralSettings', referralSettingsSchema);
