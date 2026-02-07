const { body, validationResult } = require('express-validator');

// Handle validation errors
exports.handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))
        });
    }
    next();
};

// Signup validation rules
exports.signupValidation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters'),
    
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    
    body('password')
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    
    body('phone')
        .trim()
        .notEmpty().withMessage('Phone number is required')
        .matches(/^[0-9]{10}$/).withMessage('Please provide a valid 10-digit phone number'),
    
    body('role')
        .trim()
        .notEmpty().withMessage('Role is required')
        .isIn(['hospital', 'clinic', 'medical']).withMessage('Role must be hospital, clinic, or medical')
];

// Login validation rules
exports.loginValidation = [
    body('email')
        .notEmpty().withMessage('Email/Phone is required')
        .trim()
        .custom((value) => {
            // Allow either email format OR numeric phone (10 digits)
            const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
            const isPhone = /^[0-9]{10}$/.test(value);
            
            if (!isEmail && !isPhone) {
                throw new Error('Please provide a valid email or 10-digit phone number');
            }
            return true;
        }),
    
    body('password')
        .notEmpty().withMessage('Password is required')
];

// Hospital specific validation
exports.hospitalValidation = [
    body('hospitalDetails.registrationNumber')
        .optional()
        .trim()
        .notEmpty().withMessage('Registration number cannot be empty'),
    
    body('hospitalDetails.totalBeds')
        .optional()
        .isInt({ min: 1 }).withMessage('Total beds must be a positive number')
];

// Clinic specific validation
exports.clinicValidation = [
    body('clinicDetails.doctorName')
        .optional()
        .trim()
        .notEmpty().withMessage('Doctor name cannot be empty'),
    
    body('clinicDetails.specialization')
        .optional()
        .trim()
        .notEmpty().withMessage('Specialization cannot be empty')
];

// Medical store specific validation
exports.medicalValidation = [
    body('medicalDetails.licenseNumber')
        .optional()
        .trim()
        .notEmpty().withMessage('License number cannot be empty'),
    
    body('medicalDetails.gstNumber')
        .optional()
        .trim()
        .notEmpty().withMessage('GST number cannot be empty')
];

// Coin acceptance percentage validation
exports.coinAcceptanceValidation = [
    body('coinAcceptancePercentage')
        .notEmpty().withMessage('Coin acceptance percentage is required')
        .isFloat({ min: 0, max: 100 }).withMessage('Coin acceptance percentage must be between 0 and 100')
];

// Account details validation (Simplified - Only for payment transfer)
exports.accountDetailsValidation = [
    body('accountDetails.accountHolderName')
        .optional()
        .trim()
        .notEmpty().withMessage('Account holder name cannot be empty'),
    
    body('accountDetails.accountNumber')
        .optional()
        .trim()
        .notEmpty().withMessage('Account number cannot be empty')
        .isNumeric().withMessage('Account number should contain only digits'),
    
    body('accountDetails.ifscCode')
        .optional()
        .trim()
        .notEmpty().withMessage('IFSC code cannot be empty')
        .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage('Please provide a valid IFSC code'),
    
    body('accountDetails.upiId')
        .optional()
        .trim()
        .matches(/^[\w.-]+@[\w.-]+$/).withMessage('Please provide a valid UPI ID')
];
