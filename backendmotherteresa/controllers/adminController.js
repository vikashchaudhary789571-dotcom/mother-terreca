const Admin = require('../models/Admin');

// @desc    Register admin
// @route   POST /api/admin/signup
// @access  Private (Super Admin only)
exports.signup = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone
        } = req.body;

        // Check if admin already exists
        const existingAdmin = await Admin.findOne({ email });
        if (existingAdmin) {
            return res.status(400).json({
                success: false,
                message: 'Admin with this email already exists'
            });
        }

        // Create admin
        const admin = await Admin.create({
            name,
            email,
            password,
            phone,
            createdBy: req.user ? req.user._id : null
        });

        // Generate token
        const token = admin.getSignedJwtToken();

        res.status(201).json({
            success: true,
            message: 'Admin registered successfully',
            data: {
                admin: {
                    id: admin._id,
                    name: admin.name,
                    email: admin.email,
                    phone: admin.phone
                },
                token
            }
        });

    } catch (error) {
        console.error('Admin signup error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in admin registration',
            error: error.message
        });
    }
};

// @desc    Login admin
// @route   POST /api/admin/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password'
            });
        }

        // Check if admin exists
        const admin = await Admin.findOne({ email }).select('+password');
        if (!admin) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if account is active
        if (!admin.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Your account has been deactivated. Please contact super admin.'
            });
        }

        // Check password
        const isMatch = await admin.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Update last login
        admin.lastLogin = Date.now();
        await admin.save();

        // Generate token
        const token = admin.getSignedJwtToken();

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                admin: {
                    id: admin._id,
                    name: admin.name,
                    email: admin.email,
                    phone: admin.phone,
                    lastLogin: admin.lastLogin
                },
                token
            }
        });

    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in login',
            error: error.message
        });
    }
};

// @desc    Logout admin
// @route   POST /api/admin/logout
// @access  Private
exports.logout = async (req, res) => {
    try {
        // In a stateless JWT system, logout is handled client-side
        // But we can log the logout activity for audit purposes
        console.log(`Admin ${req.user.email} logged out at ${new Date().toISOString()}`);
        
        res.status(200).json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        console.error('Admin logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in logout',
            error: error.message
        });
    }
};

// @desc    Get all admins
// @route   GET /api/admin
// @access  Private (Super Admin)
exports.getAllAdmins = async (req, res) => {
    try {
        const { isActive, page = 1, limit = 10, search } = req.query;

        // Build query
        let query = {};

        // Filter by active status
        if (isActive !== undefined) {
            query.isActive = isActive === 'true';
        }

        // Search by name or email
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        // Pagination
        const skip = (page - 1) * limit;
        const total = await Admin.countDocuments(query);
        const admins = await Admin.find(query)
            .select('-password')
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: admins.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: admins
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching admins',
            error: error.message
        });
    }
};

// @desc    Get admin by ID
// @route   GET /api/admin/:id
// @access  Private
exports.getAdminById = async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id)
            .select('-password')
            .populate('createdBy', 'name email');

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        res.status(200).json({
            success: true,
            data: admin
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error fetching admin',
            error: error.message
        });
    }
};

// @desc    Get current logged in admin
// @route   GET /api/admin/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const admin = await Admin.findById(req.user._id)
            .select('-password')
            .populate('createdBy', 'name email');

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        res.status(200).json({
            success: true,
            data: admin
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching admin details',
            error: error.message
        });
    }
};

// @desc    Update admin
// @route   PUT /api/admin/:id
// @access  Private (Super Admin or Self)
exports.updateAdmin = async (req, res) => {
    try {
        const adminId = req.params.id;

        // Find admin first
        let admin = await Admin.findById(adminId);

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        // Check permissions
        if (req.user.role !== 'super_admin' && req.user._id !== adminId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this admin'
            });
        }

        // Fields that can be updated
        const allowedUpdates = ['name', 'phone', 'isActive', 'profileImage'];

        // Build update object
        const updates = {};
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                updates[key] = req.body[key];
            }
        });

        // Update admin
        admin = await Admin.findByIdAndUpdate(
            adminId,
            updates,
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'Admin updated successfully',
            data: admin
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error updating admin',
            error: error.message
        });
    }
};

// @desc    Update own profile
// @route   PUT /api/admin/update-profile
// @access  Private
exports.updateProfile = async (req, res) => {
    try {
        const fieldsToUpdate = {
            name: req.body.name,
            phone: req.body.phone,
            profileImage: req.body.profileImage
        };

        // Remove undefined fields
        Object.keys(fieldsToUpdate).forEach(key =>
            fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
        );

        const admin = await Admin.findByIdAndUpdate(
            req.user._id,
            fieldsToUpdate,
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: admin
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating profile',
            error: error.message
        });
    }
};

