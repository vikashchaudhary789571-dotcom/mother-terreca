const express = require('express');
const router = express.Router();
const {
  generateCard,
  getMyCard,
  updatePin,
  toggleCardStatus,
  transferCoins,
  getAllCards,
  getCardById,
  updateCardImages,
  updateAllCardImages,
  deleteCardImage,
  adminToggleCardStatus
} = require('../controllers/paymentCardController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protect } = require('../middlewares/auth');
const { protectAdmin } = require('../middlewares/adminAuth');
const { uploadCardImages } = require('../middlewares/cardImageUpload');

// App User Routes
router.post('/generate', protectAppUser, generateCard);
router.get('/my-card', protectAppUser, getMyCard);
router.put('/update-pin', protectAppUser, updatePin);
router.put('/toggle-status', protectAppUser, toggleCardStatus);

// Provider Routes (Hospital/Clinic/Medical)
router.post('/transfer', protect, transferCoins);

// Admin Routes
router.get('/admin/all', protectAdmin, getAllCards);
router.get('/admin/:id', protectAdmin, getCardById);
router.put('/admin/all/images', protectAdmin, uploadCardImages.fields([
  { name: 'frontImage', maxCount: 1 },
  { name: 'backImage', maxCount: 1 }
]), updateAllCardImages);
router.put('/admin/:id/images', protectAdmin, uploadCardImages.fields([
  { name: 'frontImage', maxCount: 1 },
  { name: 'backImage', maxCount: 1 }
]), updateCardImages);
router.delete('/admin/:id/images/:imageType', protectAdmin, deleteCardImage);
router.put('/admin/:id/toggle-status', protectAdmin, adminToggleCardStatus);

module.exports = router;
