const Referral = require('../models/Referral');
const ReferralSettings = require('../models/ReferralSettings');
const Wallet = require('../models/Wallet');
const ReferralWallet = require('../models/ReferralWallet');
const AppUser = require('../models/AppUser');
const UserSubscription = require('../models/UserSubscription');
const Notification = require('../models/Notification');

// ============ HELPER FUNCTIONS ============

// Get or create referral settings
const getSettings = async () => {
    let settings = await ReferralSettings.findOne();
    if (!settings) {
        settings = await ReferralSettings.create({
            commissionPercentage: 50,
            minSubscriptionPrice: 0,
            isActive: true,
            expiryDays: 30,
            refundReversalDays: 7,
            autoCredit: true
        });
    }
    return settings;
};

// Send notification to user
// Simple test function to check if controller works
exports.testFunction = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            message: 'Test function works'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Test function error',
            error: error.message
        });
    }
};

const sendNotification = async (userId, title, message, type = 'referral') => {
    try {
        await Notification.create({
            user: userId,
            title,
            message,
            type,
            isRead: false
        });
    } catch (error) {
        console.error('Notification error:', error);
    }
};

// ============ APP USER ROUTES ============

// @desc    Get my referral code
// @route   GET /api/referrals/my-code
// @access  Private (AppUser)
exports.getMyReferralCode = async (req, res) => {
    try {
        const user = await AppUser.findById(req.user._id).select('name email referralCode');
        const settings = await getSettings();

        if (!user.referralCode) {
            return res.status(404).json({
                success: false,
                message: 'Referral code not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                referralCode: user.referralCode,
                commissionPercentage: settings.commissionPercentage,
                shareMessage: `Join Mother Teresa Healthcare using my referral code ${user.referralCode}! When you purchase a membership, I'll earn referral bonus! 🎁`,
                howItWorks: [
                    'Share your referral code with friends',
                    'They sign up and purchase a membership plan',
                    'You earn referral bonus based on their chosen plan',
                    'Commission is credited to your wallet automatically'
                ]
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

// @desc    Apply referral code (called during/after signup)
// @route   POST /api/referrals/apply
// @access  Private (AppUser)
exports.applyReferralCode = async (req, res) => {
    try {
        const { referralCode } = req.body;
        const userId = req.user._id;

        if (!referralCode) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a referral code'
            });
        }

        const settings = await getSettings();

        // Check if referral system is active
        if (!settings.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Referral system is currently inactive'
            });
        }

        // Check if user already has a referral
        const existingReferral = await Referral.findOne({ referred: userId });
        if (existingReferral) {
            return res.status(400).json({
                success: false,
                message: 'You have already used a referral code'
            });
        }

        // Find referrer by code
        const referrer = await AppUser.findOne({ referralCode: referralCode.toUpperCase() });
        if (!referrer) {
            return res.status(404).json({
                success: false,
                message: 'Invalid referral code'
            });
        }

        // Can't use own code
        if (referrer._id.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: 'You cannot use your own referral code'
            });
        }

        // Create pending referral (will be confirmed after subscription purchase)
        const referral = await Referral.create({
            referrer: referrer._id,
            referred: userId,
            referralCode: referralCode.toUpperCase(),
            status: 'pending',
            commission: {
                percentage: settings.commissionPercentage
            },
            expiresAt: new Date(Date.now() + settings.expiryDays * 24 * 60 * 60 * 1000)
        });

        res.status(200).json({
            success: true,
            message: `Referral code applied! Purchase a membership within ${settings.expiryDays} days and ${referrer.name} will earn referral bonus.`,
            data: {
                referredBy: referrer.name,
                commissionPercentage: settings.commissionPercentage,
                expiresAt: referral.expiresAt,
                note: 'Referral bonus will be credited to referrer after your subscription purchase is confirmed.'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error applying referral code',
            error: error.message
        });
    }
};

// @desc    Get my referrals (people I referred)
// @route   GET /api/referrals/my-referrals
// @access  Private (AppUser)
exports.getMyReferrals = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status, page = 1, limit = 20 } = req.query;

        const query = { referrer: userId };
        if (status) query.status = status;

        const skip = (page - 1) * limit;

        const referrals = await Referral.find(query)
            .populate('referred', 'name email phone createdAt')
            .populate('subscription.planId', 'name price')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Referral.countDocuments(query);

        // Calculate total earnings
        const earnings = await Referral.aggregate([
            { $match: { referrer: userId, status: { $in: ['credited'] } } },
            { $group: { _id: null, total: { $sum: '$commission.amount' } } }
        ]);

        const pendingEarnings = await Referral.aggregate([
            { $match: { referrer: userId, status: 'confirmed' } },
            { $group: { _id: null, total: { $sum: '$commission.amount' } } }
        ]);

        res.status(200).json({
            success: true,
            count: referrals.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: {
                referrals,
                totalEarnings: earnings[0]?.total || 0,
                pendingEarnings: pendingEarnings[0]?.total || 0
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referrals',
            error: error.message
        });
    }
};

// @desc    Get my referral statistics
// @route   GET /api/referrals/stats
// @access  Private (AppUser)
exports.getReferralStats = async (req, res) => {
    try {
        const userId = req.user._id;

        const [totalReferrals, pendingReferrals, confirmedReferrals, creditedReferrals] = await Promise.all([
            Referral.countDocuments({ referrer: userId }),
            Referral.countDocuments({ referrer: userId, status: 'pending' }),
            Referral.countDocuments({ referrer: userId, status: 'confirmed' }),
            Referral.countDocuments({ referrer: userId, status: 'credited' })
        ]);

        const totalEarnings = await Referral.aggregate([
            { $match: { referrer: userId, status: 'credited' } },
            { $group: { _id: null, total: { $sum: '$commission.amount' } } }
        ]);

        const pendingEarnings = await Referral.aggregate([
            { $match: { referrer: userId, status: 'confirmed' } },
            { $group: { _id: null, total: { $sum: '$commission.amount' } } }
        ]);

        const recentReferrals = await Referral.find({ referrer: userId })
            .populate('referred', 'name email phone')
            .sort({ createdAt: -1 })
            .limit(5);

        res.status(200).json({
            success: true,
            data: {
                totalReferrals,
                pendingReferrals,
                confirmedReferrals,
                creditedReferrals,
                totalEarnings: totalEarnings[0]?.total || 0,
                pendingEarnings: pendingEarnings[0]?.total || 0,
                recentReferrals
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral stats',
            error: error.message
        });
    }
};

// @desc    Get who referred me
// @route   GET /api/referrals/who-referred-me
// @access  Private (AppUser)
exports.whoReferredMe = async (req, res) => {
    try {
        const referral = await Referral.findOne({ referred: req.user._id })
            .populate('referrer', 'name email referralCode');

        if (!referral) {
            return res.status(404).json({
                success: false,
                message: 'You were not referred by anyone'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                referredBy: referral.referrer,
                referralCode: referral.referralCode,
                status: referral.status,
                appliedAt: referral.createdAt
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral info',
            error: error.message
        });
    }
};

// ============ SUBSCRIPTION INTEGRATION ============

// @desc    Process referral after subscription purchase (called from subscriptionController)
// @route   Internal function
// @note    ONLY processes FIRST subscription purchase - commission given once per referred user
exports.processReferralOnSubscription = async (userId, subscriptionId, planId, planName, planPrice, referralBonus) => {
    try {
        const settings = await getSettings();
        
        if (!settings.isActive) return null;

        // ✅ CRITICAL: Check if this user already has a credited/confirmed referral
        // This ensures commission is ONLY given for FIRST subscription
        const existingReferral = await Referral.findOne({
            referred: userId,
            status: { $in: ['confirmed', 'credited'] }
        });

        if (existingReferral) {
            console.log(`Referral already processed for user ${userId}. Commission only for first subscription.`);
            return null; // ✅ Already got commission for first subscription
        }

        // Find pending referral for this user (first time only)
        const referral = await Referral.findOne({
            referred: userId,
            status: 'pending',
            expiresAt: { $gt: new Date() }
        });

        if (!referral) {
            console.log(`No pending referral found for user ${userId}`);
            return null; // ✅ No pending referral = no commission
        }

        // Check minimum subscription price
        if (planPrice < settings.minSubscriptionPrice) {
            console.log(`Subscription price ${planPrice} below minimum ${settings.minSubscriptionPrice}`);
            return null;
        }

        // ✅ This is the FIRST subscription - process commission
        // Calculate commission (admin-set referralBonus from plan, NOT percentage-based)
        const commissionAmount = referral.calculateCommission(planPrice, referralBonus);

        // Update referral with subscription details
        referral.subscription = {
            subscriptionId,
            planId,
            planName,
            planPrice,
            purchaseDate: new Date(),
            paymentVerified: true
        };
        referral.status = 'confirmed';
        referral.fraudCheck = {
            passed: true,
            checkedAt: new Date(),
            notes: 'Auto-verified on FIRST subscription purchase'
        };

        await referral.save();

        // Auto-credit if enabled (credit 50% to referrer's ReferralWallet)
        if (settings.autoCredit) {
            await exports.creditReferralCommission(referral._id);
        }

        console.log(`First subscription commission processed: User ${userId}, Amount: ${commissionAmount}`);
        return referral;
    } catch (error) {
        console.error('Process referral error:', error);
        return null;
    }
};

// @desc    Credit referral commission to referrer wallet
// @route   Internal function / Admin API
exports.creditReferralCommission = async (referralId) => {
    try {
        const referral = await Referral.findById(referralId)
            .populate('referrer', 'name email')
            .populate('referred', 'name');

        if (!referral || referral.status !== 'confirmed') {
            throw new Error('Referral not found or not confirmed');
        }

        // Get or create referral wallet
        let referralWallet = await ReferralWallet.findOne({ user: referral.referrer._id });
        if (!referralWallet) {
            referralWallet = await ReferralWallet.create({ user: referral.referrer._id });
        }

        // Add commission to referral wallet
        await referralWallet.addEarnings(
            referral.commission.amount,
            `Referral commission for ${referral.referred.name}'s subscription (${referral.subscription.planName})`,
            referral._id.toString()
        );

        // Update referral status
        referral.status = 'credited';
        referral.commission.creditedAt = new Date();
        referral.commission.transactionId = `REF-${referral._id}-${Date.now()}`;
        referral.notifications.referrerNotified = true;
        referral.notifications.notifiedAt = new Date();

        await referral.save();

        // Send notification to referrer
        await sendNotification(
            referral.referrer._id,
            'Referral Commission Credited! 🎉',
            `You earned ₹${referral.commission.amount} from ${referral.referred.name}'s subscription purchase!`,
            'referral'
        );

        return referral;
    } catch (error) {
        console.error('Credit commission error:', error);
        throw error;
    }
};

// @desc    Reverse referral commission (for refunds/chargebacks)
// @route   Internal function / Admin API
exports.reverseReferralCommission = async (referralId, reason = 'Subscription refunded') => {
    try {
        const referral = await Referral.findById(referralId)
            .populate('referrer', 'name email')
            .populate('referred', 'name');

        if (!referral || referral.status !== 'credited') {
            throw new Error('Referral not found or not credited');
        }

        const settings = await getSettings();

        // Check if within reversal period
        const daysSinceCredit = Math.floor((Date.now() - referral.commission.creditedAt) / (1000 * 60 * 60 * 24));
        if (daysSinceCredit > settings.refundReversalDays) {
            throw new Error(`Reversal period of ${settings.refundReversalDays} days has passed`);
        }

        // Get referrer ReferralWallet
        const referralWallet = await ReferralWallet.findOne({ user: referral.referrer._id });
        if (!referralWallet) {
            throw new Error('Referrer wallet not found');
        }

        // Check if already withdrawn
        if (referralWallet.balance < referral.commission.amount) {
            throw new Error('Cannot reverse - insufficient balance (already withdrawn)');
        }

        // Deduct commission from ReferralWallet
        const reversalTransactionId = `REF-REV-${referral._id}-${Date.now()}`;
        await referralWallet.deductForWithdrawal(
            referral.commission.amount,
            `Referral commission reversed: ${reason}`,
            reversalTransactionId
        );

        // Update referral
        referral.status = 'reversed';
        referral.reversal = {
            isReversed: true,
            reversedAt: new Date(),
            reason,
            reversalTransactionId
        };

        await referral.save();

        // Notify referrer
        await sendNotification(
            referral.referrer._id,
            'Referral Commission Reversed',
            `₹${referral.commission.amount} commission was reversed: ${reason}`,
            'referral'
        );

        return referral;
    } catch (error) {
        console.error('Reverse commission error:', error);
        throw error;
    }
};

// ============ ADMIN ROUTES ============

// @desc    Get all referrals
// @route   GET /api/referrals/all
// @access  Private (Admin)
exports.getAllReferrals = async (req, res) => {
    try {
        const { status, page = 1, limit = 50 } = req.query;

        const query = {};
        if (status) query.status = status;

        const skip = (page - 1) * limit;

        const referrals = await Referral.find(query)
            .populate('referrer', 'name email phone referralCode')
            .populate('referred', 'name email phone referralCode')
            .populate('subscription.planId', 'name price')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Referral.countDocuments(query);

        res.status(200).json({
            success: true,
            count: referrals.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: referrals
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referrals',
            error: error.message
        });
    }
};

// @desc    Get referral by ID
// @route   GET /api/referrals/:id
// @access  Private (Admin)
exports.getReferralById = async (req, res) => {
    try {
        const referral = await Referral.findById(req.params.id)
            .populate('referrer', 'name email phone referralCode')
            .populate('referred', 'name email phone referralCode')
            .populate('subscription.planId', 'name price duration')
            .populate('subscription.subscriptionId');

        if (!referral) {
            return res.status(404).json({
                success: false,
                message: 'Referral not found'
            });
        }

        res.status(200).json({
            success: true,
            data: referral
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral',
            error: error.message
        });
    }
};

// @desc    Update referral (status, manual actions)
// @route   PUT /api/referrals/:id
// @access  Private (Admin)
exports.updateReferral = async (req, res) => {
    try {
        const { status, fraudCheckNotes } = req.body;
        
        // Minimal validation
        if (status && !['pending', 'confirmed', 'credited', 'reversed', 'expired'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }
        
        const referral = await Referral.findById(req.params.id);

        if (!referral) {
            return res.status(404).json({
                success: false,
                message: 'Referral not found'
            });
        }

        // Handle status changes
        if (status) {
            if (status === 'credited' && referral.status === 'confirmed') {
                // Manual credit
                await exports.creditReferralCommission(referral._id);
                return res.status(200).json({
                    success: true,
                    message: 'Commission credited successfully'
                });
            } else if (status === 'reversed' && referral.status === 'credited') {
                // Manual reversal
                await exports.reverseReferralCommission(referral._id, 'Admin manual reversal');
                return res.status(200).json({
                    success: true,
                    message: 'Commission reversed successfully'
                });
            } else {
                referral.status = status;
            }
        }

        if (fraudCheckNotes) {
            if (!referral.fraudCheck) {
                referral.fraudCheck = {};
            }
            referral.fraudCheck.notes = fraudCheckNotes.trim();
            referral.fraudCheck.checkedAt = new Date();
        }

        await referral.save();

        res.status(200).json({
            success: true,
            message: 'Referral updated successfully',
            data: referral
        });
    } catch (error) {
        console.error('Update referral error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating referral',
            error: error.message
        });
    }
};

// @desc    Delete referral
// @route   DELETE /api/referrals/:id
// @access  Private (Admin)
exports.deleteReferral = async (req, res) => {
    try {
        const referral = await Referral.findById(req.params.id);

        if (!referral) {
            return res.status(404).json({
                success: false,
                message: 'Referral not found'
            });
        }

        await referral.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Referral deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deleting referral',
            error: error.message
        });
    }
};

