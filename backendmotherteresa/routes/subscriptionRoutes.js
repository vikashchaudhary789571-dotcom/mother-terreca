const express = require('express');
const router = express.Router();
const {
    createPlan,
    getAllPlans,
    getPlansForHospital,
    getPlanById,
    updatePlan,
    deletePlan,
    subscribeToPlan,
    getMySubscription,
    getMySubscriptionHistory,
    cancelSubscription,
    getAllSubscriptions,
    creditMonthlyCoins,
    addPartnerHospital,
    removePartnerHospital,
    getPartnerHospitals,
    getMembershipCard,
    configurePlanDiscounts,
    getMembershipApplicability,
    verifyMembership,
    initiatePayment,
    verifyPayment,
    getSubscriptionStats,
    // Subscription Wallet APIs
    getSubscriptionWalletBalance,
    getSubscriptionWalletTransactions,
    useSubscriptionWallet,
    // Admin Wallet APIs
    getAllSubscriptionWallets,
    getSubscriptionWalletStats,
    getSubscriptionWalletByUserId,
    // Referral Wallet Payment APIs
    requestReferralWalletPayment,
    getMyPaymentRequests,
    getMySentRequests,
    approvePaymentRequest,
    rejectPaymentRequest,
    cancelPaymentRequest,
    // Manual Payment APIs (QR/UPI)
    setPaymentSettings,
    getPaymentSettings,
    submitPaymentProof,
    getMyPaymentProofs,
    getAllPaymentProofs,
    approvePaymentProof,
    rejectPaymentProof,
    // File Upload APIs
    uploadQRCodeImage,
    uploadPaymentScreenshot,
    // Admin Coin Management APIs
    adminAddCoins,
    adminDeductCoins,
    getAdminCoinHistory,
    getMyCoinHistory
} = require('../controllers/subscriptionController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protectAdmin } = require('../middlewares/adminAuth');
const { uploadQRCode, uploadScreenshot } = require('../middlewares/paymentUpload');

// ============ SUBSCRIPTION PLAN ROUTES ============

// Public - Get all plans
router.get('/plans', getAllPlans);

// Public - Get plans for hospital dashboard with partner status
router.get('/plans/hospital/:hospitalId', getPlansForHospital);

router.get('/plans/:id', getPlanById);

// Public - Get plan applicability rules
router.get('/plans/:id/applicability', getMembershipApplicability);

// Public - Get partner hospitals for a plan
router.get('/plans/:id/partner-hospitals', getPartnerHospitals);

// Admin only - Manage plans
router.post('/plans', protectAdmin, createPlan);
router.put('/plans/:id', protectAdmin, updatePlan);
router.delete('/plans/:id', protectAdmin, deletePlan);

// Admin only - Configure discounts
router.put('/plans/:id/discounts', protectAdmin, configurePlanDiscounts);

// Partner Hospitals Management (Admin only)
router.post('/plans/:planId/partner-hospitals', protectAdmin, addPartnerHospital);
router.delete('/plans/:planId/partner-hospitals/:hospitalId', protectAdmin, removePartnerHospital);

// ============ ADMIN ROUTES ============

// Get all subscriptions
router.get('/all', protectAdmin, getAllSubscriptions);

// Get subscription statistics
router.get('/admin/stats', protectAdmin, getSubscriptionStats);

// Credit monthly coins (Cron job or manual)
router.post('/credit-monthly-coins', protectAdmin, creditMonthlyCoins);

// ============ ADMIN SUBSCRIPTION WALLET ROUTES ============

// Get all subscription wallets
router.get('/admin/wallets', protectAdmin, getAllSubscriptionWallets);

// Get subscription wallet statistics
router.get('/admin/wallet-stats', protectAdmin, getSubscriptionWalletStats);

// Get subscription wallet by user ID
router.get('/admin/wallet/:userId', protectAdmin, getSubscriptionWalletByUserId);

// Admin - Add coins to user's subscription wallet
router.post('/admin/add-coins', protectAdmin, adminAddCoins);

// Admin - Deduct coins from user's subscription wallet
router.post('/admin/deduct-coins', protectAdmin, adminDeductCoins);

// Admin - Get coin addition/deduction history
router.get('/admin/coin-history', protectAdmin, getAdminCoinHistory);

// ============ USER SUBSCRIPTION ROUTES (APP USER) ============

// Initiate payment
router.post('/initiate-payment', protectAppUser, initiatePayment);

// Verify payment
router.post('/verify-payment', protectAppUser, verifyPayment);

// Subscribe to a plan
router.post('/subscribe', protectAppUser, subscribeToPlan);

// Get user's current subscription
router.get('/my-subscription', protectAppUser, getMySubscription);

// Get membership card with QR code
router.get('/membership-card', protectAppUser, getMembershipCard);

// Get user's subscription history
router.get('/my-history', protectAppUser, getMySubscriptionHistory);

// Cancel subscription
router.put('/cancel/:id', protectAppUser, cancelSubscription);

// ============ SUBSCRIPTION WALLET ROUTES ============

// App User - Get subscription wallet balance
router.get('/wallet/balance', protectAppUser, getSubscriptionWalletBalance);

// App User - Get subscription wallet transactions
router.get('/wallet/transactions', protectAppUser, getSubscriptionWalletTransactions);

// App User - Get my subscription coin history
router.get('/my-coin-history', protectAppUser, getMyCoinHistory);

// App User - Use subscription wallet for service
router.post('/wallet/use', protectAppUser, useSubscriptionWallet);

// ============ REFERRAL WALLET PAYMENT ROUTES ============

// App User - Request subscription payment from another user's referral wallet
router.post('/request-referral-payment', protectAppUser, requestReferralWalletPayment);

// App User - Get payment requests I need to approve/reject (as payer)
router.get('/my-payment-requests', protectAppUser, getMyPaymentRequests);

// App User - Get my sent payment requests (as requester)
router.get('/my-sent-requests', protectAppUser, getMySentRequests);

// App User - Approve payment request
router.post('/approve-payment/:requestId', protectAppUser, approvePaymentRequest);

// App User - Reject payment request
router.post('/reject-payment/:requestId', protectAppUser, rejectPaymentRequest);

// App User - Cancel my sent payment request
router.delete('/cancel-request/:requestId', protectAppUser, cancelPaymentRequest);

// ============ MANUAL PAYMENT (QR/UPI) ROUTES ============

// Public - Get payment settings (QR code, UPI ID)
router.get('/payment-settings', getPaymentSettings);

// Admin - Set/Update payment settings
router.post('/admin/payment-settings', protectAdmin, setPaymentSettings);

// App User - Submit payment proof (transaction ID + screenshot)
router.post('/submit-payment-proof', protectAppUser, submitPaymentProof);

// App User - Get my payment proofs
router.get('/my-payment-proofs', protectAppUser, getMyPaymentProofs);

// Admin - Get all payment proofs
router.get('/admin/payment-proofs', protectAdmin, getAllPaymentProofs);

// Admin - Approve payment proof
router.post('/admin/approve-payment/:proofId', protectAdmin, approvePaymentProof);

// Admin - Reject payment proof
router.post('/admin/reject-payment/:proofId', protectAdmin, rejectPaymentProof);

// ============ FILE UPLOAD ROUTES ============

// Admin - Upload QR Code
router.post('/upload-qr-code', protectAdmin, uploadQRCode.single('qrCode'), uploadQRCodeImage);

// App User - Upload Payment Screenshot
router.post('/upload-screenshot', protectAppUser, uploadScreenshot.single('screenshot'), uploadPaymentScreenshot);

// ============ PUBLIC/HOSPITAL ROUTES ============

// Verify membership (for hospital partners)
router.post('/verify-membership', verifyMembership);

module.exports = router;


// const express = require('express');
// const router = express.Router();
// const {
//     createPlan,
//     getAllPlans,
//     getPlanById,
//     updatePlan,
//     deletePlan,
//     subscribeToPlan,
//     getMySubscription,
//     getMySubscriptionHistory,
//     cancelSubscription,
//     getAllSubscriptions,
//     creditMonthlyCoins,
//     addPartnerHospital,
//     removePartnerHospital,
//     getPartnerHospitals,
//     getMembershipCard,
//     configurePlanDiscounts,
//     getMembershipApplicability,
//     verifyMembership,
//     initiatePayment,
//     verifyPayment,
//     getSubscriptionStats
// } = require('../controllers/subscriptionController');
// const { protectAppUser } = require('../middlewares/appUserAuth');
// const { protectAdmin } = require('../middlewares/adminAuth'); // For Admin model

// // ============ SUBSCRIPTION PLAN ROUTES ============

// // Public - Get all plans
// router.get('/plans', getAllPlans);
// router.get('/plans/:id', getPlanById);

// // Public - Get plan applicability rules
// router.get('/plans/:id/applicability', getMembershipApplicability);

// // Public - Get partner hospitals for a plan
// router.get('/plans/:id/partner-hospitals', getPartnerHospitals);

// // Admin only - Manage plans
// router.post('/plans', protectAdmin, createPlan);
// router.put('/plans/:id', protectAdmin, updatePlan);
// router.delete('/plans/:id', protectAdmin, deletePlan);

// // Admin only - Configure discounts
// router.put('/plans/:id/discounts', protectAdmin, configurePlanDiscounts);

// // Partner Hospitals Management (Admin only)
// router.post('/plans/:planId/partner-hospitals', protectAdmin, addPartnerHospital);
// router.delete('/plans/:planId/partner-hospitals/:hospitalId', protectAdmin, removePartnerHospital);

// // ============ ADMIN ROUTES ============

// // Get all subscriptions
// router.get('/all', protectAdmin, getAllSubscriptions);

// // Get subscription statistics
// router.get('/admin/stats', protectAdmin, getSubscriptionStats);

// // Credit monthly coins (Cron job or manual)
// router.post('/credit-monthly-coins', protectAdmin, creditMonthlyCoins);

// // ============ USER SUBSCRIPTION ROUTES (APP USER) ============

// // Initiate payment
// router.post('/initiate-payment', protectAppUser, initiatePayment);

// // Verify payment
// router.post('/verify-payment', protectAppUser, verifyPayment);

// // Subscribe to a plan
// router.post('/subscribe', protectAppUser, subscribeToPlan);

// // Get user's current subscription
// router.get('/my-subscription', protectAppUser, getMySubscription);

// // Get membership card with QR code
// router.get('/membership-card', protectAppUser, getMembershipCard);

// // Get user's subscription history
// router.get('/my-history', protectAppUser, getMySubscriptionHistory);

// // Cancel subscription
// router.put('/cancel/:id', protectAppUser, cancelSubscription);

// // ============ PUBLIC/HOSPITAL ROUTES ============

// // Verify membership (for hospital partners)
// router.post('/verify-membership', verifyMembership);

// module.exports = router;
