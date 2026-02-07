const mongoose = require('mongoose');

const coinExchangeSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'userModel',
        required: true
    },
    userModel: {
        type: String,
        required: true,
        enum: ['AppUser', 'User']
    },
    admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        required: true
    },
    coinAmount: {
        type: Number,
        required: true,
        min: [1, 'Coin amount must be at least 1']
    },
    rupeeAmount: {
        type: Number,
        required: true,
        min: [0.1, 'Rupee amount must be positive']
    },
    conversionRate: {
        type: String,
        required: true,
        default: '10:1' // Format: "coins:rupees"
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'cancelled'],
        default: 'completed'
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'bank_transfer', 'upi', 'other'],
        default: 'cash'
    },
    notes: {
        type: String
    },
    transactionId: {
        type: String // Wallet transaction reference
    }
}, {
    timestamps: true
});

// Index for faster queries
coinExchangeSchema.index({ user: 1, createdAt: -1 });
coinExchangeSchema.index({ admin: 1, createdAt: -1 });
coinExchangeSchema.index({ status: 1 });

module.exports = mongoose.model('CoinExchange', coinExchangeSchema);
