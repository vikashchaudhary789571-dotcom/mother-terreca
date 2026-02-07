const express = require('express');
const router = express.Router();
const videoController = require('../controllers/videoController');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { checkVideoOwnership, checkIsHospital, optionalAuth } = require('../middlewares/videoAuth');
const { uploadVideoWithThumbnail, handleMulterError } = require('../middlewares/upload');
const { uploadRateLimit, apiRateLimit, commentRateLimit } = require('../middlewares/rateLimiter');
const {
  validateVideoUpload,
  validateVideoUpdate,
  validateComment,
  validateShare,
  validateView,
  validateFeedQuery,
  validateVideoId,
  validateHospitalId
} = require('../middlewares/videoValidators');

// ==================== VIDEO CRUD ROUTES ====================

// Upload new video (Hospital only)
router.post(
  '/upload',
  protectAppUser,
  checkIsHospital,
  uploadRateLimit,
  uploadVideoWithThumbnail,
  handleMulterError,
  videoController.uploadVideo
);

// Get video by ID
router.get(
  '/:videoId',
  optionalAuth,
  validateVideoId,
  videoController.getVideoById
);

// Update video (Hospital only)
router.put(
  '/:videoId',
  protectAppUser,
  checkVideoOwnership,
  uploadVideoWithThumbnail,
  handleMulterError,
  videoController.updateVideo
);

// Delete video (Hospital only)
router.delete(
  '/:videoId',
  protectAppUser,
  checkVideoOwnership,
  validateVideoId,
  videoController.deleteVideo
);

// Get videos by hospital
router.get(
  '/hospital/:hospitalId',
  validateHospitalId,
  videoController.getHospitalVideos
);

// ==================== VIDEO FEED & SEARCH ROUTES ====================

// Get video feed with geo-filtering
router.get(
  '/feed/discover',
  validateFeedQuery,
  videoController.getVideoFeed
);

// Search videos
router.get(
  '/search/query',
  videoController.searchVideos
);

// Get feed from followed hospitals
router.get(
  '/feed/following',
  protectAppUser,
  videoController.getFollowingFeed
);

// ==================== SOCIAL INTERACTION ROUTES ====================

// Like/Unlike video
router.post(
  '/:videoId/like',
  protectAppUser,
  validateVideoId,
  videoController.toggleLike
);

// Get users who liked the video
router.get(
  '/:videoId/likes',
  validateVideoId,
  videoController.getVideoLikes
);

// Add comment
router.post(
  '/comments/add',
  protectAppUser,
  commentRateLimit,
  validateComment,
  videoController.addComment
);

// Get comments for video
router.get(
  '/:videoId/comments',
  validateVideoId,
  videoController.getComments
);

// Delete comment
router.delete(
  '/comments/:commentId',
  protectAppUser,
  videoController.deleteComment
);

// Share video (track share)
router.post(
  '/share',
  protectAppUser,
  validateShare,
  videoController.shareVideo
);

// Track video view
router.post(
  '/view/track',
  protectAppUser,
  validateView,
  videoController.trackView
);

// ==================== BOOKMARK ROUTES ====================

// Toggle bookmark
router.post(
  '/:videoId/bookmark',
  protectAppUser,
  validateVideoId,
  videoController.toggleBookmark
);

// Get user's bookmarked videos
router.get(
  '/bookmarks/my',
  protectAppUser,
  videoController.getBookmarkedVideos
);

// ==================== HOSPITAL FOLLOW ROUTES ====================

// Follow/Unfollow hospital
router.post(
  '/hospital/:hospitalId/follow',
  protectAppUser,
  validateHospitalId,
  videoController.toggleFollow
);

// Get user's following list
router.get(
  '/following/my',
  protectAppUser,
  videoController.getFollowing
);

// Get hospital followers
router.get(
  '/hospital/:hospitalId/followers',
  validateHospitalId,
  videoController.getFollowers
);

// ==================== ANALYTICS ROUTES ====================

// Get video analytics
router.get(
  '/:videoId/analytics',
  protectAppUser,
  validateVideoId,
  videoController.getVideoAnalytics
);

// Get hospital analytics
router.get(
  '/hospital/:hospitalId/analytics',
  protectAppUser,
  validateHospitalId,
  videoController.getHospitalAnalytics
);

// ==================== ADMIN MODERATION ROUTES ====================

const { protectAdmin } = require('../middlewares/adminAuth');

// Get all videos for admin moderation
router.get(
  '/admin/videos',
  protectAdmin,
  videoController.getAllVideosForAdmin
);

// Get all comments for admin moderation
router.get(
  '/admin/comments',
  protectAdmin,
  videoController.getAllCommentsForAdmin
);

// Update video status (admin moderation)
router.put(
  '/admin/:videoId/status',
  protectAdmin,
  videoController.updateVideoStatus
);

// Update comment status (admin moderation)
router.put(
  '/admin/comments/:commentId/status',
  protectAdmin,
  videoController.updateCommentStatus
);

// Get video moderation statistics
router.get(
  '/admin/stats',
  protectAdmin,
  videoController.getVideoStats
);

// Delete video (admin)
router.delete(
  '/admin/:videoId',
  protectAdmin,
  videoController.deleteVideoByAdmin
);

// Delete comment (admin)
router.delete(
  '/admin/comments/:commentId',
  protectAdmin,
  videoController.deleteCommentByAdmin
);

module.exports = router;
