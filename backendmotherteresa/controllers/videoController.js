const Video = require('../models/Video');
const VideoLike = require('../models/VideoLike');
const VideoComment = require('../models/VideoComment');
const VideoShare = require('../models/VideoShare');
const VideoView = require('../models/VideoView');
const VideoBookmark = require('../models/VideoBookmark');
const HospitalFollow = require('../models/HospitalFollow');
const AppUser = require('../models/AppUser');
const { getFileUrl, getVideoDuration, deleteFile } = require('../utils/fileHelper');
const logger = require('../utils/logger');

// ==================== VIDEO CRUD OPERATIONS ====================

// Upload/Create a new video
exports.uploadVideo = async (req, res) => {
  try {
    // Check if files are uploaded
    if (!req.files || !req.files.video || !req.files.thumbnail) {
      return res.status(400).json({
        success: false,
        message: 'Both video and thumbnail files are required'
      });
    }

    const videoFile = req.files.video[0];
    const thumbnailFile = req.files.thumbnail[0];

    const {
      title,
      description,
      hospital_id,
      hospital_name,
      doctor_name,
      doctor_degree,
      location,
      visibility_radius_km,
      tags,
      publish_status,
      scheduled_at,
      end_date,
      is_promoted,
      promoted_radius_km,
      duration: clientDuration
    } = req.body;

    // Auto-set hospital_id from authenticated user if not provided
    const finalHospitalId = hospital_id || req.user._id;

    // Parse location coordinates and extract city
    let coordinates;
    let locationAddress = '';
    let city = '';
    if (typeof location === 'string') {
      const parsedLocation = JSON.parse(location);
      coordinates = parsedLocation.coordinates;
      locationAddress = parsedLocation.address || '';
      city = parsedLocation.city || parsedLocation.address || '';
    } else {
      coordinates = location.coordinates;
      locationAddress = location.address || '';
      city = location.city || location.address || '';
    }

    // Parse tags if string
    let parsedTags = [];
    if (tags) {
      parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    }

    // Get file URLs
    const videoUrl = getFileUrl(videoFile.path);
    const thumbnailUrl = getFileUrl(thumbnailFile.path);

    // Get video duration (try server-side first, fallback to client-sent duration)
    let duration = 0;
    try {
      duration = await getVideoDuration(videoFile.path);
      console.log('✅ Server extracted video duration:', duration);
    } catch (error) {
      console.log('Could not get video duration from server');
    }
    
    // If server extraction failed or returned 0, use client-sent duration
    if (!duration || duration === 0) {
      const parsedClientDuration = parseInt(clientDuration);
      if (parsedClientDuration && parsedClientDuration > 0) {
        duration = parsedClientDuration;
        console.log('📱 Using client-sent duration:', duration);
      }
    }

    const videoData = {
      title,
      description,
      hospital_id: finalHospitalId,
      hospital_name,
      hospital_phone: req.user?.phone || '',
      hospital_whatsapp: req.user?.whatsappNumber || '',
      doctor_name,
      doctor_degree,
      location: {
        type: 'Point',
        coordinates: coordinates,
        address: locationAddress
      },
      city: city, // City for filtering
      visibility_radius_km: visibility_radius_km || 10,
      tags: parsedTags,
      thumbnail: thumbnailUrl,
      video_url: videoUrl,
      duration: duration,
      publish_status: publish_status || 'draft',
      end_date: end_date ? new Date(end_date) : null, // Video expiry date
      is_promoted: is_promoted || false,
      promoted_radius_km: promoted_radius_km || 0
    };

    // Set published_at if status is published
    if (publish_status === 'published') {
      videoData.published_at = new Date();
    }

    // Set scheduled_at if status is scheduled
    if (publish_status === 'scheduled' && scheduled_at) {
      videoData.scheduled_at = new Date(scheduled_at);
    }

    const video = new Video(videoData);
    await video.save();

    // Log video upload
    logger.videoUpload(video._id, finalHospitalId, videoFile.size);
    logger.info('Video uploaded successfully', {
      videoId: video._id,
      hospitalId: finalHospitalId,
      title: title
    });

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully',
      data: video
    });
  } catch (error) {
    logger.error('Upload video error', { error: error.message, stack: error.stack });
    console.error('Upload video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload video',
      error: error.message
    });
  }
};

