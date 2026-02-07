const { body, param } = require('express-validator');

// Create appointment by provider validation
exports.createAppointmentByProviderValidation = [
    body('patientPhone').notEmpty().withMessage('Patient phone is required')
        .matches(/^[+]?[0-9]{10,15}$/).withMessage('Invalid phone number format'),
    body('patientName').notEmpty().withMessage('Patient name is required'),
    body('appointmentDate').notEmpty().withMessage('Appointment date is required'),
    body('timeSlot').notEmpty().withMessage('Appointment time slot is required'),
    body('doctorName').notEmpty().withMessage('Doctor name is required'),
    body('department').notEmpty().withMessage('Department is required'),
    body('symptoms').notEmpty().withMessage('Symptoms are required'),
    body('patientGender').optional().isIn(['male','female','other']),
    body('dateOfBirth').optional().isISO8601(),
    body('patientAge').optional().isInt({ min: 0 }),
    body('patientWeight').optional().isFloat({ min: 0 })
];

// Create appointment validation
exports.createAppointmentValidation = [
    body('appointmentDate').notEmpty().withMessage('Appointment date is required'),
    body('timeSlot').notEmpty().withMessage('Appointment time slot is required'),
    body('doctorId').notEmpty().withMessage('Doctor ID is required'),
    body('symptoms').notEmpty().withMessage('Symptoms are required')
];

// Create appointment by hospital validation
exports.createAppointmentByHospitalValidation = [
    body('hospitalId').notEmpty().withMessage('Hospital ID is required'),
    body('doctorId').notEmpty().withMessage('Doctor ID is required'),
    body('appointmentDate').notEmpty().withMessage('Appointment date is required'),
    body('timeSlot').notEmpty().withMessage('Appointment time slot is required'),
    body('symptoms').notEmpty().withMessage('Symptoms are required'),
    body('patientName').optional(),
    body('patientPhone').optional(),
    body('patientGender').optional().isIn(['male','female','other']),
    body('dateOfBirth').optional().isISO8601(),
    body('patientAge').optional().isInt({ min: 0 }),
    body('patientWeight').optional().isFloat({ min: 0 }),
    body('problem').optional()
];

// Get hospital doctors validation
exports.getHospitalDoctorsValidation = [
    param('hospitalId').isMongoId().withMessage('Invalid hospital ID')
];

// Update status validation
exports.updateStatusValidation = [
    param('id').isMongoId().withMessage('Invalid appointment ID'),
    body('status').isIn(['pending', 'confirmed', 'cancelled', 'completed', 'rescheduled'])
        .withMessage('Invalid status')
];

// Cancel appointment validation
exports.cancelAppointmentValidation = [
    param('id').isMongoId().withMessage('Invalid appointment ID'),
    body('reason').notEmpty().withMessage('Cancellation reason is required')
];

// Reschedule validation
exports.rescheduleAppointmentValidation = [
    param('id').isMongoId().withMessage('Invalid appointment ID'),
    body('appointmentDate').notEmpty().withMessage('New appointment date is required'),
    body('timeSlot').notEmpty().withMessage('New appointment time slot is required')
];
