const mongoose = require('mongoose');

const coinTransferSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'senderModel',
        required: true
    },
    senderModel: {
        type: String,
        required: true,
        enum: ['AppUser', 'User']
    },
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'receiverModel',
        required: true
    },
    receiverModel: {
        type: String,
        required: true,
        enum: ['AppUser', 'User']
    },
    amount: {
        type: Number,
        required: true,
        min: [1, 'Transfer amount must be at least 1 coin']
    },
    note: {
        type: String,
        maxlength: [200, 'Note cannot exceed 200 characters']
    },
    status: {
        type: String,
        enum: ['completed', 'failed', 'pending'],
        default: 'completed'
    },
    transactionId: {
        type: String,
        unique: true,
        required: true
    },
    senderBalanceBefore: Number,
    senderBalanceAfter: Number,
    receiverBalanceBefore: Number,
    receiverBalanceAfter: Number
}, {
    timestamps: true
});

// Indexes for faster queries
coinTransferSchema.index({ sender: 1, createdAt: -1 });
coinTransferSchema.index({ receiver: 1, createdAt: -1 });
coinTransferSchema.index({ transactionId: 1 });
coinTransferSchema.index({ status: 1 });

// Generate unique transaction ID (async/await for Mongoose v6+)
coinTransferSchema.pre('save', async function() {
    if (!this.transactionId) {
        this.transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    }
});

module.exports = mongoose.model('CoinTransfer', coinTransferSchema);