// Get video by ID with full details
exports.getVideoById = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user?._id;

    const video = await Video.findById(videoId)
      .populate('hospital_id', '_id name email phone whatsappNumber uniqueID location role');

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check if user has liked, bookmarked the video
    let isLiked = false;
    let isBookmarked = false;

    if (userId) {
      isLiked = await VideoLike.exists({ video_id: videoId, user_id: userId });
      isBookmarked = await VideoBookmark.exists({ video_id: videoId, user_id: userId });
    }

    res.status(200).json({
      success: true,
      data: {
        ...video.toObject(),
        isLiked: !!isLiked,
        isBookmarked: !!isBookmarked
      }
    });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get video',
      error: error.message
    });
  }
};

// Update video
exports.updateVideo = async (req, res) => {
  try {
    const { videoId } = req.params;
    const updateData = {};

    console.log('🔄 Update video request:', { videoId });
    console.log('📝 Request body:', req.body);
    console.log('📁 Request files:', req.files);

    const video = await Video.findById(videoId);

    if (!video) {
      console.log('❌ Video not found:', videoId);
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Handle file updates
    let videoUrl = video.video_url;
    let thumbnailUrl = video.thumbnail;
    let duration = video.duration;

    if (req.files) {
      // Update video file if provided
      if (req.files.video && req.files.video[0]) {
        const videoFile = req.files.video[0];
        console.log('🎥 Updating video file:', videoFile.filename);
        
        // Delete old video file
        if (video.video_url) {
          try {
            await deleteFile(video.video_url);
          } catch (err) {
            console.log('Could not delete old video file:', err.message);
          }
        }
        
        videoUrl = getFileUrl(videoFile.path);
        
        // Get new video duration
        try {
          duration = await getVideoDuration(videoFile.path);
          console.log('✅ New video duration:', duration);
        } catch (error) {
          console.log('Could not get video duration, keeping old duration');
        }
      }

      // Update thumbnail if provided
      if (req.files.thumbnail && req.files.thumbnail[0]) {
        const thumbnailFile = req.files.thumbnail[0];
        console.log('📷 Updating thumbnail:', thumbnailFile.filename);
        
        // Delete old thumbnail file
        if (video.thumbnail) {
          try {
            await deleteFile(video.thumbnail);
          } catch (err) {
            console.log('Could not delete old thumbnail file:', err.message);
          }
        }
        
        thumbnailUrl = getFileUrl(thumbnailFile.path);
      }
    }

    // Build update data from form fields
    if (req.body.title) updateData.title = req.body.title;
    if (req.body.description) updateData.description = req.body.description;
    if (req.body.doctor_name) updateData.doctor_name = req.body.doctor_name;
    if (req.body.doctor_degree) updateData.doctor_degree = req.body.doctor_degree;
    if (req.body.visibility_radius_km) updateData.visibility_radius_km = parseInt(req.body.visibility_radius_km);
    if (req.body.publish_status) updateData.publish_status = req.body.publish_status;
    if (req.body.is_promoted !== undefined) updateData.is_promoted = req.body.is_promoted === 'true';
    if (req.body.promoted_radius_km) updateData.promoted_radius_km = parseInt(req.body.promoted_radius_km);
    
    // Handle tags
    if (req.body.tags) {
      try {
        updateData.tags = typeof req.body.tags === 'string' ? JSON.parse(req.body.tags) : req.body.tags;
      } catch (err) {
        updateData.tags = [];
      }
    }

    // Update file URLs and duration
    updateData.video_url = videoUrl;
    updateData.thumbnail = thumbnailUrl;
    updateData.duration = duration;

    // Update published_at if status changes to published
    if (updateData.publish_status === 'published' && video.publish_status !== 'published') {
      updateData.published_at = new Date();
      console.log('✅ Setting published_at:', updateData.published_at);
    }

    // Update scheduled_at if status is scheduled
    if (updateData.publish_status === 'scheduled' && req.body.scheduled_at) {
      updateData.scheduled_at = new Date(req.body.scheduled_at);
      console.log('✅ Setting scheduled_at:', updateData.scheduled_at);
    }

    Object.assign(video, updateData);
    await video.save();

    console.log('✅ Video updated successfully:', video._id);

    res.status(200).json({
      success: true,
      message: 'Video updated successfully',
      data: video
    });
  } catch (error) {
    console.error('❌ Update video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update video',
      error: error.message
    });
  }
};

