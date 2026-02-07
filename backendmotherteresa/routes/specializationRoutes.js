const express = require('express');
const router = express.Router();
const specializationController = require('../controllers/specializationController');
const { protectAdmin } = require('../middlewares/adminAuth');
const { uploadSpecializationImage } = require('../middlewares/upload');

// Public routes
router.get('/', specializationController.getAllSpecializations);
router.get('/:id', specializationController.getSpecializationById);
router.get('/:id/hospitals', specializationController.getHospitalsBySpecializationId);
router.get('/:id/clinics', specializationController.getClinicsBySpecializationId);
router.get('/:id/doctors', specializationController.getDoctorsBySpecializationId);

// Admin routes
router.post('/', protectAdmin, uploadSpecializationImage.fields([{ name: 'image', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), specializationController.createSpecialization);
router.put('/:id', protectAdmin, uploadSpecializationImage.fields([{ name: 'image', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), specializationController.updateSpecialization);
router.delete('/:id', protectAdmin, specializationController.deleteSpecialization);

module.exports = router;
