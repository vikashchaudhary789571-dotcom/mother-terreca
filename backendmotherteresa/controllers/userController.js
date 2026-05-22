// @desc    Get total patients for hospital
// @route   GET /api/users/hospital-total-patients
// @access  Private (Hospital)
exports.getHospitalTotalPatients = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');
        const userId = req.user._id;
        const totalPatients = await Appointment.distinct('patient', { provider: userId });
        res.status(200).json({ success: true, totalPatients: totalPatients.length });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch total patients', error: error.message });
    }
};

// @desc    Get today's appointments count for hospital
// @route   GET /api/users/hospital-today-appointments
// @access  Private (Hospital)
exports.getHospitalTodayAppointments = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');
        const userId = req.user._id;
        const today = new Date();
        today.setHours(0,0,0,0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        const todayAppointments = await Appointment.countDocuments({
            provider: userId,
            appointmentDate: { $gte: today, $lt: tomorrow }
        });
        res.status(200).json({ success: true, todayAppointments });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch today appointments', error: error.message });
    }
};

// @desc    Get monthly revenue for hospital
// @route   GET /api/users/hospital-monthly-revenue
// @access  Private (Hospital)
exports.getHospitalMonthlyRevenue = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');
        const userId = req.user._id;
        const today = new Date();
        const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        const monthlyRevenueAgg = await Appointment.aggregate([
            { $match: {
                provider: userId,
                appointmentDate: { $gte: firstDayOfMonth, $lt: tomorrow },
                status: { $in: ['completed', 'confirmed'] },
                paymentStatus: 'paid'
            }},
            { $group: { _id: null, total: { $sum: '$consultationFee' } } }
        ]);
        const totalRevenue = monthlyRevenueAgg.length > 0 ? monthlyRevenueAgg[0].total : 0;
        res.status(200).json({ success: true, totalRevenue });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch monthly revenue', error: error.message });
    }
};

// @desc    Get membership sales for hospital
// @route   GET /api/users/hospital-membership-sales
// @access  Private (Hospital)
exports.getHospitalMembershipSales = async (req, res) => {
    try {
        let membershipSales = 0;
        try {
            // Note: UserSubscription is for AppUser subscriptions, not provider-based
            // This feature needs separate implementation if needed
            membershipSales = 0;
        } catch (e) { membershipSales = 0; }
        res.status(200).json({ success: true, membershipSales });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch membership sales', error: error.message });
    }
};

// @desc    Get video views for hospital
// @route   GET /api/users/hospital-video-views
// @access  Private (Hospital)
exports.getHospitalVideoViews = async (req, res) => {
    try {
        let videoViews = 0;
        try {
            const VideoView = require('../models/VideoView');
            videoViews = await VideoView.countDocuments({ provider: req.user._id });
        } catch (e) { videoViews = 0; }
        res.status(200).json({ success: true, videoViews });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch video views', error: error.message });
    }
};

// @desc    Get followers for hospital
// @route   GET /api/users/hospital-followers
// @access  Private (Hospital)
exports.getHospitalFollowers = async (req, res) => {
    try {
        let followers = 0;
        try {
            const HospitalFollow = require('../models/HospitalFollow');
            followers = await HospitalFollow.countDocuments({ hospital: req.user._id });
        } catch (e) { followers = 0; }
        res.status(200).json({ success: true, followers });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch followers', error: error.message });
    }
};

// @desc    Get recent patient admissions for hospital
// @route   GET /api/users/hospital-recent-admissions
// @access  Private (Hospital)
exports.getHospitalRecentAdmissions = async (req, res) => {
    try {
        const Appointment = require('../models/Appointment');
        const AppUser = require('../models/AppUser');
        const userId = req.user._id;
        // Get last 3 admissions
        const admissions = await Appointment.find({ provider: userId })
            .sort({ appointmentDate: -1 })
            .limit(3)
            .populate('patient', 'name _id');
        res.status(200).json({ success: true, admissions });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch recent admissions', error: error.message });
    }
};

// @desc    Get department status for hospital
// @route   GET /api/users/hospital-department-status
// @access  Private (Hospital)
exports.getHospitalDepartmentStatus = async (req, res) => {
    try {
        const User = require('../models/User');
        const userId = req.user._id;
        const user = await User.findById(userId);
        // Assume hospitalDetails.departments is an array of { name, stats }
        const departments = user?.hospitalDetails?.departments || [];
        res.status(200).json({ success: true, departments });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch department status', error: error.message });
    }
};
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const PaymentRequest = require('../models/PaymentRequest');
const CoinTransfer = require('../models/CoinTransfer');
const QRCode = require('qrcode');

