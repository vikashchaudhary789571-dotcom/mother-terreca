const mongoose = require('mongoose');

const freeCampSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  specializations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Specialization' }],
  date: { type: Date, required: true },
  time: { type: String }, // e.g., "09:00 - 17:00"
  campType: { type: String, default: 'General' }, // General, Eye Care, Cardiology, etc.
  maxParticipants: { type: Number }, // Maximum number of participants allowed
  phone: { type: String }, // Contact phone number
  location: {
    address: { type: String },
    district: { type: String },
    state: { type: String },
    pincode: { type: String },
    country: { type: String, default: 'India' }
  },
  images: [{ type: String }], // Array of image file paths
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  registrations: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'AppUser' },
    name: { type: String, required: true },
    number: { type: String, required: true },
    age: { type: Number, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    disease: { type: String, required: true },
    city: { type: String, default: '' },
    pincode: { type: String, default: '' }
  }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('FreeCamp', freeCampSchema);




// const mongoose = require('mongoose');

// const freeCampSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   description: { type: String },
//   hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
//   date: { type: Date, required: true },
//   location: {
//     address: { type: String },
//     district: { type: String },
//     state: { type: String },
//     pincode: { type: String },
//     country: { type: String, default: 'India' }
//   },
//   images: [{ type: String }], // Array of image file paths
//   createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//   registrations: [{
//     user: { type: mongoose.Schema.Types.ObjectId, ref: 'AppUser' },
//     name: { type: String, required: true },
//     number: { type: String, required: true },
//     age: { type: Number, required: true },
//     gender: { type: String, enum: ['male', 'female', 'other'], required: true },
//     disease: { type: String } // optional
//   }],
//   isActive: { type: Boolean, default: true }
// }, { timestamps: true });

// module.exports = mongoose.model('FreeCamp', freeCampSchema);
