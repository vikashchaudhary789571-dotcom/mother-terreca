const express = require('express');
const router = express.Router();
const {
  generateCard,
  getMyCard,
  updatePin,
  toggleCardStatus,
  transferCoins
} = require('../controllers/paymentCardController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protect } = require('../middlewares/auth');

// App User Routes
router.post('/generate', protectAppUser, generateCard);
router.get('/my-card', protectAppUser, getMyCard);
router.put('/update-pin', protectAppUser, updatePin);
router.put('/toggle-status', protectAppUser, toggleCardStatus);

// Provider Routes (Hospital/Clinic/Medical)
router.post('/transfer', protect, transferCoins);

module.exports = router;
