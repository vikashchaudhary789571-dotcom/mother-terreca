    const express = require('express');
const router = express.Router();

const { protect } = require('../middlewares/auth');
const { protectAdmin } = require('../middlewares/adminAuth');
const {
    generatePaymentQR,
    getUserWallet,
    getReceivedPayments,
    getPaymentRequests,
    cancelPaymentRequest,
    getWalletTransactions,
    getHospitalTotalPatients,
    getHospitalTodayAppointments,
    getHospitalMonthlyRevenue,
    getHospitalMembershipSales,
    getHospitalVideoViews,
    getHospitalFollowers,
    getHospitalRecentAdmissions,
    getHospitalDepartmentStatus,
    blockUser,
    unblockUser
} = require('../controllers/userController');
// ============ HOSPITAL OVERVIEW SECTION ROUTES ============
router.get('/hospital-total-patients', protect, getHospitalTotalPatients);
router.get('/hospital-today-appointments', protect, getHospitalTodayAppointments);
router.get('/hospital-monthly-revenue', protect, getHospitalMonthlyRevenue);
router.get('/hospital-membership-sales', protect, getHospitalMembershipSales);
router.get('/hospital-video-views', protect, getHospitalVideoViews);
router.get('/hospital-followers', protect, getHospitalFollowers);
router.get('/hospital-recent-admissions', protect, getHospitalRecentAdmissions);
router.get('/hospital-department-status', protect, getHospitalDepartmentStatus);

// All routes require authentication (User: Hospital/Clinic/Medical)

// ============ WALLET ROUTES ============
// Get user's wallet
router.get('/wallet', protect, getUserWallet);

// Get wallet transactions
router.get('/wallet-transactions', protect, getWalletTransactions);

// Get received payments history
router.get('/received-payments', protect, getReceivedPayments);

// ============ QR CODE PAYMENT ROUTES ============
// Generate QR code for receiving coins
router.post('/generate-payment-qr', protect, generatePaymentQR);

// Get all payment requests (QR codes) created by user
router.get('/payment-requests', protect, getPaymentRequests);

// Cancel a payment request
router.put('/cancel-payment-request/:requestId', protect, cancelPaymentRequest);

// ============ USER BLOCK/UNBLOCK ROUTES (Admin Only) ============
router.put('/:id/block', protectAdmin, blockUser);
router.put('/:id/unblock', protectAdmin, unblockUser);

module.exports = router;
