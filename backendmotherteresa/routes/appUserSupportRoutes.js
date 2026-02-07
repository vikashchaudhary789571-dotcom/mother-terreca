const express = require('express');
const router = express.Router();
const {
    createSupportMessage,
    getMySupportMessages,
    getSupportMessageById,
    updateSupportMessage,
    deleteSupportMessage,
    getAllAppUserSupport,
    respondToSupport,
    updateSupportStatus,
    deleteSupport,
    getSupportStats
} = require('../controllers/appUserSupportController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { protectAdmin } = require('../middlewares/adminAuth');

// ============ APP USER ROUTES ============

// Create support message
router.post('/create', protectAppUser, createSupportMessage);

// Get my support messages
router.get('/my-messages', protectAppUser, getMySupportMessages);

// Get single support message
router.get('/message/:id', protectAppUser, getSupportMessageById);

// Update support message
router.put('/message/:id', protectAppUser, updateSupportMessage);

// Delete support message
router.delete('/message/:id', protectAppUser, deleteSupportMessage);

// ============ ADMIN ROUTES ============

// Get all app user support messages
router.get('/admin/all', protectAdmin, getAllAppUserSupport);

// Get support statistics
router.get('/admin/stats', protectAdmin, getSupportStats);

// Respond to support message
router.post('/admin/respond/:id', protectAdmin, respondToSupport);

// Update support status/priority/notes
router.put('/admin/status/:id', protectAdmin, updateSupportStatus);

// Delete support message
router.delete('/admin/message/:id', protectAdmin, deleteSupport);

module.exports = router;