// @desc    Get referral system statistics
// @route   GET /api/referrals/admin/stats
// @access  Private (Admin)
exports.getReferralSystemStats = async (req, res) => {
    try {
        const [totalReferrals, pendingReferrals, confirmedReferrals, creditedReferrals, reversedReferrals, expiredReferrals] = await Promise.all([
            Referral.countDocuments(),
            Referral.countDocuments({ status: 'pending' }),
            Referral.countDocuments({ status: 'confirmed' }),
            Referral.countDocuments({ status: 'credited' }),
            Referral.countDocuments({ status: 'reversed' }),
            Referral.countDocuments({ status: 'expired' })
        ]);

        const totalCommissionPaid = await Referral.aggregate([
            { $match: { status: 'credited' } },
            { $group: { _id: null, total: { $sum: '$commission.amount' } } }
        ]);

        const totalSubscriptionValue = await Referral.aggregate([
            { $match: { status: { $in: ['confirmed', 'credited'] } } },
            { $group: { _id: null, total: { $sum: '$subscription.planPrice' } } }
        ]);

        const pendingCommission = await Referral.aggregate([
            { $match: { status: 'confirmed' } },
            { $group: { _id: null, total: { $sum: '$commission.amount' } } }
        ]);

        const topReferrers = await Referral.aggregate([
            { $match: { status: 'credited' } },
            { 
                $group: { 
                    _id: '$referrer', 
                    totalReferrals: { $sum: 1 }, 
                    totalEarnings: { $sum: '$commission.amount' } 
                } 
            },
            { $sort: { totalEarnings: -1 } },
            { $limit: 10 }
        ]);

        await AppUser.populate(topReferrers, { path: '_id', select: 'name email referralCode' });

        res.status(200).json({
            success: true,
            data: {
                totalReferrals,
                pendingReferrals,
                confirmedReferrals,
                creditedReferrals,
                reversedReferrals,
                expiredReferrals,
                totalCommissionPaid: totalCommissionPaid[0]?.total || 0,
                pendingCommission: pendingCommission[0]?.total || 0,
                totalSubscriptionValue: totalSubscriptionValue[0]?.total || 0,
                topReferrers: topReferrers.map(r => ({
                    user: r._id,
                    totalReferrals: r.totalReferrals,
                    totalEarnings: r.totalEarnings
                }))
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral stats',
            error: error.message
        });
    }
};

// @desc    Get referral settings
// @route   GET /api/referrals/settings
// @access  Public
exports.getReferralSettings = async (req, res) => {
    try {
        const settings = await getSettings();

        res.status(200).json({
            success: true,
            data: {
                commissionPercentage: settings.commissionPercentage,
                minSubscriptionPrice: settings.minSubscriptionPrice,
                isActive: settings.isActive,
                expiryDays: settings.expiryDays,
                refundReversalDays: settings.refundReversalDays,
                autoCredit: settings.autoCredit,
                description: settings.description,
                message: 'Refer a friend and earn bonus based on their chosen membership plan!'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching settings',
            error: error.message
        });
    }
};

// @desc    Update referral settings
// @route   PUT /api/referrals/settings
// @access  Private (Admin)
exports.updateReferralSettings = async (req, res) => {
    try {
        const { 
            commissionPercentage, 
            minSubscriptionPrice, 
            isActive, 
            expiryDays, 
            refundReversalDays,
            autoCredit,
            description 
        } = req.body;

        let settings = await ReferralSettings.findOne();

        if (!settings) {
            settings = new ReferralSettings();
        }

        if (commissionPercentage !== undefined) settings.commissionPercentage = commissionPercentage;
        if (minSubscriptionPrice !== undefined) settings.minSubscriptionPrice = minSubscriptionPrice;
        if (isActive !== undefined) settings.isActive = isActive;
        if (expiryDays !== undefined) settings.expiryDays = expiryDays;
        if (refundReversalDays !== undefined) settings.refundReversalDays = refundReversalDays;
        if (autoCredit !== undefined) settings.autoCredit = autoCredit;
        if (description) settings.description = description;
        settings.updatedBy = req.user._id;

        await settings.save();

        res.status(200).json({
            success: true,
            message: 'Referral settings updated successfully',
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating settings',
            error: error.message
        });
    }
};

// @desc    Expire old pending referrals (Cron job)
// @route   Internal / Admin
exports.expirePendingReferrals = async () => {
    try {
        const result = await Referral.updateMany(
            {
                status: 'pending',
                expiresAt: { $lt: new Date() }
            },
            {
                $set: { status: 'expired' }
            }
        );

        console.log(`Expired ${result.modifiedCount} referrals`);
        return result.modifiedCount;
    } catch (error) {
        console.error('Expire referrals error:', error);
        return 0;
    }
};

// @desc    Manual credit commission (Admin)
// @route   POST /api/referrals/:id/credit
// @access  Private (Admin)
exports.manualCreditCommission = async (req, res) => {
    try {
        const referral = await exports.creditReferralCommission(req.params.id);
        
        res.status(200).json({
            success: true,
            message: 'Commission credited successfully',
            data: referral
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Manual reverse commission (Admin)
// @route   POST /api/referrals/:id/reverse
// @access  Private (Admin)
exports.manualReverseCommission = async (req, res) => {
    try {
        const { reason } = req.body;
        const referral = await exports.reverseReferralCommission(req.params.id, reason || 'Admin manual reversal');
        
        res.status(200).json({
            success: true,
            message: 'Commission reversed successfully',
            data: referral
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ======================
// ENHANCED REFERRAL APIs
// ======================

// @desc    Generate shareable referral link with WhatsApp support and Play Store deep linking
// @route   GET /api/referrals/share-link
// @access  Private (AppUser)
exports.generateShareableLink = async (req, res) => {
    try {
        const user = await AppUser.findById(req.user._id).select('name email referralCode');
        const settings = await getSettings();

        if (!user.referralCode) {
            return res.status(404).json({
                success: false,
                message: 'Referral code not found. Please contact support.'
            });
        }

        // Base URL (should be configurable)
        const baseUrl = process.env.APP_DEEP_LINK || 'https://motherteresamobile.app';
        const webUrl = process.env.WEB_APP_URL || 'https://motherteresamobile.com';
        const playStorePackage = 'com.bhoomitechzone.novamax';
        
        // ✅ Play Store referral link — app reads referralCode from Install Referrer API on first launch
        const playStoreReferralLink = `https://play.google.com/store/apps/details?id=${playStorePackage}&referrer=referralCode%3D${user.referralCode}`;
        
        // All links point to Play Store with referrer parameter
        const referralLink = playStoreReferralLink;
        const deepLink = playStoreReferralLink;

        // Generate share messages for different platforms
        const shareMessages = {
            default: `� Join me on Mother Teresa App!

Use my referral code: ${user.referralCode}

📲 Download & referral auto-fills:
${playStoreReferralLink}

Download now and get exclusive benefits!`,
            
            whatsapp: `🎁 *Join me on Mother Teresa App!*

Use my referral code: *${user.referralCode}*

📲 Download & referral auto-fills:
${playStoreReferralLink}

Download now and get exclusive benefits!`,
            
            sms: `Join Mother Teresa App! Use my code: ${user.referralCode}. Download: ${playStoreReferralLink}`,
            
            email: {
                subject: `Join Mother Teresa Healthcare - Special Referral Invite`,
                body: `Hi!

I wanted to share something that's been really helpful for my healthcare needs - the Mother Teresa Healthcare app.

With this app, you can:
• Get membership-based discounts at partner hospitals
• Watch informative health videos from verified doctors
• Book appointments easily
• And much more!

Use my referral code: ${user.referralCode}

When you purchase a membership, I'll earn a referral bonus.

Download from Play Store (Referral code auto-applies):
${playStoreReferralLink}

Or sign up on web:
${referralLink}

Take care of your health!

Regards,
${user.name}`
            }
        };

        // WhatsApp share URL with Play Store link
        const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessages.whatsapp)}`;

        res.status(200).json({
            success: true,
            data: {
                referralCode: user.referralCode,
                referralLink,
                deepLink,
                playStoreReferralLink, // ✅ NEW: Play Store link with referrer parameter
                commissionPercentage: settings.commissionPercentage,
                shareUrls: {
                    whatsapp: whatsappShareUrl,
                    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(playStoreReferralLink)}&quote=${encodeURIComponent(shareMessages.default)}`,
                    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessages.default)}`
                },
                shareMessages,
                instructions: {
                    forUsers: 'Share the Play Store link. When someone downloads and opens the app, your referral code will be automatically applied!',
                    technicalDetails: 'The Play Store referrer parameter contains your referral code as referralCode=XXXX. The Android app reads this on first launch using the Install Referrer API.'
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error generating share link',
            error: error.message
        });
    }
};

// @desc    Validate referral code (Check if valid before applying)
// @route   GET /api/referrals/validate/:code
// @access  Public
exports.validateReferralCode = async (req, res) => {
    try {
        const { code } = req.params;
        const settings = await getSettings();

        if (!settings.isActive) {
            return res.status(400).json({
                success: false,
                valid: false,
                message: 'Referral system is currently inactive'
            });
        }

        const referrer = await AppUser.findOne({ 
            referralCode: code.toUpperCase() 
        }).select('name referralCode');

        if (!referrer) {
            return res.status(404).json({
                success: false,
                valid: false,
                message: 'Invalid referral code'
            });
        }

        res.status(200).json({
            success: true,
            valid: true,
            data: {
                referrerName: referrer.name,
                referralCode: referrer.referralCode,
                commissionPercentage: settings.commissionPercentage,
                expiryDays: settings.expiryDays,
                message: `Valid referral code! ${referrer.name} will earn referral bonus when you purchase a membership.`
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            valid: false,
            message: 'Error validating referral code',
            error: error.message
        });
    }
};

// @desc    Extract and validate referral code from Play Store Install Referrer string
// @route   POST /api/referrals/parse-referrer
// @access  Public (Called by Android app on first launch)
exports.parseInstallReferrer = async (req, res) => {
    try {
        const { referrerString } = req.body;

        if (!referrerString) {
            return res.status(400).json({
                success: false,
                message: 'Referrer string is required',
                hasReferral: false
            });
        }

        // Parse the referrer string
        // Format: "referralCode=AAA000009"
        const params = new URLSearchParams(referrerString);
        const extractedCode = params.get('referralCode');

        if (!extractedCode) {
            return res.status(200).json({
                success: true,
                hasReferral: false,
                message: 'No referral code found in install referrer'
            });
        }

        const referralCode = extractedCode.toUpperCase();

        // Validate the referral code
        const settings = await getSettings();

        if (!settings.isActive) {
            return res.status(400).json({
                success: false,
                hasReferral: false,
                message: 'Referral system is currently inactive'
            });
        }

        const referrer = await AppUser.findOne({ 
            referralCode: referralCode
        }).select('name referralCode');

        if (!referrer) {
            return res.status(200).json({
                success: true,
                hasReferral: false,
                valid: false,
                message: 'Referral code found but invalid',
                extractedCode: referralCode
            });
        }

        // Valid referral code found!
        res.status(200).json({
            success: true,
            hasReferral: true,
            valid: true,
            data: {
                referralCode: referrer.referralCode,
                referrerName: referrer.name,
                commissionPercentage: settings.commissionPercentage,
                expiryDays: settings.expiryDays,
                message: `Welcome! You were referred by ${referrer.name}. Complete your signup and purchase a membership within ${settings.expiryDays} days to activate the referral.`,
                autoFill: true // Signal to Android app to auto-fill the referral code field
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            hasReferral: false,
            message: 'Error parsing install referrer',
            error: error.message
        });
    }
};

// @desc    Admin: Perform fraud check on referral
// @route   PUT /api/referrals/:id/fraud-check
// @access  Private (Admin)
exports.performFraudCheck = async (req, res) => {
    try {
        const { passed, notes } = req.body;
        const referral = await Referral.findById(req.params.id)
            .populate('referrer', 'name email phone')
            .populate('referred', 'name email phone createdAt');

        if (!referral) {
            return res.status(404).json({
                success: false,
                message: 'Referral not found'
            });
        }

        // Check for potential fraud indicators
        const fraudIndicators = [];

        if (referral.referrer && referral.referred) {
            // Check if same email domain (excluding common domains)
            const referrerEmail = referral.referrer.email?.split('@')[1];
            const referredEmail = referral.referred.email?.split('@')[1];
            const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
            
            if (referrerEmail === referredEmail && !commonDomains.includes(referrerEmail)) {
                fraudIndicators.push('Same email domain (corporate email)');
            }

            // Check if same phone number prefix
            if (referral.referrer.phone && referral.referred.phone) {
                const referrerPhone = referral.referrer.phone.slice(0, 6);
                const referredPhone = referral.referred.phone.slice(0, 6);
                if (referrerPhone === referredPhone) {
                    fraudIndicators.push('Same phone number prefix');
                }
            }

            // Check if account created too quickly after referral
            const timeDiff = referral.referred.createdAt - referral.createdAt;
            if (timeDiff < 60000) { // Less than 1 minute
                fraudIndicators.push('Account created suspiciously fast after referral');
            }
        }

        // Update fraud check status
        if (!referral.fraudCheck) {
            referral.fraudCheck = {};
        }
        referral.fraudCheck.passed = passed !== undefined ? passed : fraudIndicators.length === 0;
        referral.fraudCheck.checkedAt = new Date();
        referral.fraudCheck.notes = notes || (fraudIndicators.length > 0 
            ? `Potential fraud indicators: ${fraudIndicators.join(', ')}` 
            : 'No fraud indicators detected');

        // If fraud check failed and referral was pending confirmation
        if (!referral.fraudCheck.passed && referral.status === 'confirmed') {
            referral.status = 'pending'; // Revert to pending for manual review
        }

        await referral.save();

        res.status(200).json({
            success: true,
            message: referral.fraudCheck.passed 
                ? 'Fraud check passed' 
                : 'Fraud check failed - requires manual review',
            data: {
                referral,
                fraudIndicators,
                recommendation: referral.fraudCheck.passed 
                    ? 'Safe to credit commission' 
                    : 'Manual review recommended before crediting'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error performing fraud check',
            error: error.message
        });
    }
};

// @desc    Admin: Bulk process pending referrals
// @route   POST /api/referrals/admin/bulk-process
// @access  Private (Admin)
exports.bulkProcessReferrals = async (req, res) => {
    try {
        const { action, referralIds, reason } = req.body;

        if (!action || !['credit', 'reverse', 'expire'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid action: credit, reverse, or expire'
            });
        }

        if (!referralIds || !Array.isArray(referralIds) || referralIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of referral IDs'
            });
        }

        const results = [];
        let successCount = 0;
        let failureCount = 0;

        for (const referralId of referralIds) {
            try {
                let result;
                
                if (action === 'credit') {
                    result = await exports.creditReferralCommission(referralId);
                } else if (action === 'reverse') {
                    result = await exports.reverseReferralCommission(referralId, reason || 'Bulk reversal');
                } else if (action === 'expire') {
                    const referral = await Referral.findById(referralId);
                    if (referral && referral.status === 'pending') {
                        referral.status = 'expired';
                        await referral.save();
                        result = referral;
                    } else {
                        throw new Error('Cannot expire - referral not pending');
                    }
                }

                results.push({
                    referralId,
                    success: true,
                    action
                });
                successCount++;
            } catch (err) {
                results.push({
                    referralId,
                    success: false,
                    error: err.message
                });
                failureCount++;
            }
        }

        res.status(200).json({
            success: true,
            message: `Bulk ${action} completed. Success: ${successCount}, Failed: ${failureCount}`,
            data: {
                action,
                successCount,
                failureCount,
                results
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error processing bulk referrals',
            error: error.message
        });
    }
};

// @desc    Get referral analytics (Admin)
// @route   GET /api/referrals/admin/analytics
// @access  Private (Admin)
exports.getReferralAnalytics = async (req, res) => {
    try {
        const { startDate, endDate, groupBy = 'day' } = req.query;

        // Date filter
        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) dateFilter.$lte = new Date(endDate);

        const matchStage = Object.keys(dateFilter).length > 0 
            ? { createdAt: dateFilter } 
            : {};

        // Group by time period
        let dateFormat;
        switch (groupBy) {
            case 'hour':
                dateFormat = { $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' } };
                break;
            case 'week':
                dateFormat = { $dateToString: { format: '%Y-W%V', date: '$createdAt' } };
                break;
            case 'month':
                dateFormat = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
                break;
            default: // day
                dateFormat = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
        }

        // Referrals over time
        const referralsOverTime = await Referral.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: dateFormat,
                    totalReferrals: { $sum: 1 },
                    pendingReferrals: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
                    confirmedReferrals: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
                    creditedReferrals: { $sum: { $cond: [{ $eq: ['$status', 'credited'] }, 1, 0] } },
                    totalCommission: { 
                        $sum: { 
                            $cond: [
                                { $eq: ['$status', 'credited'] }, 
                                '$commission.amount', 
                                0
                            ] 
                        } 
                    },
                    totalSubscriptionValue: {
                        $sum: {
                            $cond: [
                                { $in: ['$status', ['confirmed', 'credited']] },
                                '$subscription.planPrice',
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Conversion funnel
        const conversionFunnel = await Referral.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    totalSignups: { $sum: 1 },
                    purchasedMembership: { 
                        $sum: { 
                            $cond: [{ $in: ['$status', ['confirmed', 'credited']] }, 1, 0] 
                        } 
                    },
                    commissionCredited: { 
                        $sum: { $cond: [{ $eq: ['$status', 'credited'] }, 1, 0] } 
                    },
                    expired: { 
                        $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] } 
                    },
                    reversed: { 
                        $sum: { $cond: [{ $eq: ['$status', 'reversed'] }, 1, 0] } 
                    }
                }
            }
        ]);

        // Top performing referrers
        const topReferrers = await Referral.aggregate([
            { $match: { ...matchStage, status: 'credited' } },
            {
                $group: {
                    _id: '$referrer',
                    totalReferrals: { $sum: 1 },
                    totalEarnings: { $sum: '$commission.amount' },
                    avgCommission: { $avg: '$commission.amount' }
                }
            },
            { $sort: { totalEarnings: -1 } },
            { $limit: 10 }
        ]);

        await AppUser.populate(topReferrers, { path: '_id', select: 'name email referralCode' });

        // Commission distribution
        const commissionDistribution = await Referral.aggregate([
            { $match: { ...matchStage, status: 'credited' } },
            {
                $bucket: {
                    groupBy: '$commission.amount',
                    boundaries: [0, 100, 500, 1000, 5000, 10000, Infinity],
                    default: 'Other',
                    output: {
                        count: { $sum: 1 },
                        totalCommission: { $sum: '$commission.amount' }
                    }
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                referralsOverTime,
                conversionFunnel: conversionFunnel[0] || {
                    totalSignups: 0,
                    purchasedMembership: 0,
                    commissionCredited: 0,
                    expired: 0,
                    reversed: 0
                },
                conversionRate: conversionFunnel[0] 
                    ? Math.round((conversionFunnel[0].purchasedMembership / conversionFunnel[0].totalSignups) * 100 * 100) / 100 
                    : 0,
                topReferrers: topReferrers.map(r => ({
                    user: r._id,
                    totalReferrals: r.totalReferrals,
                    totalEarnings: r.totalEarnings,
                    avgCommission: Math.round(r.avgCommission * 100) / 100
                })),
                commissionDistribution
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral analytics',
            error: error.message
        });
    }
};

// @desc    Admin: Get referral disputes
// @route   GET /api/referrals/admin/disputes
// @access  Private (Admin)
exports.getReferralDisputes = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        // Find referrals that might have issues
        const disputes = await Referral.find({
            $or: [
                { 'fraudCheck.passed': false },
                { 'reversal.isReversed': true },
                { status: 'reversed' }
            ]
        })
            .populate('referrer', 'name email phone')
            .populate('referred', 'name email phone')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Referral.countDocuments({
            $or: [
                { 'fraudCheck.passed': false },
                { 'reversal.isReversed': true },
                { status: 'reversed' }
            ]
        });

        res.status(200).json({
            success: true,
            count: disputes.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: disputes
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching disputes',
            error: error.message
        });
    }
};

// @desc    Get referral leaderboard (Top referrers)
// @route   GET /api/referrals/leaderboard
// @access  Public
exports.getReferralLeaderboard = async (req, res) => {
    try {
        const { period = 'all', limit = 10 } = req.query;

        let dateFilter = {};
        const now = new Date();

        switch (period) {
            case 'today':
                dateFilter = { createdAt: { $gte: new Date(now.setHours(0, 0, 0, 0)) } };
                break;
            case 'week':
                const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
                weekStart.setHours(0, 0, 0, 0);
                dateFilter = { createdAt: { $gte: weekStart } };
                break;
            case 'month':
                dateFilter = { 
                    createdAt: { 
                        $gte: new Date(now.getFullYear(), now.getMonth(), 1) 
                    } 
                };
                break;
            default:
                dateFilter = {};
        }

        const leaderboard = await Referral.aggregate([
            { $match: { status: 'credited', ...dateFilter } },
            {
                $group: {
                    _id: '$referrer',
                    totalReferrals: { $sum: 1 },
                    totalEarnings: { $sum: '$commission.amount' }
                }
            },
            { $sort: { totalReferrals: -1, totalEarnings: -1 } },
            { $limit: parseInt(limit) }
        ]);

        await AppUser.populate(leaderboard, { 
            path: '_id', 
            select: 'name referralCode' 
        });

        // Add rank
        const rankedLeaderboard = leaderboard.map((entry, index) => ({
            rank: index + 1,
            user: {
                name: entry._id?.name || 'Anonymous',
                referralCode: entry._id?.referralCode
            },
            totalReferrals: entry.totalReferrals,
            totalEarnings: entry.totalEarnings
        }));

        res.status(200).json({
            success: true,
            period,
            data: rankedLeaderboard
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching leaderboard',
            error: error.message
        });
    }
};

// ============ REFERRAL WALLET APIS ============

// @desc    Get referral wallet balance
// @route   GET /api/referrals/wallet/balance
// @access  Private (AppUser)
exports.getReferralWalletBalance = async (req, res) => {
    try {
        let referralWallet = await ReferralWallet.findOne({ user: req.user.id });
        
        if (!referralWallet) {
            referralWallet = await ReferralWallet.create({ user: req.user.id });
        }

        res.status(200).json({
            success: true,
            data: {
                balance: referralWallet.balance,
                lifetimeEarned: referralWallet.lifetimeEarned,
                lifetimeWithdrawn: referralWallet.lifetimeWithdrawn,
                availableForWithdrawal: referralWallet.balance
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral wallet balance',
            error: error.message
        });
    }
};

// @desc    Get referral wallet transactions
// @route   GET /api/referrals/wallet/transactions
// @access  Private (AppUser)
exports.getReferralWalletTransactions = async (req, res) => {
    try {
        const referralWallet = await ReferralWallet.findOne({ user: req.user.id });
        
        if (!referralWallet) {
            return res.status(200).json({
                success: true,
                data: []
            });
        }

        // Sort transactions by date (newest first)
        const transactions = referralWallet.transactions.sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        res.status(200).json({
            success: true,
            data: transactions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching transactions',
            error: error.message
        });
    }
};

// @desc    Request withdrawal from referral wallet
// @route   POST /api/referrals/wallet/withdraw
// @access  Private (AppUser)
exports.requestWithdrawal = async (req, res) => {
    try {
        const { amount, paymentMethod, upiId, bankDetails } = req.body;

        // Validation
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        if (!paymentMethod || !['upi', 'bank_transfer', 'paytm', 'phonepe', 'googlepay'].includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid payment method'
            });
        }

        if (paymentMethod === 'upi' && !upiId) {
            return res.status(400).json({
                success: false,
                message: 'UPI ID is required for UPI withdrawals'
            });
        }

        if (paymentMethod === 'bank_transfer' && !bankDetails) {
            return res.status(400).json({
                success: false,
                message: 'Bank details are required for bank transfer'
            });
        }

        // Get referral wallet
        let referralWallet = await ReferralWallet.findOne({ user: req.user.id });
        
        if (!referralWallet) {
            return res.status(400).json({
                success: false,
                message: 'No referral wallet found'
            });
        }

        // Check balance
        if (referralWallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        // Check minimum withdrawal (optional - you can set this)
        const minWithdrawal = 100; // Minimum ₹100
        if (amount < minWithdrawal) {
            return res.status(400).json({
                success: false,
                message: `Minimum withdrawal amount is ₹${minWithdrawal}`
            });
        }

        // Create withdrawal request
        const withdrawalRequest = {
            amount,
            paymentMethod,
            upiId: paymentMethod === 'upi' ? upiId : undefined,
            bankDetails: paymentMethod === 'bank_transfer' ? bankDetails : undefined,
            status: 'pending'
        };

        referralWallet.withdrawalRequests.push(withdrawalRequest);
        await referralWallet.save();

        // Send notification to admin (optional)
        // await notifyAdminOfWithdrawal(req.user.id, amount);

        res.status(201).json({
            success: true,
            message: 'Withdrawal request submitted successfully. It will be processed within 24-48 hours.',
            data: withdrawalRequest
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error requesting withdrawal',
            error: error.message
        });
    }
};

// @desc    Get my withdrawal requests
// @route   GET /api/referrals/wallet/withdrawals
// @access  Private (AppUser)
exports.getMyWithdrawalRequests = async (req, res) => {
    try {
        const referralWallet = await ReferralWallet.findOne({ user: req.user.id });
        
        if (!referralWallet) {
            return res.status(200).json({
                success: true,
                data: []
            });
        }

        // Sort by requested date (newest first)
        const withdrawals = referralWallet.withdrawalRequests.sort((a, b) => 
            new Date(b.requestedAt) - new Date(a.requestedAt)
        );

        res.status(200).json({
            success: true,
            data: withdrawals
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching withdrawal requests',
            error: error.message
        });
    }
};

// @desc    Approve withdrawal request (Admin)
// @route   PUT /api/referrals/wallet/withdrawal/:id/approve
// @access  Private (Admin)
exports.approveWithdrawal = async (req, res) => {
    try {
        const { transactionId, remarks } = req.body;
        const withdrawalId = req.params.id;

        // Find wallet with this withdrawal request
        const referralWallet = await ReferralWallet.findOne({
            'withdrawalRequests._id': withdrawalId
        }).populate('user', 'name email phone');

        if (!referralWallet) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        // Find the specific withdrawal
        const withdrawal = referralWallet.withdrawalRequests.id(withdrawalId);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Withdrawal already ${withdrawal.status}`
            });
        }

        // Deduct amount from wallet
        await referralWallet.deductForWithdrawal(
            withdrawal.amount,
            `Withdrawal approved - ${transactionId}`,
            withdrawalId
        );

        // Update withdrawal status
        withdrawal.status = 'completed';
        withdrawal.processedAt = new Date();
        withdrawal.processedBy = req.admin.id;
        withdrawal.transactionId = transactionId;
        withdrawal.remarks = remarks;

        await referralWallet.save();

        // Send notification to user (optional)
        // await notifyUserOfApproval(referralWallet.user._id, withdrawal.amount);

        res.status(200).json({
            success: true,
            message: 'Withdrawal approved successfully',
            data: withdrawal
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error approving withdrawal',
            error: error.message
        });
    }
};

// @desc    Reject withdrawal request (Admin)
// @route   PUT /api/referrals/wallet/withdrawal/:id/reject
// @access  Private (Admin)
exports.rejectWithdrawal = async (req, res) => {
    try {
        const { remarks } = req.body;
        const withdrawalId = req.params.id;

        // Find wallet with this withdrawal request
        const referralWallet = await ReferralWallet.findOne({
            'withdrawalRequests._id': withdrawalId
        }).populate('user', 'name email phone');

        if (!referralWallet) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        // Find the specific withdrawal
        const withdrawal = referralWallet.withdrawalRequests.id(withdrawalId);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Withdrawal already ${withdrawal.status}`
            });
        }

        // Update withdrawal status
        withdrawal.status = 'rejected';
        withdrawal.processedAt = new Date();
        withdrawal.processedBy = req.admin.id;
        withdrawal.remarks = remarks || 'Rejected by admin';

        await referralWallet.save();

        // Send notification to user (optional)
        // await notifyUserOfRejection(referralWallet.user._id, withdrawal.amount, remarks);

        res.status(200).json({
            success: true,
            message: 'Withdrawal rejected',
            data: withdrawal
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error rejecting withdrawal',
            error: error.message
        });
    }
};

// ============ ADMIN REFERRAL WALLET APIS ============

// @desc    Get all referral wallets (Admin)
// @route   GET /api/referrals/admin/wallets
// @access  Private (Admin)
exports.getAllReferralWallets = async (req, res) => {
    try {
        const { search, page = 1, limit = 20 } = req.query;

        let query = {};

        // Search by user name, email, or phone
        if (search) {
            const users = await AppUser.find({
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                    { phone: { $regex: search, $options: 'i' } }
                ]
            }).select('_id');
            
            const userIds = users.map(u => u._id);
            query.user = { $in: userIds };
        }

        const total = await ReferralWallet.countDocuments(query);
        const wallets = await ReferralWallet.find(query)
            .populate('user', '_id name email phone referralCode')
            .sort({ balance: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        res.status(200).json({
            success: true,
            count: wallets.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: wallets
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral wallets',
            error: error.message
        });
    }
};

// @desc    Get referral wallet statistics (Admin)
// @route   GET /api/referrals/admin/wallet-stats
// @access  Private (Admin)
exports.getReferralWalletStats = async (req, res) => {
    try {
        const wallets = await ReferralWallet.find();

        // Get all pending withdrawals
        const pendingWithdrawals = [];
        wallets.forEach(wallet => {
            wallet.withdrawalRequests.forEach(req => {
                if (req.status === 'pending') {
                    pendingWithdrawals.push({
                        ...req.toObject(),
                        user: wallet.user
                    });
                }
            });
        });

        const stats = {
            totalWallets: wallets.length,
            totalBalance: wallets.reduce((sum, w) => sum + w.balance, 0),
            totalLifetimeEarned: wallets.reduce((sum, w) => sum + w.lifetimeEarned, 0),
            totalLifetimeWithdrawn: wallets.reduce((sum, w) => sum + w.lifetimeWithdrawn, 0),
            avgBalancePerWallet: wallets.length > 0 ? wallets.reduce((sum, w) => sum + w.balance, 0) / wallets.length : 0,
            walletsWithBalance: wallets.filter(w => w.balance > 0).length,
            pendingWithdrawalsCount: pendingWithdrawals.length,
            pendingWithdrawalsAmount: pendingWithdrawals.reduce((sum, req) => sum + req.amount, 0)
        };

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral wallet stats',
            error: error.message
        });
    }
};

// @desc    Get all withdrawal requests (Admin)
// @route   GET /api/referrals/admin/withdrawals
// @access  Private (Admin)
exports.getAllWithdrawalRequests = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const wallets = await ReferralWallet.find()
            .populate('user', 'name email phone referralCode');

        // Extract all withdrawal requests
        let withdrawals = [];
        wallets.forEach(wallet => {
            wallet.withdrawalRequests.forEach(req => {
                withdrawals.push({
                    ...req.toObject(),
                    walletId: wallet._id,
                    user: wallet.user
                });
            });
        });

        // Filter by status if provided
        if (status) {
            withdrawals = withdrawals.filter(w => w.status === status);
        }

        // Sort by requested date (newest first)
        withdrawals.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedWithdrawals = withdrawals.slice(startIndex, endIndex);

        res.status(200).json({
            success: true,
            count: paginatedWithdrawals.length,
            total: withdrawals.length,
            page: parseInt(page),
            pages: Math.ceil(withdrawals.length / limit),
            data: paginatedWithdrawals
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching withdrawal requests',
            error: error.message
        });
    }
};

// @desc    Get referral wallet by user ID (Admin)
// @route   GET /api/referrals/admin/wallet/:userId
// @access  Private (Admin)
exports.getReferralWalletByUserId = async (req, res) => {
    try {
        const wallet = await ReferralWallet.findOne({ user: req.params.userId })
            .populate('user', 'name email phone referralCode');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Referral wallet not found'
            });
        }

        res.status(200).json({
            success: true,
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching referral wallet',
            error: error.message
        });
    }
};

// @desc    Admin: Add coins to referral wallet
// @route   POST /api/referrals/admin/add-coins
// @access  Private (Admin)
exports.adminAddReferralCoins = async (req, res) => {
    try {
        const { userId, amount, description } = req.body;

        if (!userId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide userId and amount'
            });
        }

        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be greater than 0'
            });
        }

        let wallet = await ReferralWallet.findOne({ user: userId });
        if (!wallet) {
            wallet = await ReferralWallet.create({ user: userId });
        }

        // Add coins
        wallet.balance += amount;
        wallet.lifetimeEarned += amount;
        
        wallet.transactions.push({
            type: 'credit',
            amount,
            source: 'admin_adjustment',
            description: description || 'Coins added by admin',
            referenceId: `ADMIN-ADD-${Date.now()}`,
            balanceAfter: wallet.balance
        });
        
        await wallet.save();

        res.status(200).json({
            success: true,
            message: 'Coins added to referral wallet successfully',
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding coins to referral wallet',
            error: error.message
        });
    }
};

// @desc    Admin: Deduct coins from referral wallet
// @route   POST /api/referrals/admin/deduct-coins
// @access  Private (Admin)
exports.adminDeductReferralCoins = async (req, res) => {
    try {
        const { userId, amount, description } = req.body;

        if (!userId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide userId and amount'
            });
        }

        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be greater than 0'
            });
        }

        const wallet = await ReferralWallet.findOne({ user: userId });
        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Referral wallet not found'
            });
        }

        if (wallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient balance. Available: ${wallet.balance}`
            });
        }

        // Deduct coins
        wallet.balance -= amount;
        
        wallet.transactions.push({
            type: 'debit',
            amount,
            source: 'admin_adjustment',
            description: description || 'Coins deducted by admin',
            referenceId: `ADMIN-DEDUCT-${Date.now()}`,
            balanceAfter: wallet.balance
        });
        
        await wallet.save();

        res.status(200).json({
            success: true,
            message: 'Coins deducted from referral wallet successfully',
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deducting coins from referral wallet',
            error: error.message
        });
    }
};



