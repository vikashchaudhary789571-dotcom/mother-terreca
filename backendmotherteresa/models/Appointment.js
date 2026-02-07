const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
    // Patient Information (AppUser)
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AppUser',
        required: true
    },
    // Hospital/Clinic (Business User)
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Appointment Details
    appointmentDate: {
        type: Date,
        required: [true, 'Please provide appointment date']
    },
    // timeSlot is the booked slot string (e.g. '10:00-10:15')
    timeSlot: {
        type: String,
        required: [true, 'Please provide appointment time slot']
    },
    // legacy/optional field to preserve older data
    appointmentTime: {
        type: String
    },
    doctorName: {
        type: String,
        required: [true, 'Please provide doctor name']
    },
    // reference to the doctor (user) record
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    department: {
        type: String,
        required: [true, 'Please provide department']
    },
    appointmentType: {
        type: String,
        enum: ['OPD', 'Online', 'Emergency'],
        default: 'OPD'
    },
    // Patient Details
    // Denormalized patient snapshot (so appointment keeps patient details even if user profile changes)
    patientName: {
        type: String
    },
    patientPhone: {
        type: String
    },
    patientGender: {
        type: String,
        enum: ['male', 'female', 'other']
    },
    dateOfBirth: {
        type: Date
    },
    patientAge: {
        type: Number
    },
    patientWeight: {
        type: Number
    },
    problem: {
        type: String
    },
    symptoms: {
        type: String,
        required: [true, 'Please provide symptoms']
    },
    notes: {
        type: String
    },
    // Status Management
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'cancelled', 'completed', 'rescheduled'],
        default: 'pending'
    },
    // Booking Type - indicates if appointment was booked via hospital, clinic or direct doctor
    bookingType: {
        type: String,
        enum: ['hospital', 'clinic', 'doctor'],
        default: 'hospital'
    },
    // Cancellation
    cancellationReason: {
        type: String
    },
    cancelledBy: {
        type: String,
        enum: ['patient', 'provider']
    },
    cancelledAt: {
        type: Date
    },
    // Completion
    prescription: {
        type: String
    },
    diagnosis: {
        type: String
    },
    completedAt: {
        type: Date
    },
    // Payment
    consultationFee: {
        type: Number,
        default: 0
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'card', 'upi', 'coins']
    },
    coinsUsed: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Index for faster queries
appointmentSchema.index({ patient: 1, appointmentDate: -1 });
appointmentSchema.index({ provider: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