// Delete video
exports.deleteVideo = async (req, res) => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Delete video and thumbnail files from server
    if (video.video_url && !video.video_url.startsWith('http')) {
      await deleteFile(video.video_url.replace(process.env.BASE_URL + '/', ''));
    }
    
    if (video.thumbnail && !video.thumbnail.startsWith('http')) {
      await deleteFile(video.thumbnail.replace(process.env.BASE_URL + '/', ''));
    }

    // Delete video from database
    await video.deleteOne();

    // Delete all related data
    await Promise.all([
      VideoLike.deleteMany({ video_id: videoId }),
      VideoComment.deleteMany({ video_id: videoId }),
      VideoShare.deleteMany({ video_id: videoId }),
      VideoView.deleteMany({ video_id: videoId }),
      VideoBookmark.deleteMany({ video_id: videoId })
    ]);

    res.status(200).json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete video',
      error: error.message
    });
  }
};

// Get videos by hospital
exports.getHospitalVideos = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { page = 1, limit = 10, status = 'published' } = req.query;

    console.log('Get hospital videos request:', { hospitalId, status, page, limit });

    const query = { hospital_id: hospitalId };
    // Only filter by status if status is provided and not empty
    if (status && status !== '') {
      query.publish_status = status;
    }

    console.log('Query:', query);

    const videos = await Video.find(query)
      .populate('hospital_id', '_id name email phone whatsappNumber uniqueID location role')
      .sort({ isPriority: -1, priorityOrder: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Video.countDocuments(query);

    console.log(`Found ${videos.length} videos for hospital ${hospitalId}`);

    res.status(200).json({
      success: true,
      data: videos,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalVideos: count
    });
  } catch (error) {
    console.error('Get hospital videos error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get hospital videos',
      error: error.message
    });
  }
};

// ==================== VIDEO FEED & FILTERING ====================

// Get video feed with geo-filtering
exports.getVideoFeed = async (req, res) => {
  try {
    const {
      latitude,
      longitude,
      radius = 10,
      tags,
      city,
      sort = 'latest',
      page = 1,
      limit = 10
    } = req.query;

    // Auto-expire videos that have passed their end_date
    const now = new Date();
    await Video.updateMany(
      {
        publish_status: 'published',
        end_date: { $ne: null, $lte: now }
      },
      {
        $set: { publish_status: 'expired' }
      }
    );

    let query = { publish_status: 'published' };

    // City filtering (case-insensitive)
    if (city) {
      query.city = new RegExp(city, 'i');
    }

    // Geo-filtering (only if no city filter and coordinates provided)
    if (!city && latitude && longitude) {
      const maxDistance = parseFloat(radius) * 1000; // Convert km to meters

      query['location'] = {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: maxDistance
        }
      };
    }

    // Tag filtering
    if (tags) {
      const tagArray = tags.split(',').map(tag => tag.trim().toLowerCase());
      query.tags = { $in: tagArray };
    }

    // Sorting
    let sortOption = {};
    switch (sort) {
      case 'trending':
        sortOption = { isPriority: -1, priorityOrder: -1, views_count: -1, likes_count: -1 };
        break;
      case 'popular':
        sortOption = { isPriority: -1, priorityOrder: -1, likes_count: -1, comments_count: -1 };
        break;
      case 'latest':
      default:
        sortOption = { isPriority: -1, priorityOrder: -1, published_at: -1 };
        break;
    }

    const videos = await Video.find(query)
      .populate('hospital_id', '_id name email phone whatsappNumber uniqueID location role')
      .sort(sortOption)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Video.countDocuments(query);

    res.status(200).json({
      success: true,
      data: videos,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalVideos: count
    });
  } catch (error) {
    console.error('Get video feed error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get video feed',
      error: error.message
    });
  }
};

