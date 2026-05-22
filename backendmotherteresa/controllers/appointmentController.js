const Appointment = require('../models/Appointment');
const AppUser = require('../models/AppUser');
const User = require('../models/User');

// @desc    Create appointment by provider (Hospital/Clinic side)
// @route   POST /api/appointments/provider-book
// @access  Private (Provider)
exports.createAppointmentByProvider = async (req, res) => {
    try {
        const {
            patientPhone,
            patientName,
            patientEmail,
            appointmentDate,
            timeSlot,
            appointmentTime,
            doctorName,
            doctorId,
            department,
            appointmentType,
            symptoms,
            consultationFee,
            patientGender,
            dateOfBirth,
            patientAge,
            patientWeight,
            problem
        } = req.body;

        // Find or create patient by phone AND name
        // Normalize phone number (remove +91 or country code, keep last 10 digits)
        const normalizedPhone = patientPhone.replace(/\D/g, '').slice(-10);
        
        // Try to find existing user by phone AND name (to allow multiple users with same phone)
        let patient = await AppUser.findOne({ 
            phone: normalizedPhone,
            name: patientName 
        });
        
        if (!patient) {
            // Create new app user if doesn't exist
            // Generate random password (user can reset later)
            const tempPassword = Math.random().toString(36).slice(-8) + 'Aa1!';
            
            // Generate unique email if not provided
            // Use timestamp to ensure uniqueness when multiple users share same phone
            const uniqueEmail = patientEmail || `patient${normalizedPhone}_${Date.now()}@motherteresa.temp`;
            
            patient = await AppUser.create({
                name: patientName,
                phone: normalizedPhone,
                email: uniqueEmail,
                password: tempPassword,
                isVerified: false
            });
        }

        // Set bookingType based on provider role
        const bookingType = req.user.role === 'hospital' ? 'hospital' : 
                           req.user.role === 'clinic' ? 'clinic' : 'hospital';

        // Create appointment with provider as req.user._id
        const appointment = await Appointment.create({
            patient: patient._id,
            provider: req.user._id,
            appointmentDate,
            timeSlot,
            appointmentTime,
            doctorName,
            doctorId,
            department,
            appointmentType,
            bookingType,
            symptoms,
            consultationFee: consultationFee || 0,
            status: 'pending',
            // denormalized patient snapshot
            patientName: patientName || patient.name,
            patientPhone: normalizedPhone,
            patientGender: patientGender || patient.gender,
            dateOfBirth: dateOfBirth || patient.dateOfBirth,
            patientAge: patientAge || patient.age,
            patientWeight: patientWeight,
            problem
        });

        // Populate patient and provider details
        await appointment.populate('patient', 'name email phone referralCode');
        await appointment.populate('provider', 'name email phone role');

        res.status(201).json({
            success: true,
            message: 'Appointment created successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Create appointment by provider error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating appointment',
            error: error.message
        });
    }
};

