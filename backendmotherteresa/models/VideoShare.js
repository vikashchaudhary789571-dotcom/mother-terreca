const mongoose = require('mongoose');

const videoShareSchema = new mongoose.Schema({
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
  share_platform: {
    type: String,
    enum: ['whatsapp', 'whatsapp_status', 'facebook', 'instagram', 'twitter', 'copy_link', 'other'],
    default: 'other'
  },
  share_type: {
    type: String,
    enum: ['direct', 'story', 'status'],
    default: 'direct'
  }
}, {
  timestamps: true
});

// Index for share analytics
videoShareSchema.index({ video_id: 1, createdAt: -1 });
videoShareSchema.index({ user_id: 1, createdAt: -1 });

module.exports = mongoose.model('VideoShare', videoShareSchema);
