const express = require('express');
const router = express.Router();
const hospitalAdController = require('../controllers/hospitalAdvertisementController');
const { protectAdmin } = require('../middlewares/adminAuth');
const { uploadAdvertisementImage } = require('../middlewares/advertisementUpload');

// Public routes - Get active advertisements
router.get('/active', hospitalAdController.getActiveHospitalAds);

// Admin routes - CRUD
router.post('/', protectAdmin, uploadAdvertisementImage.single('image'), hospitalAdController.createHospitalAd);
router.get('/', protectAdmin, hospitalAdController.getAllHospitalAds);
router.get('/:id', protectAdmin, hospitalAdController.getHospitalAdById);
router.put('/:id', protectAdmin, uploadAdvertisementImage.single('image'), hospitalAdController.updateHospitalAd);
router.delete('/:id', protectAdmin, hospitalAdController.deleteHospitalAd);

module.exports = router;
