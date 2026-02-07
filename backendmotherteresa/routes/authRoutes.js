const express = require('express');
const router = express.Router();
const { 
    signup, 
    login, 
    getMe, 
    updateProfile, 
    changePassword,
    getUsersByRole,
    getHospitalById,
    getCoinAcceptanceSettings,
    updateCoinAcceptanceSettings,
    updateImages,
    addToGallery,
    removeFromGallery,
    updateBusinessHours,
    updateGeoLocation,
    addDoctor,
    updateDoctor,
    removeDoctor,
    getDoctors,
    updateContactNumbers,
    getHospitalsBySpecialization,
    getClinicsBySpecialization,
    getHealthcareBySpecialization,
    getAllDoctors,
    getDoctorsByProviderId,
    getDoctorsBySpecialization,
    addDoctorPhoto,
    removeDoctorPhoto,
    getDoctorPhotos,
    forgotPassword,
    verifyOtp,
    resetPassword,
    // Service Discounts
    getServiceDiscounts,
    addServiceDiscount,
    addBulkServiceDiscounts,
    updateServiceDiscount,
    removeServiceDiscount,
    replaceServiceDiscounts
} = require('../controllers/authController');

// Import new password reset controllers
const { 
    forgotPasswordAppUser,
    verifyCodeAppUser,
    resetPasswordAppUser,
    forgotPasswordProvider,
    verifyCodeProvider,
    resetPasswordProvider
} = require('../controllers/passwordResetController');
const { protect, authorize } = require('../middlewares/auth');
const { 
    signupValidation, 
    loginValidation, 
    handleValidationErrors,
    coinAcceptanceValidation
} = require('../middlewares/validators');
const { uploadUserSignup, uploadDoctor, uploadPharmacist, handleMulterError } = require('../middlewares/upload');

// Public routes
router.post('/signup', uploadUserSignup.any(), signup);
router.post('/login', loginValidation, handleValidationErrors, login);

// Get users by role - PUBLIC (no authentication required for app users)
router.get('/public/users/:role', getUsersByRole);

// Get hospital/clinic/medical by ID - PUBLIC
router.get('/public/hospital/:id', getHospitalById);

// Get hospitals/clinics by specialization - PUBLIC
router.get('/public/hospitals/specialization/:specialization', getHospitalsBySpecialization);
router.get('/public/clinics/specialization/:specialization', getClinicsBySpecialization);
router.get('/public/healthcare/specialization/:specialization', getHealthcareBySpecialization);

// Get all doctors - PUBLIC
router.get('/public/all-doctors', getAllDoctors);
router.get('/public/doctors/:id', getDoctorsByProviderId);
router.get('/public/doctors/specialization/:specialization', getDoctorsBySpecialization);

// Protected routes (require authentication)
router.get('/me', protect, getMe);
// Update profile - conditionally use multer for multipart/form-data requests
router.put('/update-profile', protect, (req, res, next) => {
  // Only use multer if it's a multipart request (has files)
  if (req.is('multipart/form-data')) {
    uploadPharmacist.any()(req, res, (err) => {
      if (err) {
        return handleMulterError(err, req, res, next);
      }
      next();
    });
  } else {
    // Skip multer for JSON requests
    next();
  }
}, updateProfile);
router.put('/change-password', protect, changePassword);

// ============ PROFILE MANAGEMENT ROUTES ============

// Images Management
router.put('/update-images', protect, updateImages);
router.post('/gallery', protect, require('../middlewares/upload').uploadGallery.single('url'), addToGallery);
router.delete('/gallery/:imageId', protect, removeFromGallery);

// Business Hours
router.put('/business-hours', protect, updateBusinessHours);

// Geo-location
router.put('/geo-location', protect, updateGeoLocation);

// Contact Numbers
router.put('/contact-numbers', protect, updateContactNumbers);

// Doctors Management (Hospital/Clinic only)
router.get('/doctors', protect, getDoctors);
router.post('/doctors', protect, uploadDoctor.any(), handleMulterError, addDoctor);
router.put('/doctors/:doctorId', protect, uploadDoctor.any(), handleMulterError, updateDoctor);
router.delete('/doctors/:doctorId', protect, removeDoctor);

// Doctor Photos Management (Hospital/Clinic only)
router.post('/doctors/:doctorId/photos', protect, require('../middlewares/upload').uploadGallery.single('photo'), addDoctorPhoto);
router.delete('/doctors/:doctorId/photos/:photoId', protect, removeDoctorPhoto);
router.get('/doctors/:doctorId/photos', protect, getDoctorPhotos);

// ============ SERVICE DISCOUNTS MANAGEMENT ============
// Get all service discounts for the logged-in user
router.get('/service-discounts', protect, getServiceDiscounts);
// Add single service discount
router.post('/service-discounts', protect, addServiceDiscount);
// Add multiple service discounts at once
router.post('/service-discounts/bulk', protect, addBulkServiceDiscounts);
// Replace all service discounts (overwrite)
router.put('/service-discounts', protect, replaceServiceDiscounts);
// Update single service discount
router.put('/service-discounts/:discountId', protect, updateServiceDiscount);
// Remove single service discount
router.delete('/service-discounts/:discountId', protect, removeServiceDiscount);

