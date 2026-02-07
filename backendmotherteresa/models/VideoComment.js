const mongoose = require('mongoose');

const videoCommentSchema = new mongoose.Schema({
  video_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video',
    required: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AppUser',
    required: true
  },
  comment_text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  parent_comment_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VideoComment',
    default: null // For nested replies
  },
  likes_count: {
    type: Number,
    default: 0
  },
  is_deleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for fetching comments by video
videoCommentSchema.index({ video_id: 1, createdAt: -1 });

// Index for nested replies
videoCommentSchema.index({ parent_comment_id: 1 });

module.exports = mongoose.model('VideoComment', videoCommentSchema);