// @desc    Change password
// @route   PUT /api/admin/change-password
// @access  Private
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Please provide current and new password'
            });
        }

        const admin = await Admin.findById(req.user._id).select('+password');

        // Check current password
        const isMatch = await admin.matchPassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        admin.password = newPassword;
        await admin.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error changing password',
            error: error.message
        });
    }
};

// @desc    Delete admin
// @route   DELETE /api/admin/:id
// @access  Private (Super Admin only)
exports.deleteAdmin = async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id);

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        // Prevent self-deletion
        if (admin._id.toString() === req.user._id) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        await Admin.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Admin deleted successfully',
            data: {}
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error deleting admin',
            error: error.message
        });
    }
};

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
// @access  Private
exports.getAdminStats = async (req, res) => {
    try {
        const totalAdmins = await Admin.countDocuments();
        const activeAdmins = await Admin.countDocuments({ isActive: true });

        res.status(200).json({
            success: true,
            data: {
                totalAdmins,
                activeAdmins,
                inactiveAdmins: totalAdmins - activeAdmins
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching admin statistics',
            error: error.message
        });
    }
};

// @desc    Get comprehensive dashboard statistics
// @route   GET /api/admin/dashboard-stats
// @access  Private
exports.getDashboardStats = async (req, res) => {
    try {
        const User = require('../models/User');
        const AppUser = require('../models/AppUser');
        const SubscriptionPlan = require('../models/SubscriptionPlan');
        const UserSubscription = require('../models/UserSubscription');
        const Referral = require('../models/Referral');
        const Wallet = require('../models/Wallet');

        // Get all stats in parallel
        const [
            totalUsers,
            totalHospitals,
            totalClinics,
            totalMedicals,
            verifiedUsersCount,
            totalAppUsers,
            activeAppUsers,
            verifiedAppUsers,
            totalAdmins,
            activeAdmins,
            totalPlans,
            activePlans,
            inactivePlans,
            totalSubscriptions,
            activeSubscriptions,
            expiredSubscriptions,
            totalReferrals,
            successfulReferrals,
            totalWalletBalance
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: 'hospital' }),
            User.countDocuments({ role: 'clinic' }),
            User.countDocuments({ role: 'medical' }),
            User.countDocuments({ isVerified: true }),
            AppUser.countDocuments(),
            AppUser.countDocuments({ isActive: true }),
            AppUser.countDocuments({ isVerified: true }),
            Admin.countDocuments(),
            Admin.countDocuments({ isActive: true }),
            SubscriptionPlan.countDocuments(),
            SubscriptionPlan.countDocuments({ isActive: true }),
            SubscriptionPlan.countDocuments({ isActive: false }),
            UserSubscription.countDocuments(),
            // Count truly active subscriptions (status active AND not expired by date)
            UserSubscription.countDocuments({ 
                status: 'active',
                endDate: { $gt: new Date() }
            }),
            // Count expired subscriptions (status expired OR endDate passed)
            UserSubscription.countDocuments({ 
                $or: [
                    { status: 'expired' },
                    { endDate: { $lte: new Date() } }
                ]
            }),
            Referral.countDocuments(),
            Referral.countDocuments({ status: 'completed' }),
            Wallet.aggregate([
                { $group: { _id: null, totalBalance: { $sum: '$totalCoins' } } }
            ])
        ]);

        // Calculate total revenue from all purchased subscriptions (active + expired)
        const revenueData = await UserSubscription.aggregate([
            {
                $lookup: {
                    from: 'subscriptionplans',
                    localField: 'plan',
                    foreignField: '_id',
                    as: 'planDetails'
                }
            },
            { $unwind: '$planDetails' },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$planDetails.price' }
                }
            }
        ]);

        const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;
        const totalCoins = totalWalletBalance.length > 0 ? totalWalletBalance[0].totalBalance : 0;

        res.status(200).json({
            success: true,
            data: {
                businessUsers: {
                    total: totalUsers,
                    hospitals: totalHospitals,
                    clinics: totalClinics,
                    medicals: totalMedicals,
                    verified: verifiedUsersCount
                },
                appUsers: {
                    total: totalAppUsers,
                    active: activeAppUsers,
                    verified: verifiedAppUsers,
                    inactive: totalAppUsers - activeAppUsers
                },
                admins: {
                    total: totalAdmins,
                    active: activeAdmins,
                    inactive: totalAdmins - activeAdmins
                },
                plans: {
                    total: totalPlans,
                    active: activePlans,
                    inactive: inactivePlans
                },
                subscriptions: {
                    total: totalSubscriptions,
                    active: activeSubscriptions,
                    expired: expiredSubscriptions,
                    revenue: totalRevenue
                },
                referrals: {
                    total: totalReferrals,
                    successful: successfulReferrals,
                    pending: totalReferrals - successfulReferrals
                },
                wallet: {
                    totalCoins: totalCoins,
                    totalUsers: await Wallet.countDocuments()
                }
            }
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard statistics',
            error: error.message
        });
    }
};
// ============ APPOINTMENT ADMIN FUNCTIONS ============

