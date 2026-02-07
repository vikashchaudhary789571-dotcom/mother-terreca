const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  getAllBankDetails,
  getBankDetailById,
  createBankDetail,
  updateBankDetail,
  deleteBankDetail,
  toggleBankDetailStatus,
  getActiveBankDetails
} = require('../controllers/bankDetailsController');

const { protectAdmin } = require('../middlewares/adminAuth');

// Configure multer for QR code image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'qr-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept images only
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed for QR code'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// ==================== PUBLIC ROUTES ====================
// For App Users & Providers to view active bank details

// GET /api/bank-details/active - Get all active bank details
router.get('/active', getActiveBankDetails);

// ==================== ADMIN ROUTES ====================
// For Admin to manage bank details

// GET /api/bank-details/admin/all - Get all bank details
router.get('/admin/all', protectAdmin, getAllBankDetails);

// GET /api/bank-details/admin/:id - Get single bank detail
router.get('/admin/:id', protectAdmin, getBankDetailById);

// POST /api/bank-details/admin - Create new bank detail
router.post('/admin', protectAdmin, upload.single('qrCodeImage'), createBankDetail);

// PUT /api/bank-details/admin/:id - Update bank detail
router.put('/admin/:id', protectAdmin, upload.single('qrCodeImage'), updateBankDetail);

// DELETE /api/bank-details/admin/:id - Delete bank detail
router.delete('/admin/:id', protectAdmin, deleteBankDetail);

// PATCH /api/bank-details/admin/:id/toggle-status - Toggle active status
router.patch('/admin/:id/toggle-status', protectAdmin, toggleBankDetailStatus);

module.exports = router;
