const mongoose = require('mongoose');

const videoViewSchema = new mongoose.Schema({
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
  session_duration: {
    type: Number, // in seconds
    default: 0
  },
  distance_from_hospital: {
    type: Number, // in km
    default: 0
  },
  viewer_location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number] // [longitude, latitude]
  },
  completed_percentage: {
    type: Number, // 0-100
    default: 0
  }
}, {
  timestamps: true
});

// Index for view analytics
videoViewSchema.index({ video_id: 1, createdAt: -1 });
videoViewSchema.index({ user_id: 1, video_id: 1 });

module.exports = mongoose.model('VideoView', videoViewSchema);
