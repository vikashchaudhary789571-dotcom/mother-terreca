const express = require('express');
const router = express.Router();
const {
    getCurrentRate,
    getAllRates,
    createRate,
    updateRate,
    deleteRate,
    activateRate
} = require('../controllers/conversionRateController');
const { protectAdmin } = require('../middlewares/adminAuth');

// Public route - get current rate
router.get('/current', getCurrentRate);

// Admin routes
router.get('/all', protectAdmin, getAllRates);
router.post('/', protectAdmin, createRate);
router.put('/:id', protectAdmin, updateRate);
router.delete('/:id', protectAdmin, deleteRate);
router.patch('/:id/activate', protectAdmin, activateRate);

module.exports = router;