// @desc    Create appointment (Patient side)
// @route   POST /api/appointments
// @access  Private (AppUser)
exports.createAppointment = async (req, res) => {
    try {
        const {
            provider,
            appointmentDate,
            timeSlot,
            appointmentTime,
            doctorName,
            doctorId,
            department,
            appointmentType,
            symptoms,
            consultationFee,
            patientName,
            patientPhone,
            patientGender,
            dateOfBirth,
            patientAge,
            patientWeight,
            problem
        } = req.body;

        let finalProvider = provider;
        let providerUser = null;
        let bookingType = null; // Will be set based on provider role or doctor selection

        // If provider not provided, find it from doctorId
        if (!finalProvider && doctorId) {
            // Search for the provider that has this doctor
            const hospitals = await User.find({ 
                role: 'hospital',
                'hospitalDetails.doctors._id': doctorId 
            });
            const clinics = await User.find({ 
                role: 'clinic',
                'clinicDetails.doctors._id': doctorId 
            });
            
            const foundProvider = hospitals[0] || clinics[0];
            if (foundProvider) {
                finalProvider = foundProvider._id;
                providerUser = foundProvider;
                // Set bookingType based on found provider's role (doctor selected but we found their provider)
                bookingType = providerUser.role === 'hospital' ? 'hospital' : 
                             providerUser.role === 'clinic' ? 'clinic' : 'doctor';
            } else {
                return res.status(404).json({
                    success: false,
                    message: 'Doctor not found in any hospital/clinic'
                });
            }
        } else if (finalProvider) {
            // Verify provider exists
            providerUser = await User.findById(finalProvider);
            if (!providerUser) {
                return res.status(404).json({
                    success: false,
                    message: 'Hospital/Clinic not found'
                });
            }
            // Set bookingType based on provider role
            bookingType = providerUser.role === 'hospital' ? 'hospital' : 
                         providerUser.role === 'clinic' ? 'clinic' : 'hospital';
        } else {
            return res.status(400).json({
                success: false,
                message: 'Either provider or doctorId is required'
            });
        }

        // Fetch doctor details from provider's doctors array
        let doctorDetails = null;
        let finalDoctorName = doctorName;
        let finalDepartment = department;
        let finalConsultationFee = consultationFee || 0;

        if (doctorId) {
            // Find doctor in hospital or clinic details
            const doctorsList = providerUser.role === 'hospital' 
                ? providerUser.hospitalDetails?.doctors 
                : providerUser.clinicDetails?.doctors;
            
            if (doctorsList) {
                doctorDetails = doctorsList.find(doc => doc._id.toString() === doctorId);
                if (doctorDetails) {
                    finalDoctorName = doctorDetails.name;
                    finalDepartment = doctorDetails.specialization?.name || doctorDetails.designation || department || 'General';
                    finalConsultationFee = doctorDetails.consultationFee || consultationFee || 0;
                }
            }
        }

        // Create appointment
        const appointment = await Appointment.create({
            patient: req.user._id,
            provider: finalProvider,
            appointmentDate,
            timeSlot,
            appointmentTime,
            doctorName: finalDoctorName,
            doctorId,
            department: finalDepartment,
            appointmentType,
            bookingType, // Add booking type
            symptoms,
            consultationFee: finalConsultationFee,
            status: 'pending',
            // Patient details - use from request body if provided, else from authenticated user
            patientName: patientName || req.user.name,
            patientPhone: patientPhone || req.user.phone,
            patientGender: patientGender || req.user.gender,
            dateOfBirth: dateOfBirth || req.user.dateOfBirth,
            patientAge: patientAge || req.user.age,
            patientWeight: patientWeight,
            problem
        });

        // Populate patient and provider details
        await appointment.populate('patient', 'name email phone referralCode');
        await appointment.populate('provider', 'name email phone role');

        res.status(201).json({
            success: true,
            message: 'Appointment booked successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Create appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating appointment',
            error: error.message
        });
    }
};

// Get doctors for a specific hospital/clinic
exports.getHospitalDoctors = async (req, res) => {
    try {
        const { hospitalId } = req.params;
        
        // Validate hospital exists
        const hospital = await User.findById(hospitalId);
        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        if (hospital.role !== 'hospital' && hospital.role !== 'clinic') {
            return res.status(400).json({
                success: false,
                message: 'Provided ID is not a hospital or clinic'
            });
        }

        // Get doctors from hospital/clinic details
        const doctors = hospital.role === 'hospital' 
            ? hospital.hospitalDetails?.doctors || []
            : hospital.clinicDetails?.doctors || [];

        // Filter active doctors
        const activeDoctors = doctors.filter(doctor => doctor.isActive !== false);

        // Get all specializations for this hospital
        const specializations = hospital.role === 'hospital' 
            ? hospital.hospitalDetails?.specializations || []
            : hospital.clinicDetails?.specialities || [];

        res.status(200).json({
            success: true,
            data: {
                doctors: activeDoctors,
                specializations: specializations,
                hospitalName: hospital.name,
                hospitalId: hospital._id
            }
        });
    } catch (error) {
        console.error('Get hospital doctors error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors',
            error: error.message
        });
    }
};