// @desc    Generate QR code for receiving coins
// @route   POST /api/users/generate-payment-qr
// @access  Private (User - Hospital/Clinic/Medical)
exports.generatePaymentQR = async (req, res) => {
    try {
        console.log('📝 Generate Payment QR Request:', {
            userId: req.user?._id,
            userRole: req.user?.role,
            body: req.body
        });

        const { amount, purpose, expiryHours = null, maxUsage = null } = req.body;
        const userId = req.user._id;

        // Validate user exists
        if (!userId) {
            console.error('❌ No user ID found in request');
            return res.status(401).json({
                success: false,
                message: 'User not authenticated'
            });
        }

        // Get user details
        const user = await User.findById(userId);
        console.log('👤 User found:', user ? `${user.name} (${user.role})` : 'NOT FOUND');
        console.log('👤 User found:', user ? `${user.name} (${user.role})` : 'NOT FOUND');
        
        if (!user) {
            console.error('❌ User not found in database:', userId);
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Validate amount if provided
        if (amount !== null && amount !== undefined) {
            if (typeof amount !== 'number' || amount < 1) {
                console.error('❌ Invalid amount:', amount);
                return res.status(400).json({
                    success: false,
                    message: 'Amount must be a positive number (minimum 1 coin)'
                });
            }
        }

        // Get or create wallet for this user
        let wallet = await Wallet.findOne({ user: userId });
        if (!wallet) {
            console.log('💰 Creating new wallet for user:', userId);
            wallet = await Wallet.create({ user: userId });
        }
        console.log('💰 Wallet found/created:', wallet._id);

        console.log('💰 Wallet found/created:', wallet._id);

        // Calculate expiry (null means infinite)
        const expiresAt = expiryHours ? new Date(Date.now() + expiryHours * 60 * 60 * 1000) : null;

        // Create payment request data
        const qrData = {
            requestId: `PAY${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            receiverId: userId.toString(),
            receiverName: user.name,
            receiverRole: user.role,
            amount: amount || null, // null means dynamic amount
            purpose: purpose || 'Payment',
            expiresAt: expiresAt ? expiresAt.toISOString() : null
        };
        console.log('🔑 Generated QR Data:', qrData);

        // Create payment request in database
        const paymentRequest = await PaymentRequest.create({
            requestId: qrData.requestId,
            receiver: userId,
            receiverName: user.name,
            receiverRole: user.role,
            amount: amount || null,
            purpose: purpose || 'Payment',
            qrCodeData: JSON.stringify(qrData),
            expiresAt,
            maxUsageCount: maxUsage
        });
        console.log('📄 Payment request created:', paymentRequest._id);

        console.log('📄 Payment request created:', paymentRequest._id);

        // Generate QR code as base64 image
        console.log('🎨 Generating QR code image...');
        const qrCodeImage = await QRCode.toDataURL(JSON.stringify(qrData), {
            errorCorrectionLevel: 'H',
            type: 'image/png',
            quality: 0.92,
            margin: 1,
            width: 300
        });
        console.log('✅ QR code generated successfully');

        res.status(200).json({
            success: true,
            data: {
                paymentRequest: {
                    requestId: qrData.requestId,
                    receiverName: user.name,
                    receiverRole: user.role,
                    amount: amount || 'Dynamic',
                    purpose: purpose || 'Payment',
                    expiresAt: expiresAt || 'Never Expires',
                    maxUsage: maxUsage || 'Unlimited'
                },
                qrCodeImage, // Base64 image
                qrData // Raw data for debugging
            },
            message: 'QR code generated successfully'
        });

    } catch (error) {
        console.error('❌ Error in generatePaymentQR:', error);
        console.error('❌ Stack trace:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error generating QR code',
            error: error.message,
            details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

// @desc    Get user's wallet (Hospital/Clinic/Medical)
// @route   GET /api/users/wallet
// @access  Private (User)
exports.getUserWallet = async (req, res) => {
    try {
        const userId = req.user._id;

        // Get or create wallet
        let wallet = await Wallet.findOne({ user: userId });
        if (!wallet) {
            wallet = await Wallet.create({ user: userId });
        }

        res.status(200).json({
            success: true,
            data: {
                balances: {
                    coins: wallet.totalCoins,
                    rupees: wallet.rupeeBalance || 0,
                    lockedCoins: wallet.lockedCoins || 0
                },
                lifetime: {
                    coinsEarned: wallet.lifetimeEarned || 0,
                    coinsSpent: wallet.lifetimeSpent || 0,
                    rupeesEarned: wallet.lifetimeRupeesEarned || 0,
                    rupeesWithdrawn: wallet.lifetimeRupeesWithdrawn || 0
                },
                wallet
            }
        });

    } catch (error) {
        console.error('Error in getUserWallet:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet',
            error: error.message
        });
    }
};

// @desc    Get received payments/transactions
// @route   GET /api/users/received-payments
// @access  Private (User)
exports.getReceivedPayments = async (req, res) => {
    try {
        const userId = req.user._id;
        const { page = 1, limit = 20, status } = req.query;

        // Build query
        const query = {
            receiver: userId,
            receiverModel: 'User'
        };

        if (status) {
            query.status = status;
        }

        // Get transfers
        const transfers = await CoinTransfer.find(query)
            .populate('sender', 'name email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await CoinTransfer.countDocuments(query);

        res.status(200).json({
            success: true,
            count: transfers.length,
            total: count,
            page: parseInt(page),
            pages: Math.ceil(count / limit),
            data: transfers
        });

    } catch (error) {
        console.error('Error in getReceivedPayments:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching received payments',
            error: error.message
        });
    }
};

// @desc    Get all payment requests (QR codes) created by user
// @route   GET /api/users/payment-requests
// @access  Private (User)
exports.getPaymentRequests = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status, page = 1, limit = 20 } = req.query;

        const query = { receiver: userId };
        if (status) {
            query.status = status;
        }

        const paymentRequests = await PaymentRequest.find(query)
            .populate('paidBy', 'name email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await PaymentRequest.countDocuments(query);

        res.status(200).json({
            success: true,
            count: paymentRequests.length,
            total: count,
            page: parseInt(page),
            pages: Math.ceil(count / limit),
            data: paymentRequests
        });

    } catch (error) {
        console.error('Error in getPaymentRequests:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching payment requests',
            error: error.message
        });
    }
};

// @desc    Cancel a payment request
// @route   PUT /api/users/cancel-payment-request/:requestId
// @access  Private (User)
exports.cancelPaymentRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const userId = req.user._id;

        const paymentRequest = await PaymentRequest.findOne({
            requestId,
            receiver: userId
        });

        if (!paymentRequest) {
            return res.status(404).json({
                success: false,
                message: 'Payment request not found'
            });
        }

        if (paymentRequest.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: `Cannot cancel payment request with status: ${paymentRequest.status}`
            });
        }

        paymentRequest.status = 'cancelled';
        await paymentRequest.save();

        res.status(200).json({
            success: true,
            message: 'Payment request cancelled successfully',
            data: paymentRequest
        });

    } catch (error) {
        console.error('Error in cancelPaymentRequest:', error);
        res.status(500).json({
            success: false,
            message: 'Error cancelling payment request',
            error: error.message
        });
    }
};

// @desc    Get wallet transactions for User
// @route   GET /api/users/wallet-transactions
// @access  Private (User)
exports.getWalletTransactions = async (req, res) => {
    try {
        const userId = req.user._id;
        const { type, source, page = 1, limit = 20 } = req.query;

        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        let transactions = wallet.transactions;

        // Filter by type
        if (type) {
            transactions = transactions.filter(t => t.type === type);
        }

        // Filter by source
        if (source) {
            transactions = transactions.filter(t => t.source === source);
        }

        // Sort by date (newest first)
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedTransactions = transactions.slice(startIndex, endIndex);

        res.status(200).json({
            success: true,
            count: paginatedTransactions.length,
            total: transactions.length,
            page: parseInt(page),
            pages: Math.ceil(transactions.length / limit),
            data: {
                totalCoins: wallet.totalCoins,
                transactions: paginatedTransactions
            }
        });

    } catch (error) {
        console.error('Error in getWalletTransactions:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet transactions',
            error: error.message
        });
    }
};

// @desc    Block a user (Hospital/Clinic/Medical)
// @route   PUT /api/users/:id/block
// @access  Private (Admin)
exports.blockUser = async (req, res) => {
    try {
        const User = require('../models/User');
        const { reason } = req.body;

        if (!reason || reason.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Block reason is required'
            });
        }

        const user = await User.findById(req.params.id);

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

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            {
                isActive: false,
                blockReason: reason,
                blockedAt: new Date(),
                blockedBy: req.user?._id
            },
            { new: true, runValidators: false }
        );

        res.status(200).json({
            success: true,
            message: `${updatedUser.name} has been blocked successfully`,
            data: updatedUser
        });

    } catch (error) {
        console.error('❌ Detailed blockUser Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error blocking user',
            error: error.message
        });
    }
};

// @desc    Unblock a user (Hospital/Clinic/Medical)
// @route   PUT /api/users/:id/unblock
// @access  Private (Admin)
exports.unblockUser = async (req, res) => {
    try {
        const User = require('../models/User');

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            {
                isActive: true,
                $unset: { 
                    blockReason: 1, 
                    blockedAt: 1, 
                    blockedBy: 1 
                }
            },
            { new: true, runValidators: false }
        );

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            message: `${updatedUser.name} has been unblocked successfully`,
            data: updatedUser
        });

    } catch (error) {
        console.error('Error unblocking user:', error);
        res.status(500).json({
            success: false,
            message: 'Error unblocking user',
            error: error.message
        });
    }
};