// Search videos
exports.searchVideos = async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const searchRegex = new RegExp(q, 'i');

    const videos = await Video.find({
      publish_status: 'published',
      $or: [
        { title: searchRegex },
        { description: searchRegex },
        { hospital_name: searchRegex },
        { doctor_name: searchRegex },
        { tags: searchRegex }
      ]
    })
      .populate('hospital_id', '_id name email phone whatsappNumber uniqueID location role')
      .sort({ isPriority: -1, priorityOrder: -1, views_count: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Video.countDocuments({
      publish_status: 'published',
      $or: [
        { title: searchRegex },
        { description: searchRegex },
        { hospital_name: searchRegex },
        { doctor_name: searchRegex },
        { tags: searchRegex }
      ]
    });

    res.status(200).json({
      success: true,
      data: videos,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalVideos: count
    });
  } catch (error) {
    console.error('Search videos error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search videos',
      error: error.message
    });
  }
};

// ==================== LIKE FUNCTIONALITY ====================

// Like/Unlike video
exports.toggleLike = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user._id;

    const existingLike = await VideoLike.findOne({
      video_id: videoId,
      user_id: userId
    });

    if (existingLike) {
      // Unlike
      await existingLike.deleteOne();
      await Video.findByIdAndUpdate(videoId, {
        $inc: { likes_count: -1 }
      });

      return res.status(200).json({
        success: true,
        message: 'Video unliked',
        isLiked: false
      });
    } else {
      // Like
      await VideoLike.create({
        video_id: videoId,
        user_id: userId
      });

      await Video.findByIdAndUpdate(videoId, {
        $inc: { likes_count: 1 }
      });

      return res.status(200).json({
        success: true,
        message: 'Video liked',
        isLiked: true
      });
    }
  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle like',
      error: error.message
    });
  }
};

// Get users who liked the video
exports.getVideoLikes = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    console.log('📋 Fetching likes for video:', videoId);

    // Get likes with user details
    const likes = await VideoLike.find({ video_id: videoId })
      .populate('user_id', 'name email profileImage')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const count = await VideoLike.countDocuments({ video_id: videoId });

    console.log(`✅ Found ${likes.length} likes out of ${count} total`);
    console.log('📋 Sample like data:', likes[0]);

    // Map all likes, show "Deleted User" for users who no longer exist
    const validLikes = likes.map(like => ({
      _id: like._id,
      user: like.user_id ? {
        _id: like.user_id._id,
        name: like.user_id.name || 'Unknown User',
        email: like.user_id.email || 'No email',
        profileImage: like.user_id.profileImage || null
      } : {
        _id: null,
        name: 'Deleted User',
        email: 'User account deleted',
        profileImage: null
      },
      likedAt: like.createdAt
    }));

    console.log(`✅ Returning ${validLikes.length} valid likes`);

    res.status(200).json({
      success: true,
      count: validLikes.length,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit),
      data: validLikes
    });
  } catch (error) {
    console.error('❌ Error fetching video likes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch video likes',
      error: error.message
    });
  }
};

// ==================== COMMENT FUNCTIONALITY ====================

// Add comment
exports.addComment = async (req, res) => {
  try {
    const { video_id, comment_text, parent_comment_id } = req.body;
    const userId = req.user._id;

    const comment = await VideoComment.create({
      video_id,
      user_id: userId,
      comment_text,
      parent_comment_id: parent_comment_id || null
    });

    await Video.findByIdAndUpdate(video_id, {
      $inc: { comments_count: 1 }
    });

    const populatedComment = await VideoComment.findById(comment._id)
      .populate('user_id', 'name email');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: populatedComment
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add comment',
      error: error.message
    });
  }
};

// Get comments for video
exports.getComments = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const comments = await VideoComment.find({
      video_id: videoId,
      parent_comment_id: null,
      is_deleted: false
    })
      .populate('user_id', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Get replies for each comment
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await VideoComment.find({
          parent_comment_id: comment._id,
          is_deleted: false
        })
          .populate('user_id', 'name email')
          .sort({ createdAt: 1 })
          .limit(5);

        return {
          ...comment.toObject(),
          replies
        };
      })
    );

    const count = await VideoComment.countDocuments({
      video_id: videoId,
      parent_comment_id: null,
      is_deleted: false
    });

    res.status(200).json({
      success: true,
      data: commentsWithReplies,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalComments: count
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get comments',
      error: error.message
    });
  }
};

// Delete comment
exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user._id;

    const comment = await VideoComment.findById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    if (comment.user_id.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this comment'
      });
    }

    comment.is_deleted = true;
    comment.comment_text = '[Deleted]';
    await comment.save();

    await Video.findByIdAndUpdate(comment.video_id, {
      $inc: { comments_count: -1 }
    });

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment',
      error: error.message
    });
  }
};