// Create appointment by selecting hospital and doctor
exports.createAppointmentByHospital = async (req, res) => {
    try {
        const {
            hospitalId,
            doctorId,
            appointmentDate,
            timeSlot,
            appointmentTime,
            appointmentType,
            symptoms,
            consultationFee,
            patientName,
            patientPhone,
            patientGender,
            dateOfBirth,
            patientAge,
            patientWeight,
            problem
        } = req.body;

        // Validate hospital exists
        const hospital = await User.findById(hospitalId);
        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        if (hospital.role !== 'hospital' && hospital.role !== 'clinic') {
            return res.status(400).json({
                success: false,
                message: 'Provided ID is not a hospital or clinic'
            });
        }

        // Find doctor in hospital/clinic details
        let doctorDetails = null;
        const doctorsList = hospital.role === 'hospital' 
            ? hospital.hospitalDetails?.doctors 
            : hospital.clinicDetails?.doctors;
        
        if (doctorsList) {
            doctorDetails = doctorsList.find(doc => doc._id.toString() === doctorId);
        }

        if (!doctorDetails) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found in this hospital/clinic'
            });
        }

        // Set bookingType based on hospital role
        const bookingType = hospital.role === 'hospital' ? 'hospital' : 
                           hospital.role === 'clinic' ? 'clinic' : 'hospital';

        // Create appointment
        const appointment = await Appointment.create({
            patient: req.user._id,
            provider: hospitalId,
            appointmentDate,
            timeSlot,
            appointmentTime,
            doctorName: doctorDetails.name,
            doctorId: doctorId,
            department: doctorDetails.specialization?.name || doctorDetails.designation || 'General',
            appointmentType: appointmentType || 'OPD',
            bookingType,
            symptoms,
            consultationFee: doctorDetails.consultationFee || consultationFee || 0,
            status: 'pending',
            // Patient details - use from request body if provided, else from authenticated user
            patientName: patientName || req.user.name,
            patientPhone: patientPhone || req.user.phone,
            patientGender: patientGender || req.user.gender,
            dateOfBirth: dateOfBirth || req.user.dateOfBirth,
            patientAge: patientAge || req.user.age,
            patientWeight: patientWeight,
            problem
        });

        // Populate patient and provider details
        await appointment.populate('patient', 'name email phone referralCode');
        await appointment.populate('provider', 'name email phone role');

        res.status(201).json({
            success: true,
            message: 'Appointment booked successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Create appointment by hospital error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating appointment',
            error: error.message
        });
    }
};

