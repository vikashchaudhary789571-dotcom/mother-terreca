const express = require('express');
const router = express.Router();
const { uploadPaymentProof } = require('../middlewares/paymentUpload');
const {
    getMyWallet,
    getTransactions,
    generateReferralCode,
    applyReferral,
    getReferralStats,
    addCoinsToUser,
    deductCoinsFromUser,
    getAllWallets,
    getWalletByUserId,
    getWalletStats,
    getRecentTransactions,
    exchangeCoinsToRupees,
    getCoinExchangeHistory,
    getExchangeStats,
    searchUsersForExchange,
    requestWithdrawal,
    getMyWithdrawals,
    getAllWithdrawals,
    approveWithdrawal,
    rejectWithdrawal,
    requestCoinExchange,
    getMyCoinExchangeRequests,
    getAllCoinExchangeRequests,
    approveCoinExchangeRequest,
    rejectCoinExchangeRequest,
    transferCoins,
    getMyTransfers,
    getSentTransfers,
    getReceivedTransfers,
    // New APIs
    addRupeesToUser,
    deductRupeesFromUser,
    bulkCreditRupees,
    payAtHospital,
    getHospitalPaymentHistory,
    checkBalanceForPayment,
    getWalletAuditTrail,
    exportWalletTransactions,
    getWalletsSummary,
    validateQRPayment,
    qrPayment,
    // Provider Wallet APIs (Hospital/Clinic/Medical)
    getMyProviderWallet,
    requestProviderWithdrawal,
    getMyProviderWithdrawals,
    getAllProviderWithdrawals,
    // ============ NEW PROVIDER EARNING APIs ============
    getProviderEarnings,
    getTodayEarnings,
    getMonthlyEarnings,
    getLifetimeEarnings,
    resetAllDailyEarnings,
    resetAllMonthlyEarnings,
    approveProviderWithdrawal,
    rejectProviderWithdrawal
} = require('../controllers/walletController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protectAdmin } = require('../middlewares/adminAuth'); // For Admin model
const { protect } = require('../middlewares/auth'); // For User model (Hospital/Clinic/Medical)

// ============ WALLET ROUTES (APP USER) ============

// Get user's wallet
router.get('/my-wallet', protectAppUser, getMyWallet);

// Get wallet transactions
router.get('/transactions', protectAppUser, getTransactions);

// ============ REFERRAL ROUTES (APP USER) ============

// Generate referral code
router.post('/generate-referral', protectAppUser, generateReferralCode);

// Apply referral code
router.post('/apply-referral', protectAppUser, applyReferral);

// Get referral stats
router.get('/referral-stats', protectAppUser, getReferralStats);

// ============ WITHDRAWAL ROUTES (APP USER) ============

// Request withdrawal
router.post('/request-withdrawal', protectAppUser, requestWithdrawal);

// Get my withdrawal requests
router.get('/my-withdrawals', protectAppUser, getMyWithdrawals);

// ============ COIN EXCHANGE REQUEST ROUTES (APP USER) ============

// Request coin exchange
router.post('/request-coin-exchange', protectAppUser, requestCoinExchange);

// Get my coin exchange requests
router.get('/my-coin-exchange-requests', protectAppUser, getMyCoinExchangeRequests);

// ============ COIN TRANSFER ROUTES (APP USER) ============

// Transfer coins to another user
router.post('/transfer-coins', protectAppUser, transferCoins);

// Get all transfers (sent + received)
router.get('/my-transfers', protectAppUser, getMyTransfers);

// Get sent transfers only
router.get('/sent-transfers', protectAppUser, getSentTransfers);

// Get received transfers only
router.get('/received-transfers', protectAppUser, getReceivedTransfers);

// ============ QR CODE PAYMENT ROUTES (APP USER) ============

// Validate QR payment request (before payment)
router.post('/validate-qr-payment', protectAppUser, validateQRPayment);

// Make payment via QR code
router.post('/qr-payment', protectAppUser, qrPayment);

// ============ HOSPITAL PAYMENT ROUTES (APP USER) ============

// Pay at hospital using wallet
router.post('/pay-hospital', protectAppUser, payAtHospital);

// Get hospital payment history
router.get('/hospital-payments', protectAppUser, getHospitalPaymentHistory);

// Check balance before payment
router.post('/check-balance', protectAppUser, checkBalanceForPayment);

// ============ PROVIDER EARNING ROUTES ============

// Get provider earnings summary (Today, Monthly, Lifetime)
router.get('/provider-earnings', protect, getProviderEarnings);

// Get specific earning metrics
router.get('/today-earnings', protect, getTodayEarnings);
router.get('/monthly-earnings', protect, getMonthlyEarnings);
router.get('/lifetime-earnings', protect, getLifetimeEarnings);

// Admin routes to reset earnings (for maintenance)
router.post('/reset-daily-earnings', protectAdmin, resetAllDailyEarnings);
router.post('/reset-monthly-earnings', protectAdmin, resetAllMonthlyEarnings);

// ============ PROVIDER WALLET ROUTES (Hospital/Clinic/Medical - User Model) ============

// Get my provider wallet
router.get('/provider/my-wallet', protect, getMyProviderWallet);

// ============ PROVIDER WITHDRAWAL ROUTES - DISABLED ============
// Provider coins are now auto-settled to admin daily at 11:59 PM
// Use /api/settlements routes to view day-wise and month-wise records
// router.post('/provider/request-withdrawal', protect, requestProviderWithdrawal);
// router.get('/provider/my-withdrawals', protect, getMyProviderWithdrawals);

// ============ ADMIN ROUTES (ADMIN ONLY) ============

// Wallet management - specific routes first
router.get('/admin/all', protectAdmin, getAllWallets);
router.get('/admin/stats', protectAdmin, getWalletStats);
router.get('/admin/transactions', protectAdmin, getRecentTransactions);
router.get('/admin/summary', protectAdmin, getWalletsSummary);

// Audit trail routes
router.get('/admin/audit-trail/:userId', protectAdmin, getWalletAuditTrail);
router.get('/admin/export/:userId', protectAdmin, exportWalletTransactions);

// Coin Exchange routes
router.get('/admin/search-users', protectAdmin, searchUsersForExchange);
router.post('/admin/exchange-coins', protectAdmin, exchangeCoinsToRupees);
router.get('/admin/exchange-history', protectAdmin, getCoinExchangeHistory);
router.get('/admin/exchange-stats', protectAdmin, getExchangeStats);

// Withdrawal Management routes
router.get('/admin/withdrawals', protectAdmin, getAllWithdrawals);
router.put('/admin/withdrawal/:walletId/:withdrawalId/approve', protectAdmin, approveWithdrawal);
router.put('/admin/withdrawal/:walletId/:withdrawalId/reject', protectAdmin, rejectWithdrawal);

// Provider Withdrawal Management routes - DISABLED
// Provider coins are now auto-settled to admin daily at 11:59 PM
// Use /api/settlements/admin routes to view all provider settlement records
// router.get('/admin/provider-withdrawals', protectAdmin, getAllProviderWithdrawals);
// router.put('/admin/provider-withdrawal/:walletId/:withdrawalId/approve', protectAdmin, uploadPaymentProof.single('paymentProof'), approveProviderWithdrawal);
// router.put('/admin/provider-withdrawal/:walletId/:withdrawalId/reject', protectAdmin, rejectProviderWithdrawal);

// Coin Exchange Request Management routes
router.get('/admin/coin-exchange-requests', protectAdmin, getAllCoinExchangeRequests);
router.put('/admin/coin-exchange-requests/:walletId/:requestId/approve', protectAdmin, approveCoinExchangeRequest);
router.put('/admin/coin-exchange-requests/:walletId/:requestId/reject', protectAdmin, rejectCoinExchangeRequest);

// Rupee wallet management (Admin)
router.post('/admin/add-rupees', protectAdmin, addRupeesToUser);
router.post('/admin/deduct-rupees', protectAdmin, deductRupeesFromUser);
router.post('/admin/bulk-credit-rupees', protectAdmin, bulkCreditRupees);

// Dynamic route at the end - this must come last!
router.get('/admin/:userId', protectAdmin, getWalletByUserId);

// Add coins to user
router.post('/add-coins', protectAdmin, addCoinsToUser);

// Deduct coins from user
router.post('/deduct-coins', protectAdmin, deductCoinsFromUser);

module.exports = router;
