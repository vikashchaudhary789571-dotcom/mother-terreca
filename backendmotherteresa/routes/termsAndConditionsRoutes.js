const express = require('express');
const router = express.Router();
const {
    getAppUserTerms,
    getHospitalTerms,
    updateTerms,
    getTermsHistory,
    getAllTerms,
    toggleTermsStatus,
    deleteTermsVersion
} = require('../controllers/termsAndConditionsController');
const { protectAdmin } = require('../middlewares/adminAuth');

// ============ PUBLIC ROUTES (No authentication required) ============

// Get terms and conditions for App Users
router.get('/app-user', getAppUserTerms);

// Get terms and conditions for Hospital/Clinic/Medical
router.get('/hospital', getHospitalTerms);

// ============ ADMIN ROUTES (Protected) ============

// Get all terms (Admin)
router.get('/admin/all', protectAdmin, getAllTerms);

// Get terms version history (Admin)
router.get('/admin/history/:entityType', protectAdmin, getTermsHistory);

// Create/Update terms and conditions (Admin) - Supports both POST and PUT
router.post('/admin/update/:entityType', protectAdmin, updateTerms);
router.put('/admin/update/:entityType', protectAdmin, updateTerms);

// Toggle terms active/inactive status (Admin)
router.put('/admin/toggle/:entityType', protectAdmin, toggleTermsStatus);

// Delete specific version from history (Admin)
router.delete('/admin/history/:entityType/:version', protectAdmin, deleteTermsVersion);

module.exports = router;