// @desc    Get all appointments for patient
// @route   GET /api/appointments/my-appointments
// @access  Private (AppUser)
exports.getMyAppointments = async (req, res) => {
    try {
        const { status, from, to, page = 1, limit = 10 } = req.query;

        const query = { patient: req.user._id };

        if (status) {
            query.status = status;
        }

        if (from && to) {
            query.appointmentDate = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        const appointments = await Appointment.find(query)
            .populate('provider', 'name email phone role address hospitalDetails clinicDetails medicalStoreDetails')
            .populate('doctorId', 'name specialization')
            .sort({ appointmentDate: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .lean(); // Convert to plain objects

        const count = await Appointment.countDocuments(query);

        // Enhance appointments with appointment type information
        const enhancedAppointments = appointments.map(appointment => {
            // appointment is already a plain object due to .lean()
            
            // Determine appointment type (doctor or hospital)
            if (appointment.doctorId) {
                appointment.appointmentWith = 'doctor';
                appointment.doctorInfo = {
                    name: appointment.doctorId.name,
                    specialization: appointment.doctorId.specialization
                };
            } else {
                appointment.appointmentWith = 'hospital';
                appointment.hospitalInfo = {
                    name: appointment.provider.name,
                    role: appointment.provider.role
                };
            }
            
            return appointment;
        });

        res.status(200).json({
            success: true,
            data: enhancedAppointments,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            total: count
        });
    } catch (error) {
        console.error('Get my appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointments',
            error: error.message
        });
    }
};

// @desc    Get all appointments for hospital/clinic
// @route   GET /api/appointments/provider-appointments
// @access  Private (User - Hospital/Clinic)
exports.getProviderAppointments = async (req, res) => {
    try {
        const { status, from, to, page = 1, limit = 10 } = req.query;

        console.log('🔍 [GET Provider Appointments] Request:', {
            providerId: req.user._id,
            providerName: req.user.name,
            filters: { status, from, to, page, limit }
        });

        const query = { provider: req.user._id };

        if (status) {
            query.status = status;
        }

        if (from && to) {
            query.appointmentDate = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        console.log('📋 Query:', query);

        const appointments = await Appointment.find(query)
            .populate('patient', 'name email phone referralCode')
            .sort({ appointmentDate: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .lean(); // Convert to plain JavaScript objects for better performance

        const count = await Appointment.countDocuments(query);

        console.log('✅ Found', appointments.length, 'appointments out of', count, 'total');
        console.log('📋 Sample appointment:', appointments[0] ? {
            _id: appointments[0]._id,
            patientName: appointments[0].patientName,
            patientPhone: appointments[0].patientPhone,
            patient: appointments[0].patient,
            status: appointments[0].status,
            appointmentDate: appointments[0].appointmentDate
        } : 'No appointments');

        res.status(200).json({
            success: true,
            data: appointments,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            total: count
        });
    } catch (error) {
        console.error('❌ Get provider appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointments',
            error: error.message
        });
    }
};

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
exports.getAppointmentById = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id)
            .populate('provider', 'name email phone role address');

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Check if user has access to this appointment
        const userId = req.user._id.toString();
        const patientId = appointment.patient.toString();
        const providerId = appointment.provider._id.toString();

        if (userId !== patientId && userId !== providerId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this appointment'
            });
        }

        // Return appointment with patient details from appointment fields (not from populated patient)
        res.status(200).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        console.error('Get appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointment',
            error: error.message
        });
    }
};

// @desc    Update appointment status (Provider side)
// @route   PUT /api/appointments/:id/status
// @access  Private (User - Hospital/Clinic)
exports.updateAppointmentStatus = async (req, res) => {
    try {
        const { status, prescription, diagnosis } = req.body;

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Verify provider ownership
        if (appointment.provider.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this appointment'
            });
        }

        appointment.status = status;

        if (status === 'completed') {
            appointment.completedAt = new Date();
            if (prescription) appointment.prescription = prescription;
            if (diagnosis) appointment.diagnosis = diagnosis;
        }

        await appointment.save();

        res.status(200).json({
            success: true,
            message: 'Appointment status updated successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Update appointment status error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating appointment status',
            error: error.message
        });
    }
};

// @desc    Cancel appointment
// @route   PUT /api/appointments/:id/cancel
// @access  Private
exports.cancelAppointment = async (req, res) => {
    try {
        const { reason } = req.body;

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Check if user has access
        const userId = req.user._id.toString();
        const isPatient = appointment.patient.toString() === userId;
        const isProvider = appointment.provider.toString() === userId;

        if (!isPatient && !isProvider) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to cancel this appointment'
            });
        }

        appointment.status = 'cancelled';
        appointment.cancellationReason = reason;
        appointment.cancelledBy = isPatient ? 'patient' : 'provider';
        appointment.cancelledAt = new Date();

        await appointment.save();

        res.status(200).json({
            success: true,
            message: 'Appointment cancelled successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Cancel appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error cancelling appointment',
            error: error.message
        });
    }
};

