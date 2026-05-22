const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  video_id: {
    type: String,
    unique: true,
    required: true,
    default: function() {
      return 'VID' + Date.now() + Math.random().toString(36).substr(2, 9);
    }
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  hospital_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  hospital_name: {
    type: String,
    required: true
  },
  hospital_phone: {
    type: String,
    trim: true
  },
  hospital_whatsapp: {
    type: String,
    trim: true
  },
  doctor_name: {
    type: String,
    trim: true
  },
  doctor_degree: {
    type: String,
    trim: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    },
    address: {
      type: String,
      required: true
    }
  },
  city: {
    type: String,
    trim: true,
    index: true // Index for fast city-based filtering
  },
  visibility_radius_km: {
    type: Number,
    default: 10,
    enum: [5, 10, 50, 100, 500] // Predefined visibility options
  },
  tags: [{
    type: String,
    trim: true
  }],
  thumbnail: {
    type: String,
    required: true
  },
  video_url: {
    type: String,
    required: true
  },
  duration: {
    type: Number, // in seconds
    required: true
  },
  publish_status: {
    type: String,
    enum: ['draft', 'published', 'scheduled', 'expired'],
    default: 'draft'
  },
  published_at: {
    type: Date
  },
  scheduled_at: {
    type: Date
  },
  end_date: {
    type: Date,
    default: null // Video expiry date - auto changes to draft when expired
  },
  is_promoted: {
    type: Boolean,
    default: false // Paid feature for wider radius
  },
  promoted_radius_km: {
    type: Number,
    default: 0
  },
  isPriority: {
    type: Boolean,
    default: false // Admin can mark videos as priority to show first
  },
  priorityOrder: {
    type: Number,
    default: 0 // Higher number = higher priority
  },
  // Analytics fields
  views_count: {
    type: Number,
    default: 0
  },
  likes_count: {
    type: Number,
    default: 0
  },
  comments_count: {
    type: Number,
    default: 0
  },
  shares_count: {
    type: Number,
    default: 0
  },
  bookmarks_count: {
    type: Number,
    default: 0
  },
  // View analytics breakdown
  view_by_area: [{
    distance_range: String, // e.g., "0-5km", "5-10km"
    count: Number
  }],
  viewer_demographics: {
    age_groups: [{
      range: String, // e.g., "18-25", "26-35"
      count: Number
    }],
    gender: [{
      type: String,
      count: Number
    }]
  },
  average_session_time: {
    type: Number,
    default: 0 // in seconds
  }
}, {
  timestamps: true
});

// Index for geo-spatial queries
videoSchema.index({ 'location': '2dsphere' });

// Index for filtering by tags and status
videoSchema.index({ tags: 1, publish_status: 1 });

// Index for hospital videos
videoSchema.index({ hospital_id: 1, publish_status: 1, createdAt: -1 });

// Index for published date
videoSchema.index({ published_at: -1 });

module.exports = mongoose.model('Video', videoSchema);
