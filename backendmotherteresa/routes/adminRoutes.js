const express = require('express');
const router = express.Router();
const {
    signup,
    login,
    logout,
    getAllAdmins,
    getAdminById,
    getMe,
    updateAdmin,
    updateProfile,
    changePassword,
    deleteAdmin,
    getAdminStats,
    getDashboardStats,
    getAllDoctors,
    getAllPharmacists
} = require('../controllers/adminController');
const {
    getAllAppointmentsAdmin,
    getAppointmentStatsAdmin,
    getAppointmentByIdAdmin,
    updateAppointmentAdmin,
    deleteAppointmentAdmin
} = require('../controllers/appointmentController');
const {
    getAllSocialMedia,
    getSocialMediaById,
    createSocialMedia,
    updateSocialMedia,
    deleteSocialMedia
} = require('../controllers/socialMediaController');
const { getUsersByRole } = require('../controllers/authController');
const { protectAdmin } = require('../middlewares/adminAuth');
const {
    adminSignupValidation,
    adminLoginValidation,
    changePasswordValidation,
    handleValidationErrors
} = require('../middlewares/adminValidators');

// ============ PUBLIC ROUTES ============

// First admin signup (no token required) & Login
router.post('/signup', adminSignupValidation, handleValidationErrors, signup);
router.post('/login', adminLoginValidation, handleValidationErrors, login);
router.post('/logout', protectAdmin, logout);

// ============ PROTECTED ROUTES ============

// Current admin routes
router.get('/me', protectAdmin, getMe);
router.put('/update-profile', protectAdmin, updateProfile);
router.put('/change-password', protectAdmin, changePasswordValidation, handleValidationErrors, changePassword);

// Admin statistics
router.get('/stats', protectAdmin, getAdminStats);
router.get('/dashboard-stats', protectAdmin, getDashboardStats);

// ============ ADMIN MANAGEMENT ROUTES ============

// Get all admins (All admins can view)
router.get('/', protectAdmin, getAllAdmins);

// Get users by role (hospitals, clinics, medical stores)
router.get('/users/:role', protectAdmin, getUsersByRole);

// Get all doctors from all providers
router.get('/doctors', protectAdmin, getAllDoctors);

// Get all pharmacists from medical stores
router.get('/pharmacists', protectAdmin, getAllPharmacists);

// ============ APPOINTMENT MANAGEMENT ROUTES ============

// Appointment statistics and all appointments
router.get('/appointments/stats', protectAdmin, getAppointmentStatsAdmin);
router.get('/appointments', protectAdmin, getAllAppointmentsAdmin);

// Individual appointment management
router.route('/appointments/:id')
    .get(protectAdmin, getAppointmentByIdAdmin)
    .put(protectAdmin, updateAppointmentAdmin)
    .delete(protectAdmin, deleteAppointmentAdmin);

// ============ SOCIAL MEDIA MANAGEMENT ROUTES ============

// Get all and create social media links
router.route('/social-media')
    .get(protectAdmin, getAllSocialMedia)
    .post(protectAdmin, createSocialMedia);

// Get, Update, Delete social media by ID
router.route('/social-media/:id')
    .get(protectAdmin, getSocialMediaById)
    .put(protectAdmin, updateSocialMedia)
    .delete(protectAdmin, deleteSocialMedia);

// ============ ADMIN MANAGEMENT ROUTES ============

// Get, Update, Delete admin by ID
router.route('/:id')
    .get(protectAdmin, getAdminById)
    .put(protectAdmin, updateAdmin)
    .delete(protectAdmin, deleteAdmin);

module.exports = router;
