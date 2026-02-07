const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
    planName: {
        type: String,
        required: [true, 'Plan name is required'],
        trim: true,
        maxlength: [100, 'Plan name cannot exceed 100 characters']
    },
    duration: {
        type: Number,
        required: [true, 'Duration in days is required'],
        min: [1, 'Duration must be at least 1 day'],
        max: [36525, 'Duration cannot exceed 100 years'] // 100 years in days
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    monthlyCoins: {
        type: Number,
        required: [true, 'Monthly coins amount is required'],
        min: [0, 'Monthly coins cannot be negative']
    },
    referralBonus: {
        type: Number,
        required: [true, 'Referral bonus is required'],
        min: [0, 'Referral bonus cannot be negative']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    features: [{
        title: {
            type: String,
            trim: true,
            maxlength: [100, 'Feature title cannot exceed 100 characters']
        },
        description: {
            type: String,
            trim: true,
            maxlength: [250, 'Feature description cannot exceed 250 characters']
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true  // Automatically manages createdAt and updatedAt
});

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);