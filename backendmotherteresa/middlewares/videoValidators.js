const { body, param, query, validationResult } = require('express-validator');

// Validation error handler
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

// Video upload validation (for multipart/form-data)
const validateVideoUpload = [
  body('title')
    .notEmpty().withMessage('Title is required')
    .trim()
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  
  body('description')
    .notEmpty().withMessage('Description is required')
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  
  body('hospital_id')
    .notEmpty().withMessage('Hospital ID is required')
    .isMongoId().withMessage('Invalid hospital ID'),
  
  body('hospital_name')
    .notEmpty().withMessage('Hospital name is required')
    .trim(),
  
  body('doctor_name')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Doctor name cannot exceed 100 characters'),
  
  body('doctor_degree')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Doctor degree cannot exceed 100 characters'),
  
  // For multipart/form-data, location will be a JSON string
  body('location')
    .notEmpty().withMessage('Location is required')
    .custom((value) => {
      try {
        const loc = typeof value === 'string' ? JSON.parse(value) : value;
        if (!loc.coordinates || !Array.isArray(loc.coordinates) || loc.coordinates.length !== 2) {
          throw new Error('Location must have coordinates array with [longitude, latitude]');
        }
        if (!loc.address) {
          throw new Error('Location address is required');
        }
        return true;
      } catch (error) {
        throw new Error(error.message || 'Invalid location format');
      }
    }),
  
  body('visibility_radius_km')
    .optional()
    .isIn(['5', '10', '50', '100', '500']).withMessage('Visibility radius must be 5, 10, 50, 100, or 500 km'),
  
  body('tags')
    .optional()
    .custom((value) => {
      if (value) {
        try {
          const parsed = typeof value === 'string' ? JSON.parse(value) : value;
          if (!Array.isArray(parsed)) {
            throw new Error('Tags must be an array');
          }
        } catch (error) {
          throw new Error('Invalid tags format');
        }
      }
      return true;
    }),
  
  body('publish_status')
    .optional()
    .isIn(['draft', 'published', 'scheduled']).withMessage('Publish status must be draft, published, or scheduled'),
  
  body('scheduled_at')
    .optional()
    .isISO8601().withMessage('Scheduled date must be a valid ISO 8601 date'),
  
  body('is_promoted')
    .optional()
    .isBoolean().withMessage('is_promoted must be a boolean'),
  
  body('promoted_radius_km')
    .optional()
    .isInt({ min: 0 }).withMessage('Promoted radius must be a non-negative integer'),
  
  validate
];

// Video update validation
const validateVideoUpdate = [
  param('videoId')
    .notEmpty().withMessage('Video ID is required')
    .isMongoId().withMessage('Invalid video ID'),
  
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  
  body('doctor_name')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Doctor name cannot exceed 100 characters'),
  
  body('doctor_degree')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Doctor degree cannot exceed 100 characters'),
  
  body('visibility_radius_km')
    .optional()
    .isIn([5, 10, 50, 100, 500]).withMessage('Visibility radius must be 5, 10, 50, 100, or 500 km'),
  
  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),
  
  body('publish_status')
    .optional()
    .isIn(['draft', 'published', 'scheduled']).withMessage('Publish status must be draft, published, or scheduled'),
  
  body('scheduled_at')
    .optional()
    .isISO8601().withMessage('Scheduled date must be a valid ISO 8601 date'),
  
  validate
];

// Comment validation
const validateComment = [
  body('video_id')
    .notEmpty().withMessage('Video ID is required')
    .isMongoId().withMessage('Invalid video ID'),
  
  body('comment_text')
    .notEmpty().withMessage('Comment text is required')
    .trim()
    .isLength({ min: 1, max: 500 }).withMessage('Comment must be between 1 and 500 characters'),
  
  body('parent_comment_id')
    .optional()
    .isMongoId().withMessage('Invalid parent comment ID'),
  
  validate
];

// Share validation
const validateShare = [
  body('video_id')
    .notEmpty().withMessage('Video ID is required')
    .isMongoId().withMessage('Invalid video ID'),
  
  body('share_platform')
    .optional()
    .isIn(['whatsapp', 'whatsapp_status', 'facebook', 'instagram', 'twitter', 'copy_link', 'other'])
    .withMessage('Invalid share platform'),
  
  body('share_type')
    .optional()
    .isIn(['direct', 'story', 'status'])
    .withMessage('Invalid share type'),
  
  validate
];

// View tracking validation
const validateView = [
  body('video_id')
    .notEmpty().withMessage('Video ID is required')
    .isMongoId().withMessage('Invalid video ID'),
  
  body('session_duration')
    .optional()
    .isInt({ min: 0 }).withMessage('Session duration must be a non-negative integer'),
  
  body('viewer_location.coordinates')
    .optional()
    .isArray({ min: 2, max: 2 }).withMessage('Coordinates must be [longitude, latitude]'),
  
  body('completed_percentage')
    .optional()
    .isInt({ min: 0, max: 100 }).withMessage('Completed percentage must be between 0 and 100'),
  
  validate
];

// Feed query validation
const validateFeedQuery = [
  query('latitude')
    .optional()
    .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  
  query('longitude')
    .optional()
    .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
  
  query('radius')
    .optional()
    .isInt({ min: 1, max: 500 }).withMessage('Radius must be between 1 and 500 km'),
  
  query('tags')
    .optional()
    .isString().withMessage('Tags must be a comma-separated string'),
  
  query('sort')
    .optional()
    .isIn(['latest', 'trending', 'popular', 'nearby']).withMessage('Sort must be latest, trending, popular, or nearby'),
  
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  
  validate
];

// Video ID param validation
const validateVideoId = [
  param('videoId')
    .notEmpty().withMessage('Video ID is required')
    .isMongoId().withMessage('Invalid video ID'),
  
  validate
];

// Hospital ID param validation
const validateHospitalId = [
  param('hospitalId')
    .notEmpty().withMessage('Hospital ID is required')
    .isMongoId().withMessage('Invalid hospital ID'),
  
  validate
];

module.exports = {
  validateVideoUpload,
  validateVideoUpdate,
  validateComment,
  validateShare,
  validateView,
  validateFeedQuery,
  validateVideoId,
  validateHospitalId
};
