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

// ============ WALLET CREDIT/DEBIT VALIDATIONS ============

// Add rupees to user validation
exports.addRupeesValidation = [
    body('userId')
        .notEmpty().withMessage('User ID is required')
        .isMongoId().withMessage('Invalid user ID format'),
    
    body('amount')
        .notEmpty().withMessage('Amount is required')
        .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
    
    body('source')
        .optional()
        .isIn(['admin', 'referral', 'bonus', 'refund']).withMessage('Invalid source type')
];

// Deduct rupees from user validation
exports.deductRupeesValidation = [
    body('userId')
        .notEmpty().withMessage('User ID is required')
        .isMongoId().withMessage('Invalid user ID format'),
    
    body('amount')
        .notEmpty().withMessage('Amount is required')
        .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
    
    body('source')
        .optional()
        .isIn(['admin', 'reversal', 'penalty', 'service_used']).withMessage('Invalid source type')
];

// Bulk credit validation
exports.bulkCreditValidation = [
    body('credits')
        .notEmpty().withMessage('Credits array is required')
        .isArray({ min: 1 }).withMessage('Credits must be a non-empty array'),
    
    body('credits.*.userId')
        .notEmpty().withMessage('User ID is required for each credit')
        .isMongoId().withMessage('Invalid user ID format'),
    
    body('credits.*.amount')
        .notEmpty().withMessage('Amount is required for each credit')
        .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    
    body('credits.*.description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters')
];

// ============ HOSPITAL PAYMENT VALIDATIONS ============

// Pay at hospital validation
exports.payAtHospitalValidation = [
    body('amount')
        .notEmpty().withMessage('Amount is required')
        .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    
    body('serviceType')
        .notEmpty().withMessage('Service type is required')
        .isIn(['consultation', 'treatment', 'diagnostic', 'pharmacy', 'other'])
        .withMessage('Invalid service type'),
    
    body('hospitalId')
        .optional()
        .isMongoId().withMessage('Invalid hospital ID format'),
    
    body('hospitalName')
        .optional()
        .trim()
        .isLength({ min: 2, max: 200 }).withMessage('Hospital name must be between 2 and 200 characters'),
    
    body('serviceDescription')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Service description cannot exceed 500 characters'),
    
    body('appointmentId')
        .optional()
        .isMongoId().withMessage('Invalid appointment ID format')
];

// Check balance validation
exports.checkBalanceValidation = [
    body('amount')
        .notEmpty().withMessage('Amount is required')
        .isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0')
];

// ============ WITHDRAWAL VALIDATIONS ============

// Request withdrawal validation
exports.requestWithdrawalValidation = [
    body('amount')
        .notEmpty().withMessage('Amount is required')
        .isFloat({ min: 1 }).withMessage('Minimum withdrawal amount is ₹1'),
    
    body('paymentMethod')
        .notEmpty().withMessage('Payment method is required')
        .isIn(['upi', 'bank_transfer', 'cash']).withMessage('Invalid payment method'),
    
    body('upiId')
        .if(body('paymentMethod').equals('upi'))
        .notEmpty().withMessage('UPI ID is required for UPI withdrawal')
        .matches(/^[\w.-]+@[\w.-]+$/).withMessage('Invalid UPI ID format'),
    
    body('bankDetails.accountNumber')
        .if(body('paymentMethod').equals('bank_transfer'))
        .notEmpty().withMessage('Account number is required for bank transfer')
        .isLength({ min: 9, max: 18 }).withMessage('Invalid account number'),
    
    body('bankDetails.ifscCode')
        .if(body('paymentMethod').equals('bank_transfer'))
        .notEmpty().withMessage('IFSC code is required for bank transfer')
        .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/).withMessage('Invalid IFSC code format'),
    
    body('bankDetails.accountHolderName')
        .if(body('paymentMethod').equals('bank_transfer'))
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Account holder name must be between 2 and 100 characters'),
    
    body('bankDetails.bankName')
        .if(body('paymentMethod').equals('bank_transfer'))
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Bank name must be between 2 and 100 characters')
];

// Approve withdrawal validation
exports.approveWithdrawalValidation = [
    param('walletId')
        .isMongoId().withMessage('Invalid wallet ID format'),
    
    param('withdrawalId')
        .isMongoId().withMessage('Invalid withdrawal ID format'),
    
    body('transactionId')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Transaction ID cannot exceed 100 characters'),
    
    body('remarks')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Remarks cannot exceed 500 characters')
];

// Reject withdrawal validation
exports.rejectWithdrawalValidation = [
    param('walletId')
        .isMongoId().withMessage('Invalid wallet ID format'),
    
    param('withdrawalId')
        .isMongoId().withMessage('Invalid withdrawal ID format'),
    
    body('remarks')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Remarks cannot exceed 500 characters')
];

// ============ COIN EXCHANGE VALIDATIONS ============

// Request coin exchange validation
exports.requestCoinExchangeValidation = [
    body('coinsToExchange')
        .notEmpty().withMessage('Coins to exchange is required')
        .isInt({ min: 1 }).withMessage('Minimum 1 coin required for exchange')
];

// Admin coin exchange validation
exports.adminCoinExchangeValidation = [
    body('userId')
        .notEmpty().withMessage('User ID is required')
        .isMongoId().withMessage('Invalid user ID format'),
    
    body('coinAmount')
        .notEmpty().withMessage('Coin amount is required')
        .isInt({ min: 1 }).withMessage('Coin amount must be at least 1'),
    
    body('userModel')
        .notEmpty().withMessage('User model is required')
        .isIn(['AppUser', 'User']).withMessage('Invalid user model'),
    
    body('paymentMethod')
        .optional()
        .isIn(['cash', 'upi', 'bank_transfer']).withMessage('Invalid payment method'),
    
    body('notes')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters')
];

// ============ COIN TRANSFER VALIDATIONS ============

// Transfer coins validation
exports.transferCoinsValidation = [
    body('receiverEmail')
        .notEmpty().withMessage('Receiver email is required')
        .isEmail().withMessage('Invalid email format'),
    
    body('amount')
        .notEmpty().withMessage('Amount is required')
        .isInt({ min: 1 }).withMessage('Minimum transfer amount is 1 coin'),
    
    body('note')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('Note cannot exceed 200 characters')
];

// ============ AUDIT TRAIL VALIDATIONS ============

// Audit trail query validation
exports.auditTrailValidation = [
    param('userId')
        .isMongoId().withMessage('Invalid user ID format'),
    
    query('startDate')
        .optional()
        .isISO8601().withMessage('Invalid start date format'),
    
    query('endDate')
        .optional()
        .isISO8601().withMessage('Invalid end date format'),
    
    query('type')
        .optional()
        .isIn(['credit', 'debit']).withMessage('Invalid transaction type'),
    
    query('source')
        .optional()
        .isIn(['subscription', 'referral', 'purchase', 'bonus', 'admin', 'service_used', 'coin_exchange', 'withdrawal'])
        .withMessage('Invalid source type'),
    
    query('currency')
        .optional()
        .isIn(['coins', 'rupees']).withMessage('Invalid currency type'),
    
    query('page')
        .optional()
        .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
];

// Export transactions validation
exports.exportTransactionsValidation = [
    param('userId')
        .isMongoId().withMessage('Invalid user ID format'),
    
    query('startDate')
        .optional()
        .isISO8601().withMessage('Invalid start date format'),
    
    query('endDate')
        .optional()
        .isISO8601().withMessage('Invalid end date format'),
    
    query('format')
        .optional()
        .isIn(['json', 'csv']).withMessage('Invalid format. Use json or csv')
];
