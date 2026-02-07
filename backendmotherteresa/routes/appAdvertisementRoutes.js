const express = require('express');
const router = express.Router();
const appAdController = require('../controllers/appAdvertisementController');
const { protectAdmin } = require('../middlewares/adminAuth');
const { uploadAdvertisementImage } = require('../middlewares/advertisementUpload');

// Public routes - Get active advertisements
router.get('/active', appAdController.getActiveAppAds);

// Admin routes - CRUD
router.post('/', protectAdmin, uploadAdvertisementImage.single('image'), appAdController.createAppAd);
router.get('/', protectAdmin, appAdController.getAllAppAds);
router.get('/:id', protectAdmin, appAdController.getAppAdById);
router.put('/:id', protectAdmin, uploadAdvertisementImage.single('image'), appAdController.updateAppAd);
router.delete('/:id', protectAdmin, appAdController.deleteAppAd);

module.exports = router;