// @desc    Get all appointments (Admin view)
// @route   GET /api/admin/appointments
// @access  Private (Admin)
exports.getAllAppointments = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');
        const { status, from, to, search, page = 1, limit = 20 } = req.query;

        const query = {};

        // Filter by status
        if (status && status !== 'all') {
            query.status = status;
        }

        // Filter by date range
        if (from && to) {
            query.appointmentDate = {
                $gte: new Date(from),
                $lte: new Date(to)
            };
        }

        // Search by patient name, provider name, doctor name
        if (search) {
            const searchRegex = new RegExp(search, 'i');
            const AppUser = require('../models/AppUser');
            const User = require('../models/User');
            
            const [patients, providers] = await Promise.all([
                AppUser.find({ name: searchRegex }).select('_id'),
                User.find({ name: searchRegex }).select('_id')
            ]);
            
            query.$or = [
                { patient: { $in: patients.map(p => p._id) } },
                { provider: { $in: providers.map(p => p._id) } },
                { doctorName: searchRegex }
            ];
        }

        const appointments = await Appointment.find(query)
            .populate('patient', 'name email phone')
            .populate('provider', 'name email phone role address')
            .sort({ appointmentDate: -1, createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Appointment.countDocuments(query);

        res.status(200).json({
            success: true,
            data: appointments,
            pages: Math.ceil(count / limit),
            total: count,
            count: appointments.length
        });
    } catch (error) {
        console.error('Get all appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointments',
            error: error.message
        });
    }
};

// @desc    Get appointment statistics (Admin)
// @desc    Get appointment statistics (Admin view)
// @route   GET /api/admin/appointments/stats
// @access  Private (Admin)
exports.getAppointmentStats = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');

        // Calculate today's date range properly
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const [
            totalAppointments,
            pendingAppointments,
            confirmedAppointments,
            completedAppointments,
            cancelledAppointments,
            rescheduledAppointments,
            todayAppointments,
            upcomingAppointments
        ] = await Promise.all([
            Appointment.countDocuments(),
            Appointment.countDocuments({ status: 'pending' }),
            Appointment.countDocuments({ status: 'confirmed' }),
            Appointment.countDocuments({ status: 'completed' }),
            Appointment.countDocuments({ status: 'cancelled' }),
            Appointment.countDocuments({ status: 'rescheduled' }),
            Appointment.countDocuments({
                appointmentDate: {
                    $gte: todayStart,
                    $lte: todayEnd
                }
            }),
            Appointment.countDocuments({
                appointmentDate: { $gte: new Date() },
                status: { $in: ['pending', 'confirmed', 'rescheduled'] }
            })
        ]);

        // Calculate revenue
        const revenueData = await Appointment.aggregate([
            { $match: { status: 'completed', paymentStatus: 'paid' } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$consultationFee' },
                    totalCoinsUsed: { $sum: '$coinsUsed' }
                }
            }
        ]);

        const revenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;
        const coinsUsed = revenueData.length > 0 ? revenueData[0].totalCoinsUsed : 0;

        console.log('Appointment Stats - Today:', todayAppointments, 'Range:', todayStart, 'to', todayEnd);

        res.status(200).json({
            success: true,
            data: {
                total: totalAppointments,
                pending: pendingAppointments,
                confirmed: confirmedAppointments,
                completed: completedAppointments,
                cancelled: cancelledAppointments,
                rescheduled: rescheduledAppointments,
                today: todayAppointments,
                upcoming: upcomingAppointments,
                revenue: revenue,
                coinsUsed: coinsUsed
            }
        });
    } catch (error) {
        console.error('Get appointment stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching appointment statistics',
            error: error.message
        });
    }
};

