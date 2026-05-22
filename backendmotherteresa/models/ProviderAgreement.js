const mongoose = require('mongoose');

const providerAgreementSchema = new mongoose.Schema({
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Provider reference is required']
    },
    providerRole: {
        type: String,
        enum: ['hospital', 'clinic', 'medical'],
        required: [true, 'Provider role is required']
    },
    providerName: {
        type: String,
        required: true
    },
    documentUrl: {
        type: String,
        required: [true, 'Document URL is required']
    },
    documentName: {
        type: String,
        required: true
    },
    fileSize: {
        type: Number, // in bytes
        required: true
    },
    mimeType: {
        type: String,
        required: true,
        enum: ['application/pdf'],
        default: 'application/pdf'
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    submittedAt: {
        type: Date,
        default: Date.now
    },
    reviewedAt: {
        type: Date
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    rejectionReason: {
        type: String,
        trim: true
    },
    remarks: {
        type: String,
        trim: true,
        maxlength: [500, 'Remarks cannot exceed 500 characters']
    }
}, {
    timestamps: true
});

// Index for faster queries
providerAgreementSchema.index({ provider: 1, status: 1 });
providerAgreementSchema.index({ status: 1, submittedAt: -1 });

module.exports = mongoose.model('ProviderAgreement', providerAgreementSchema);