// ==================== SHARE FUNCTIONALITY ====================

// Track video share
exports.shareVideo = async (req, res) => {
  try {
    const { video_id, share_platform, share_type } = req.body;
    const userId = req.user._id;

    await VideoShare.create({
      video_id,
      user_id: userId,
      share_platform: share_platform || 'other',
      share_type: share_type || 'direct'
    });

    await Video.findByIdAndUpdate(video_id, {
      $inc: { shares_count: 1 }
    });

    res.status(201).json({
      success: true,
      message: 'Share tracked successfully'
    });
  } catch (error) {
    console.error('Share video error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track share',
      error: error.message
    });
  }
};

// ==================== VIEW TRACKING ====================

// Track video view
exports.trackView = async (req, res) => {
  try {
    const { video_id, session_duration, viewer_location, completed_percentage } = req.body;
    const userId = req.user._id;

    // Get video to calculate distance
    const video = await Video.findById(video_id);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    let distance_from_hospital = 0;
    if (viewer_location && viewer_location.coordinates) {
      // Calculate distance using Haversine formula or MongoDB geoNear
      const [viewerLng, viewerLat] = viewer_location.coordinates;
      const [hospitalLng, hospitalLat] = video.location.coordinates;

      // Simple distance calculation (km)
      const R = 6371; // Earth's radius in km
      const dLat = (hospitalLat - viewerLat) * Math.PI / 180;
      const dLng = (hospitalLng - viewerLng) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(viewerLat * Math.PI / 180) * Math.cos(hospitalLat * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      distance_from_hospital = R * c;
    }

    // Check if view already exists for this user and video
    const existingView = await VideoView.findOne({
      video_id,
      user_id: userId
    });

    if (existingView) {
      // Update existing view
      existingView.session_duration = session_duration || existingView.session_duration;
      existingView.completed_percentage = completed_percentage || existingView.completed_percentage;
      await existingView.save();
    } else {
      // Create new view
      await VideoView.create({
        video_id,
        user_id: userId,
        session_duration: session_duration || 0,
        distance_from_hospital,
        viewer_location: viewer_location || null,
        completed_percentage: completed_percentage || 0
      });

      // Increment view count
      await Video.findByIdAndUpdate(video_id, {
        $inc: { views_count: 1 }
      });
    }

    // Update video analytics
    await updateVideoAnalytics(video_id);

    res.status(200).json({
      success: true,
      message: 'View tracked successfully'
    });
  } catch (error) {
    console.error('Track view error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track view',
      error: error.message
    });
  }
};

// Helper function to update video analytics
async function updateVideoAnalytics(videoId) {
  try {
    const views = await VideoView.find({ video_id: videoId });

    // Calculate view by area
    const viewByArea = [
      { distance_range: '0-5km', count: 0 },
      { distance_range: '5-10km', count: 0 },
      { distance_range: '10-25km', count: 0 },
      { distance_range: '25-50km', count: 0 },
      { distance_range: '50+km', count: 0 }
    ];

    views.forEach(view => {
      const dist = view.distance_from_hospital;
      if (dist <= 5) viewByArea[0].count++;
      else if (dist <= 10) viewByArea[1].count++;
      else if (dist <= 25) viewByArea[2].count++;
      else if (dist <= 50) viewByArea[3].count++;
      else viewByArea[4].count++;
    });

    // Calculate average session time
    const totalSessionTime = views.reduce((sum, view) => sum + view.session_duration, 0);
    const avgSessionTime = views.length > 0 ? totalSessionTime / views.length : 0;

    await Video.findByIdAndUpdate(videoId, {
      view_by_area: viewByArea,
      average_session_time: avgSessionTime
    });
  } catch (error) {
    console.error('Update analytics error:', error);
  }
}

// ==================== BOOKMARK FUNCTIONALITY ====================

