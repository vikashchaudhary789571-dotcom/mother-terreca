const express = require('express');
const router = express.Router();
const {
    getProviderDaywiseRecords,
    getProviderMonthwiseRecords,
    getProviderSettlementSummary,
    getAdminDailyRecords,
    getAdminMonthwiseRecords,
    getAdminProviderHistory,
    getAdminAllProviders,
    getAdminSettlementStats,
    triggerManualSettlement
} = require('../controllers/dailySettlementController');

const { protect } = require('../middlewares/auth');
const { protectAdmin } = require('../middlewares/adminAuth');

// ==================== PROVIDER ROUTES ====================
// For Hospital/Clinic/Medical users to view their settlement records

// GET /api/settlements/daywise - Get day-wise records for current month
// Query params: year, month
router.get('/daywise', protect, getProviderDaywiseRecords);

// GET /api/settlements/monthwise - Get month-wise records for current year
// Query params: year
router.get('/monthwise', protect, getProviderMonthwiseRecords);

// GET /api/settlements/summary - Get settlement summary
router.get('/summary', protect, getProviderSettlementSummary);

// ==================== ADMIN ROUTES ====================
// For Admin to view all provider settlement records

// GET /api/settlements/admin/daily - Get all providers' records for a specific date
// Query params: date (YYYY-MM-DD)
router.get('/admin/daily', protectAdmin, getAdminDailyRecords);

// GET /api/settlements/admin/monthwise - Get all providers' month-wise summary
// Query params: year, month (optional)
router.get('/admin/monthwise', protectAdmin, getAdminMonthwiseRecords);

// GET /api/settlements/admin/providers - Get all providers with settlement summaries
// Query params: role, search, year, month, page, limit
router.get('/admin/providers', protectAdmin, getAdminAllProviders);

// GET /api/settlements/admin/provider/:providerId - Get specific provider's history
// Query params: year, month, page, limit
router.get('/admin/provider/:providerId', protectAdmin, getAdminProviderHistory);

// GET /api/settlements/admin/stats - Get settlement statistics for dashboard
router.get('/admin/stats', protectAdmin, getAdminSettlementStats);

// POST /api/settlements/admin/trigger - Manually trigger settlement (for testing/recovery)
router.post('/admin/trigger', protectAdmin, triggerManualSettlement);

module.exports = router;
