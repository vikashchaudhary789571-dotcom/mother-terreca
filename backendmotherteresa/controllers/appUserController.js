const AppUser = require('../models/AppUser');
const SubscriptionWallet = require('../models/SubscriptionWallet');
const ReferralWallet = require('../models/ReferralWallet');
const { generateUniqueID } = require('../utils/uniqueIdGenerator');

// @desc    Register app user
// @route   POST /api/app-users/signup
// @access  Public
exports.signup = async (req, res) => {
    try {
        console.log('=== SIGNUP REQUEST BODY ===');
        console.log('Full body:', JSON.stringify(req.body, null, 2));
        
        const {
            name,
            husbandOrWifeName,
            dateOfBirth,
            email,
            password,
            phone,
            age,
            gender,
            aadharNumber,
            diseases,
            bloodGroup,
            address,
            children,
            whatsappNumber,
            medicalHistory,
            referralCode // Accept referral code during signup
        } = req.body;

        console.log('Extracted husbandOrWifeName:', husbandOrWifeName);
        console.log('Extracted children:', children);

        // Validate children count (maximum 2)
        if (children && children.length > 2) {
            return res.status(400).json({
                success: false,
                message: 'Maximum 2 children are allowed'
            });
        }

        // Validate husband/wife name does not match children names
        if (husbandOrWifeName && children && children.length > 0) {
            const childrenNames = children.map(child => child.name.toLowerCase().trim());
            const spouseName = husbandOrWifeName.toLowerCase().trim();
            
            console.log('Children names:', childrenNames);
            console.log('Spouse name:', spouseName);
            
            if (childrenNames.includes(spouseName)) {
                return res.status(400).json({
                    success: false,
                    message: 'Husband/Wife name cannot be same as children names'
                });
            }
        }

        // Check if user already exists by phone number
        const existingPhone = await AppUser.findOne({ phone });
        if (existingPhone) {
            return res.status(400).json({
                success: false,
                message: 'This phone number is already registered'
            });
        }

        // Check if user already exists by email (only if email is provided)
        if (email) {
            const existingEmail = await AppUser.findOne({ email });
            if (existingEmail) {
                return res.status(400).json({
                    success: false,
                    message: 'User with this email already exists'
                });
            }
        }

        // Validate referral code if provided
        let referrer = null;
        if (referralCode) {
            referrer = await AppUser.findOne({ referralCode: referralCode.toUpperCase() });
            if (!referrer) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid referral code'
                });
            }
        }

        // Handle profile image upload
        let profileImagePath = 'Avatar/default-avatar.jpg';
        if (req.file) {
            profileImagePath = req.file.path.replace(/\\/g, '/');
        }

        // Create user with default avatar
        const user = await AppUser.create({
            name,
            husbandOrWifeName,
            dateOfBirth,
            email: email || undefined,
            password,
            phone,
            age,
            gender,
            aadharNumber,
            diseases: diseases || [],
            bloodGroup: bloodGroup || '',
            address,
            children: children || [],
            whatsappNumber,
            medicalHistory,
            profileImage: profileImagePath
        });

        // Generate and assign unique ID
        const userUniqueID = await generateUniqueID('appuser_uniqueID', 4);
        user.uniqueID = userUniqueID;

        // Generate and assign referral code for new user
        const newUserReferralCode = await user.generateReferralCode();
        user.referralCode = newUserReferralCode;
        await user.save();

        // Auto-create SubscriptionWallet and ReferralWallet for new user with 0 balance
        try {
            await SubscriptionWallet.create({ user: user._id });
            await ReferralWallet.create({ user: user._id });
            console.log('✅ Wallets created for new user:', user._id);
        } catch (walletError) {
            console.error('⚠️ Error creating wallets:', walletError.message);
            // Don't fail signup if wallet creation fails
        }

        // If referral code was used, create pending referral (credited when membership purchased)
        let referralReward = null;
        if (referrer) {
            const Referral = require('../models/Referral');

            // Create pending referral record (will be credited when user buys membership)
            const referral = await Referral.create({
                referrer: referrer._id,
                referred: user._id,
                referralCode: referralCode.toUpperCase(),
                status: 'pending',
                condition: 'subscription',
                conditionMet: false
            });

            referralReward = {
                message: `Referral code applied! Your referrer will receive 50% bonus when you purchase a membership.`
            };
        }

        // Generate token
        const token = user.getSignedJwtToken();

        res.status(201).json({
            success: true,
            message: 'App user registered successfully',
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    referralCode: user.referralCode,
                    isVerified: user.isVerified
                },
                token,
                referralReward // Include reward info if referral was used
            }
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in registration',
            error: error.message
        });
    }
};

