const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const paymentProofController = require('../controllers/paymentProofController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protectAdmin } = require('../middlewares/adminAuth');

// Configure multer for payment screenshot upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'payment-screenshot-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG and GIF images are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// App User Routes (protected with protectAppUser middleware)
router.post('/submit', protectAppUser, upload.single('paymentScreenshot'), paymentProofController.submitPaymentProof);
router.get('/my-proofs', protectAppUser, paymentProofController.getMyPaymentProofs);

// Admin Routes (protected with protectAdmin middleware)
router.get('/admin/all', protectAdmin, paymentProofController.getAllPaymentProofs);
router.put('/admin/:id/approve', protectAdmin, paymentProofController.approvePaymentProof);
router.put('/admin/:id/reject', protectAdmin, paymentProofController.rejectPaymentProof);
router.delete('/admin/:id', protectAdmin, paymentProofController.deletePaymentProof);

module.exports = router;
