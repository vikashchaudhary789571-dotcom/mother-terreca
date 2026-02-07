const express = require('express');
const router = express.Router();
const { protectAdmin } = require('../middlewares/adminAuth');

const {
    getWalletOverview,
    getWalletBalances,
    getTransactions,
    getDailySummaries,
    getMonthlySummaries,
    getDaySummary,
    convertCoinsToRupees,
    getProviderReport,
    getDashboardStats,
    getComparisonReport,
    exportWalletData
} = require('../controllers/adminWalletController');

// ==================== ADMIN WALLET ROUTES ====================
// All routes require admin authentication

// Wallet Overview & Balances
router.get('/overview', protectAdmin, getWalletOverview);
router.get('/balances', protectAdmin, getWalletBalances);

// Dashboard Stats
router.get('/dashboard-stats', protectAdmin, getDashboardStats);

// Transactions
router.get('/transactions', protectAdmin, getTransactions);

// Daily & Monthly Summaries
router.get('/daily-summaries', protectAdmin, getDailySummaries);
router.get('/monthly-summaries', protectAdmin, getMonthlySummaries);
router.get('/day-summary', protectAdmin, getDaySummary);

// Convert Coins to Rupees
router.post('/convert-coins', protectAdmin, convertCoinsToRupees);

// Reports
router.get('/provider-report', protectAdmin, getProviderReport);
router.get('/comparison-report', protectAdmin, getComparisonReport);

// Export Data
router.get('/export', protectAdmin, exportWalletData);

module.exports = router;
