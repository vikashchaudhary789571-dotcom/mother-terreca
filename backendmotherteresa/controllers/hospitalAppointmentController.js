const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Specialization = require('../models/Specialization');

// @desc    Get hospital details with specializations and doctors for appointment booking
// @route   GET /api/hospital-appointments/:hospitalId/details
// @access  Public
exports.getHospitalAppointmentDetails = async (req, res) => {
    try {
        const { hospitalId } = req.params;
        
        // Validate hospital exists
        const hospital = await User.findById(hospitalId);
        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital/Clinic not found'
            });
        }

        if (hospital.role !== 'hospital' && hospital.role !== 'clinic') {
            return res.status(400).json({
                success: false,
                message: 'Provided ID is not a hospital or clinic'
            });
        }

        // Get hospital details
        const hospitalDetails = hospital.role === 'hospital' 
            ? hospital.hospitalDetails 
            : hospital.clinicDetails;

        // Get all specializations for this hospital
        let hospitalSpecializations = [];
        if (hospitalDetails?.specializations) {
            // If specializations are stored as ObjectId references
            hospitalSpecializations = await Specialization.find({
                _id: { $in: hospitalDetails.specializations }
            });
        } else if (hospitalDetails?.specialties) {
            // If specialties are stored as ObjectId references
            hospitalSpecializations = await Specialization.find({
                _id: { $in: hospitalDetails.specialties }
            });
        }

        // Get active doctors grouped by specialization
        const doctorsBySpecialization = {};
        const allDoctors = hospitalDetails?.doctors || [];

        // Group doctors by their specialization
        allDoctors.forEach(doctor => {
            if (doctor.isActive !== false) {
                const doctorSpec = doctor.specialization || 'General';
                const specName = typeof doctorSpec === 'object' ? doctorSpec.name : doctorSpec;
                
                if (!doctorsBySpecialization[specName]) {
                    doctorsBySpecialization[specName] = [];
                }
                
                doctorsBySpecialization[specName].push({
                    _id: doctor._id,
                    name: doctor.name,
                    designation: doctor.designation,
                    consultationFee: doctor.consultationFee,
                    experience: doctor.experience,
                    availableDays: doctor.availableDays,
                    timings: doctor.timings
                });
            }
        });

        res.status(200).json({
            success: true,
            data: {
                hospital: {
                    _id: hospital._id,
                    name: hospital.name,
                    role: hospital.role,
                    address: hospital.address,
                    phone: hospital.phone,
                    email: hospital.email
                },
                specializations: hospitalSpecializations,
                doctorsBySpecialization: doctorsBySpecialization,
                totalDoctors: Object.values(doctorsBySpecialization).reduce((acc, doctors) => acc + doctors.length, 0)
            }
        });
    } catch (error) {
        console.error('Get hospital appointment details error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching hospital details',
            error: error.message
        });
    }
};

// @desc    Book appointment with hospital selection
// @route   POST /api/hospital-appointments/book
// @access  Private (AppUser)
exports.bookHospitalAppointment = async (req, res) => {
    try {
        // Validate authenticated user
        if (!req.user || !req.user._id) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            });
        }

        const {
            hospitalId,
            specialization,
            doctorId,
            appointmentDate,
            timeSlot,
            appointmentTime,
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
                message: 'Hospital/Clinic not found'
            });
        }

        if (hospital.role !== 'hospital' && hospital.role !== 'clinic') {
            return res.status(400).json({
                success: false,
                message: 'Provided ID is not a hospital or clinic'
            });
        }

        // Get hospital details
        const hospitalDetails = hospital.role === 'hospital' 
            ? hospital.hospitalDetails 
            : hospital.clinicDetails;

        // Find doctor in hospital
        let doctorDetails = null;
        const doctorsList = hospitalDetails?.doctors || [];
        doctorDetails = doctorsList.find(doc => doc._id.toString() === doctorId);

        if (!doctorDetails) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found in this hospital/clinic'
            });
        }

        // Validate specialization matches doctor's specialization (if provided)
        if (specialization && doctorDetails.specialization) {
            const doctorSpec = doctorDetails.specialization;
            let specializationMatches = false;
            
            // Convert both to strings for comparison
            const doctorSpecStr = doctorSpec && typeof doctorSpec === 'object' 
                ? (doctorSpec._id?.toString() || doctorSpec.toString()) 
                : (doctorSpec ? doctorSpec.toString() : '');
            const requestSpecStr = specialization ? specialization.toString() : '';
            
            // Try to match as ObjectId or as name (case insensitive)
            if (doctorSpecStr && requestSpecStr) {
                specializationMatches = doctorSpecStr === requestSpecStr ||
                    doctorSpecStr.toLowerCase() === requestSpecStr.toLowerCase();
            }
            
            if (!specializationMatches) {
                return res.status(400).json({
                    success: false,
                    message: 'Selected doctor does not belong to the chosen specialization'
                });
            }
        }
        
        // Get doctor specialization name for appointment record
        const doctorSpec = doctorDetails.specialization || 'General';
        const doctorSpecName = typeof doctorSpec === 'object' && doctorSpec.name 
            ? doctorSpec.name 
            : (doctorSpec || 'General');

        // Create appointment
        const appointment = await Appointment.create({
            patient: req.user._id,
            provider: hospitalId,
            appointmentDate,
            timeSlot,
            appointmentTime,
            doctorName: doctorDetails.name,
            doctorId: doctorId,
            department: doctorSpecName,
            symptoms,
            consultationFee: doctorDetails.consultationFee || 0,  // Auto-fill from doctor details, ignore consultationFee from request
            status: 'pending',
            // Patient details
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
        await appointment.populate('provider', 'name email phone role address');

        res.status(201).json({
            success: true,
            message: 'Appointment booked successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Book hospital appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error booking appointment',
            error: error.message
        });
    }
};

