const express = require('express');
const router = express.Router();
const { getActiveSocialMedia } = require('../controllers/socialMediaController');

// @route   GET /api/social-media
// @desc    Get all active social media links
// @access  Public
router.get('/', getActiveSocialMedia);

module.exports = router;
