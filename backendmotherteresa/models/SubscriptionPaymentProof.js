const mongoose = require('mongoose');

const subscriptionPaymentProofSchema = new mongoose.Schema({
    // User who made payment
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true
    },
    // Subscription Plan
    plan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubscriptionPlan',
        required: true
    },
    // Payment Details
    transactionId: {
        type: String,
        required: true,
        trim: true
    },
    amount: {
        type: Number,
        required: true
    },
    paymentDate: {
        type: Date,
        default: Date.now
    },
    // Screenshot/Proof
    screenshot: {
        type: String, // URL to uploaded screenshot
        required: true
    },
    // UTR Number (optional)
    utrNumber: {
        type: String,
        trim: true
    },
    // Payment Method Used
    paymentMethod: {
        type: String,
        enum: ['upi', 'qr_code', 'bank_transfer'],
        default: 'upi'
    },
    // Verification Status
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    // Admin Response
    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    verifiedAt: {
        type: Date
    },
    rejectionReason: {
        type: String
    },
    adminNotes: {
        type: String
    },
    // Created Subscription (after approval)
    subscription: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UserSubscription'
    }
}, {
    timestamps: true
});

// Indexes
subscriptionPaymentProofSchema.index({ user: 1, status: 1 });
subscriptionPaymentProofSchema.index({ status: 1, createdAt: -1 });
subscriptionPaymentProofSchema.index({ transactionId: 1 });

module.exports = mongoose.model('SubscriptionPaymentProof', subscriptionPaymentProofSchema);