// const Referral = require('../models/Referral');
// const ReferralSettings = require('../models/ReferralSettings');
// const Wallet = require('../models/Wallet');
// const AppUser = require('../models/AppUser');
// const UserSubscription = require('../models/UserSubscription');
// const Notification = require('../models/Notification');

// // ============ HELPER FUNCTIONS ============

// // Get or create referral settings
// const getSettings = async () => {
//     let settings = await ReferralSettings.findOne();
//     if (!settings) {
//         settings = await ReferralSettings.create({
//             commissionPercentage: 50,
//             minSubscriptionPrice: 0,
//             isActive: true,
//             expiryDays: 30,
//             refundReversalDays: 7,
//             autoCredit: true
//         });
//     }
//     return settings;
// };

// // Send notification to user
// // Simple test function to check if controller works
// exports.testFunction = async (req, res) => {
//     try {
//         res.status(200).json({
//             success: true,
//             message: 'Test function works'
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Test function error',
//             error: error.message
//         });
//     }
// };

// const sendNotification = async (userId, title, message, type = 'referral') => {
//     try {
//         await Notification.create({
//             user: userId,
//             title,
//             message,
//             type,
//             isRead: false
//         });
//     } catch (error) {
//         console.error('Notification error:', error);
//     }
// };

// // ============ APP USER ROUTES ============

