const mongoose = require('mongoose');

// Support system for App Users to contact admin
const appUserSupportSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true
    },
    subject: {
        type: String,
        required: [true, 'Subject is required'],
        trim: true,
        maxlength: [200, 'Subject cannot exceed 200 characters']
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true,
        maxlength: [2000, 'Message cannot exceed 2000 characters']
    },
    category: {
        type: String,
        enum: ['technical', 'billing', 'account', 'feedback', 'complaint', 'other'],
        default: 'other'
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'resolved', 'cancelled'],
        default: 'pending'
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    // Multiple responses support (conversation)
    responses: [{
        message: {
            type: String,
            required: true,
            trim: true
        },
        respondedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        },
        respondedByName: String,
        respondedAt: {
            type: Date,
            default: Date.now
        },
        isAdminResponse: {
            type: Boolean,
            default: true
        }
    }],
    // Last response tracking
    lastResponseBy: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    lastResponseAt: {
        type: Date
    },
    // Cancelled/Resolved tracking
    resolvedAt: Date,
    resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    cancelledAt: Date,
    cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    adminNotes: String // Internal notes for admin only
}, {
    timestamps: true
});

// Indexes for better query performance
appUserSupportSchema.index({ user: 1, createdAt: -1 });
appUserSupportSchema.index({ status: 1 });
appUserSupportSchema.index({ priority: 1 });
appUserSupportSchema.index({ category: 1 });
appUserSupportSchema.index({ lastResponseAt: -1 });

// Virtual for unread status (from user perspective)
appUserSupportSchema.virtual('hasNewAdminResponse').get(function() {
    if (this.responses.length === 0) return false;
    return this.lastResponseBy === 'admin';
});

appUserSupportSchema.set('toJSON', { virtuals: true });
appUserSupportSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('AppUserSupport', appUserSupportSchema);