// Toggle bookmark
exports.toggleBookmark = async (req, res) => {
  try {
    const { videoId } = req.params;
    const userId = req.user._id;

    const existingBookmark = await VideoBookmark.findOne({
      video_id: videoId,
      user_id: userId
    });

    if (existingBookmark) {
      // Remove bookmark
      await existingBookmark.deleteOne();
      await Video.findByIdAndUpdate(videoId, {
        $inc: { bookmarks_count: -1 }
      });

      return res.status(200).json({
        success: true,
        message: 'Bookmark removed',
        isBookmarked: false
      });
    } else {
      // Add bookmark
      await VideoBookmark.create({
        video_id: videoId,
        user_id: userId
      });

      await Video.findByIdAndUpdate(videoId, {
        $inc: { bookmarks_count: 1 }
      });

      return res.status(200).json({
        success: true,
        message: 'Video bookmarked',
        isBookmarked: true
      });
    }
  } catch (error) {
    console.error('Toggle bookmark error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle bookmark',
      error: error.message
    });
  }
};

// Get user's bookmarked videos
exports.getBookmarkedVideos = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10 } = req.query;

    const bookmarks = await VideoBookmark.find({ user_id: userId })
      .populate({
        path: 'video_id',
        populate: {
          path: 'hospital_id',
          select: '_id name email phone whatsappNumber uniqueID location role'
        }
      })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const videos = bookmarks.map(b => b.video_id).filter(v => v !== null);

    const count = await VideoBookmark.countDocuments({ user_id: userId });

    res.status(200).json({
      success: true,
      data: videos,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalBookmarks: count
    });
  } catch (error) {
    console.error('Get bookmarked videos error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get bookmarked videos',
      error: error.message
    });
  }
};

// ==================== HOSPITAL FOLLOW FUNCTIONALITY ====================

// Follow/Unfollow hospital
exports.toggleFollow = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const userId = req.user._id;

    const existingFollow = await HospitalFollow.findOne({
      hospital_id: hospitalId,
      follower_id: userId
    });

    if (existingFollow) {
      // Unfollow
      await existingFollow.deleteOne();

      return res.status(200).json({
        success: true,
        message: 'Hospital unfollowed',
        isFollowing: false
      });
    } else {
      // Follow
      await HospitalFollow.create({
        hospital_id: hospitalId,
        follower_id: userId
      });

      return res.status(200).json({
        success: true,
        message: 'Hospital followed',
        isFollowing: true
      });
    }
  } catch (error) {
    console.error('Toggle follow error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle follow',
      error: error.message
    });
  }
};

// Get user's following list
exports.getFollowing = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20 } = req.query;

    const following = await HospitalFollow.find({ follower_id: userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Get hospital IDs
    const hospitalIds = following.map(f => f.hospital_id);

    // Fetch hospital details from User collection
    const User = require('../models/User');
    const hospitals = await User.find({ 
      _id: { $in: hospitalIds },
      role: 'hospital'
    }).select('name email phone location hospitalDetails');
    const count = await HospitalFollow.countDocuments({ follower_id: userId });

    res.status(200).json({
      success: true,
      data: hospitals,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalFollowing: count
    });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get following list',
      error: error.message
    });
  }
};

// Get hospital followers
exports.getFollowers = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const followers = await HospitalFollow.find({ hospital_id: hospitalId })
      .populate('follower_id', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const users = followers.map(f => f.follower_id).filter(u => u !== null);

    const count = await HospitalFollow.countDocuments({ hospital_id: hospitalId });

    res.status(200).json({
      success: true,
      data: users,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalFollowers: count
    });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get followers',
      error: error.message
    });
  }
};

// Get feed from followed hospitals
exports.getFollowingFeed = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10 } = req.query;

    // Get all followed hospitals
    const following = await HospitalFollow.find({ follower_id: userId });
    const hospitalIds = following.map(f => f.hospital_id);

    if (hospitalIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        totalPages: 0,
        currentPage: parseInt(page),
        totalVideos: 0
      });
    }

    // Get videos from followed hospitals
    const videos = await Video.find({
      hospital_id: { $in: hospitalIds },
      publish_status: 'published'
    })
      .populate('hospital_id', '_id name email phone whatsappNumber uniqueID location role')
      .sort({ isPriority: -1, priorityOrder: -1, published_at: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Video.countDocuments({
      hospital_id: { $in: hospitalIds },
      publish_status: 'published'
    });

    res.status(200).json({
      success: true,
      data: videos,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalVideos: count
    });
  } catch (error) {
    console.error('Get following feed error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get following feed',
      error: error.message
    });
  }
};

// ==================== ANALYTICS ====================