// // @desc    Get my referral code
// // @route   GET /api/referrals/my-code
// // @access  Private (AppUser)
// exports.getMyReferralCode = async (req, res) => {
//     try {
//         const user = await AppUser.findById(req.user._id).select('name email referralCode');
//         const settings = await getSettings();

//         if (!user.referralCode) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Referral code not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: {
//                 referralCode: user.referralCode,
//                 commissionPercentage: settings.commissionPercentage,
//                 shareMessage: `Join Mother Teresa Healthcare using my referral code ${user.referralCode}! When you purchase a membership, I'll earn ${settings.commissionPercentage}% commission! 🎁`,
//                 howItWorks: [
//                     'Share your referral code with friends',
//                     'They sign up and purchase a membership plan',
//                     `You earn ${settings.commissionPercentage}% of their subscription price`,
//                     'Commission is credited to your wallet automatically'
//                 ]
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referral code',
//             error: error.message
//         });
//     }
// };

// // @desc    Apply referral code (called during/after signup)
// // @route   POST /api/referrals/apply
// // @access  Private (AppUser)
// exports.applyReferralCode = async (req, res) => {
//     try {
//         const { referralCode } = req.body;
//         const userId = req.user._id;

//         if (!referralCode) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a referral code'
//             });
//         }

//         const settings = await getSettings();

