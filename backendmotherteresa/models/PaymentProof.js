const mongoose = require('mongoose');

const paymentProofSchema = new mongoose.Schema({
  appUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AppUser',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  transactionId: {
    type: String,
    trim: true
  },
  paymentMethod: {
    type: String,
    enum: ['upi', 'bank_transfer', 'card', 'cash', 'other'],
    default: 'upi'
  },
  paymentScreenshot: {
    type: String, // filename of uploaded image
  },
  notes: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminNotes: {
    type: String,
    trim: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  reviewedAt: {
    type: Date
  },
  coinsAdded: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for faster queries
paymentProofSchema.index({ appUser: 1, status: 1 });
paymentProofSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('PaymentProof', paymentProofSchema);
