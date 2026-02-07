const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const appUserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide a name'],
        trim: true,
        maxlength: [100, 'Name cannot be more than 100 characters']
    },
    husbandOrWifeName: {
        type: String,
        trim: true,
        maxlength: [100, 'Husband/Wife name cannot be more than 100 characters']
    },
    dateOfBirth: {
        type: Date
    },
    email: {
        type: String,
        required: false,  // Email is now optional
        unique: true,
        sparse: true,  // Allow multiple null values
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
    plainPassword: {
        type: String,
        select: true  // Admin viewing ke liye
    },
    phone: {
        type: String,
        required: [true, 'Please provide a phone number'],
        match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
    },
    age: {
        type: Number,
        min: [1, 'Age must be at least 1'],
        max: [150, 'Age cannot exceed 150']
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other']
    },
    aadharNumber: {
        type: String,
        match: [/^[0-9]{12}$/, 'Please provide a valid 12-digit Aadhar number']
    },
    diseases: {
        type: [String],
        default: []
    },
    bloodGroup: {
        type: String,
        enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''],
        default: ''
    },
    address: {
        street: String,
        city: String,
        district: String,
        state: String,
        pincode: String,
        country: {
            type: String,
            default: 'India'
        }
    },
    children: {
        type: [{
            name: {
                type: String,
                required: true,
                trim: true
            },
            fatherName: {
                type: String,
                trim: true
            },
            dateOfBirth: {
                type: Date
            },
            gender: {
                type: String,
                enum: ['male', 'female']
            },
            aadharNumber: {
                type: String,
                match: [/^[0-9]{12}$/, 'Please provide a valid 12-digit Aadhar number']
            },
            diseases: {
                type: [String],
                default: []
            }
        }],
        validate: {
            validator: function(v) {
                return v.length <= 2;
            },
            message: 'Maximum 2 children are allowed'
        },
        default: []
    },
    whatsappNumber: {
        type: String,
        match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit WhatsApp number']
    },
    medicalHistory: {
        allergies: [String],
        chronicDiseases: [String],
        medications: [String],
        bloodPressure: String,
        diabetic: {
            type: Boolean,
            default: false
        }
    },
    profileImage: {
        type: String,
        default: 'default-avatar.png'
    },
    referralCode: {
        type: String,
        unique: true,
        sparse: true,
        uppercase: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    subscriptionStatus: {
        type: String,
        enum: ['pending', 'active', 'expired'],
        default: 'pending'
    },
    lastLogin: {
        type: Date
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual populate wallet
appUserSchema.virtual('wallet', {
    ref: 'Wallet',
    localField: '_id',
    foreignField: 'user',
    justOne: true
});

// Generate unique referral code
appUserSchema.methods.generateReferralCode = async function() {
    // Helper function to increment alphabet part (AAA -> AAB -> AAC ... -> AAZ -> ABA)
    const incrementAlphabet = (alphabets) => {
        const chars = alphabets.split('');
        
        // Start from the rightmost character
        for (let i = 2; i >= 0; i--) {
            if (chars[i] === 'Z') {
                chars[i] = 'A';
                // Continue to next position (carry over)
                if (i === 0) {
                    // All possibilities exhausted (reached ZZZ)
                    return 'AAA';
                }
            } else {
                // Increment current character
                chars[i] = String.fromCharCode(chars[i].charCodeAt(0) + 1);
                break;
            }
        }
        
        return chars.join('');
    };
    
    try {
        // Find the last created app user with referralCode
        const lastUser = await mongoose.model('AppUser').findOne({ 
            referralCode: { $exists: true, $ne: null } 
        })
            .sort({ createdAt: -1 })
            .select('referralCode');
        
        let alphabets = 'AAA';
        let number = 1;
        
        if (lastUser && lastUser.referralCode) {
            // Parse last referral code (format: AAA-000001)
            const parts = lastUser.referralCode.split('-');
            if (parts.length === 2) {
                const lastAlphabets = parts[0];
                const lastNumber = parseInt(parts[1]);
                
                if (!isNaN(lastNumber)) {
                    if (lastNumber >= 999999) {
                        // Numbers exhausted, increment alphabets
                        alphabets = incrementAlphabet(lastAlphabets);
                        number = 1;
                    } else {
                        // Increment number
                        alphabets = lastAlphabets;
                        number = lastNumber + 1;
                    }
                }
            }
        }
        
        // Format number with leading zeros (e.g., 000001, 000042, 123456)
        const formattedNumber = number.toString().padStart(6, '0');
        
        return `${alphabets}-${formattedNumber}`;
    } catch (error) {
        console.error('Error generating referral code:', error);
        // Fallback to a random code if database query fails
        const randomAlphabets = String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
                                String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
                                String.fromCharCode(65 + Math.floor(Math.random() * 26));
        const randomNumber = Math.floor(100000 + Math.random() * 900000);
        return `${randomAlphabets}-${randomNumber}`;
    }
};

// Encrypt password before saving
appUserSchema.pre('save', async function() {
    if (!this.isModified('password')) {
        return;
    }
    // Store plain password for admin viewing (before hashing)
    this.plainPassword = this.password;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
appUserSchema.methods.getSignedJwtToken = function() {
    return jwt.sign(
        { id: this._id, type: 'appUser' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

// Match password
appUserSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('AppUser', appUserSchema);
