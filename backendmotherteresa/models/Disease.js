const mongoose = require('mongoose');

const diseaseSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide disease name'],
        unique: true,
        trim: true,
        maxlength: [100, 'Disease name cannot be more than 100 characters']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        required: true
    }
}, {
    timestamps: true
});

// Index for faster search
diseaseSchema.index({ name: 1 });
diseaseSchema.index({ isActive: 1 });

module.exports = mongoose.model('Disease', diseaseSchema);
