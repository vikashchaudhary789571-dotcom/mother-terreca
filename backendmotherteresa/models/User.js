// const mongoose = require('mongoose');
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');

// const userSchema = new mongoose.Schema({
//     name: {
//         type: String,
//         required: [true, 'Please provide a name'],
//         trim: true,
//         maxlength: [100, 'Name cannot be more than 100 characters']
//     },
//     email: {
//         type: String,
//         required: [true, 'Please provide an email'],
//         unique: true,
//         lowercase: true,
//         match: [
//             /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
//             'Please provide a valid email'
//         ]
//     },
//     password: {
//         type: String,
//         required: [true, 'Please provide a password'],
//         minlength: [6, 'Password must be at least 6 characters'],
//         select: false
//     },
//     phone: {
//         type: String,
//         required: [true, 'Please provide a phone number'],
//         match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
//     },
//     role: {
//         type: String,
//         enum: ['hospital', 'clinic', 'medical'],
//         required: [true, 'Please specify a role']
//     },
    
//     // ============ COMMON PROFILE FIELDS ============
//     // Address with Geo-location
//     address: {
//         street: String,
//         landmark: String,
//         city: String,
//         state: String,
//         pincode: String,
//         country: {
//             type: String,
//             default: 'India'
//         }
//     },
//     // Geo-location for maps
//     geoLocation: {
//         type: {
//             type: String,
//             enum: ['Point'],
//             default: 'Point'
//         },
//         coordinates: {
//             type: [Number], // [longitude, latitude]
//             default: [0, 0]
//         },
//         formattedAddress: String
//     },
//     // Contact Numbers (multiple)
//     contactNumbers: [{
//         type: {
//             type: String,
//             enum: ['primary', 'secondary', 'emergency', 'whatsapp', 'landline'],
//             default: 'primary'
//         },
//         number: String,
//         isActive: {
//             type: Boolean,
//             default: true
//         }
//     }],
//     // Business Hours
//     businessHours: {
//         monday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
//         tuesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
//         wednesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
//         thursday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
//         friday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
//         saturday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
//         sunday: { open: String, close: String, isClosed: { type: Boolean, default: true } },
//         is24Hours: {
//             type: Boolean,
//             default: false
//         },
//         timezone: {
//             type: String,
//             default: 'Asia/Kolkata'
//         }
//     },
//     // Images
//     images: {
//         logo: {
//             type: String,
//             default: ''
//         },
//         banner: {
//             type: String,
//             default: ''
//         },
//         gallery: [{
//             url: String,
//             caption: String,
//             uploadedAt: {
//                 type: Date,
//                 default: Date.now
//             }
//         }],
//         certificates: [{
//             url: String,
//             name: String,
//             uploadedAt: {
//                 type: Date,
//                 default: Date.now
//             }
//         }]
//     },
//     // Description
//     description: {
//         type: String,
//         maxlength: [2000, 'Description cannot exceed 2000 characters']
//     },
//     // Website & Social Links
//     website: String,
//     socialLinks: {
//         facebook: String,
//         instagram: String,
//         twitter: String,
//         linkedin: String,
//         youtube: String
//     },
    
//     // ============ HOSPITAL SPECIFIC FIELDS ============
//     hospitalDetails: {
//         registrationNumber: String,
//         establishedYear: Number,
//         totalBeds: Number,
//         icuBeds: Number,
//         // Specializations (simple array of strings)
//         specializations: [String],
//         // Doctors List with Degrees
//         doctors: [{
//             name: String,
//             designation: String,
//             specialization: String,
//             degrees: [String], // ['MBBS', 'MD', 'MS', 'DNB', etc.]
//             experience: Number, // years
//             consultationFee: Number,
//             availableDays: [String], // ['Monday', 'Tuesday', etc.]
//             timings: {
//                 from: String,
//                 to: String
//             },
//             photo: String,
//             isActive: {
//                 type: Boolean,
//                 default: true
//             }
//         }],
//         // Facilities
//         facilities: [{
//             name: String,
//             description: String,
//             icon: String
//         }],
//         emergencyServices: {
//             type: Boolean,
//             default: false
//         },
//         ambulanceService: {
//             type: Boolean,
//             default: false
//         },
//         ambulanceNumber: String,
//         // Insurance & Payments
//         insuranceAccepted: [String],
//         paymentModes: [String],
//         // Accreditations
//         accreditations: [{
//             name: String,
//             certificateUrl: String,
//             validTill: Date
//         }]
//     },
    