// Get video analytics
exports.getVideoAnalytics = async (req, res) => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Get share analytics
    const sharesByPlatform = await VideoShare.aggregate([
      { $match: { video_id: video._id } },
      {
        $group: {
          _id: '$share_platform',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get views over time
    const viewsOverTime = await VideoView.aggregate([
      { $match: { video_id: video._id } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        basic_stats: {
          views: video.views_count,
          likes: video.likes_count,
          comments: video.comments_count,
          shares: video.shares_count,
          bookmarks: video.bookmarks_count,
          average_session_time: video.average_session_time
        },
        view_by_area: video.view_by_area,
        viewer_demographics: video.viewer_demographics,
        shares_by_platform: sharesByPlatform,
        views_over_time: viewsOverTime
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get analytics',
      error: error.message
    });
  }
};

// Get hospital analytics
exports.getHospitalAnalytics = async (req, res) => {
  try {
    const { hospitalId } = req.params;

    // Get all videos by hospital
    const videos = await Video.find({ hospital_id: hospitalId });

    const totalViews = videos.reduce((sum, v) => sum + v.views_count, 0);
    const totalLikes = videos.reduce((sum, v) => sum + v.likes_count, 0);
    const totalComments = videos.reduce((sum, v) => sum + v.comments_count, 0);
    const totalShares = videos.reduce((sum, v) => sum + v.shares_count, 0);

    // Get follower count
    const followerCount = await HospitalFollow.countDocuments({ hospital_id: hospitalId });

    // Get follower growth over time
    const followerGrowth = await HospitalFollow.aggregate([
      { $match: { hospital_id: hospitalId } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        total_videos: videos.length,
        total_views: totalViews,
        total_likes: totalLikes,
        total_comments: totalComments,
        total_shares: totalShares,
        total_followers: followerCount,
        follower_growth: followerGrowth,
        top_videos: videos.sort((a, b) => b.views_count - a.views_count).slice(0, 5)
      }
    });
  } catch (error) {
    console.error('Get hospital analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get hospital analytics',
      error: error.message
    });
  }
};

// ==================== ADMIN VIDEO MODERATION ====================

// Get all videos for admin moderation
exports.getAllVideosForAdmin = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    let query = {};
    
    // Filter by status if provided
    if (status) {
      query.publish_status = status;
    }
    
    // Search in title, description, hospital name, doctor name
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { hospital_name: searchRegex },
        { doctor_name: searchRegex }
      ];
    }

    // Apply pagination and sorting
    // Always prioritize priority videos first, then sort by requested field
    const sortOption = {
      isPriority: -1,        // Priority videos first (true before false)
      priorityOrder: -1      // Higher priority order first
    };
    sortOption[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const videos = await Video.find(query)
      .populate('hospital_id', 'name email phone whatsappNumber uniqueID role')
      .sort(sortOption)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean(); // Use lean for faster queries and easier manipulation

    const count = await Video.countDocuments(query);
    
    // Add saves_count field for frontend compatibility (maps to bookmarks_count)
    const videosWithSaves = videos.map(video => ({
      ...video,
      saves_count: video.bookmarks_count || 0
    }));

    res.status(200).json({
      success: true,
      data: videosWithSaves,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalVideos: count
    });
  } catch (error) {
    console.error('Get all videos for admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get videos',
      error: error.message
    });
  }
};

// Get all comments for admin moderation
exports.getAllCommentsForAdmin = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    let query = {};
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }
    
    // Search in comment text, user name, video title
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { comment_text: searchRegex },
        { 'user_id.name': searchRegex },
        { 'video_id.title': searchRegex }
      ];
    }

    // Apply pagination and sorting
    const sortOption = {};
    sortOption[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const comments = await VideoComment.find(query)
      .populate('user_id', 'name email')
      .populate('video_id', 'title')
      .sort(sortOption)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await VideoComment.countDocuments(query);

    res.status(200).json({
      success: true,
      data: comments,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalComments: count
    });
  } catch (error) {
    console.error('Get all comments for admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get comments',
      error: error.message
    });
  }
};

