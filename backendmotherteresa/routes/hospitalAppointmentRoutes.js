const express = require('express');
const router = express.Router();
const { protectAppUser } = require('../middlewares/appUserAuth');

// Import validation middleware
const appointmentValidators = require('../middlewares/appointmentValidators');
const validators = require('../middlewares/validators');

const {
    getHospitalAppointmentDetails,
    bookHospitalAppointment,
    getAllSpecializationsWithProviders,
    getDoctorsByHospitalSpecialization
} = require('../controllers/hospitalAppointmentController');

// Public routes
router.get('/specializations', getAllSpecializationsWithProviders);
router.get('/:hospitalId/details', getHospitalAppointmentDetails);
router.get('/:hospitalId/specialization/:specialization/doctors', getDoctorsByHospitalSpecialization);

// Protected routes (AppUser)
router.post('/book', protectAppUser, bookHospitalAppointment);

module.exports = router;