//     // ============ CLINIC SPECIFIC FIELDS ============
//     clinicDetails: {
//         clinicType: {
//             type: String,
//             enum: ['general', 'dental', 'eye', 'skin', 'ortho', 'gynec', 'pediatric', 'ent', 'cardio', 'neuro', 'physio', 'ayurvedic', 'homeopathy', 'other']
//         },
//         registrationNumber: String,
//         establishedYear: Number,
//         // Specialties
//         specialties: [String],
//         // Doctors with Degrees
//         doctors: [{
//             name: String,
//             designation: String,
//             specialization: String,
//             degrees: [String],
//             experience: Number,
//             consultationFee: Number,
//             availableDays: [String],
//             timings: {
//                 from: String,
//                 to: String
//             },
//             photo: String,
//             isActive: {
//                 type: Boolean,
//                 default: true
//             }
//         }],
//         // Services Offered
//         services: [{
//             name: String,
//             description: String,
//             price: Number
//         }],
//         // Facilities
//         facilities: [String],
//         homeVisitAvailable: {
//             type: Boolean,
//             default: false
//         },
//         homeVisitCharges: Number,
//         onlineConsultation: {
//             type: Boolean,
//             default: false
//         },
//         onlineConsultationFee: Number,
//         insuranceAccepted: [String],
//         paymentModes: [String]
//     },
    
//     // ============ MEDICAL STORE SPECIFIC FIELDS ============
//     medicalDetails: {
//         licenseNumber: String,
//         drugLicenseNumber: String,
//         gstNumber: String,
//         establishedYear: Number,
//         // Store Type
//         storeType: {
//             type: String,
//             enum: ['retail', 'wholesale', 'both'],
//             default: 'retail'
//         },
//         // Pharmacist Details
//         pharmacist: {
//             name: String,
//             registrationNumber: String,
//             degrees: [String],
//             photo: String
//         },
//         // Services
//         services: [{
//             name: String,
//             isAvailable: {
//                 type: Boolean,
//                 default: true
//             }
//         }],
//         // Delivery Options
//         deliveryAvailable: {
//             type: Boolean,
//             default: false
//         },
//         deliveryRadius: Number, // in km
//         freeDeliveryAbove: Number, // minimum order for free delivery
//         deliveryCharges: Number,
//         // Specialties
//         specialties: [String], // ['Ayurvedic', 'Homeopathy', 'Generic', 'Surgical', etc.]
//         // Brands Available
//         brandsAvailable: [String],
//         // Payment & Discounts
//         paymentModes: [String],
//         genericMedicinesAvailable: {
//             type: Boolean,
//             default: false
//         },
//         discountPercentage: {
//             type: Number,
//             default: 0
//         }
//     },
    
//     // ============ COIN SYSTEM ============
//     coinAcceptancePercentage: {
//         type: Number,
//         default: 0,
//         min: [0, 'Coin acceptance percentage cannot be less than 0'],
//         max: [100, 'Coin acceptance percentage cannot be more than 100']
//     },
    
//     // ============ ACCOUNT DETAILS (For Payment Transfer) ============
//     accountDetails: {
//         bankName: String,
//         accountHolderName: String,
//         accountNumber: String,
//         ifscCode: String,
//         upiId: String // Alternative payment method
//     },
    
//     // ============ STATUS FIELDS ============
//     isActive: {
//         type: Boolean,
//         default: true
//     },
//     isVerified: {
//         type: Boolean,
//         default: false
//     },
//     verifiedAt: Date,
//     verifiedBy: {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: 'Admin'
//     },
    
//     // ============ RATINGS & REVIEWS ============
//     rating: {
//         average: {
//             type: Number,
//             default: 0,
//             min: 0,
//             max: 5
//         },
//         count: {
//             type: Number,
//             default: 0
//         }
//     },
    