// ============ COIN ACCEPTANCE ============
router.get('/coin-acceptance', protect, getCoinAcceptanceSettings);
router.put('/coin-acceptance', protect, coinAcceptanceValidation, handleValidationErrors, updateCoinAcceptanceSettings);

// Get users by role (can add admin authorization)
router.get('/users/:role', protect, getUsersByRole);

// Forgot password, verify OTP, reset password
router.post('/forgot-password', require('../middlewares/validators').handleValidationErrors, require('../controllers/authController').forgotPassword);
router.post('/verify-otp', require('../middlewares/validators').handleValidationErrors, require('../controllers/authController').verifyOtp);
router.post('/reset-password', require('../middlewares/validators').handleValidationErrors, require('../controllers/authController').resetPassword);

// ============ NEW PASSWORD RESET ROUTES ============
// App User Password Reset
router.post('/forgot-password/app-user', forgotPasswordAppUser);
router.post('/verify-code/app-user', verifyCodeAppUser);
router.post('/reset-password/app-user', resetPasswordAppUser);

// Provider (Hospital/Clinic/Medical) Password Reset
router.post('/forgot-password/provider', forgotPasswordProvider);
router.post('/verify-code/provider', verifyCodeProvider);
router.post('/reset-password/provider', resetPasswordProvider);

module.exports = router;



// const express = require('express');
// const router = express.Router();
// const { 
//     signup, 
//     login, 
//     getMe, 
//     updateProfile, 
//     changePassword,
//     getUsersByRole,
//     getHospitalById,
//     getCoinAcceptanceSettings,
//     updateCoinAcceptanceSettings,
//     updateImages,
//     addToGallery,
//     removeFromGallery,
//     updateBusinessHours,
//     updateGeoLocation,
//     addDoctor,
//     updateDoctor,
//     removeDoctor,
//     getDoctors,
//     updateContactNumbers,
//     getHospitalsBySpecialization,
//     getClinicsBySpecialization,
//     getHealthcareBySpecialization,
//     getAllDoctors,
//     getDoctorsByProviderId,
//     getDoctorsBySpecialization,
//     forgotPassword,
//     verifyOtp,
//     resetPassword
// } = require('../controllers/authController');
// const { protect, authorize } = require('../middlewares/auth');
// const { 
//     signupValidation, 
//     loginValidation, 
//     handleValidationErrors,
//     coinAcceptanceValidation
// } = require('../middlewares/validators');

// // Public routes
// router.post('/signup', signupValidation, handleValidationErrors, signup);
// router.post('/login', loginValidation, handleValidationErrors, login);

// // Get users by role - PUBLIC (no authentication required for app users)
// router.get('/public/users/:role', getUsersByRole);

// // Get hospital/clinic/medical by ID - PUBLIC
// router.get('/public/hospital/:id', getHospitalById);

// // Get hospitals/clinics by specialization - PUBLIC
// router.get('/public/hospitals/specialization/:specialization', getHospitalsBySpecialization);
// router.get('/public/clinics/specialization/:specialization', getClinicsBySpecialization);
// router.get('/public/healthcare/specialization/:specialization', getHealthcareBySpecialization);

// // Get all doctors - PUBLIC
// router.get('/public/all-doctors', getAllDoctors);
// router.get('/public/doctors/:id', getDoctorsByProviderId);
// router.get('/public/doctors/specialization/:specialization', getDoctorsBySpecialization);

// // Protected routes (require authentication)
// router.get('/me', protect, getMe);
// router.put('/update-profile', protect, updateProfile);
// router.put('/change-password', protect, changePassword);

// // ============ PROFILE MANAGEMENT ROUTES ============

// // Images Management
// router.put('/update-images', protect, updateImages);
// router.post('/gallery', protect, addToGallery);
// router.delete('/gallery/:imageId', protect, removeFromGallery);

// // Business Hours
// router.put('/business-hours', protect, updateBusinessHours);

// // Geo-location
// router.put('/geo-location', protect, updateGeoLocation);

// // Contact Numbers
// router.put('/contact-numbers', protect, updateContactNumbers);

// // Doctors Management (Hospital/Clinic only)
// router.get('/doctors', protect, getDoctors);
// router.post('/doctors', protect, addDoctor);
// router.put('/doctors/:doctorId', protect, updateDoctor);
// router.delete('/doctors/:doctorId', protect, removeDoctor);

// // ============ COIN ACCEPTANCE ============
// router.get('/coin-acceptance', protect, getCoinAcceptanceSettings);
// router.put('/coin-acceptance', protect, coinAcceptanceValidation, handleValidationErrors, updateCoinAcceptanceSettings);

// // Get users by role (can add admin authorization)
// router.get('/users/:role', protect, getUsersByRole);

// // Forgot password, verify OTP, reset password
// router.post('/forgot-password', require('../middlewares/validators').handleValidationErrors, require('../controllers/authController').forgotPassword);
// router.post('/verify-otp', require('../middlewares/validators').handleValidationErrors, require('../controllers/authController').verifyOtp);
// router.post('/reset-password', require('../middlewares/validators').handleValidationErrors, require('../controllers/authController').resetPassword);

// module.exports = router;
