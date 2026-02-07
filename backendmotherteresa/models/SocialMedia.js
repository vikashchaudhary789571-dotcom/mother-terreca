const mongoose = require('mongoose');

const socialMediaSchema = new mongoose.Schema({
    platform: {
        type: String,
        required: [true, 'Please provide platform name'],
        enum: ['facebook', 'instagram', 'youtube', 'twitter', 'linkedin', 'whatsapp', 'telegram', 'other'],
        trim: true
    },
    name: {
        type: String,
        required: [true, 'Please provide display name'],
        trim: true
    },
    url: {
        type: String,
        required: [true, 'Please provide URL'],
        trim: true
    },
    displayOrder: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Index for faster queries
socialMediaSchema.index({ platform: 1 });
socialMediaSchema.index({ isActive: 1 });
socialMediaSchema.index({ displayOrder: 1 });

module.exports = mongoose.model('SocialMedia', socialMediaSchema);
