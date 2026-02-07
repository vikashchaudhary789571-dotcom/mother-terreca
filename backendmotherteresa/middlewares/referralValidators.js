const { body, param, query, validationResult } = require('express-validator');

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

// Apply referral code validation
exports.applyReferralValidation = [
    body('referralCode')
        .trim()
        .notEmpty().withMessage('Referral code is required')
        .isLength({ min: 6, max: 15 }).withMessage('Referral code must be between 6 and 15 characters')
];

// Update referral validation (Admin)
exports.updateReferralValidation = [
    body('status')
        .optional()
        .isIn(['pending', 'confirmed', 'credited', 'reversed', 'expired'])
        .withMessage('Invalid status'),
    
    body('fraudCheckNotes')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Fraud check notes cannot exceed 500 characters')
];

// Update referral settings validation (Admin)
exports.updateReferralSettingsValidation = [
    body('commissionPercentage')
        .optional()
        .isInt({ min: 0, max: 100 }).withMessage('Commission percentage must be between 0 and 100'),
    
    body('minSubscriptionPrice')
        .optional()
        .isInt({ min: 0 }).withMessage('Minimum subscription price must be 0 or greater'),
    
    body('isActive')
        .optional()
        .isBoolean().withMessage('isActive must be a boolean value'),
    
    body('expiryDays')
        .optional()
        .isInt({ min: 1, max: 365 }).withMessage('Expiry days must be between 1 and 365'),
    
    body('refundReversalDays')
        .optional()
        .isInt({ min: 1, max: 90 }).withMessage('Refund reversal days must be between 1 and 90'),
    
    body('autoCredit')
        .optional()
        .isBoolean().withMessage('autoCredit must be a boolean value'),
    
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters')
];

// Fraud check validation
exports.fraudCheckValidation = [
    body('passed')
        .optional()
        .isBoolean().withMessage('passed must be a boolean value'),
    
    body('notes')
        .optional()
        .trim()
        .isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters')
];

// Bulk process validation
exports.bulkProcessValidation = [
    body('action')
        .notEmpty().withMessage('Action is required')
        .isIn(['credit', 'reverse', 'expire']).withMessage('Invalid action. Use: credit, reverse, or expire'),
    
    body('referralIds')
        .notEmpty().withMessage('Referral IDs are required')
        .isArray({ min: 1 }).withMessage('referralIds must be a non-empty array'),
    
    body('referralIds.*')
        .isMongoId().withMessage('Invalid referral ID format'),
    
    body('reason')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Reason cannot exceed 500 characters')
];

// Analytics query validation
exports.analyticsQueryValidation = [
    query('startDate')
        .optional()
        .isISO8601().withMessage('Invalid start date format'),
    
    query('endDate')
        .optional()
        .isISO8601().withMessage('Invalid end date format'),
    
    query('groupBy')
        .optional()
        .isIn(['hour', 'day', 'week', 'month']).withMessage('Invalid groupBy value')
];

// Leaderboard query validation
exports.leaderboardQueryValidation = [
    query('period')
        .optional()
        .isIn(['today', 'week', 'month', 'all']).withMessage('Invalid period value'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
];
