const mongoose = require('mongoose');

const supportQuerySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters']
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'resolved', 'cancelled'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  queryType: {
    type: String,
    enum: ['normal', 'client_rupees'],
    default: 'normal'
  },
  adminResponse: {
    type: String,
    trim: true
  },
  respondedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  respondedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
supportQuerySchema.index({ user: 1, createdAt: -1 });
supportQuerySchema.index({ status: 1 });
supportQuerySchema.index({ priority: 1 });
supportQuerySchema.index({ queryType: 1 });

module.exports = mongoose.model('SupportQuery', supportQuerySchema);
