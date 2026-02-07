const express = require('express');
const router = express.Router();
const {
    createAppointment,
    createAppointmentByProvider,
    createAppointmentByHospital,
    getMyAppointments,
    getProviderAppointments,
    getHospitalDoctors,
    getAppointmentById,
    updateAppointmentStatus,
    cancelAppointment,
    rescheduleAppointment,
    deleteAppointment,
    getProviderStats
} = require('../controllers/appointmentController');

const {
    createAppointmentByHospitalValidation,
    getHospitalDoctorsValidation
} = require('../middlewares/appointmentValidators');

const { protect } = require('../middlewares/auth');
const { protectAppUser, protectAdminOrAppUser, protectAll } = require('../middlewares/appUserAuth');
const {
    createAppointmentValidation,
    createAppointmentByProviderValidation,
    updateStatusValidation,
    cancelAppointmentValidation,
    rescheduleAppointmentValidation
} = require('../middlewares/appointmentValidators');
const { handleValidationErrors } = require('../middlewares/validators');

// Patient routes (AppUser)
router.post(
    '/',
    protectAppUser,
    createAppointmentValidation,
    handleValidationErrors,
    createAppointment
);
router.get('/my-appointments', protectAppUser, getMyAppointments);

// Hospital-based appointment routes
router.get('/hospital/:hospitalId/doctors', protectAppUser, getHospitalDoctors);
router.post(
    '/hospital',
    protectAppUser,
    createAppointmentByHospitalValidation,
    handleValidationErrors,
    createAppointmentByHospital
);

// Provider routes (Hospital/Clinic)
router.post(
    '/provider-book',
    protect,
    createAppointmentByProviderValidation,
    handleValidationErrors,
    createAppointmentByProvider
);
router.get('/provider-appointments', protect, getProviderAppointments);
router.get('/provider-stats', protect, getProviderStats);

// Common routes (Both Patient and Provider can access)
router.get('/:id', protectAll, getAppointmentById);

router.put(
    '/:id/status',
    protect,
    updateStatusValidation,
    handleValidationErrors,
    updateAppointmentStatus
);

router.put(
    '/:id/cancel',
    protectAll,
    cancelAppointmentValidation,
    handleValidationErrors,
    cancelAppointment
);

router.put(
    '/:id/reschedule',
    protectAll,
    rescheduleAppointmentValidation,
    handleValidationErrors,
    rescheduleAppointment
);

router.delete('/:id', protectAll, deleteAppointment);

module.exports = router;
