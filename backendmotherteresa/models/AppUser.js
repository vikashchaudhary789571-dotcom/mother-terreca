const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const appUserSchema = new mongoose.Schema({
    uniqueID: {
        type: String,
        unique: true,
        sparse: true,
        trim: true
    },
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
        unique: true,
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
    const Counter = mongoose.model('Counter');
    
    try {
        // Check if counter exists; if not, seed it from existing data
        const existing = await Counter.findById('appuser_referralCode');
        if (!existing) {
            const AppUser = mongoose.model('AppUser');
            // Match both AAA000001 (new) and AAA-000001 (old) formats
            const lastUser = await AppUser.findOne({
                referralCode: { $regex: /^[A-Z]{3}-?\d{6}$/ }
            }).sort({ referralCode: -1 }).select('referralCode');

            let seedSeq = 0;
            let seedAlpha = 'AAA';
            if (lastUser && lastUser.referralCode) {
                const code = lastUser.referralCode.replace('-', '');
                seedAlpha = code.substring(0, 3);
                seedSeq = parseInt(code.substring(3)) || 0;
            }
            await Counter.findOneAndUpdate(
                { _id: 'appuser_referralCode' },
                { $setOnInsert: { alphabets: seedAlpha, seq: seedSeq } },
                { upsert: true }
            );
        }

        // Atomically increment the counter for referral codes
        const counter = await Counter.findOneAndUpdate(
            { _id: 'appuser_referralCode' },
            { $inc: { seq: 1 } },
            { new: true }
        );

        let alphabets = counter.alphabets;
        let number = counter.seq;

        // If number exceeds 999999, increment alphabets and reset
        if (number > 999999) {
            const incrementAlphabet = (alpha) => {
                const chars = alpha.split('');
                for (let i = 2; i >= 0; i--) {
                    if (chars[i] === 'Z') {
                        chars[i] = 'A';
                        if (i === 0) return 'AAA';
                    } else {
                        chars[i] = String.fromCharCode(chars[i].charCodeAt(0) + 1);
                        break;
                    }
                }
                return chars.join('');
            };
            const newAlphabets = incrementAlphabet(alphabets);
            await Counter.findOneAndUpdate(
                { _id: 'appuser_referralCode' },
                { alphabets: newAlphabets, seq: 1 },
                { new: true }
            );
            alphabets = newAlphabets;
            number = 1;
        }

        const formattedNumber = number.toString().padStart(6, '0');
        return `${alphabets}${formattedNumber}`;
    } catch (error) {
        console.error('Error generating referral code:', error);
        const randomAlphabets = String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
                                String.fromCharCode(65 + Math.floor(Math.random() * 26)) +
                                String.fromCharCode(65 + Math.floor(Math.random() * 26));
        const randomNumber = Math.floor(100000 + Math.random() * 900000);
        return `${randomAlphabets}${randomNumber}`;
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
