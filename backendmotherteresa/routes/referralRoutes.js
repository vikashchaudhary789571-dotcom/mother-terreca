const express = require('express');
const router = express.Router();
const {
    getMyReferralCode,
    applyReferralCode,
    getMyReferrals,
    getReferralStats,
    whoReferredMe,
    getAllReferrals,
    getReferralById,
    updateReferral,
    deleteReferral,
    getReferralSystemStats,
    getReferralSettings,
    updateReferralSettings,
    manualCreditCommission,
    manualReverseCommission,
    // New APIs
    generateShareableLink,
    validateReferralCode,
    parseInstallReferrer, // ✅ NEW: Parse Play Store Install Referrer
    performFraudCheck,
    bulkProcessReferrals,
    getReferralAnalytics,
    getReferralDisputes,
    getReferralLeaderboard,
    testFunction,
    // Referral Wallet APIs
    getReferralWalletBalance,
    getReferralWalletTransactions,
    requestWithdrawal,
    getMyWithdrawalRequests,
    approveWithdrawal,
    rejectWithdrawal,
    // Admin Wallet APIs
    getAllReferralWallets,
    getReferralWalletStats,
    getAllWithdrawalRequests,
    getReferralWalletByUserId,
    adminAddReferralCoins,
    adminDeductReferralCoins
} = require('../controllers/referralController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protectAdmin } = require('../middlewares/adminAuth');
const {
    applyReferralValidation,
    updateReferralValidation,
    updateReferralSettingsValidation,
    handleValidationErrors
} = require('../middlewares/referralValidators');

// ============ PUBLIC ROUTES ============

// Get referral settings (Public)
router.get('/settings', getReferralSettings);

// Validate referral code (Public)
router.get('/validate/:code', validateReferralCode);

// ✅ NEW: Parse Play Store Install Referrer (Public - Called by Android app on first launch)
router.post('/parse-referrer', parseInstallReferrer);

// Get referral leaderboard (Public)
router.get('/leaderboard', getReferralLeaderboard);

// ============ APP USER ROUTES ============

// Get my referral code
router.get('/my-code', protectAppUser, getMyReferralCode);

// Generate shareable link (with WhatsApp support)
router.get('/share-link', protectAppUser, generateShareableLink);

// Apply referral code (creates pending referral)
router.post('/apply', protectAppUser, ...applyReferralValidation, handleValidationErrors, applyReferralCode);

// Get my referrals (people I referred)
router.get('/my-referrals', protectAppUser, getMyReferrals);

// Get my referral statistics
router.get('/stats', protectAppUser, getReferralStats);

// Get who referred me
router.get('/who-referred-me', protectAppUser, whoReferredMe);

// ============ ADMIN ROUTES ============

// Update referral settings
router.put('/settings', protectAdmin, ...updateReferralSettingsValidation, handleValidationErrors, updateReferralSettings);

// Get referral system statistics
router.get('/admin/stats', protectAdmin, getReferralSystemStats);

// Get referral analytics
router.get('/admin/analytics', protectAdmin, getReferralAnalytics);

// Get referral disputes
router.get('/admin/disputes', protectAdmin, getReferralDisputes);

// Bulk process referrals
router.post('/admin/bulk-process', protectAdmin, bulkProcessReferrals);

// Get all referrals
router.get('/all', protectAdmin, getAllReferrals);

// Manual credit commission
router.post('/:id/credit', protectAdmin, manualCreditCommission);

// Manual reverse commission
router.post('/:id/reverse', protectAdmin, manualReverseCommission);

// Perform fraud check
router.put('/:id/fraud-check', protectAdmin, performFraudCheck);

// Get, Update, Delete referral by ID
router.get('/:id', protectAdmin, getReferralById);
router.put('/:id', protectAdmin, updateReferral);
router.delete('/:id', protectAdmin, deleteReferral);

// ============ ADMIN REFERRAL WALLET ROUTES ============

// Get all referral wallets
router.get('/admin/wallets', protectAdmin, getAllReferralWallets);

// Get referral wallet statistics
router.get('/admin/wallet-stats', protectAdmin, getReferralWalletStats);

// Get all withdrawal requests
router.get('/admin/withdrawals', protectAdmin, getAllWithdrawalRequests);

// Get referral wallet by user ID
router.get('/admin/wallet/:userId', protectAdmin, getReferralWalletByUserId);

// Admin - Add coins to referral wallet
router.post('/admin/add-coins', protectAdmin, adminAddReferralCoins);

// Admin - Deduct coins from referral wallet
router.post('/admin/deduct-coins', protectAdmin, adminDeductReferralCoins);

// ============ REFERRAL WALLET ROUTES ============

// App User - Get referral wallet balance
router.get('/wallet/balance', protectAppUser, getReferralWalletBalance);

// App User - Get referral wallet transactions
router.get('/wallet/transactions', protectAppUser, getReferralWalletTransactions);

// App User - Request withdrawal
router.post('/wallet/withdraw', protectAppUser, requestWithdrawal);

// App User - Get my withdrawal requests
router.get('/wallet/withdrawals', protectAppUser, getMyWithdrawalRequests);

// Admin - Approve withdrawal
router.put('/wallet/withdrawal/:id/approve', protectAdmin, approveWithdrawal);

// Admin - Reject withdrawal
router.put('/wallet/withdrawal/:id/reject', protectAdmin, rejectWithdrawal);

// Test routes for debugging
router.put('/test/:id', protectAdmin, (req, res) => {
    res.json({
        success: true,
        message: 'Direct inline test route works',
        body: req.body
    });
});

router.put('/test2/:id', protectAdmin, testFunction);

module.exports = router;



// const express = require('express');
// const router = express.Router();
// const {
//     getMyReferralCode,
//     applyReferralCode,
//     getMyReferrals,
//     getReferralStats,
//     whoReferredMe,
//     getAllReferrals,
//     getReferralById,
//     updateReferral,
//     deleteReferral,
//     getReferralSystemStats,
//     getReferralSettings,
//     updateReferralSettings,
//     manualCreditCommission,
//     manualReverseCommission,
//     // New APIs
//     generateShareableLink,
//     validateReferralCode,
//     performFraudCheck,
//     bulkProcessReferrals,
//     getReferralAnalytics,
//     getReferralDisputes,
//     getReferralLeaderboard,
//     testFunction
// } = require('../controllers/referralController');
// const { protectAppUser } = require('../middlewares/appUserAuth');
// const { protectAdmin } = require('../middlewares/adminAuth');
// const {
//     applyReferralValidation,
//     updateReferralValidation,
//     updateReferralSettingsValidation,
//     handleValidationErrors
// } = require('../middlewares/referralValidators');

// // ============ PUBLIC ROUTES ============

// // Get referral settings (Public)
// router.get('/settings', getReferralSettings);

// // Validate referral code (Public)
// router.get('/validate/:code', validateReferralCode);

// // Get referral leaderboard (Public)
// router.get('/leaderboard', getReferralLeaderboard);

// // ============ APP USER ROUTES ============

// // Get my referral code
// router.get('/my-code', protectAppUser, getMyReferralCode);

// // Generate shareable link (with WhatsApp support)
// router.get('/share-link', protectAppUser, generateShareableLink);

// // Apply referral code (creates pending referral)
// router.post('/apply', protectAppUser, ...applyReferralValidation, handleValidationErrors, applyReferralCode);

// // Get my referrals (people I referred)
// router.get('/my-referrals', protectAppUser, getMyReferrals);

// // Get my referral statistics
// router.get('/stats', protectAppUser, getReferralStats);

// // Get who referred me
// router.get('/who-referred-me', protectAppUser, whoReferredMe);

// // ============ ADMIN ROUTES ============

// // Update referral settings
// router.put('/settings', protectAdmin, ...updateReferralSettingsValidation, handleValidationErrors, updateReferralSettings);

// // Get referral system statistics
// router.get('/admin/stats', protectAdmin, getReferralSystemStats);

// // Get referral analytics
// router.get('/admin/analytics', protectAdmin, getReferralAnalytics);

// // Get referral disputes
// router.get('/admin/disputes', protectAdmin, getReferralDisputes);

// // Bulk process referrals
// router.post('/admin/bulk-process', protectAdmin, bulkProcessReferrals);

// // Get all referrals
// router.get('/all', protectAdmin, getAllReferrals);

// // Manual credit commission
// router.post('/:id/credit', protectAdmin, manualCreditCommission);

// // Manual reverse commission
// router.post('/:id/reverse', protectAdmin, manualReverseCommission);

// // Perform fraud check
// router.put('/:id/fraud-check', protectAdmin, performFraudCheck);

// // Get, Update, Delete referral by ID
// router.get('/:id', protectAdmin, getReferralById);
// router.put('/:id', protectAdmin, updateReferral);
// router.delete('/:id', protectAdmin, deleteReferral);

// // Test routes for debugging
// router.put('/test/:id', protectAdmin, (req, res) => {
//     res.json({
//         success: true,
//         message: 'Direct inline test route works',
//         body: req.body
//     });
// });

// router.put('/test2/:id', protectAdmin, testFunction);

// module.exports = router;
