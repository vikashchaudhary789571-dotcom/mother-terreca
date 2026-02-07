const mongoose = require('mongoose');

// Terms and Conditions model for both App Users and Hospital/Clinic/Medical entities
const termsAndConditionsSchema = new mongoose.Schema({
    // Type of entity these terms apply to
    entityType: {
        type: String,
        enum: ['appUser', 'hospital', 'clinic', 'medical'],
        required: true,
        unique: true
    },
    
    // Terms content
    title: {
        type: String,
        required: true,
        trim: true,
        default: function() {
            const titles = {
                appUser: 'Terms and Conditions for Users',
                hospital: 'Terms and Conditions for Hospitals',
                clinic: 'Terms and Conditions for Clinics',
                medical: 'Terms and Conditions for Medical Centers'
            };
            return titles[this.entityType];
        }
    },
    
    // Main content with formatting support
    content: {
        type: String,
        trim: true,
        default: ''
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
            trim: true
        },
        body: {
            type: String,
            trim: true
        },
        order: {
            type: Number,
            default: 1
        }
    }],
    
    // Admin who last updated
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    updatedByName: String,
    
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
    
    // Additional metadata
    description: {
        type: String,
        trim: true
    },
    
    lastModified: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for faster queries
termsAndConditionsSchema.index({ entityType: 1 });
termsAndConditionsSchema.index({ isActive: 1 });

module.exports = mongoose.model('TermsAndConditions', termsAndConditionsSchema);
