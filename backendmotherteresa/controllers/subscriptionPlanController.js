const SubscriptionPlan = require('../models/SubscriptionPlan');
const UserSubscription = require('../models/UserSubscription');
const AppUser = require('../models/AppUser');

// @desc    Get all subscription plans
// @route   GET /api/subscription-plans
// @access  Public
exports.getAllPlans = async (req, res) => {
    try {
        // If showAll=true, return all plans (for admin panel)
        // Otherwise return only active plans (for app users)
        const { showAll } = req.query;
        const filter = showAll === 'true' ? {} : { isActive: true };
        
        const plans = await SubscriptionPlan.find(filter)
            .select('planName duration price monthlyCoins referralBonus features isActive createdAt')
            .sort({ price: 1 }); // Sort by price ascending
        
        res.status(200).json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        console.error('Error fetching subscription plans:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching subscription plans',
            error: error.message
        });
    }
};

// @desc    Get a specific subscription plan
// @route   GET /api/subscription-plans/:id
// @access  Public
exports.getPlanById = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findById(req.params.id)
            .select('planName duration price monthlyCoins referralBonus features isActive createdAt');
        
        if (!plan || !plan.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found or inactive'
            });
        }
        
        res.status(200).json({
            success: true,
            data: plan
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription plan ID'
            });
        }
        
        console.error('Error fetching subscription plan:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching subscription plan',
            error: error.message
        });
    }
};

// @desc    Create a new subscription plan
// @route   POST /api/subscription-plans
// @access  Private (Admin only)
exports.createPlan = async (req, res) => {
    try {
        console.log('Create Plan Request Body:', JSON.stringify(req.body, null, 2));
        
        const { planName, duration, price, monthlyCoins, referralBonus, features, isActive } = req.body;

        // Validate required fields
        if (!planName || planName.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Plan name is required'
            });
        }

        const parsedDuration = parseInt(duration);
        const parsedPrice = parseFloat(price);
        const parsedMonthlyCoins = parseInt(monthlyCoins);
        const parsedReferralBonus = parseInt(referralBonus);

        console.log('Parsed values:', { parsedDuration, parsedPrice, parsedMonthlyCoins, parsedReferralBonus });

        if (!parsedDuration || isNaN(parsedDuration) || parsedDuration < 1) {
            return res.status(400).json({
                success: false,
                message: 'Valid duration (in days) is required'
            });
        }

        if (isNaN(parsedPrice) || parsedPrice < 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid price is required'
            });
        }

        if (isNaN(parsedMonthlyCoins) || parsedMonthlyCoins < 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid monthly coins amount is required'
            });
        }

        if (isNaN(parsedReferralBonus) || parsedReferralBonus < 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid referral bonus is required'
            });
        }

        // Validate and clean features array
        let cleanedFeatures = [];
        if (features && Array.isArray(features)) {
            cleanedFeatures = features
                .filter(f => f && typeof f === 'object' && f.title && f.title.trim() !== '')
                .map(f => ({
                    title: f.title.trim(),
                    description: f.description ? f.description.trim() : ''
                }));
        }

        console.log('Cleaned features:', cleanedFeatures);

        // CHECK IF PLAN NAME ALREADY EXISTS (Manual check to be 100% sure)
        const existingPlan = await SubscriptionPlan.findOne({ 
            planName: { $regex: new RegExp(`^${planName.trim()}$`, 'i') } 
        });

        if (existingPlan) {
            console.log('CONFLICTING PLAN FOUND:', existingPlan);
            return res.status(400).json({
                success: false,
                message: `The plan name '${planName.trim()}' already exists (ID: ${existingPlan._id}). Please use a unique name.`,
                existingPlanId: existingPlan._id
            });
        }

        // Create new subscription plan
        const newPlan = new SubscriptionPlan({
            planName: planName.trim(),
            duration: parsedDuration,
            price: parsedPrice,
            monthlyCoins: parsedMonthlyCoins,
            referralBonus: parsedReferralBonus,
            features: cleanedFeatures,
            isActive: isActive !== undefined ? isActive : true
        });

        console.log('Attempting to save new plan:', newPlan);

        let plan;
        try {
            plan = await newPlan.save();
            console.log('Plan created successfully:', plan._id);
        } catch (saveError) {
            console.error('SAVE ERROR DETAILS:', saveError);
            throw saveError;
        }

        res.status(201).json({
            success: true,
            message: 'Subscription plan created successfully',
            data: plan
        });
    } catch (error) {
        console.error('Error creating subscription plan:', error);
        
        if (error.code === 11000) {
            let field = 'unknown';
            let value = 'unknown';
            
            if (error.keyValue) {
                field = Object.keys(error.keyValue)[0];
                value = error.keyValue[field];
            }
            
            return res.status(400).json({
                success: false,
                message: `Duplicate Entry Error: The ${field} '${value}' is already used.`,
                duplicateField: field,
                duplicateValue: value,
                debug_error: error
            });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: messages,
                debug_error: error
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error while creating subscription plan',
            error: error.message,
            stack: error.stack
        });
    }
};