//         // Check if referral system is active
//         if (!settings.isActive) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Referral system is currently inactive'
//             });
//         }

//         // Check if user already has a referral
//         const existingReferral = await Referral.findOne({ referred: userId });
//         if (existingReferral) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'You have already used a referral code'
//             });
//         }

//         // Find referrer by code
//         const referrer = await AppUser.findOne({ referralCode: referralCode.toUpperCase() });
//         if (!referrer) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Invalid referral code'
//             });
//         }

//         // Can't use own code
//         if (referrer._id.toString() === userId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'You cannot use your own referral code'
//             });
//         }

//         // Create pending referral (will be confirmed after subscription purchase)
//         const referral = await Referral.create({
//             referrer: referrer._id,
//             referred: userId,
//             referralCode: referralCode.toUpperCase(),
//             status: 'pending',
//             commission: {
//                 percentage: settings.commissionPercentage
//             },
//             expiresAt: new Date(Date.now() + settings.expiryDays * 24 * 60 * 60 * 1000)
//         });

//         res.status(200).json({
//             success: true,
//             message: `Referral code applied! Purchase a membership within ${settings.expiryDays} days and ${referrer.name} will earn ${settings.commissionPercentage}% commission.`,
//             data: {
//                 referredBy: referrer.name,
//                 commissionPercentage: settings.commissionPercentage,
//                 expiresAt: referral.expiresAt,
//                 note: 'Commission will be credited to referrer after your subscription purchase is confirmed.'
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error applying referral code',
//             error: error.message
//         });
//     }
// };

// // @desc    Get my referrals (people I referred)
// // @route   GET /api/referrals/my-referrals
// // @access  Private (AppUser)
// exports.getMyReferrals = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const { status, page = 1, limit = 20 } = req.query;

//         const query = { referrer: userId };
//         if (status) query.status = status;

//         const skip = (page - 1) * limit;

//         const referrals = await Referral.find(query)
//             .populate('referred', 'name email createdAt')
//             .populate('subscription.planId', 'name price')
//             .sort({ createdAt: -1 })
//             .skip(skip)
//             .limit(parseInt(limit));

//         const total = await Referral.countDocuments(query);