// @desc    Login app user
// @route   POST /api/app-users/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email/phone and password'
            });
        }

        // Check if user exists by email OR phone
        // If input contains @, treat as email, otherwise treat as phone
        let query;
        if (email.includes('@')) {
            query = { email: email };
        } else {
            // Normalize phone number (remove +91 or country code, keep last 10 digits)
            const normalizedPhone = email.replace(/\D/g, '').slice(-10);
            query = { phone: normalizedPhone };
        }

        const user = await AppUser.findOne(query).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Your account has been deactivated. Please contact support.'
            });
        }

        // Check password
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Update last login
        user.lastLogin = Date.now();
        await user.save();

        // Generate token
        const token = user.getSignedJwtToken();

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    isVerified: user.isVerified,
                    lastLogin: user.lastLogin
                },
                token
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in login',
            error: error.message
        });
    }
};

// @desc    Get all app users
// @route   GET /api/app-users
// @access  Private
exports.getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, gender, bloodGroup, city, startDate, endDate, month, year } = req.query;

        // Build query
        let query = {};

        // Search by name, email, or phone
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
                { referralCode: { $regex: search, $options: 'i' } },
                { 'address.city': { $regex: search, $options: 'i' } },
                { 'address.pincode': { $regex: search, $options: 'i' } },
                { diseases: { $regex: search, $options: 'i' } }
            ];
        }

        // Filter by gender
        if (gender && ['male', 'female', 'other'].includes(gender)) {
            query.gender = gender;
        }

        // Filter by blood group
        if (bloodGroup) {
            query.bloodGroup = bloodGroup;
        }

        // Filter by city
        if (city) {
            query['address.city'] = { $regex: city, $options: 'i' };
        }

        // Filter by status (active/blocked)
        if (req.query.status === 'active') {
            query.isActive = true;
        } else if (req.query.status === 'blocked') {
            query.isActive = false;
        }

        // Date filtering logic
        if (startDate || endDate || month || year) {
            const dateFilter = {};
            
            // Date range filter (startDate and endDate)
            if (startDate && endDate) {
                // Both start and end date provided
                const start = new Date(startDate);
                start.setHours(0, 0, 0, 0);
                
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                
                dateFilter.$gte = start;
                dateFilter.$lte = end;
            } else if (startDate) {
                // Only start date provided
                const start = new Date(startDate);
                start.setHours(0, 0, 0, 0);
                dateFilter.$gte = start;
            } else if (endDate) {
                // Only end date provided
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                dateFilter.$lte = end;
            }
            
            // Month and Year filter (takes precedence over date range if both provided)
            if (month || year) {
                const filterYear = year ? parseInt(year) : new Date().getFullYear();
                const filterMonth = month ? parseInt(month) - 1 : 0; // JS months are 0-indexed
                
                if (month && year) {
                    // Both month and year provided
                    const startOfMonth = new Date(filterYear, filterMonth, 1, 0, 0, 0, 0);
                    const endOfMonth = new Date(filterYear, filterMonth + 1, 0, 23, 59, 59, 999);
                    
                    dateFilter.$gte = startOfMonth;
                    dateFilter.$lte = endOfMonth;
                } else if (year && !month) {
                    // Only year provided
                    const startOfYear = new Date(filterYear, 0, 1, 0, 0, 0, 0);
                    const endOfYear = new Date(filterYear, 11, 31, 23, 59, 59, 999);
                    
                    dateFilter.$gte = startOfYear;
                    dateFilter.$lte = endOfYear;
                } else if (month && !year) {
                    // Only month provided (use current year)
                    const currentYear = new Date().getFullYear();
                    const startOfMonth = new Date(currentYear, filterMonth, 1, 0, 0, 0, 0);
                    const endOfMonth = new Date(currentYear, filterMonth + 1, 0, 23, 59, 59, 999);
                    
                    dateFilter.$gte = startOfMonth;
                    dateFilter.$lte = endOfMonth;
                }
            }
            
            // Apply the date filter to createdAt field
            if (Object.keys(dateFilter).length > 0) {
                query.createdAt = dateFilter;
            }
        }

        // Pagination
        const skip = (page - 1) * limit;
        const total = await AppUser.countDocuments(query);
        const users = await AppUser.find(query)
            .select('-password')  // Hide bcrypt hash, show plainPassword
            .populate('wallet', 'totalCoins lockedCoins lifetimeEarned lifetimeSpent')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: users.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching users',
            error: error.message
        });
    }
};