// @desc    Get all specializations with hospitals/clinics
// @route   GET /api/hospital-appointments/specializations
// @access  Public
exports.getAllSpecializationsWithProviders = async (req, res) => {
    try {
        // Get all specializations
        const specializations = await Specialization.find({ isActive: true }).sort({ name: 1 });

        // Get hospitals and clinics for each specialization
        const specializationsWithProviders = await Promise.all(
            specializations.map(async (spec) => {
                // Find hospitals with this specialization
                const hospitals = await User.find({
                    role: 'hospital',
                    'hospitalDetails.specializations': spec._id,
                    isActive: true
                }).select('name address phone email');

                // Find clinics with this specialization  
                const clinics = await User.find({
                    role: 'clinic',
                    'clinicDetails.specialties': spec._id,
                    isActive: true
                }).select('name address phone email');

                return {
                    _id: spec._id,
                    name: spec.name,
                    description: spec.description,
                    icon: spec.icon,
                    providers: {
                        hospitals: hospitals.map(h => ({
                            _id: h._id,
                            name: h.name,
                            address: h.address,
                            phone: h.phone,
                            email: h.email,
                            type: 'hospital'
                        })),
                        clinics: clinics.map(c => ({
                            _id: c._id,
                            name: c.name,
                            address: c.address,
                            phone: c.phone,
                            email: c.email,
                            type: 'clinic'
                        })),
                        total: hospitals.length + clinics.length
                    }
                };
            })
        );

        // Filter out specializations with no providers
        const filteredSpecializations = specializationsWithProviders.filter(
            spec => spec.providers.total > 0
        );

        res.status(200).json({
            success: true,
            count: filteredSpecializations.length,
            data: filteredSpecializations
        });
    } catch (error) {
        console.error('Get specializations with providers error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching specializations',
            error: error.message
        });
    }
};

// @desc    Get doctors by specialization for a specific hospital
// @route   GET /api/hospital-appointments/:hospitalId/specialization/:specialization/doctors
// @access  Public
exports.getDoctorsByHospitalSpecialization = async (req, res) => {
    try {
        const { hospitalId, specialization } = req.params;
        
        // Validate hospital exists
        const hospital = await User.findById(hospitalId);
        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital/Clinic not found'
            });
        }

        if (hospital.role !== 'hospital' && hospital.role !== 'clinic') {
            return res.status(400).json({
                success: false,
                message: 'Provided ID is not a hospital or clinic'
            });
        }

        // Get hospital details
        const hospitalDetails = hospital.role === 'hospital' 
            ? hospital.hospitalDetails 
            : hospital.clinicDetails;

        // Find doctors matching the specialization
        const matchingDoctors = (hospitalDetails?.doctors || []).filter(doctor => {
            if (doctor.isActive === false) return false;
            
            const doctorSpec = doctor.specialization || 'General';
            const doctorSpecName = typeof doctorSpec === 'object' ? doctorSpec.name : doctorSpec;
            
            return doctorSpecName.toLowerCase().includes(specialization.toLowerCase()) ||
                   specialization.toLowerCase().includes(doctorSpecName.toLowerCase());
        });

        res.status(200).json({
            success: true,
            hospital: {
                _id: hospital._id,
                name: hospital.name,
                role: hospital.role
            },
            specialization: specialization,
            count: matchingDoctors.length,
            data: matchingDoctors.map(doctor => ({
                _id: doctor._id,
                name: doctor.name,
                designation: doctor.designation,
                specialization: doctor.specialization,
                consultationFee: doctor.consultationFee,
                experience: doctor.experience,
                availableDays: doctor.availableDays,
                timings: doctor.timings
            }))
        });
    } catch (error) {
        console.error('Get doctors by specialization error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors',
            error: error.message
        });
    }
};