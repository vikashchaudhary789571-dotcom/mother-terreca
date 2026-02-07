const mongoose = require('mongoose');

// Privacy Policy model for both App Users and Hospital/Clinic/Medical entities
const privacyPolicySchema = new mongoose.Schema({
    // Type of entity this policy applies to
    entityType: {
        type: String,
        enum: ['appUser', 'hospital', 'clinic', 'medical'],
        required: true,
        unique: true
    },
    
    // Policy content
    title: {
        type: String,
        required: true,
        trim: true,
        default: function() {
            const titles = {
                appUser: 'Privacy Policy for Users',
                hospital: 'Privacy Policy for Hospitals',
                clinic: 'Privacy Policy for Clinics',
                medical: 'Privacy Policy for Medical Centers'
            };
            return titles[this.entityType];
        }
    },
    
    // Main content with formatting support
    content: {
        type: String,
        trim: true
    },
    
    // Version tracking
    version: {
        type: Number,
        default: 1
    },
    
    // Sections for better organization
    sections: [{
        heading: {
            type: String,
            required: true,
            trim: true
        },
        body: {
            type: String,
            required: true,
            trim: true
        },
        order: Number
    }],
    
    // Admin who last updated
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    updatedByName: String,
    
    description: {
        type: String,
        trim: true
    },
    
    // Effective date
    effectiveDate: {
        type: Date,
        default: Date.now
    },
    
    // Status
    isActive: {
        type: Boolean,
        default: true
    },
    
    // Previous versions history
    versionHistory: [{
        version: Number,
        content: String,
        sections: [{
            heading: String,
            body: String,
            order: Number
        }],
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        },
        updatedByName: String,
        updatedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // Keep old history field for backward compatibility
    history: [{
        version: Number,
        title: String,
        content: String,
        description: String,
        effectiveDate: Date,
        updatedAt: Date,
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        }
    }],
    
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    
    // Last modification time
    lastModified: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('PrivacyPolicy', privacyPolicySchema);