// @desc    Reschedule appointment
// @route   PUT /api/appointments/:id/reschedule
// @access  Private
exports.rescheduleAppointment = async (req, res) => {
    try {
        const { appointmentDate, timeSlot, appointmentTime } = req.body;

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Check if user has access
        const userId = req.user._id.toString();
        const isPatient = appointment.patient.toString() === userId;
        const isProvider = appointment.provider.toString() === userId;

        if (!isPatient && !isProvider) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to reschedule this appointment'
            });
        }

        appointment.appointmentDate = appointmentDate;
        appointment.timeSlot = timeSlot;
        appointment.appointmentTime = appointmentTime;
        appointment.status = 'rescheduled';

        await appointment.save();

        res.status(200).json({
            success: true,
            message: 'Appointment rescheduled successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Reschedule appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error rescheduling appointment',
            error: error.message
        });
    }
};

// @desc    Delete appointment
// @route   DELETE /api/appointments/:id
// @access  Private
exports.deleteAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Only allow deletion by patient or provider
        const userId = req.user._id.toString();
        const isPatient = appointment.patient.toString() === userId;
        const isProvider = appointment.provider.toString() === userId;

        if (!isPatient && !isProvider) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this appointment'
            });
        }

        await appointment.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Appointment deleted successfully'
        });
    } catch (error) {
        console.error('Delete appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting appointment',
            error: error.message
        });
    }
};

// @desc    Get appointment stats for provider
// @route   GET /api/appointments/provider-stats
// @access  Private (User - Hospital/Clinic)
exports.getProviderStats = async (req, res) => {
    try {
        const providerId = req.user._id;

        console.log('📊 [GET Provider Stats] Request:', {
            providerId,
            providerName: req.user.name,
            providerRole: req.user.role
        });

        const [
            totalAppointments,
            pendingAppointments,
            confirmedAppointments,
            completedAppointments,
            cancelledAppointments,
            rescheduledAppointments,
            todayAppointments
        ] = await Promise.all([
            Appointment.countDocuments({ provider: providerId }),
            Appointment.countDocuments({ provider: providerId, status: 'pending' }),
            Appointment.countDocuments({ provider: providerId, status: 'confirmed' }),
            Appointment.countDocuments({ provider: providerId, status: 'completed' }),
            Appointment.countDocuments({ provider: providerId, status: 'cancelled' }),
            Appointment.countDocuments({ provider: providerId, status: 'rescheduled' }),
            Appointment.countDocuments({
                provider: providerId,
                appointmentDate: {
                    $gte: new Date().setHours(0, 0, 0, 0),
                    $lt: new Date().setHours(23, 59, 59, 999)
                }
            })
        ]);

        const stats = {
            total: totalAppointments,
            pending: pendingAppointments,
            confirmed: confirmedAppointments,
            completed: completedAppointments,
            cancelled: cancelledAppointments,
            rescheduled: rescheduledAppointments,
            today: todayAppointments
        };

        console.log('✅ Stats calculated:', stats);

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Get provider stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching stats',
            error: error.message
        });
    }
};

// ============ ADMIN ROUTES ============

// @desc    Get all appointments (Admin)
// @route   GET /api/admin/appointments
// @access  Private (Admin)
exports.getAllAppointmentsAdmin = async (req, res) => {
    try {
        const { status, provider, patient, date, page = 1, limit = 50, search, providerType } = req.query;

        const query = {};

        // Filter by status
        if (status) {
            query.status = status;
        }

        // Filter by provider (hospital/clinic)
        if (provider) {
            query.provider = provider;
        }

        // Filter by patient
        if (patient) {
            query.patient = patient;
        }

        // Filter by date
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            query.appointmentDate = { $gte: startDate, $lte: endDate };
        }

        // Filter by provider type (hospital or clinic)
        if (providerType && (providerType === 'hospital' || providerType === 'clinic')) {
            const providersByType = await User.find({
                role: providerType
            }).select('_id');
            
            const providerTypeIds = providersByType.map(p => p._id);
            query.provider = { $in: providerTypeIds };
        }

        // Search by patient name, phone, doctor name, or provider name
        if (search) {
            // First, find providers whose name or business name matches the search term
            const providers = await User.find({
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { businessName: { $regex: search, $options: 'i' } }
                ],
                role: { $in: ['hospital', 'clinic'] }
            }).select('_id');
            
            const providerIds = providers.map(p => p._id);

            query.$or = [
                { patientName: { $regex: search, $options: 'i' } },
                { patientPhone: { $regex: search, $options: 'i' } },
                { doctorName: { $regex: search, $options: 'i' } },
                { provider: { $in: providerIds } }
            ];
        }

        const skip = (page - 1) * limit;

        const appointments = await Appointment.find(query)
            .populate('provider', 'name email phone businessName role')
            .populate('doctorId', 'name specialization')
            .sort({ appointmentDate: -1, createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Appointment.countDocuments(query);

        res.status(200).json({
            success: true,
            count: appointments.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: appointments
        });
    } catch (error) {
        console.error('Admin get all appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointments',
            error: error.message
        });
    }
};

