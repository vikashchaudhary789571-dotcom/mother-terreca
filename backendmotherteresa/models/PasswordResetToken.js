const mongoose = require('mongoose');

const passwordResetTokenSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        lowercase: true
    },
    token: {
        type: String,
        required: true
    },
    userType: {
        type: String,
        required: true,
        enum: ['appUser', 'provider'] // appUser for AppUser, provider for User (hospital/clinic/medical)
    },
    expiresAt: {
        type: Date,
        required: true,
        index: { expires: 3600 } // Auto-delete after 1 hour (3600 seconds)
    }
}, {
    timestamps: true
});

// Ensure uniqueness for email + userType combination
passwordResetTokenSchema.index({ email: 1, userType: 1 }, { unique: true });

module.exports = mongoose.model('PasswordResetToken', passwordResetTokenSchema);