//         // Calculate total earnings
//         const earnings = await Referral.aggregate([
//             { $match: { referrer: userId, status: { $in: ['credited'] } } },
//             { $group: { _id: null, total: { $sum: '$commission.amount' } } }
//         ]);

//         const pendingEarnings = await Referral.aggregate([
//             { $match: { referrer: userId, status: 'confirmed' } },
//             { $group: { _id: null, total: { $sum: '$commission.amount' } } }
//         ]);

//         res.status(200).json({
//             success: true,
//             count: referrals.length,
//             total,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: {
//                 referrals,
//                 totalEarnings: earnings[0]?.total || 0,
//                 pendingEarnings: pendingEarnings[0]?.total || 0
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referrals',
//             error: error.message
//         });
//     }
// };

// // @desc    Get my referral statistics
// // @route   GET /api/referrals/stats
// // @access  Private (AppUser)
// exports.getReferralStats = async (req, res) => {
//     try {
//         const userId = req.user._id;

//         const [totalReferrals, pendingReferrals, confirmedReferrals, creditedReferrals] = await Promise.all([
//             Referral.countDocuments({ referrer: userId }),
//             Referral.countDocuments({ referrer: userId, status: 'pending' }),
//             Referral.countDocuments({ referrer: userId, status: 'confirmed' }),
//             Referral.countDocuments({ referrer: userId, status: 'credited' })
//         ]);

//         const totalEarnings = await Referral.aggregate([
//             { $match: { referrer: userId, status: 'credited' } },
//             { $group: { _id: null, total: { $sum: '$commission.amount' } } }
//         ]);

//         const pendingEarnings = await Referral.aggregate([
//             { $match: { referrer: userId, status: 'confirmed' } },
//             { $group: { _id: null, total: { $sum: '$commission.amount' } } }
//         ]);

//         const recentReferrals = await Referral.find({ referrer: userId })
//             .populate('referred', 'name email')
//             .sort({ createdAt: -1 })
//             .limit(5);

//         res.status(200).json({
//             success: true,
//             data: {
//                 totalReferrals,
//                 pendingReferrals,
//                 confirmedReferrals,
//                 creditedReferrals,
//                 totalEarnings: totalEarnings[0]?.total || 0,
//                 pendingEarnings: pendingEarnings[0]?.total || 0,
//                 recentReferrals
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referral stats',
//             error: error.message
//         });
//     }
// };

// // @desc    Get who referred me
// // @route   GET /api/referrals/who-referred-me
// // @access  Private (AppUser)
// exports.whoReferredMe = async (req, res) => {
//     try {
//         const referral = await Referral.findOne({ referred: req.user._id })
//             .populate('referrer', 'name email referralCode');

//         if (!referral) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'You were not referred by anyone'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: {
//                 referredBy: referral.referrer,
//                 referralCode: referral.referralCode,
//                 status: referral.status,
//                 appliedAt: referral.createdAt
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referral info',
//             error: error.message
//         });
//     }
// };

// // ============ SUBSCRIPTION INTEGRATION ============

// // @desc    Process referral after subscription purchase (called from subscriptionController)
// // @route   Internal function
// exports.processReferralOnSubscription = async (userId, subscriptionId, planId, planName, planPrice) => {
//     try {
//         const settings = await getSettings();
        
//         if (!settings.isActive) return null;

//         // Find pending referral for this user
//         const referral = await Referral.findOne({
//             referred: userId,
//             status: 'pending',
//             expiresAt: { $gt: new Date() }
//         });

//         if (!referral) return null;

//         // Check minimum subscription price
//         if (planPrice < settings.minSubscriptionPrice) {
//             return null;
//         }

//         // Calculate commission
//         const commissionAmount = referral.calculateCommission(planPrice, settings.commissionPercentage);

//         // Update referral with subscription details
//         referral.subscription = {
//             subscriptionId,
//             planId,
//             planName,
//             planPrice,
//             purchaseDate: new Date(),
//             paymentVerified: true
//         };
//         referral.status = 'confirmed';
//         referral.fraudCheck = {
//             passed: true,
//             checkedAt: new Date(),
//             notes: 'Auto-verified on subscription purchase'
//         };

//         await referral.save();

//         // Auto-credit if enabled
//         if (settings.autoCredit) {
//             await exports.creditReferralCommission(referral._id);
//         }

//         return referral;
//     } catch (error) {
//         console.error('Process referral error:', error);
//         return null;
//     }
// };

// // @desc    Credit referral commission to referrer wallet
// // @route   Internal function / Admin API
// exports.creditReferralCommission = async (referralId) => {
//     try {
//         const referral = await Referral.findById(referralId)
//             .populate('referrer', 'name email')
//             .populate('referred', 'name');

//         if (!referral || referral.status !== 'confirmed') {
//             throw new Error('Referral not found or not confirmed');
//         }

//         // Get or create referrer wallet
//         let wallet = await Wallet.findOne({ user: referral.referrer._id });
//         if (!wallet) {
//             wallet = await Wallet.create({ user: referral.referrer._id });
//         }

//         // Add commission to wallet
//         const transactionId = `REF-${referral._id}-${Date.now()}`;
//         await wallet.addCoins(
//             referral.commission.amount,
//             'referral_commission',
//             `Referral commission for ${referral.referred.name}'s subscription (${referral.subscription.planName})`,
//             transactionId
//         );

//         // Update referral status
//         referral.status = 'credited';
//         referral.commission.creditedAt = new Date();
//         referral.commission.transactionId = transactionId;
//         referral.notifications.referrerNotified = true;
//         referral.notifications.notifiedAt = new Date();

//         await referral.save();

//         // Send notification to referrer
//         await sendNotification(
//             referral.referrer._id,
//             'Referral Commission Credited! 🎉',
//             `You earned ₹${referral.commission.amount} from ${referral.referred.name}'s subscription purchase!`,
//             'referral'
//         );

//         return referral;
//     } catch (error) {
//         console.error('Credit commission error:', error);
//         throw error;
//     }
// };

// // @desc    Reverse referral commission (for refunds/chargebacks)
// // @route   Internal function / Admin API
// exports.reverseReferralCommission = async (referralId, reason = 'Subscription refunded') => {
//     try {
//         const referral = await Referral.findById(referralId)
//             .populate('referrer', 'name email')
//             .populate('referred', 'name');

//         if (!referral || referral.status !== 'credited') {
//             throw new Error('Referral not found or not credited');
//         }

//         const settings = await getSettings();

//         // Check if within reversal period
//         const daysSinceCredit = Math.floor((Date.now() - referral.commission.creditedAt) / (1000 * 60 * 60 * 24));
//         if (daysSinceCredit > settings.refundReversalDays) {
//             throw new Error(`Reversal period of ${settings.refundReversalDays} days has passed`);
//         }

//         // Get referrer wallet
//         const wallet = await Wallet.findOne({ user: referral.referrer._id });
//         if (!wallet) {
//             throw new Error('Referrer wallet not found');
//         }

//         // Deduct commission from wallet
//         const reversalTransactionId = `REF-REV-${referral._id}-${Date.now()}`;
//         await wallet.deductCoins(
//             referral.commission.amount,
//             'referral_reversal',
//             `Referral commission reversed: ${reason}`,
//             reversalTransactionId
//         );

//         // Update referral
//         referral.status = 'reversed';
//         referral.reversal = {
//             isReversed: true,
//             reversedAt: new Date(),
//             reason,
//             reversalTransactionId
//         };

//         await referral.save();

//         // Notify referrer
//         await sendNotification(
//             referral.referrer._id,
//             'Referral Commission Reversed',
//             `₹${referral.commission.amount} commission was reversed: ${reason}`,
//             'referral'
//         );

//         return referral;
//     } catch (error) {
//         console.error('Reverse commission error:', error);
//         throw error;
//     }
// };

// // ============ ADMIN ROUTES ============

// // @desc    Get all referrals
// // @route   GET /api/referrals/all
// // @access  Private (Admin)
// exports.getAllReferrals = async (req, res) => {
//     try {
//         const { status, page = 1, limit = 50 } = req.query;

//         const query = {};
//         if (status) query.status = status;

//         const skip = (page - 1) * limit;

//         const referrals = await Referral.find(query)
//             .populate('referrer', 'name email phone referralCode')
//             .populate('referred', 'name email phone')
//             .populate('subscription.planId', 'name price')
//             .sort({ createdAt: -1 })
//             .skip(skip)
//             .limit(parseInt(limit));

//         const total = await Referral.countDocuments(query);

//         res.status(200).json({
//             success: true,
//             count: referrals.length,
//             total,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: referrals
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referrals',
//             error: error.message
//         });
//     }
// };

// // @desc    Get referral by ID
// // @route   GET /api/referrals/:id
// // @access  Private (Admin)
// exports.getReferralById = async (req, res) => {
//     try {
//         const referral = await Referral.findById(req.params.id)
//             .populate('referrer', 'name email phone referralCode')
//             .populate('referred', 'name email phone')
//             .populate('subscription.planId', 'name price duration')
//             .populate('subscription.subscriptionId');

//         if (!referral) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Referral not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: referral
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referral',
//             error: error.message
//         });
//     }
// };

// // @desc    Update referral (status, manual actions)
// // @route   PUT /api/referrals/:id
// // @access  Private (Admin)
// exports.updateReferral = async (req, res) => {
//     try {
//         const { status, fraudCheckNotes } = req.body;
        
//         // Minimal validation
//         if (status && !['pending', 'confirmed', 'credited', 'reversed', 'expired'].includes(status)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Invalid status'
//             });
//         }
        
//         const referral = await Referral.findById(req.params.id);

//         if (!referral) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Referral not found'
//             });
//         }

//         // Handle status changes
//         if (status) {
//             if (status === 'credited' && referral.status === 'confirmed') {
//                 // Manual credit
//                 await exports.creditReferralCommission(referral._id);
//                 return res.status(200).json({
//                     success: true,
//                     message: 'Commission credited successfully'
//                 });
//             } else if (status === 'reversed' && referral.status === 'credited') {
//                 // Manual reversal
//                 await exports.reverseReferralCommission(referral._id, 'Admin manual reversal');
//                 return res.status(200).json({
//                     success: true,
//                     message: 'Commission reversed successfully'
//                 });
//             } else {
//                 referral.status = status;
//             }
//         }

//         if (fraudCheckNotes) {
//             if (!referral.fraudCheck) {
//                 referral.fraudCheck = {};
//             }
//             referral.fraudCheck.notes = fraudCheckNotes.trim();
//             referral.fraudCheck.checkedAt = new Date();
//         }

//         await referral.save();

//         res.status(200).json({
//             success: true,
//             message: 'Referral updated successfully',
//             data: referral
//         });
//     } catch (error) {
//         console.error('Update referral error:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error updating referral',
//             error: error.message
//         });
//     }
// };

// // @desc    Delete referral
// // @route   DELETE /api/referrals/:id
// // @access  Private (Admin)
// exports.deleteReferral = async (req, res) => {
//     try {
//         const referral = await Referral.findById(req.params.id);

//         if (!referral) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Referral not found'
//             });
//         }

