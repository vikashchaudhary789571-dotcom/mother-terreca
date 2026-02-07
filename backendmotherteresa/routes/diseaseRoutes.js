const express = require('express');
const router = express.Router();
const {
    createDisease,
    getAllDiseases,
    getActiveDiseases,
    getDiseaseById,
    updateDisease,
    deleteDisease,
    toggleDiseaseStatus,
    getDiseaseCategories,
    getDiseaseStats,
    bulkCreateDiseases
} = require('../controllers/diseaseController');
const { protectAdmin } = require('../middlewares/adminAuth');

// ============ PUBLIC ROUTES ============

// Get all diseases (with filters)
router.get('/', getAllDiseases);

// Get active diseases only (for app users during signup/profile update)
router.get('/active', getActiveDiseases);

// Get disease categories
router.get('/categories/list', getDiseaseCategories);

// Get disease by ID
router.get('/:id', getDiseaseById);

// ============ ADMIN PROTECTED ROUTES ============

// Create new disease
router.post('/', protectAdmin, createDisease);

// Bulk create diseases
router.post('/bulk', protectAdmin, bulkCreateDiseases);

// Get disease statistics
router.get('/stats/overview', protectAdmin, getDiseaseStats);

// Toggle disease active status
router.patch('/:id/toggle-status', protectAdmin, toggleDiseaseStatus);

// Update disease
router.put('/:id', protectAdmin, updateDisease);

// Delete disease
router.delete('/:id', protectAdmin, deleteDisease);

module.exports = router;