// Update video status (admin moderation)
exports.updateVideoStatus = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { status, reason, isPriority, priorityOrder } = req.body;

    // At least one field should be provided
    if (!status && isPriority === undefined && priorityOrder === undefined) {
      return res.status(400).json({
        success: false,
        message: 'At least one field (status, isPriority, or priorityOrder) must be provided'
      });
    }

    const allowedStatuses = ['published', 'draft', 'rejected', 'scheduled'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Allowed statuses: published, draft, rejected, scheduled'
      });
    }

    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Update status and set published_at if status is published
    const updateData = {};
    
    if (status) {
      updateData.publish_status = status;
      if (status === 'published' && video.publish_status !== 'published') {
        updateData.published_at = new Date();
      }
    }
    
    if (reason) {
      updateData.rejection_reason = reason;
    }

    // Update priority fields
    if (isPriority !== undefined) {
      updateData.isPriority = isPriority;
    }
    
    if (priorityOrder !== undefined) {
      updateData.priorityOrder = priorityOrder;
    }

    Object.assign(video, updateData);
    await video.save();

    logger.info(`Video updated by admin: ${videoId}, isPriority: ${video.isPriority}, priorityOrder: ${video.priorityOrder}`);

    res.status(200).json({
      success: true,
      message: 'Video updated successfully',
      data: {
        video_id: video.video_id,
        publish_status: video.publish_status,
        isPriority: video.isPriority,
        priorityOrder: video.priorityOrder
      }
    });
  } catch (error) {
    console.error('Update video status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update video status',
      error: error.message
    });
  }
};

// Update comment status (admin moderation)
exports.updateCommentStatus = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { status, reason } = req.body;

    const allowedStatuses = ['approved', 'pending', 'rejected'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Allowed statuses: approved, pending, rejected'
      });
    }

    const comment = await VideoComment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Update status
    comment.status = status;
    if (reason) {
      comment.rejection_reason = reason;
    }
    
    await comment.save();

    res.status(200).json({
      success: true,
      message: 'Comment status updated successfully',
      data: comment
    });
  } catch (error) {
    console.error('Update comment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update comment status',
      error: error.message
    });
  }
};

// Get video moderation statistics
exports.getVideoStats = async (req, res) => {
  try {
    const [
      totalVideos,
      publishedVideos,
      pendingVideos,
      rejectedVideos,
      totalComments,
      approvedComments,
      pendingComments,
      rejectedComments
    ] = await Promise.all([
      Video.countDocuments(),
      Video.countDocuments({ publish_status: 'published' }),
      Video.countDocuments({ publish_status: 'pending' }), // Assuming there's a pending status
      Video.countDocuments({ publish_status: 'rejected' }),
      VideoComment.countDocuments(),
      VideoComment.countDocuments({ status: 'approved' }),
      VideoComment.countDocuments({ status: 'pending' }),
      VideoComment.countDocuments({ status: 'rejected' })
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalVideos,
        publishedVideos,
        pendingVideos,
        rejectedVideos,
        totalComments,
        approvedComments,
        pendingComments,
        rejectedComments
      }
    });
  } catch (error) {
    console.error('Get video stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get video stats',
      error: error.message
    });
  }
};

// Delete video (admin)
exports.deleteVideoByAdmin = async (req, res) => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Delete video and thumbnail files from server
    if (video.video_url && !video.video_url.startsWith('http')) {
      await deleteFile(video.video_url.replace(process.env.BASE_URL + '/', ''));
    }
    
    if (video.thumbnail && !video.thumbnail.startsWith('http')) {
      await deleteFile(video.thumbnail.replace(process.env.BASE_URL + '/', ''));
    }

    // Delete video from database
    await video.deleteOne();

    // Delete all related data
    await Promise.all([
      VideoLike.deleteMany({ video_id: videoId }),
      VideoComment.deleteMany({ video_id: videoId }),
      VideoShare.deleteMany({ video_id: videoId }),
      VideoView.deleteMany({ video_id: videoId }),
      VideoBookmark.deleteMany({ video_id: videoId })
    ]);

    res.status(200).json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Delete video by admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete video',
      error: error.message
    });
  }
};

// Delete comment (admin)
exports.deleteCommentByAdmin = async (req, res) => {
  try {
    const { commentId } = req.params;

    const comment = await VideoComment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Soft delete by marking as deleted
    comment.is_deleted = true;
    comment.comment_text = '[Deleted by admin]';
    await comment.save();

    // Update video comment count
    await Video.findByIdAndUpdate(comment.video_id, {
      $inc: { comments_count: -1 }
    });

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment by admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment',
      error: error.message
    });
  }
};

