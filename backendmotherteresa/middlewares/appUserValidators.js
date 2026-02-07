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

// App User Signup validation
exports.appUserSignupValidation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    
    body('husbandOrWifeName')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Husband/Wife name cannot exceed 100 characters'),
    
    body('dateOfBirth')
        .optional()
        .isISO8601().withMessage('Please provide a valid date of birth'),
    
    body('email')
        .optional()
        .trim()
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    
    body('password')
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    
    body('phone')
        .trim()
        .notEmpty().withMessage('Phone number is required')
        .matches(/^[0-9]{10}$/).withMessage('Please provide a valid 10-digit phone number'),
    
    body('age')
        .optional()
        .isInt({ min: 1, max: 150 }).withMessage('Age must be between 1 and 150'),
    
    body('gender')
        .optional()
        .isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other'),
    
    body('aadharNumber')
        .optional()
        .matches(/^[0-9]{12}$/).withMessage('Please provide a valid 12-digit Aadhar number'),
    
    body('diseases')
        .optional()
        .isArray().withMessage('Diseases must be an array'),
    
    body('diseases.*')
        .optional()
        .trim()
        .notEmpty().withMessage('Disease name cannot be empty'),
    
    body('bloodGroup')
        .optional()
        .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).withMessage('Invalid blood group'),
    
    body('address.city')
        .optional()
        .trim(),
    
    body('address.district')
        .optional()
        .trim(),
    
    body('address.pincode')
        .optional()
        .trim(),
    
    body('children')
        .optional()
        .isArray().withMessage('Children must be an array')
        .custom((value) => {
            if (value && value.length > 2) {
                throw new Error('Maximum 2 children are allowed');
            }
            return true;
        }),
    
    body('children.*.name')
        .optional()
        .trim()
        .notEmpty().withMessage('Child name is required'),
    
    body('children.*.fatherName')
        .optional()
        .trim(),
    
    body('children.*.dateOfBirth')
        .optional()
        .isISO8601().withMessage('Please provide a valid date of birth for child'),
    
    body('children.*.gender')
        .optional()
        .isIn(['male', 'female']).withMessage('Child gender must be male or female'),
    
    body('children.*.aadharNumber')
        .optional()
        .matches(/^[0-9]{12}$/).withMessage('Please provide a valid 12-digit Aadhar number for child'),
    
    body('children.*.diseases')
        .optional()
        .isArray().withMessage('Child diseases must be an array'),
    
    body('children.*.diseases.*')
        .optional()
        .trim()
        .notEmpty().withMessage('Disease name cannot be empty')
];

// App User Login validation
exports.appUserLoginValidation = [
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