// @desc    Update a subscription plan
// @route   PUT /api/subscription-plans/:id
// @access  Private (Admin only)
exports.updatePlan = async (req, res) => {
    try {
        const { planName, duration, price, monthlyCoins, referralBonus, features, isActive } = req.body;

        const updateFields = {
            planName,
            duration,
            price,
            monthlyCoins,
            referralBonus,
            features: features || [],
            isActive
        };

        // Remove undefined fields
        Object.keys(updateFields).forEach(key => {
            if (updateFields[key] === undefined) {
                delete updateFields[key];
            }
        });

        const plan = await SubscriptionPlan.findByIdAndUpdate(
            req.params.id,
            updateFields,
            { new: true, runValidators: true }
        );

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Subscription plan updated successfully',
            data: plan
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription plan ID'
            });
        }

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Plan name already exists'
            });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: messages
            });
        }

        console.error('Error updating subscription plan:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while updating subscription plan',
            error: error.message
        });
    }
};

// @desc    Delete a subscription plan
// @route   DELETE /api/subscription-plans/:id
// @access  Private (Admin only)
exports.deletePlan = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findByIdAndDelete(req.params.id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Subscription plan deleted successfully'
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription plan ID'
            });
        }

        console.error('Error deleting subscription plan:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while deleting subscription plan',
            error: error.message
        });
    }
};

// @desc    Purchase a subscription plan (App User)
// @route   POST /api/subscription-plans/:planId/purchase
// @access  Private (App User only)
exports.purchasePlan = async (req, res) => {
    try {
        const { planId } = req.params;
        const { paymentId, paymentMethod, transactionId, startDate } = req.body;
        
        // Validate required fields
        if (!paymentId || !paymentMethod) {
            return res.status(400).json({
                success: false,
                message: 'Payment ID and payment method are required'
            });
        }

        // Check if plan exists and is active
        const plan = await SubscriptionPlan.findById(planId);
        if (!plan || !plan.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found or inactive'
            });
        }

        // Check if user already has an active subscription of this plan
        const existingActiveSubscription = await UserSubscription.findOne({
            appUser: req.user._id,
            subscriptionPlan: planId,
            status: 'active',
            endDate: { $gte: new Date() },
            paymentStatus: 'completed'
        });

        if (existingActiveSubscription) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription for this plan'
            });
        }

        // Calculate dates
        const purchaseDate = new Date();
        const start = startDate ? new Date(startDate) : purchaseDate;
        const end = new Date(start.getTime() + (plan.duration * 24 * 60 * 60 * 1000));

        // Create user subscription
        const userSubscription = new UserSubscription({
            appUser: req.user._id,
            subscriptionPlan: planId,
            planSnapshot: {
                planName: plan.planName,
                duration: plan.duration,
                price: plan.price,
                monthlyCoins: plan.monthlyCoins,
                referralBonus: plan.referralBonus
            },
            purchaseDate,
            startDate: start,
            endDate: end,
            totalCoinsAllocated: plan.monthlyCoins,
            coinsUsed: 0,
            coinsRemaining: plan.monthlyCoins,
            paymentId,
            paymentMethod,
            paymentStatus: 'completed',
            transactionId,
            status: 'active'
        });

        const subscription = await userSubscription.save();

        // ========== UPDATE USER SUBSCRIPTION STATUS TO ACTIVE ==========
        try {
            await AppUser.findByIdAndUpdate(req.user._id, {
                subscriptionStatus: 'active'
            });
            console.log(`✅ Updated user ${req.user._id} subscription status to active`);
        } catch (statusError) {
            console.error('Error updating user subscription status:', statusError);
            // Don't fail the entire purchase if status update fails
        }

        // ========== AUTO-CREDIT MONTHLY COINS TO USER'S WALLET ==========
        try {
            const Wallet = require('../models/Wallet');
            
            // Find or create user's wallet
            let userWallet = await Wallet.findOne({ user: req.user._id });
            if (!userWallet) {
                userWallet = await Wallet.create({ user: req.user._id });
            }
            
            // Credit monthly coins to user's subscription wallet
            await userWallet.addCoins(
                plan.monthlyCoins,
                'subscription',
                `Subscription coins from ${plan.planName} plan`,
                subscription._id.toString()
            );
            
            console.log(`✅ Credited ${plan.monthlyCoins} coins to user ${req.user._id} for subscription ${subscription._id}`);
        } catch (walletError) {
            console.error('Error crediting coins to user wallet:', walletError);
            // Don't fail the entire purchase if wallet credit fails
        }

        // ========== AUTO-CREDIT REFERRAL BONUS TO REFERRER'S WALLET ==========
        try {
            const Referral = require('../models/Referral');
            
            // Check if this user was referred by someone (pending referral exists)
            const pendingReferral = await Referral.findOne({
                referred: req.user._id,
                status: 'pending',
                'subscription.subscriptionId': null // Not yet credited
            });

            if (pendingReferral) {
                // Update referral with subscription details
                pendingReferral.subscription = {
                    subscriptionId: subscription._id,
                    planId: plan._id,
                    planName: plan.planName,
                    planPrice: plan.price,
                    purchaseDate: purchaseDate,
                    paymentVerified: true
                };

                // Calculate referral commission (from referralBonus field set by admin in plan)
                const commissionAmount = plan.referralBonus || 0;
                
                // Calculate percentage for tracking (referralBonus / planPrice * 100)
                const commissionPercentage = plan.price > 0 ? ((commissionAmount / plan.price) * 100).toFixed(2) : 0;
                
                pendingReferral.commission = {
                    percentage: parseFloat(commissionPercentage), // Actual percentage based on referralBonus
                    amount: commissionAmount, // Amount set by admin in plan
                    creditedAt: new Date()
                };

                pendingReferral.status = 'credited';
                pendingReferral.fraudCheck = {
                    passed: true,
                    checkedAt: new Date(),
                    notes: 'Auto-verified on subscription purchase'
                };

                await pendingReferral.save();

                // Credit referral bonus to referrer's wallet
                const Wallet = require('../models/Wallet');
                let referrerWallet = await Wallet.findOne({ user: pendingReferral.referrer });
                
                if (!referrerWallet) {
                    referrerWallet = await Wallet.create({ user: pendingReferral.referrer });
                }

                // Credit referral bonus as coins (can be converted to rupees later)
                await referrerWallet.addCoins(
                    commissionAmount,
                    'referral',
                    `Referral bonus from ${req.user.name || 'User'} purchasing ${plan.planName}`,
                    subscription._id.toString()
                );

                console.log(`✅ Credited ${commissionAmount} referral bonus to referrer ${pendingReferral.referrer} for subscription ${subscription._id}`);

                // Send notification to referrer (optional)
                pendingReferral.notifications = {
                    referrerNotified: true,
                    notifiedAt: new Date()
                };
                await pendingReferral.save();
            }
        } catch (referralError) {
            console.error('Error processing referral bonus:', referralError);
            // Don't fail the entire purchase if referral credit fails
        }

        // Populate user and plan details for response
        await subscription.populate(['appUser', 'subscriptionPlan']);

        res.status(201).json({
            success: true,
            message: 'Subscription purchased successfully',
            data: subscription
        });
    } catch (error) {
        console.error('Error purchasing subscription:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while purchasing subscription',
            error: error.message
        });
    }
};

