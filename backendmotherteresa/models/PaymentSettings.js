const mongoose = require('mongoose');

const paymentSettingsSchema = new mongoose.Schema({
    // UPI Details
    upiId: {
        type: String,
        required: true,
        trim: true
    },
    upiName: {
        type: String,
        required: true
    },
    // QR Code Image
    qrCodeImage: {
        type: String, // URL to uploaded QR code image
        required: true
    },
    // Payment Instructions
    instructions: {
        type: String,
        default: 'Please scan the QR code or use UPI ID to make payment. Upload transaction ID and screenshot after payment.'
    },
    // Payment Card Template Images (used for all app user cards)
    cardFrontImage: {
        type: String,
        default: null // Path to default front card template image
    },
    cardBackImage: {
        type: String,
        default: null // Path to default back card template image
    },
    // Settings
    isActive: {
        type: Boolean,
        default: true
    },
    // Admin who updated
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    }
}, {
    timestamps: true
});

// Only one settings document should exist
paymentSettingsSchema.index({ _id: 1 }, { unique: true });

module.exports = mongoose.model('PaymentSettings', paymentSettingsSchema);
