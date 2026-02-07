const mongoose = require('mongoose');

const hospitalFollowSchema = new mongoose.Schema({
  hospital_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AppUser',
    required: true
  },
  follower_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AppUser',
    required: true
  }
}, {
  timestamps: true
});

// Ensure one follow per user per hospital
hospitalFollowSchema.index({ hospital_id: 1, follower_id: 1 }, { unique: true });

// Index for counting followers
hospitalFollowSchema.index({ hospital_id: 1, createdAt: -1 });

// Index for user's following list
hospitalFollowSchema.index({ follower_id: 1, createdAt: -1 });

module.exports = mongoose.model('HospitalFollow', hospitalFollowSchema);
