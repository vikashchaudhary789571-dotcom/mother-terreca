const Video = require('../models/Video');

/**
 * Check if user is the owner of the video (hospital)
 */
exports.checkVideoOwnership = async (req, res, next) => {
  try {
    const { videoId } = req.params;
    const userId = req.user._id;

    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check if user is the hospital who uploaded the video
    if (video.hospital_id.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to perform this action on this video'
      });
    }

    req.video = video; // Attach video to request for further use
    next();
  } catch (error) {
    console.error('Check ownership error:', error);
    res.status(500).json({
      success: false,
      message: 'Authorization check failed',
      error: error.message
    });
  }
};

/**
 * Check if user is a hospital (can upload videos)
 */
exports.checkIsHospital = async (req, res, next) => {
  try {
    const user = req.user;

    // Check if user has hospital, clinic, or medical role (from User model) or isHospital flag (from AppUser model)
    if (user.role === 'hospital' || user.role === 'clinic' || user.role === 'medical' || user.isHospital) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Only hospitals/clinics/medical stores can upload videos'
    });
  } catch (error) {
    console.error('Check hospital status error:', error);
    res.status(500).json({
      success: false,
      message: 'Authorization check failed',
      error: error.message
    });
  }
};

/**
 * Optional auth - allows both authenticated and unauthenticated users
 * Used for endpoints like viewing videos where we want to show different content
 * for logged-in users but still allow public access
 */
exports.optionalAuth = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    // No token, continue without user
    req.user = null;
    return next();
  }

  try {
    const jwt = require('jsonwebtoken');
    const AppUser = require('../models/AppUser');

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.type === 'appUser') {
      req.user = await AppUser.findById(decoded.id);
    }
    
    next();
  } catch (error) {
    // Invalid token, continue without user
    req.user = null;
    next();
  }
};