// @desc    Get appointment statistics (Admin)
// @route   GET /api/admin/appointments/stats
// @access  Private (Admin)
exports.getAppointmentStatsAdmin = async (req, res) => {
    try {
        const [
            totalAppointments,
            pendingAppointments,
            confirmedAppointments,
            completedAppointments,
            cancelledAppointments,
            todayAppointments,
            thisWeekAppointments,
            thisMonthAppointments
        ] = await Promise.all([
            Appointment.countDocuments(),
            Appointment.countDocuments({ status: 'pending' }),
            Appointment.countDocuments({ status: 'confirmed' }),
            Appointment.countDocuments({ status: 'completed' }),
            Appointment.countDocuments({ status: 'cancelled' }),
            Appointment.countDocuments({
                appointmentDate: {
                    $gte: new Date().setHours(0, 0, 0, 0),
                    $lt: new Date().setHours(23, 59, 59, 999)
                }
            }),
            Appointment.countDocuments({
                createdAt: {
                    $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                }
            }),
            Appointment.countDocuments({
                createdAt: {
                    $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
                }
            })
        ]);

        // Top providers by appointments
        const topProviders = await Appointment.aggregate([
            {
                $group: {
                    _id: '$provider',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        await User.populate(topProviders, { path: '_id', select: 'name businessName role' });

        res.status(200).json({
            success: true,
            data: {
                total: totalAppointments,
                pending: pendingAppointments,
                confirmed: confirmedAppointments,
                completed: completedAppointments,
                cancelled: cancelledAppointments,
                today: todayAppointments,
                thisWeek: thisWeekAppointments,
                thisMonth: thisMonthAppointments,
                topProviders: topProviders.map(p => ({
                    provider: p._id,
                    count: p.count
                }))
            }
        });
    } catch (error) {
        console.error('Admin get appointment stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};

// @desc    Get appointment by ID (Admin)
// @route   GET /api/admin/appointments/:id
// @access  Private (Admin)
exports.getAppointmentByIdAdmin = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id)
            .populate('provider', 'name email phone businessName role address city state')
            .populate('doctorId', 'name email specialization');

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        res.status(200).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        console.error('Admin get appointment by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointment',
            error: error.message
        });
    }
};

// @desc    Update appointment (Admin)
// @route   PUT /api/admin/appointments/:id
// @access  Private (Admin)
exports.updateAppointmentAdmin = async (req, res) => {
    try {
        const { status, notes } = req.body;

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        if (status) {
            appointment.status = status;
        }

        if (notes) {
            appointment.notes = notes;
        }

        await appointment.save();

        res.status(200).json({
            success: true,
            message: 'Appointment updated successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Admin update appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating appointment',
            error: error.message
        });
    }
};

// @desc    Delete appointment (Admin)
// @route   DELETE /api/admin/appointments/:id
// @access  Private (Admin)
exports.deleteAppointmentAdmin = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        await appointment.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Appointment deleted successfully'
        });
    } catch (error) {
        console.error('Admin delete appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting appointment',
            error: error.message
        });
    }
};