//         await referral.deleteOne();

//         res.status(200).json({
//             success: true,
//             message: 'Referral deleted successfully'
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error deleting referral',
//             error: error.message
//         });
//     }
// };

// // @desc    Get referral system statistics
// // @route   GET /api/referrals/admin/stats
// // @access  Private (Admin)
// exports.getReferralSystemStats = async (req, res) => {
//     try {
//         const [totalReferrals, pendingReferrals, confirmedReferrals, creditedReferrals, reversedReferrals, expiredReferrals] = await Promise.all([
//             Referral.countDocuments(),
//             Referral.countDocuments({ status: 'pending' }),
//             Referral.countDocuments({ status: 'confirmed' }),
//             Referral.countDocuments({ status: 'credited' }),
//             Referral.countDocuments({ status: 'reversed' }),
//             Referral.countDocuments({ status: 'expired' })
//         ]);

//         const totalCommissionPaid = await Referral.aggregate([
//             { $match: { status: 'credited' } },
//             { $group: { _id: null, total: { $sum: '$commission.amount' } } }
//         ]);

//         const totalSubscriptionValue = await Referral.aggregate([
//             { $match: { status: { $in: ['confirmed', 'credited'] } } },
//             { $group: { _id: null, total: { $sum: '$subscription.planPrice' } } }
//         ]);

//         const pendingCommission = await Referral.aggregate([
//             { $match: { status: 'confirmed' } },
//             { $group: { _id: null, total: { $sum: '$commission.amount' } } }
//         ]);

//         const topReferrers = await Referral.aggregate([
//             { $match: { status: 'credited' } },
//             { 
//                 $group: { 
//                     _id: '$referrer', 
//                     totalReferrals: { $sum: 1 }, 
//                     totalEarnings: { $sum: '$commission.amount' } 
//                 } 
//             },
//             { $sort: { totalEarnings: -1 } },
//             { $limit: 10 }
//         ]);

//         await AppUser.populate(topReferrers, { path: '_id', select: 'name email referralCode' });

//         res.status(200).json({
//             success: true,
//             data: {
//                 totalReferrals,
//                 pendingReferrals,
//                 confirmedReferrals,
//                 creditedReferrals,
//                 reversedReferrals,
//                 expiredReferrals,
//                 totalCommissionPaid: totalCommissionPaid[0]?.total || 0,
//                 pendingCommission: pendingCommission[0]?.total || 0,
//                 totalSubscriptionValue: totalSubscriptionValue[0]?.total || 0,
//                 topReferrers: topReferrers.map(r => ({
//                     user: r._id,
//                     totalReferrals: r.totalReferrals,
//                     totalEarnings: r.totalEarnings
//                 }))
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referral stats',
//             error: error.message
//         });
//     }
// };

// // @desc    Get referral settings
// // @route   GET /api/referrals/settings
// // @access  Public
// exports.getReferralSettings = async (req, res) => {
//     try {
//         const settings = await getSettings();

//         res.status(200).json({
//             success: true,
//             data: {
//                 commissionPercentage: settings.commissionPercentage,
//                 minSubscriptionPrice: settings.minSubscriptionPrice,
//                 isActive: settings.isActive,
//                 expiryDays: settings.expiryDays,
//                 refundReversalDays: settings.refundReversalDays,
//                 autoCredit: settings.autoCredit,
//                 description: settings.description,
//                 message: `Refer a friend and earn ${settings.commissionPercentage}% of their subscription price!`
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching settings',
//             error: error.message
//         });
//     }
// };

// // @desc    Update referral settings
// // @route   PUT /api/referrals/settings
// // @access  Private (Admin)
// exports.updateReferralSettings = async (req, res) => {
//     try {
//         const { 
//             commissionPercentage, 
//             minSubscriptionPrice, 
//             isActive, 
//             expiryDays, 
//             refundReversalDays,
//             autoCredit,
//             description 
//         } = req.body;

//         let settings = await ReferralSettings.findOne();

//         if (!settings) {
//             settings = new ReferralSettings();
//         }

//         if (commissionPercentage !== undefined) settings.commissionPercentage = commissionPercentage;
//         if (minSubscriptionPrice !== undefined) settings.minSubscriptionPrice = minSubscriptionPrice;
//         if (isActive !== undefined) settings.isActive = isActive;
//         if (expiryDays !== undefined) settings.expiryDays = expiryDays;
//         if (refundReversalDays !== undefined) settings.refundReversalDays = refundReversalDays;
//         if (autoCredit !== undefined) settings.autoCredit = autoCredit;
//         if (description) settings.description = description;
//         settings.updatedBy = req.user._id;

//         await settings.save();

//         res.status(200).json({
//             success: true,
//             message: 'Referral settings updated successfully',
//             data: settings
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating settings',
//             error: error.message
//         });
//     }
// };

// // @desc    Expire old pending referrals (Cron job)
// // @route   Internal / Admin
// exports.expirePendingReferrals = async () => {
//     try {
//         const result = await Referral.updateMany(
//             {
//                 status: 'pending',
//                 expiresAt: { $lt: new Date() }
//             },
//             {
//                 $set: { status: 'expired' }
//             }
//         );

//         console.log(`Expired ${result.modifiedCount} referrals`);
//         return result.modifiedCount;
//     } catch (error) {
//         console.error('Expire referrals error:', error);
//         return 0;
//     }
// };

// // @desc    Manual credit commission (Admin)
// // @route   POST /api/referrals/:id/credit
// // @access  Private (Admin)
// exports.manualCreditCommission = async (req, res) => {
//     try {
//         const referral = await exports.creditReferralCommission(req.params.id);
        
//         res.status(200).json({
//             success: true,
//             message: 'Commission credited successfully',
//             data: referral
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// };

// // @desc    Manual reverse commission (Admin)
// // @route   POST /api/referrals/:id/reverse
// // @access  Private (Admin)
// exports.manualReverseCommission = async (req, res) => {
//     try {
//         const { reason } = req.body;
//         const referral = await exports.reverseReferralCommission(req.params.id, reason || 'Admin manual reversal');
        
//         res.status(200).json({
//             success: true,
//             message: 'Commission reversed successfully',
//             data: referral
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// };

// // ======================
// // ENHANCED REFERRAL APIs
// // ======================

// // @desc    Generate shareable referral link with WhatsApp support
// // @route   GET /api/referrals/share-link
// // @access  Private (AppUser)
// exports.generateShareableLink = async (req, res) => {
//     try {
//         const user = await AppUser.findById(req.user._id).select('name email referralCode');
//         const settings = await getSettings();

//         if (!user.referralCode) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Referral code not found. Please contact support.'
//             });
//         }

//         // Base URL (should be configurable)
//         const baseUrl = process.env.APP_DEEP_LINK || 'https://motherteresamobile.app';
//         const webUrl = process.env.WEB_APP_URL || 'https://motherteresamobile.com';
        
//         // Generate different share links
//         const referralLink = `${webUrl}/signup?ref=${user.referralCode}`;
//         const deepLink = `${baseUrl}/signup?ref=${user.referralCode}`;

//         // Generate share messages for different platforms
//         const shareMessages = {
//             default: `🏥 Join Mother Teresa Healthcare using my referral code: ${user.referralCode}

// ✨ Benefits:
// • Get exclusive discounts at partner hospitals
// • Access premium health videos
// • Earn wallet credits

// 📱 Download now: ${referralLink}`,
            
//             whatsapp: `🏥 *Mother Teresa Healthcare Referral*

// Hi! I'm using Mother Teresa Healthcare app for amazing health benefits.

// ✨ Use my code: *${user.referralCode}*

// 🎁 When you buy membership:
// • I earn ${settings.commissionPercentage}% commission
// • You get access to all premium features!

// 📲 Join now: ${referralLink}`,
            
//             sms: `Join Mother Teresa Healthcare! Use my code: ${user.referralCode}. Get healthcare discounts & earn rewards! ${referralLink}`,
            
//             email: {
//                 subject: `Join Mother Teresa Healthcare - Special Referral Invite`,
//                 body: `Hi!

// I wanted to share something that's been really helpful for my healthcare needs - the Mother Teresa Healthcare app.

// With this app, you can:
// • Get membership-based discounts at partner hospitals
// • Watch informative health videos from verified doctors
// • Book appointments easily
// • And much more!

// Use my referral code: ${user.referralCode}

// When you purchase a membership, I'll earn ${settings.commissionPercentage}% as a referral bonus.

// Sign up here: ${referralLink}

// Take care of your health!

// Regards,
// ${user.name}`
//             }
//         };

//         // WhatsApp share URL
//         const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessages.whatsapp)}`;

//         res.status(200).json({
//             success: true,
//             data: {
//                 referralCode: user.referralCode,
//                 referralLink,
//                 deepLink,
//                 commissionPercentage: settings.commissionPercentage,
//                 shareUrls: {
//                     whatsapp: whatsappShareUrl,
//                     facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}&quote=${encodeURIComponent(shareMessages.default)}`,
//                     twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessages.default)}`
//                 },
//                 shareMessages
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error generating share link',
//             error: error.message
//         });
//     }
// };

// // @desc    Validate referral code (Check if valid before applying)
// // @route   GET /api/referrals/validate/:code
// // @access  Public
// exports.validateReferralCode = async (req, res) => {
//     try {
//         const { code } = req.params;
//         const settings = await getSettings();

//         if (!settings.isActive) {
//             return res.status(400).json({
//                 success: false,
//                 valid: false,
//                 message: 'Referral system is currently inactive'
//             });
//         }

//         const referrer = await AppUser.findOne({ 
//             referralCode: code.toUpperCase() 
//         }).select('name referralCode');

//         if (!referrer) {
//             return res.status(404).json({
//                 success: false,
//                 valid: false,
//                 message: 'Invalid referral code'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             valid: true,
//             data: {
//                 referrerName: referrer.name,
//                 referralCode: referrer.referralCode,
//                 commissionPercentage: settings.commissionPercentage,
//                 expiryDays: settings.expiryDays,
//                 message: `Valid referral code! ${referrer.name} will earn ${settings.commissionPercentage}% when you purchase a membership.`
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             valid: false,
//             message: 'Error validating referral code',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Perform fraud check on referral
// // @route   PUT /api/referrals/:id/fraud-check
// // @access  Private (Admin)
// exports.performFraudCheck = async (req, res) => {
//     try {
//         const { passed, notes } = req.body;
//         const referral = await Referral.findById(req.params.id)
//             .populate('referrer', 'name email phone')
//             .populate('referred', 'name email phone createdAt');

//         if (!referral) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Referral not found'
//             });
//         }

//         // Check for potential fraud indicators
//         const fraudIndicators = [];

//         if (referral.referrer && referral.referred) {
//             // Check if same email domain (excluding common domains)
//             const referrerEmail = referral.referrer.email?.split('@')[1];
//             const referredEmail = referral.referred.email?.split('@')[1];
//             const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
            
//             if (referrerEmail === referredEmail && !commonDomains.includes(referrerEmail)) {
//                 fraudIndicators.push('Same email domain (corporate email)');
//             }

