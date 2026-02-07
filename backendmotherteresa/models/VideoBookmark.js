const mongoose = require('mongoose');

const videoBookmarkSchema = new mongoose.Schema({
  video_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video',
    required: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AppUser',
    required: true
  }
}, {
  timestamps: true
});

// Ensure one bookmark per user per video
videoBookmarkSchema.index({ video_id: 1, user_id: 1 }, { unique: true });

// Index for fetching user's bookmarks
videoBookmarkSchema.index({ user_id: 1, createdAt: -1 });

module.exports = mongoose.model('VideoBookmark', videoBookmarkSchema);
