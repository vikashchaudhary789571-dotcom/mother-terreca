const mongoose = require('mongoose');

const userSubscriptionSchema = new mongoose.Schema({
    membershipId: {
        type: String,
        unique: true,
        sparse: true
    },
    qrCode: {
        type: String
    },
    appUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true
    },
    subscriptionPlan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubscriptionPlan',
        required: true
    },
    // Store snapshot of plan details at purchase time
    planSnapshot: {
        planName: String,
        duration: Number,
        price: Number,
        monthlyCoins: Number,
        referralBonus: Number
    },
    purchaseDate: {
        type: Date,
        default: Date.now
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    // Track coins allocation
    totalCoinsAllocated: {
        type: Number,
        default: 0
    },
    coinsUsed: {
        type: Number,
        default: 0
    },
    coinsRemaining: {
        type: Number,
        default: 0
    },
    // Payment details
    paymentId: {
        type: String,
        required: true
    },
    paymentMethod: {
        type: String,
        enum: ['razorpay', 'manual', 'wallet', 'referral_wallet'],
        required: true
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending'
    },
    transactionId: {
        type: String
    },
    // Status tracking
    status: {
        type: String,
        enum: ['active', 'expired', 'cancelled'],
        default: 'active'
    },
    // Referral tracking
    referredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser'
    },
    referralBonusEarned: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Indexes for better query performance
userSubscriptionSchema.index({ appUser: 1 });
userSubscriptionSchema.index({ subscriptionPlan: 1 });
userSubscriptionSchema.index({ status: 1 });
userSubscriptionSchema.index({ endDate: 1 });
userSubscriptionSchema.index({ paymentStatus: 1 });

// Calculate coins remaining
userSubscriptionSchema.pre('save', async function() {
    this.coinsRemaining = this.totalCoinsAllocated - this.coinsUsed;
    this.updatedAt = Date.now();
});

// Check if subscription is expired
userSubscriptionSchema.virtual('isExpired').get(function() {
    return this.endDate < new Date() && this.status === 'active';
});

// Check if subscription is active
userSubscriptionSchema.virtual('isActive').get(function() {
    return this.status === 'active' && this.endDate >= new Date() && this.paymentStatus === 'completed';
});

module.exports = mongoose.model('UserSubscription', userSubscriptionSchema);