const mongoose = require('mongoose');

const conversionRateSchema = new mongoose.Schema({
    coinValue: {
        type: Number,
        required: true,
        default: 10,
        min: [1, 'Coin value must be at least 1']
    },
    rupeeValue: {
        type: Number,
        required: true,
        default: 1,
        min: [0.01, 'Rupee value must be at least 0.01']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    notes: {
        type: String
    }
}, {
    timestamps: true
});

// Index for faster queries
conversionRateSchema.index({ isActive: 1, createdAt: -1 });

// Static method to get current active rate
conversionRateSchema.statics.getCurrentRate = async function() {
    try {
        const rate = await this.findOne({ isActive: true }).sort({ createdAt: -1 });
        if (!rate) {
            // Create default rate if none exists
            console.log('No active conversion rate found, creating default...');
            const defaultRate = await this.create({
                coinValue: 10,
                rupeeValue: 1,
                isActive: true,
                notes: 'System default conversion rate'
            });
            console.log('Default conversion rate created:', defaultRate);
            return defaultRate;
        }
        return rate;
    } catch (error) {
        console.error('Error in getCurrentRate:', error);
        throw error;
    }
};

module.exports = mongoose.model('ConversionRate', conversionRateSchema);
