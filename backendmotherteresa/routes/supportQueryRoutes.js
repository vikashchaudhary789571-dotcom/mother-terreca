const express = require('express');
const router = express.Router();
const {
  createQuery,
  getMyQueries,
  getQueryById,
  getAllQueries,
  updateQuery,
  deleteQuery
} = require('../controllers/supportQueryController');
const { protect } = require('../middlewares/auth');
const { protectAdmin } = require('../middlewares/adminAuth');

// Admin routes (must come before parameterized routes)
router.get('/queries/admin/all', protectAdmin, getAllQueries);
router.put('/queries/:id', protectAdmin, updateQuery);

// User routes
router.post('/queries', protect, createQuery);
router.get('/queries', protect, getMyQueries);
router.get('/queries/:id', protect, getQueryById);
router.delete('/queries/:id', protect, deleteQuery);

module.exports = router;