// @desc    Get user's subscriptions (App User)
// @route   GET /api/subscription-plans/my-subscriptions
// @access  Private (App User only)
exports.getUserSubscriptions = async (req, res) => {
    try {
        const { status } = req.query; // active, expired, cancelled
        const filter = { appUser: req.user._id };
        
        if (status) {
            filter.status = status;
        }

        const subscriptions = await UserSubscription.find(filter)
            .populate('subscriptionPlan', 'planName duration price monthlyCoins referralBonus')
            .sort({ purchaseDate: -1 });

        res.status(200).json({
            success: true,
            count: subscriptions.length,
            data: subscriptions
        });
    } catch (error) {
        console.error('Error fetching user subscriptions:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching subscriptions',
            error: error.message
        });
    }
};

// @desc    Get all user subscriptions (Admin)
// @route   GET /api/subscription-plans/all-subscriptions
// @access  Private (Admin only)
exports.getAllSubscriptions = async (req, res) => {
    try {
        const { userId, planId, status, paymentStatus } = req.query;
        const filter = {};

        if (userId) filter.appUser = userId;
        if (planId) filter.subscriptionPlan = planId;
        if (status) filter.status = status;
        if (paymentStatus) filter.paymentStatus = paymentStatus;

        const subscriptions = await UserSubscription.find(filter)
            .populate('appUser', 'name email phone')
            .populate('subscriptionPlan', 'planName duration price monthlyCoins referralBonus')
            .sort({ purchaseDate: -1 })
            .lean();

        console.log('Total subscriptions found:', subscriptions.length);

        // Filter out subscriptions with invalid users - only show subscriptions from valid app users
        const validSubscriptions = subscriptions.filter(sub => sub.appUser && sub.appUser._id);
        
        console.log('Valid subscriptions (with real app users):', validSubscriptions.length);
        if (validSubscriptions.length > 0) {
            console.log('First subscription sample:', JSON.stringify({
                _id: validSubscriptions[0]._id,
                appUser: validSubscriptions[0].appUser,
                subscriptionPlan: validSubscriptions[0].subscriptionPlan,
                planSnapshot: validSubscriptions[0].planSnapshot,
                status: validSubscriptions[0].status
            }, null, 2));
        }

        // Enhance data with planSnapshot fallback
        const enhancedSubscriptions = validSubscriptions.map(sub => {
            // User data (guaranteed to exist after filter)
            const userData = {
                _id: sub.appUser._id,
                name: sub.appUser.name || 'Unknown User',
                email: sub.appUser.email || 'No email',
                phone: sub.appUser.phone || 'No phone'
            };

            // If subscriptionPlan is not populated, use planSnapshot
            const planData = sub.subscriptionPlan ? {
                _id: sub.subscriptionPlan._id,
                planName: sub.subscriptionPlan.planName,
                duration: sub.subscriptionPlan.duration,
                price: sub.subscriptionPlan.price,
                monthlyCoins: sub.subscriptionPlan.monthlyCoins || 0,
                referralBonus: sub.subscriptionPlan.referralBonus || 0
            } : (sub.planSnapshot ? {
                _id: null,
                planName: sub.planSnapshot.planName || 'Deleted Plan',
                duration: sub.planSnapshot.duration || 0,
                price: sub.planSnapshot.price || 0,
                monthlyCoins: sub.planSnapshot.monthlyCoins || 0,
                referralBonus: sub.planSnapshot.referralBonus || 0
            } : {
                _id: null,
                planName: 'N/A',
                duration: 0,
                price: 0,
                monthlyCoins: 0,
                referralBonus: 0
            });

            return {
                _id: sub._id,
                appUser: userData,
                subscriptionPlan: planData,
                planSnapshot: sub.planSnapshot,
                purchaseDate: sub.purchaseDate,
                startDate: sub.startDate,
                endDate: sub.endDate,
                status: sub.status,
                paymentStatus: sub.paymentStatus,
                paymentMethod: sub.paymentMethod,
                totalCoinsAllocated: sub.totalCoinsAllocated || 0,
                coinsUsed: sub.coinsUsed || 0,
                coinsRemaining: sub.coinsRemaining || 0
            };
        });

        console.log('Enhanced subscriptions count:', enhancedSubscriptions.length);

        res.status(200).json({
            success: true,
            count: enhancedSubscriptions.length,
            data: enhancedSubscriptions
        });
    } catch (error) {
        console.error('Error fetching all subscriptions:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching subscriptions',
            error: error.message
        });
    }
};

