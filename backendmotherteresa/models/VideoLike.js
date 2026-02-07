const mongoose = require('mongoose');

const videoLikeSchema = new mongoose.Schema({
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

// Ensure one like per user per video
videoLikeSchema.index({ video_id: 1, user_id: 1 }, { unique: true });

module.exports = mongoose.model('VideoLike', videoLikeSchema);
