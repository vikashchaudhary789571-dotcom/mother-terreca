const express = require('express');
const router = express.Router();
const {
    getAllPrivacyPolicies,
    getPrivacyPolicyByEntityType,
    getPrivacyPolicyHistory,
    updatePrivacyPolicy,
    togglePrivacyPolicyStatus,
    deletePrivacyPolicyVersion,
    getAppUserPrivacyPolicy,
    getHospitalPrivacyPolicy
} = require('../controllers/privacyPolicyController');
const { protectAdmin } = require('../middlewares/adminAuth');

// Public routes (same structure as terms)
router.get('/app-user', getAppUserPrivacyPolicy);
router.get('/hospital', getHospitalPrivacyPolicy);
router.get('/:entityType', getPrivacyPolicyByEntityType);

// Admin routes
router.get('/admin/all', protectAdmin, getAllPrivacyPolicies);
router.get('/admin/history/:entityType', protectAdmin, getPrivacyPolicyHistory);
router.post('/admin/update/:entityType', protectAdmin, updatePrivacyPolicy);
router.put('/admin/toggle/:entityType', protectAdmin, togglePrivacyPolicyStatus);
router.delete('/admin/history/:entityType/:version', protectAdmin, deletePrivacyPolicyVersion);

module.exports = router;