//     // ============ FEATURED/PREMIUM ============
//     isFeatured: {
//         type: Boolean,
//         default: false
//     },
//     featuredTill: Date,
    
//     createdAt: {
//         type: Date,
//         default: Date.now
//     }
// }, {
//     timestamps: true
// });

// // Create 2dsphere index for geo queries
// userSchema.index({ geoLocation: '2dsphere' });

// // Encrypt password before saving
// userSchema.pre('save', async function() {
//     if (!this.isModified('password')) {
//         return;
//     }
//     const salt = await bcrypt.genSalt(10);
//     this.password = await bcrypt.hash(this.password, salt);
// });

// // Sign JWT and return
// userSchema.methods.getSignedJwtToken = function() {
//     return jwt.sign(
//         { id: this._id, role: this.role },
//         process.env.JWT_SECRET,
//         { expiresIn: process.env.JWT_EXPIRE }
//     );
// };

// // Match password
// userSchema.methods.matchPassword = async function(enteredPassword) {
//     return await bcrypt.compare(enteredPassword, this.password);
// };

// module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide a name'],
        trim: true,
        maxlength: [100, 'Name cannot be more than 100 characters']
    },
    email: {
        type: String,
        required: [true, 'Please provide an email'],
        unique: true,
        lowercase: true,
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            'Please provide a valid email'
        ]
    },
    password: {
        type: String,
        required: [true, 'Please provide a password'],
        minlength: [6, 'Password must be at least 6 characters'],
        select: false
    },
    phone: {
        type: String,
        required: [true, 'Please provide a phone number'],
        unique: true,
        match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
    },
    whatsappNumber: {
        type: String,
        match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit WhatsApp number']
    },
    role: {
        type: String,
        enum: ['hospital', 'clinic', 'medical'],
        required: [true, 'Please specify a role']
    },
    uniqueID: {
        type: String,
        unique: true,
        sparse: true,
        trim: true
    },
    
    // ============ COMMON PROFILE FIELDS ============
    // Address with Geo-location
    address: {
        street: String,
        landmark: String,
        city: String,
        district: String,
        state: String,
        pincode: String,
        country: {
            type: String,
            default: 'India'
        }
    },
    // Geo-location for maps
    geoLocation: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            default: [0, 0]
        },
        formattedAddress: String
    },
    // Contact Numbers (multiple)
    contactNumbers: [{
        type: {
            type: String,
            enum: ['primary', 'secondary', 'emergency', 'whatsapp', 'landline'],
            default: 'primary'
        },
        number: String,
        isActive: {
            type: Boolean,
            default: true
        }
    }],
    // Business Hours
    businessHours: {
        monday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
        tuesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
        wednesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
        thursday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
        friday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
        saturday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
        sunday: { open: String, close: String, isClosed: { type: Boolean, default: true } },
        is24Hours: {
            type: Boolean,
            default: false
        },
        timezone: {
            type: String,
            default: 'Asia/Kolkata'
        }
    },
    // Images
    images: {
        logo: {
            type: String,
            default: ''
        },
        banner: {
            type: String,
            default: ''
        },
        gallery: [{
            url: String,
            caption: String,
            uploadedAt: {
                type: Date,
                default: Date.now
            }
        }],
        certificates: [{
            url: String,
            name: String,
            uploadedAt: {
                type: Date,
                default: Date.now
            }
        }]
    },
    // Description
    description: {
        type: String,
        maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    // Website & Social Links
    website: String,
    socialLinks: {
        facebook: String,
        instagram: String,
        twitter: String,
        linkedin: String,
        youtube: String
    },
    
    // ============ HOSPITAL SPECIFIC FIELDS ============
    hospitalDetails: {
        registrationNumber: String,
        establishedYear: Number,
        totalBeds: Number,
        icuBeds: Number,
        // Specializations (references to Specialization model)
        specializations: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Specialization'
        }],
        // Doctors List with Degrees
        doctors: [{
            name: String,
            uniqueID: {
                type: String,
                trim: true
            },
            phone: String,
            designation: String,
            specialization: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Specialization'
            },
            degrees: [String], // ['MBBS', 'MD', 'MS', 'DNB', etc.]
            // Certificates/Degree Documents
            certificates: [{
                name: { type: String, trim: true }, // Certificate/Degree name
                url: { type: String }, // File URL
                type: { type: String, enum: ['degree', 'certificate', 'license', 'other'], default: 'certificate' },
                uploadedAt: { type: Date, default: Date.now }
            }],
            // Photo Gallery - Allow up to 10 photos per doctor
            photos: [{
                url: String,
                caption: String,
                uploadedAt: {
                    type: Date,
                    default: Date.now
                }
            }],
            experience: Number, // years
            consultationFee: Number,
            availableDays: [String], // ['Monday', 'Tuesday', etc.]
            timings: {
                from: String,
                to: String
            },
            photo: String, // Main profile photo (still keeping single main photo)
            // Service Discounts for this doctor
            serviceDiscounts: [{
                serviceName: { type: String, trim: true },
                discountPercentage: { type: Number, min: 0, max: 100 },
                description: { type: String, trim: true, default: '' },
                isActive: { type: Boolean, default: true }
            }],
            isActive: {
                type: Boolean,
                default: true
            }
        }],
        // Facilities
        facilities: [{
            name: String,
            description: String,
            icon: String
        }],
        emergencyServices: {
            type: Boolean,
            default: false
        },
        ambulanceService: {
            type: Boolean,
            default: false
        },
        ambulanceNumber: String,
        // Insurance & Payments
        insuranceAccepted: [String],
        paymentModes: [String],
        // Accreditations
        accreditations: [{
            name: String,
            certificateUrl: String,
            validTill: Date
        }]
    },
    
    // ============ CLINIC SPECIFIC FIELDS ============
    clinicDetails: {
        clinicType: {
            type: String,
            enum: ['general', 'dental', 'eye', 'skin', 'ortho', 'gynec', 'pediatric', 'ent', 'cardio', 'neuro', 'physio', 'ayurvedic', 'homeopathy', 'other']
        },
        registrationNumber: String,
        establishedYear: Number,
        // Specialties (references to Specialization model)
        specialties: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Specialization'
        }],
        // Doctors with Degrees
        doctors: [{
            name: String,
            uniqueID: {
                type: String,
                trim: true
            },
            phone: String,
            designation: String,
            specialization: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Specialization'
            },
            degrees: [String],
            // Certificates/Degree Documents
            certificates: [{
                name: { type: String, trim: true }, // Certificate/Degree name
                url: { type: String }, // File URL
                type: { type: String, enum: ['degree', 'certificate', 'license', 'other'], default: 'certificate' },
                uploadedAt: { type: Date, default: Date.now }
            }],
            // Photo Gallery - Allow up to 10 photos per doctor
            photos: [{
                url: String,
                caption: String,
                uploadedAt: {
                    type: Date,
                    default: Date.now
                }
            }],
            experience: Number,
            consultationFee: Number,
            availableDays: [String],
            timings: {
                from: String,
                to: String
            },
            photo: String, // Main profile photo (still keeping single main photo)
            // Service Discounts for this doctor
            serviceDiscounts: [{
                serviceName: { type: String, trim: true },
                discountPercentage: { type: Number, min: 0, max: 100 },
                description: { type: String, trim: true, default: '' },
                isActive: { type: Boolean, default: true }
            }],
            isActive: {
                type: Boolean,
                default: true
            }
        }],
        // Services Offered
        services: [{
            name: String,
            description: String,
            price: Number
        }],
        // Facilities
        facilities: [String],
        homeVisitAvailable: {
            type: Boolean,
            default: false
        },
        homeVisitCharges: Number,
        onlineConsultation: {
            type: Boolean,
            default: false
        },
        onlineConsultationFee: Number,
        insuranceAccepted: [String],
        paymentModes: [String]
    },
    
    // ============ MEDICAL STORE SPECIFIC FIELDS ============
    medicalDetails: {
        licenseNumber: String,
        drugLicenseNumber: String,
        gstNumber: String,
        establishedYear: Number,
        // Store Type
        storeType: {
            type: String,
            enum: ['retail', 'wholesale', 'both'],
            default: 'retail'
        },
        // Pharmacist Details (Same structure as Doctor)
        pharmacist: {
            name: String,
            uniqueID: {
                type: String,
                trim: true
            },
            phone: String,
            designation: String,
            specialization: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Specialization'
            },
            registrationNumber: String,
            degrees: [String], // ['B.Pharm', 'M.Pharm', 'D.Pharm', etc.]
            // Certificates/Degree Documents
            certificates: [{
                name: { type: String, trim: true },
                url: { type: String },
                type: { type: String, enum: ['degree', 'certificate', 'license', 'other'], default: 'certificate' },
                uploadedAt: { type: Date, default: Date.now }
            }],
            // Photo Gallery - Allow up to 10 photos per pharmacist
            photos: [{
                url: String,
                caption: String,
                uploadedAt: {
                    type: Date,
                    default: Date.now
                }
            }],
            experience: Number, // years
            consultationFee: Number,
            availableDays: [String], // ['Monday', 'Tuesday', etc.]
            timings: {
                from: String,
                to: String
            },
            photo: String, // Main profile photo
            // Service Discounts for this pharmacist
            serviceDiscounts: [{
                serviceName: { type: String, trim: true },
                discountPercentage: { type: Number, min: 0, max: 100 },
                description: { type: String, trim: true, default: '' },
                isActive: { type: Boolean, default: true }
            }],
            isActive: {
                type: Boolean,
                default: true
            }
        },
        // Services
        services: [{
            name: String,
            isAvailable: {
                type: Boolean,
                default: true
            }
        }],
        // Delivery Options
        deliveryAvailable: {
            type: Boolean,
            default: false
        },
        deliveryRadius: Number, // in km
        freeDeliveryAbove: Number, // minimum order for free delivery
        deliveryCharges: Number,
        // Specialties (references to Specialization model)
        specialties: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Specialization'
        }],
        // Brands Available
        brandsAvailable: [String],
        // Payment & Discounts
        paymentModes: [String],
        genericMedicinesAvailable: {
            type: Boolean,
            default: false
        },
        discountPercentage: {
            type: Number,
            default: 0
        }
    },
    
    // ============ SERVICE DISCOUNTS (Dynamic - Hospital/Clinic/Medical can add unlimited) ============
    // Examples: OPD 50%, IPD 20%, Medicine 20%, Delivery 20%, X-ray 20%, Blood test 20%, etc.
    serviceDiscounts: [{
        serviceName: {
            type: String,
            required: true,
            trim: true
        },
        discountPercentage: {
            type: Number,
            required: true,
            min: [0, 'Discount percentage cannot be less than 0'],
            max: [100, 'Discount percentage cannot be more than 100']
        },
        description: {
            type: String,
            trim: true,
            default: ''
        },
        isActive: {
            type: Boolean,
            default: true
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // ============ COIN SYSTEM ============
    coinAcceptancePercentage: {
        type: Number,
        default: 0,
        min: [0, 'Coin acceptance percentage cannot be less than 0'],
        max: [100, 'Coin acceptance percentage cannot be more than 100']
    },
    
    // ============ ACCOUNT DETAILS (For Payment Transfer) ============
    accountDetails: {
        bankName: String,
        accountHolderName: String,
        accountNumber: String,
        ifscCode: String,
        upiId: String // Alternative payment method
    },
    
    // ============ STATUS FIELDS ============
    isActive: {
        type: Boolean,
        default: true
    },
    blockReason: {
        type: String,
        trim: true
    },
    blockedAt: {
        type: Date
    },
    blockedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    verifiedAt: Date,
    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    
    // ============ RATINGS & REVIEWS ============
    rating: {
        average: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },
        count: {
            type: Number,
            default: 0
        }
    },
    
    // ============ FEATURED/PREMIUM ============
    isFeatured: {
        type: Boolean,
        default: false
    },
    featuredTill: Date,
    
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Create 2dsphere index for geo queries
userSchema.index({ geoLocation: '2dsphere' });

// Encrypt password before saving
userSchema.pre('save', async function() {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function() {
    return jwt.sign(
        { id: this._id, role: this.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

// Match password
userSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
