const express = require('express');
const router = express.Router();
const {
    uploadAgreement,
    getMyAgreements,
    getLatestAgreementStatus,
    getAllAgreements,
    getAgreementById,
    approveAgreement,
    rejectAgreement,
    deleteAgreement,
    getAgreementStats
} = require('../controllers/providerAgreementController');
const { protect } = require('../middlewares/auth');
const { protectAdmin } = require('../middlewares/adminAuth');
const { uploadAgreement: uploadMiddleware, handleMulterError } = require('../middlewares/upload');

// ============ PROVIDER ROUTES (Hospital/Clinic/Medical) ============
router.post('/upload', protect, uploadMiddleware.single('agreement'), handleMulterError, uploadAgreement);
router.get('/my-agreements', protect, getMyAgreements);
router.get('/latest-status', protect, getLatestAgreementStatus);

// ============ ADMIN ROUTES ============
router.get('/stats', protectAdmin, getAgreementStats);
router.get('/', protectAdmin, getAllAgreements);
router.get('/:id', protect, getAgreementById);
router.put('/:id/approve', protectAdmin, approveAgreement);
router.put('/:id/reject', protectAdmin, rejectAgreement);
router.delete('/:id', protect, deleteAgreement);

module.exports = router;
