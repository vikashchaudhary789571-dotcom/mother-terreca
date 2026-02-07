const mongoose = require('mongoose');

const bankDetailsSchema = new mongoose.Schema({
  accountHolderName: {
    type: String,
    required: [true, 'Account holder name is required'],
    trim: true
  },
  bankName: {
    type: String,
    required: [true, 'Bank name is required'],
    trim: true
  },
  accountNumber: {
    type: String,
    required: [true, 'Account number is required'],
    trim: true
  },
  ifscCode: {
    type: String,
    required: [true, 'IFSC code is required'],
    uppercase: true,
    trim: true
  },
  branch: {
    type: String,
    trim: true
  },
  accountType: {
    type: String,
    enum: ['savings', 'current'],
    default: 'current'
  },
  upiId: {
    type: String,
    trim: true
  },
  qrCodeImage: {
    type: String // File path for QR code image
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for faster queries
bankDetailsSchema.index({ isActive: 1 });

module.exports = mongoose.model('BankDetails', bankDetailsSchema);