// @desc    Get app user by ID
// @route   GET /api/app-users/:id
// @access  Private
exports.getUserById = async (req, res) => {
    try {
        const user = await AppUser.findById(req.params.id).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error fetching user',
            error: error.message
        });
    }
};

// @desc    Get current logged in user
// @route   GET /api/app-users/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await AppUser.findById(req.user._id).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching user details',
            error: error.message
        });
    }
};

// @desc    Update app user
// @route   PUT /api/app-users/:id
// @access  Private
exports.updateUser = async (req, res) => {
    try {
        const userId = req.params.id;

        // Find user first
        let user = await AppUser.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Fields that can be updated (excluding password)
        const allowedUpdates = [
            'name', 'husbandOrWifeName', 'dateOfBirth', 'phone', 'age', 'gender',
            'aadharNumber', 'diseases', 'bloodGroup', 'address', 'whatsappNumber',
            'medicalHistory', 'email', 'profileImage', 'isActive', 'isVerified',
            'children', 'subscriptionStatus'
        ];

        // Build update object
        const updates = {};
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                updates[key] = req.body[key];
            }
        });

        // Update user
        user = await AppUser.findByIdAndUpdate(
            userId,
            updates,
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: user
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error updating user',
            error: error.message
        });
    }
};

// @desc    Update own profile
// @route   PUT /api/app-users/update-profile
// @access  Private
exports.updateProfile = async (req, res) => {
    try {
        const fieldsToUpdate = {
            name: req.body.name,
            husbandOrWifeName: req.body.husbandOrWifeName,
            dateOfBirth: req.body.dateOfBirth,
            email: req.body.email,
            phone: req.body.phone,
            age: req.body.age,
            gender: req.body.gender,
            aadharNumber: req.body.aadharNumber,
            diseases: req.body.diseases,
            bloodGroup: req.body.bloodGroup,
            address: req.body.address,
            children: req.body.children,
            whatsappNumber: req.body.whatsappNumber,
            medicalHistory: req.body.medicalHistory
        };

        // Validate children count if provided
        if (req.body.children && req.body.children.length > 2) {
            return res.status(400).json({
                success: false,
                message: 'Maximum 2 children are allowed'
            });
        }

        // Validate husband/wife name does not match children names
        if (req.body.husbandOrWifeName && req.body.children && req.body.children.length > 0) {
            const childrenNames = req.body.children.map(child => child.name.toLowerCase().trim());
            const spouseName = req.body.husbandOrWifeName.toLowerCase().trim();
            
            if (childrenNames.includes(spouseName)) {
                return res.status(400).json({
                    success: false,
                    message: 'Warning: Husband/Wife name cannot be same as children names'
                });
            }
        }

        // Handle profile image upload
        if (req.file) {
            fieldsToUpdate.profileImage = req.file.path.replace(/\\/g, '/');
        }

        // Remove undefined fields
        Object.keys(fieldsToUpdate).forEach(key =>
            fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
        );

        const user = await AppUser.findByIdAndUpdate(
            req.user._id,
            fieldsToUpdate,
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: user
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
// @route   PUT /api/app-users/change-password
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

        const user = await AppUser.findById(req.user._id).select('+password');

        // Check current password
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        user.password = newPassword;
        await user.save();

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

// @desc    Delete app user
// @route   DELETE /api/app-users/:id
// @access  Private
exports.deleteUser = async (req, res) => {
    try {
        const user = await AppUser.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        await AppUser.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'User deleted successfully',
            data: {}
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error deleting user',
            error: error.message
        });
    }
};

// @desc    Get user statistics
// @route   GET /api/app-users/stats
// @access  Private
exports.getUserStats = async (req, res) => {
    try {
        const totalUsers = await AppUser.countDocuments();
        const activeUsers = await AppUser.countDocuments({ isActive: true });
        const verifiedUsers = await AppUser.countDocuments({ isVerified: true });
        
        const genderStats = await AppUser.aggregate([
            { $group: { _id: '$gender', count: { $sum: 1 } } }
        ]);

        const bloodGroupStats = await AppUser.aggregate([
            { $group: { _id: '$bloodGroup', count: { $sum: 1 } } }
        ]);

        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                activeUsers,
                verifiedUsers,
                inactiveUsers: totalUsers - activeUsers,
                genderStats,
                bloodGroupStats
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};

// @desc    Get user's referral code
// @route   GET /api/app-users/my-referral-code
// @access  Private (AppUser)
exports.getMyReferralCode = async (req, res) => {
    try {
        const user = await AppUser.findById(req.user._id).select('name email referralCode');

        if (!user.referralCode) {
            return res.status(404).json({
                success: false,
                message: 'Referral code not found for this user'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                name: user.name,
                email: user.email,
                referralCode: user.referralCode,
                shareMessage: `Use my referral code ${user.referralCode} and get bonus coins!`
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral code',
            error: error.message
        });
    }
};

// @desc    Block/Unblock app user (Admin only)
// @route   PUT /api/app-users/:id/toggle-status
// @access  Private/Admin
exports.toggleUserStatus = async (req, res) => {
    try {
        const userId = req.params.id;
        const { reason } = req.body; // Optional reason for blocking

        // Find user first
        const user = await AppUser.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Toggle the isActive status
        const newStatus = !user.isActive;
        const action = newStatus ? 'unblocked' : 'blocked';

        // Update user status
        user.isActive = newStatus;
        
        // Add block/unblock history (optional - you can extend the model to include this)
        if (!newStatus && reason) {
            // If blocking and reason provided, you could store it
            // For now, we'll just log it
            console.log(`User ${user.name} (${user.email}) blocked. Reason: ${reason}`);
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: `User ${action} successfully`,
            data: {
                userId: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                isActive: user.isActive,
                action: action,
                reason: reason || null
            }
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error updating user status',
            error: error.message
        });
    }
};

// @desc    Block app user (Admin only)
// @route   PUT /api/app-users/:id/block
// @access  Private/Admin
exports.blockUser = async (req, res) => {
    try {
        const userId = req.params.id;
        const { reason } = req.body;

        const user = await AppUser.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!user.isActive) {
            return res.status(400).json({
                success: false,
                message: 'User is already blocked'
            });
        }

        user.isActive = false;
        await user.save();

        // Log the blocking action
        console.log(`User ${user.name} (${user.email}) blocked by admin. Reason: ${reason || 'No reason provided'}`);

        res.status(200).json({
            success: true,
            message: 'User blocked successfully',
            data: {
                userId: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                isActive: user.isActive,
                reason: reason || null
            }
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error blocking user',
            error: error.message
        });
    }
};

// @desc    Unblock app user (Admin only)
// @route   PUT /api/app-users/:id/unblock
// @access  Private/Admin
exports.unblockUser = async (req, res) => {
    try {
        const userId = req.params.id;

        const user = await AppUser.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.isActive) {
            return res.status(400).json({
                success: false,
                message: 'User is already active'
            });
        }

        user.isActive = true;
        await user.save();

        // Log the unblocking action
        console.log(`User ${user.name} (${user.email}) unblocked by admin`);

        res.status(200).json({
            success: true,
            message: 'User unblocked successfully',
            data: {
                userId: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                isActive: user.isActive
            }
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error unblocking user',
            error: error.message
        });
    }
};