//             // Check if same phone number prefix
//             if (referral.referrer.phone && referral.referred.phone) {
//                 const referrerPhone = referral.referrer.phone.slice(0, 6);
//                 const referredPhone = referral.referred.phone.slice(0, 6);
//                 if (referrerPhone === referredPhone) {
//                     fraudIndicators.push('Same phone number prefix');
//                 }
//             }

//             // Check if account created too quickly after referral
//             const timeDiff = referral.referred.createdAt - referral.createdAt;
//             if (timeDiff < 60000) { // Less than 1 minute
//                 fraudIndicators.push('Account created suspiciously fast after referral');
//             }
//         }

//         // Update fraud check status
//         if (!referral.fraudCheck) {
//             referral.fraudCheck = {};
//         }
//         referral.fraudCheck.passed = passed !== undefined ? passed : fraudIndicators.length === 0;
//         referral.fraudCheck.checkedAt = new Date();
//         referral.fraudCheck.notes = notes || (fraudIndicators.length > 0 
//             ? `Potential fraud indicators: ${fraudIndicators.join(', ')}` 
//             : 'No fraud indicators detected');

//         // If fraud check failed and referral was pending confirmation
//         if (!referral.fraudCheck.passed && referral.status === 'confirmed') {
//             referral.status = 'pending'; // Revert to pending for manual review
//         }

//         await referral.save();

//         res.status(200).json({
//             success: true,
//             message: referral.fraudCheck.passed 
//                 ? 'Fraud check passed' 
//                 : 'Fraud check failed - requires manual review',
//             data: {
//                 referral,
//                 fraudIndicators,
//                 recommendation: referral.fraudCheck.passed 
//                     ? 'Safe to credit commission' 
//                     : 'Manual review recommended before crediting'
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error performing fraud check',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Bulk process pending referrals
// // @route   POST /api/referrals/admin/bulk-process
// // @access  Private (Admin)
// exports.bulkProcessReferrals = async (req, res) => {
//     try {
//         const { action, referralIds, reason } = req.body;

//         if (!action || !['credit', 'reverse', 'expire'].includes(action)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide valid action: credit, reverse, or expire'
//             });
//         }

//         if (!referralIds || !Array.isArray(referralIds) || referralIds.length === 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide an array of referral IDs'
//             });
//         }

//         const results = [];
//         let successCount = 0;
//         let failureCount = 0;

//         for (const referralId of referralIds) {
//             try {
//                 let result;
                
//                 if (action === 'credit') {
//                     result = await exports.creditReferralCommission(referralId);
//                 } else if (action === 'reverse') {
//                     result = await exports.reverseReferralCommission(referralId, reason || 'Bulk reversal');
//                 } else if (action === 'expire') {
//                     const referral = await Referral.findById(referralId);
//                     if (referral && referral.status === 'pending') {
//                         referral.status = 'expired';
//                         await referral.save();
//                         result = referral;
//                     } else {
//                         throw new Error('Cannot expire - referral not pending');
//                     }
//                 }

//                 results.push({
//                     referralId,
//                     success: true,
//                     action
//                 });
//                 successCount++;
//             } catch (err) {
//                 results.push({
//                     referralId,
//                     success: false,
//                     error: err.message
//                 });
//                 failureCount++;
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: `Bulk ${action} completed. Success: ${successCount}, Failed: ${failureCount}`,
//             data: {
//                 action,
//                 successCount,
//                 failureCount,
//                 results
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error processing bulk referrals',
//             error: error.message
//         });
//     }
// };

// // @desc    Get referral analytics (Admin)
// // @route   GET /api/referrals/admin/analytics
// // @access  Private (Admin)
// exports.getReferralAnalytics = async (req, res) => {
//     try {
//         const { startDate, endDate, groupBy = 'day' } = req.query;

//         // Date filter
//         const dateFilter = {};
//         if (startDate) dateFilter.$gte = new Date(startDate);
//         if (endDate) dateFilter.$lte = new Date(endDate);

//         const matchStage = Object.keys(dateFilter).length > 0 
//             ? { createdAt: dateFilter } 
//             : {};

//         // Group by time period
//         let dateFormat;
//         switch (groupBy) {
//             case 'hour':
//                 dateFormat = { $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' } };
//                 break;
//             case 'week':
//                 dateFormat = { $dateToString: { format: '%Y-W%V', date: '$createdAt' } };
//                 break;
//             case 'month':
//                 dateFormat = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
//                 break;
//             default: // day
//                 dateFormat = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
//         }

//         // Referrals over time
//         const referralsOverTime = await Referral.aggregate([
//             { $match: matchStage },
//             {
//                 $group: {
//                     _id: dateFormat,
//                     totalReferrals: { $sum: 1 },
//                     pendingReferrals: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
//                     confirmedReferrals: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
//                     creditedReferrals: { $sum: { $cond: [{ $eq: ['$status', 'credited'] }, 1, 0] } },
//                     totalCommission: { 
//                         $sum: { 
//                             $cond: [
//                                 { $eq: ['$status', 'credited'] }, 
//                                 '$commission.amount', 
//                                 0
//                             ] 
//                         } 
//                     },
//                     totalSubscriptionValue: {
//                         $sum: {
//                             $cond: [
//                                 { $in: ['$status', ['confirmed', 'credited']] },
//                                 '$subscription.planPrice',
//                                 0
//                             ]
//                         }
//                     }
//                 }
//             },
//             { $sort: { _id: 1 } }
//         ]);

//         // Conversion funnel
//         const conversionFunnel = await Referral.aggregate([
//             { $match: matchStage },
//             {
//                 $group: {
//                     _id: null,
//                     totalSignups: { $sum: 1 },
//                     purchasedMembership: { 
//                         $sum: { 
//                             $cond: [{ $in: ['$status', ['confirmed', 'credited']] }, 1, 0] 
//                         } 
//                     },
//                     commissionCredited: { 
//                         $sum: { $cond: [{ $eq: ['$status', 'credited'] }, 1, 0] } 
//                     },
//                     expired: { 
//                         $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] } 
//                     },
//                     reversed: { 
//                         $sum: { $cond: [{ $eq: ['$status', 'reversed'] }, 1, 0] } 
//                     }
//                 }
//             }
//         ]);

//         // Top performing referrers
//         const topReferrers = await Referral.aggregate([
//             { $match: { ...matchStage, status: 'credited' } },
//             {
//                 $group: {
//                     _id: '$referrer',
//                     totalReferrals: { $sum: 1 },
//                     totalEarnings: { $sum: '$commission.amount' },
//                     avgCommission: { $avg: '$commission.amount' }
//                 }
//             },
//             { $sort: { totalEarnings: -1 } },
//             { $limit: 10 }
//         ]);

//         await AppUser.populate(topReferrers, { path: '_id', select: 'name email referralCode' });

//         // Commission distribution
//         const commissionDistribution = await Referral.aggregate([
//             { $match: { ...matchStage, status: 'credited' } },
//             {
//                 $bucket: {
//                     groupBy: '$commission.amount',
//                     boundaries: [0, 100, 500, 1000, 5000, 10000, Infinity],
//                     default: 'Other',
//                     output: {
//                         count: { $sum: 1 },
//                         totalCommission: { $sum: '$commission.amount' }
//                     }
//                 }
//             }
//         ]);

//         res.status(200).json({
//             success: true,
//             data: {
//                 referralsOverTime,
//                 conversionFunnel: conversionFunnel[0] || {
//                     totalSignups: 0,
//                     purchasedMembership: 0,
//                     commissionCredited: 0,
//                     expired: 0,
//                     reversed: 0
//                 },
//                 conversionRate: conversionFunnel[0] 
//                     ? Math.round((conversionFunnel[0].purchasedMembership / conversionFunnel[0].totalSignups) * 100 * 100) / 100 
//                     : 0,
//                 topReferrers: topReferrers.map(r => ({
//                     user: r._id,
//                     totalReferrals: r.totalReferrals,
//                     totalEarnings: r.totalEarnings,
//                     avgCommission: Math.round(r.avgCommission * 100) / 100
//                 })),
//                 commissionDistribution
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching referral analytics',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Get referral disputes
// // @route   GET /api/referrals/admin/disputes
// // @access  Private (Admin)
// exports.getReferralDisputes = async (req, res) => {
//     try {
//         const { page = 1, limit = 20 } = req.query;

//         // Find referrals that might have issues
//         const disputes = await Referral.find({
//             $or: [
//                 { 'fraudCheck.passed': false },
//                 { 'reversal.isReversed': true },
//                 { status: 'reversed' }
//             ]
//         })
//             .populate('referrer', 'name email phone')
//             .populate('referred', 'name email phone')
//             .sort({ createdAt: -1 })
//             .skip((page - 1) * limit)
//             .limit(parseInt(limit));

//         const total = await Referral.countDocuments({
//             $or: [
//                 { 'fraudCheck.passed': false },
//                 { 'reversal.isReversed': true },
//                 { status: 'reversed' }
//             ]
//         });

//         res.status(200).json({
//             success: true,
//             count: disputes.length,
//             total,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: disputes
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching disputes',
//             error: error.message
//         });
//     }
// };

// // @desc    Get referral leaderboard (Top referrers)
// // @route   GET /api/referrals/leaderboard
// // @access  Public
// exports.getReferralLeaderboard = async (req, res) => {
//     try {
//         const { period = 'all', limit = 10 } = req.query;

//         let dateFilter = {};
//         const now = new Date();

//         switch (period) {
//             case 'today':
//                 dateFilter = { createdAt: { $gte: new Date(now.setHours(0, 0, 0, 0)) } };
//                 break;
//             case 'week':
//                 const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
//                 weekStart.setHours(0, 0, 0, 0);
//                 dateFilter = { createdAt: { $gte: weekStart } };
//                 break;
//             case 'month':
//                 dateFilter = { 
//                     createdAt: { 
//                         $gte: new Date(now.getFullYear(), now.getMonth(), 1) 
//                     } 
//                 };
//                 break;
//             default:
//                 dateFilter = {};
//         }

//         const leaderboard = await Referral.aggregate([
//             { $match: { status: 'credited', ...dateFilter } },
//             {
//                 $group: {
//                     _id: '$referrer',
//                     totalReferrals: { $sum: 1 },
//                     totalEarnings: { $sum: '$commission.amount' }
//                 }
//             },
//             { $sort: { totalReferrals: -1, totalEarnings: -1 } },
//             { $limit: parseInt(limit) }
//         ]);

//         await AppUser.populate(leaderboard, { 
//             path: '_id', 
//             select: 'name referralCode' 
//         });

//         // Add rank
//         const rankedLeaderboard = leaderboard.map((entry, index) => ({
//             rank: index + 1,
//             user: {
//                 name: entry._id?.name || 'Anonymous',
//                 referralCode: entry._id?.referralCode
//             },
//             totalReferrals: entry.totalReferrals,
//             totalEarnings: entry.totalEarnings
//         }));

//         res.status(200).json({
//             success: true,
//             period,
//             data: rankedLeaderboard
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching leaderboard',
//             error: error.message
//         });
//     }
// };

