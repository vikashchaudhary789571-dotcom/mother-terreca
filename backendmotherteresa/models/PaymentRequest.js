const mongoose = require('mongoose');

const paymentRequestSchema = new mongoose.Schema({
    requestId: {
        type: String,
        unique: true,
        required: true
    },
    // Type of payment request
    requestType: {
        type: String,
        enum: ['qr_payment', 'referral_wallet_subscription'],
        default: 'qr_payment'
    },
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    receiverName: {
        type: String
    },
    receiverRole: {
        type: String,
        enum: ['hospital', 'clinic', 'medical']
    },
    // For referral wallet subscription payments
    payer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser' // User whose referral wallet will be used
    },
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser' // User who wants to buy subscription
    },
    subscriptionPlan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubscriptionPlan'
    },
    amount: {
        type: Number,
        min: [1, 'Amount must be at least 1'],
        default: null // null means dynamic amount (user can enter any amount)
    },
    purpose: {
        type: String,
        maxlength: [200, 'Purpose cannot exceed 200 characters']
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'active', 'completed', 'expired', 'cancelled'],
        default: 'active'
    },
    qrCodeData: {
        type: String
    },
    expiresAt: {
        type: Date,
        default: null // null means infinite/no expiry
    },
    paidBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser'
    },
    paidAmount: {
        type: Number
    },
    paidAt: {
        type: Date
    },
    transactionId: {
        type: String
    },
    // For referral wallet payments
    approvedAt: {
        type: Date
    },
    rejectedAt: {
        type: Date
    },
    rejectionReason: {
        type: String
    },
    // For tracking multiple uses if amount is dynamic
    usageCount: {
        type: Number,
        default: 0
    },
    maxUsageCount: {
        type: Number,
        default: null // null means unlimited uses
    }
}, {
    timestamps: true
});

// Indexes
paymentRequestSchema.index({ receiver: 1, status: 1 });
paymentRequestSchema.index({ status: 1, expiresAt: 1 });

// Generate unique request ID (async/await for Mongoose v6+)
paymentRequestSchema.pre('save', async function() {
    if (!this.requestId) {
        this.requestId = `PAY${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    }
});

// Virtual to check if expired
paymentRequestSchema.virtual('isExpired').get(function() {
    if (!this.expiresAt) return false; // No expiry set = never expires
    return this.expiresAt < new Date();
});

// Method to check if request is valid
paymentRequestSchema.methods.isValid = function() {
    if (this.status !== 'active') return false;
    // Only check expiry if expiresAt is set
    if (this.expiresAt && this.expiresAt < new Date()) {
        this.status = 'expired';
        return false;
    }
    if (this.maxUsageCount && this.usageCount >= this.maxUsageCount) {
        this.status = 'completed';
        return false;
    }
    return true;
};

module.exports = mongoose.model('PaymentRequest', paymentRequestSchema);