// @desc    Get subscription statistics (Admin)
// @route   GET /api/subscription-plans/stats
// @access  Private (Admin only)
exports.getSubscriptionStats = async (req, res) => {
    try {
        // Get all subscription PLANS
        const allPlans = await SubscriptionPlan.find({});
        
        const totalSubscriptions = allPlans.length;
        const activeSubscriptions = allPlans.filter(plan => plan.isActive).length;
        const expiredSubscriptions = allPlans.filter(plan => !plan.isActive).length;
        
        // Calculate total revenue from all user subscriptions (pending payments ke jagah)
        const allUserSubscriptions = await UserSubscription.find({})
            .populate('appUser', '_id')
            .lean();
        
        // Only count subscriptions from valid app users
        const validUserSubscriptions = allUserSubscriptions.filter(sub => sub.appUser && sub.appUser._id);
        
        // Calculate total revenue from planSnapshot price
        const totalRevenue = validUserSubscriptions.reduce((sum, sub) => {
            const price = sub.planSnapshot?.price || 0;
            return sum + price;
        }, 0);

        // Get top plans by purchase count
        const topPlans = await UserSubscription.aggregate([
            {
                $group: {
                    _id: '$subscriptionPlan',
                    count: { $sum: 1 },
                    totalRevenue: { $sum: '$planSnapshot.price' }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);

        // Populate plan details
        const populatedPlans = await Promise.all(
            topPlans.map(async (item) => {
                const plan = await SubscriptionPlan.findById(item._id);
                return {
                    plan: plan ? plan.planName : 'Unknown Plan',
                    count: item.count,
                    totalRevenue: item.totalRevenue
                };
            })
        );

        console.log('Total Plans:', totalSubscriptions);
        console.log('Active Plans:', activeSubscriptions);
        console.log('Inactive Plans:', expiredSubscriptions);
        console.log('Total Revenue:', totalRevenue);

        res.status(200).json({
            success: true,
            data: {
                totalSubscriptions,
                activeSubscriptions,
                expiredSubscriptions,
                pendingPayments: totalRevenue, // Sending revenue as pendingPayments to match frontend
                topPlans: populatedPlans
            }
        });
    } catch (error) {
        console.error('Error fetching subscription stats:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching statistics',
            error: error.message
        });
    }
};