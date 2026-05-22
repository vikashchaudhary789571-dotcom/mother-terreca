const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const paymentCardSchema = new mongoose.Schema({
  appUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AppUser',
    required: true,
    unique: true // One card per app user
  },
  cardId: {
    type: String,
    required: true,
    unique: true
  },
  pin: {
    type: String,
    required: true // 4-digit hashed PIN
  },
  plainPin: {
    type: String,
    default: null // Plain 4-digit PIN for display
  },
  frontImage: {
    type: String,
    default: null // Path to front image of card
  },
  backImage: {
    type: String,
    default: null // Path to back image of card
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Hash PIN before saving
paymentCardSchema.pre('save', async function() {
  if (!this.isModified('pin')) {
    return;
  }
  
  // Store plain PIN before hashing
  this.plainPin = this.pin;
  
  const salt = await bcrypt.genSalt(10);
  this.pin = await bcrypt.hash(this.pin, salt);
});

// Method to verify PIN
paymentCardSchema.methods.verifyPin = async function(enteredPin) {
  return await bcrypt.compare(enteredPin, this.pin);
};

const PaymentCard = mongoose.model('PaymentCard', paymentCardSchema);

module.exports = PaymentCard;