// @desc    Get appointment by ID (Admin)
// @route   GET /api/admin/appointments/:id
// @access  Private (Admin)
exports.getAppointmentByIdAdmin = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');
        
        const appointment = await Appointment.findById(req.params.id)
            .populate('patient', 'name email phone')
            .populate('provider', 'name email phone role address');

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
        console.error('Get appointment by ID error:', error);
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
        const Appointment = require('../models/Appointment');
        const updateData = req.body;

        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        )
        .populate('patient', 'name email phone')
        .populate('provider', 'name email phone role address');

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Appointment updated successfully',
            data: appointment
        });
    } catch (error) {
        console.error('Update appointment error:', error);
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
        const Appointment = require('../models/Appointment');
        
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
        console.error('Delete appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting appointment',
            error: error.message
        });
    }
};

// @desc    Get all doctors from all hospitals/clinics/medical stores
// @route   GET /api/admin/doctors
// @access  Private (Admin)
exports.getAllDoctors = async (req, res) => {
    try {
        const User = require('../models/User');
        
        // Get all hospitals, clinics with their doctors
        const providers = await User.find({
            role: { $in: ['hospital', 'clinic', 'medical'] },
            isActive: true
        }).select('name email phone role address uniqueID hospitalDetails.doctors clinicDetails.doctors');

        // Extract all doctors with provider information
        const allDoctors = [];
        
        providers.forEach(provider => {
            const doctors = provider.role === 'hospital' 
                ? provider.hospitalDetails?.doctors || []
                : provider.role === 'clinic'
                ? provider.clinicDetails?.doctors || []
                : [];
            
            doctors.forEach(doctor => {
                if (doctor.isActive !== false) {
                    allDoctors.push({
                        // Doctor details
                        doctorId: doctor._id,
                        doctorUniqueID: doctor.uniqueID || 'N/A',
                        name: doctor.name,
                        phone: doctor.phone,
                        designation: doctor.designation,
                        specialization: doctor.specialization,
                        degrees: doctor.degrees,
                        experience: doctor.experience,
                        consultationFee: doctor.consultationFee,
                        availableDays: doctor.availableDays,
                        timings: doctor.timings,
                        photo: doctor.photo,
                        photos: doctor.photos || [],
                        certificates: doctor.certificates || [],
                        serviceDiscounts: doctor.serviceDiscounts || [],
                        isActive: doctor.isActive,
                        
                        // Provider details
                        providerName: provider.name,
                        providerType: provider.role,
                        providerUniqueID: provider.uniqueID || 'N/A',
                        providerEmail: provider.email,
                        providerPhone: provider.phone,
                        providerAddress: provider.address,
                        providerId: provider._id
                    });
                }
            });
        });

        res.status(200).json({
            success: true,
            count: allDoctors.length,
            data: allDoctors
        });
    } catch (error) {
        console.error('Get all doctors error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors',
            error: error.message
        });
    }
};

// Get all pharmacists from medical stores
exports.getAllPharmacists = async (req, res) => {
    try {
        const User = require('../models/User');
        
        // Get all medical stores with their pharmacists
        const medicalStores = await User.find({
            role: 'medical',
            isActive: true,
            'medicalDetails.pharmacist': { $exists: true }
        }).select('name email phone role address uniqueID medicalDetails.pharmacist');

        // Extract all pharmacists with provider information
        const allPharmacists = [];
        
        medicalStores.forEach(provider => {
            const pharmacist = provider.medicalDetails?.pharmacist;
            
            if (pharmacist && pharmacist.isActive !== false) {
                allPharmacists.push({
                    // Pharmacist details
                    pharmacistId: pharmacist._id,
                    pharmacistUniqueID: pharmacist.uniqueID || 'N/A',
                    name: pharmacist.name,
                    phone: pharmacist.phone,
                    designation: pharmacist.designation,
                    specialization: pharmacist.specialization,
                    registrationNumber: pharmacist.registrationNumber,
                    degrees: pharmacist.degrees,
                    certificates: pharmacist.certificates,
                    photos: pharmacist.photos,
                    experience: pharmacist.experience,
                    consultationFee: pharmacist.consultationFee,
                    availableDays: pharmacist.availableDays,
                    timings: pharmacist.timings,
                    photo: pharmacist.photo,
                    serviceDiscounts: pharmacist.serviceDiscounts,
                    isActive: pharmacist.isActive,
                    
                    // Provider details
                    providerName: provider.name,
                    providerType: provider.role,
                    providerUniqueID: provider.uniqueID || 'N/A',
                    providerEmail: provider.email,
                    providerPhone: provider.phone,
                    providerAddress: provider.address,
                    providerId: provider._id
                });
            }
        });

        res.status(200).json({
            success: true,
            count: allPharmacists.length,
            data: allPharmacists
        });
    } catch (error) {
        console.error('Get all pharmacists error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching pharmacists',
            error: error.message
        });
    }
};
