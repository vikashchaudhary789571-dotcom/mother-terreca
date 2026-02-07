const express = require('express');
const router = express.Router();
const {
    signup,
    login,
    getAllUsers,
    getUserById,
    getMe,
    updateUser,
    updateProfile,
    changePassword,
    deleteUser,
    getUserStats,
    getMyReferralCode,
    toggleUserStatus,
    blockUser,
    unblockUser
} = require('../controllers/appUserController');
const { protectAppUser, protectAdminOrAppUser } = require('../middlewares/appUserAuth');
const { protectAdmin } = require('../middlewares/adminAuth');
const {
    appUserSignupValidation,
    appUserLoginValidation,
    handleValidationErrors
} = require('../middlewares/appUserValidators');
const { uploadProfileImage, handleMulterError } = require('../middlewares/upload');

// ============ PUBLIC ROUTES ============
router.post('/signup', uploadProfileImage.single('profileImage'), handleMulterError, appUserSignupValidation, handleValidationErrors, signup);
router.post('/login', appUserLoginValidation, handleValidationErrors, login);

// ============ PROTECTED ROUTES ============

// Current user routes
router.get('/me', protectAppUser, getMe);
router.get('/my-referral-code', protectAppUser, getMyReferralCode);
router.put('/update-profile', protectAppUser, uploadProfileImage.single('profileImage'), handleMulterError, updateProfile);
router.put('/change-password', protectAppUser, changePassword);

// User management (CRUD)
router.get('/stats', protectAdminOrAppUser, getUserStats);
router.get('/', protectAdminOrAppUser, getAllUsers);

// Get, Update, Delete user by ID
router.route('/:id')
    .get(protectAdminOrAppUser, getUserById)      // GET user by ID
    .put(protectAdminOrAppUser, updateUser)       // UPDATE user by ID
    .delete(protectAdminOrAppUser, deleteUser);   // DELETE user by ID

// ============ ADMIN ONLY ROUTES ============
// Block/Unblock user routes (Admin only)
router.put('/:id/toggle-status', protectAdmin, toggleUserStatus);  // Toggle user status (block/unblock)
router.put('/:id/block', protectAdmin, blockUser);                 // Block user
router.put('/:id/unblock', protectAdmin, unblockUser);             // Unblock user

module.exports = router;
