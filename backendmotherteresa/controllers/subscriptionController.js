const mongoose = require('mongoose');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const UserSubscription = require('../models/UserSubscription');
const Wallet = require('../models/Wallet');
const SubscriptionWallet = require('../models/SubscriptionWallet');
const Referral = require('../models/Referral');
const AppUser = require('../models/AppUser');
const PaymentRequest = require('../models/PaymentRequest');
const ReferralWallet = require('../models/ReferralWallet');
const Notification = require('../models/Notification');
const PaymentSettings = require('../models/PaymentSettings');
const SubscriptionPaymentProof = require('../models/SubscriptionPaymentProof');
const crypto = require('crypto');
const QRCode = require('qrcode');
// const Razorpay = require('razorpay');
const { sendReferralBonusNotification, sendEmail } = require('../utils/notificationHelper');
const { processReferralOnSubscription } = require('./referralController');

// Initialize Razorpay instance (commented out - using manual payment)
// const razorpay = new Razorpay({
//     key_id: process.env.RAZORPAY_KEY_ID,
//     key_secret: process.env.RAZORPAY_KEY_SECRET
// });

// ========== SUBSCRIPTION PLAN MANAGEMENT ==========

// @desc    Create subscription plan
// @route   POST /api/subscriptions/plans
// @access  Private (Admin)
exports.createPlan = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.create(req.body);

        res.status(201).json({
            success: true,
            message: 'Subscription plan created successfully',
            data: plan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error creating subscription plan',
            error: error.message
        });
    }
};

// @desc    Get all subscription plans
// @route   GET /api/subscriptions/plans
// @access  Public
exports.getAllPlans = async (req, res) => {
    try {
        const { isActive } = req.query;
        
        let query = {};
        if (isActive !== undefined) {
            query.isActive = isActive === 'true';
        }

        const plans = await SubscriptionPlan.find(query).sort({ price: 1 });

        res.status(200).json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription plans',
            error: error.message
        });
    }
};

// @desc    Get subscription plans for hospital dashboard with partner status
// @route   GET /api/subscriptions/plans/hospital/:hospitalId
// @access  Public
exports.getPlansForHospital = async (req, res) => {
    try {
        const { hospitalId } = req.params;
        
        if (!hospitalId) {
            return res.status(400).json({
                success: false,
                message: 'Hospital ID is required'
            });
        }

        // Get all active plans
        const allPlans = await SubscriptionPlan.find({ isActive: true }).sort({ price: 1 });

        // Separate partner and available plans
        const partnerPlans = [];
        const availablePlans = [];

        allPlans.forEach(plan => {
            const planObj = plan.toObject();
            
            // Check if hospital is a partner in this plan
            const partnerInfo = planObj.partnerHospitals?.find(
                h => h.hospitalId && h.hospitalId.toString() === hospitalId.toString()
            );

            if (partnerInfo) {
                // Hospital is a partner - add partner info
                partnerPlans.push({
                    ...planObj,
                    isPartner: true,
                    myPartnerInfo: {
                        discountOffered: partnerInfo.discountOffered,
                        hospitalName: partnerInfo.hospitalName,
                        location: partnerInfo.location,
                        specialties: partnerInfo.specialties || []
                    }
                });
            } else {
                // Hospital is not a partner
                availablePlans.push({
                    ...planObj,
                    isPartner: false,
                    myPartnerInfo: null
                });
            }
        });

        res.status(200).json({
            success: true,
            hospitalId: hospitalId,
            partnerPlans: {
                count: partnerPlans.length,
                data: partnerPlans
            },
            availablePlans: {
                count: availablePlans.length,
                data: availablePlans
            },
            totalPlans: allPlans.length
        });
    } catch (error) {
        console.error('Error in getPlansForHospital:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription plans for hospital',
            error: error.message
        });
    }
};

// @desc    Get single subscription plan
// @route   GET /api/subscriptions/plans/:id
// @access  Public
exports.getPlanById = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findById(req.params.id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        res.status(200).json({
            success: true,
            data: plan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription plan',
            error: error.message
        });
    }
};

// @desc    Update subscription plan
// @route   PUT /api/subscriptions/plans/:id
// @access  Private (Admin)
exports.updatePlan = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findByIdAndUpdate(
            req.params.id,
            req.body,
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
        res.status(500).json({
            success: false,
            message: 'Error updating subscription plan',
            error: error.message
        });
    }
};

// @desc    Delete subscription plan
// @route   DELETE /api/subscriptions/plans/:id
// @access  Private (Admin)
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
        res.status(500).json({
            success: false,
            message: 'Error deleting subscription plan',
            error: error.message
        });
    }
};

// ========== USER SUBSCRIPTION MANAGEMENT ==========

// @desc    Buy/Subscribe to a plan
// @route   POST /api/subscriptions/subscribe
// @access  Private
exports.subscribeToPlan = async (req, res) => {
    try {
        const { planId, paymentMethod, transactionId } = req.body;
        const userId = req.user._id;

        // Check if plan exists
        const plan = await SubscriptionPlan.findById(planId);
        if (!plan || !plan.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found or inactive'
            });
        }

        // Check if user already has an active subscription for the SAME plan
        const existingSubscription = await UserSubscription.findOne({
            appUser: userId,
            subscriptionPlan: planId,
            status: 'active',
            endDate: { $gt: new Date() }
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription for this plan'
            });
        }

        // Calculate end date
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.duration);

        // Calculate next coin credit date (30 days from start)
        const nextCoinCreditDate = new Date(startDate);
        nextCoinCreditDate.setDate(nextCoinCreditDate.getDate() + 30);

        // Generate unique membership ID (MT-USERID-PLANID-TIMESTAMP)
        const membershipId = `MT-${userId.toString().slice(-6).toUpperCase()}-${planId.toString().slice(-4).toUpperCase()}-${Date.now().toString().slice(-8)}`;

        // Generate QR code with membership details
        const qrData = JSON.stringify({
            membershipId,
            userId,
            planId,
            planName: plan.name,
            startDate,
            endDate,
            benefits: plan.benefits,
            discounts: plan.discounts
        });
        const qrCode = await QRCode.toDataURL(qrData);

        // Create subscription
        const subscription = await UserSubscription.create({
            user: userId,
            plan: planId,
            membershipId,
            qrCode,
            status: 'active',
            startDate,
            endDate,
            nextCoinCreditDate,
            paymentDetails: {
                transactionId,
                paymentMethod,
                amount: plan.price,
                paymentDate: new Date(),
                paymentStatus: 'success'
            },
            coinsReceived: plan.monthlyCoins
        });

        // Create or update subscription wallet
        let subscriptionWallet = await SubscriptionWallet.findOne({ user: userId });
        if (!subscriptionWallet) {
            subscriptionWallet = await SubscriptionWallet.create({ user: userId });
        }

        // Add initial subscription benefits
        await subscriptionWallet.addBenefit(
            plan.monthlyCoins,
            'subscription_benefit',
            `Monthly benefits from ${plan.name} subscription`,
            subscription._id.toString()
        );

        // Process referral commission (admin-set referralBonus from plan)
        try {
            await processReferralOnSubscription(
                userId,
                subscription._id,
                plan._id,
                plan.name,
                plan.price,
                plan.referralBonus
            );
        } catch (referralError) {
            console.error('Referral processing error:', referralError);
            // Don't fail subscription if referral processing fails
        }

        const populatedSubscription = await UserSubscription.findById(subscription._id)
            .populate('plan')
            .populate('user', 'name email phone');

        res.status(201).json({
            success: true,
            message: 'Subscription activated successfully',
            data: {
                subscription: populatedSubscription,
                subscriptionWallet: {
                    balance: subscriptionWallet.balance,
                    benefitsAdded: plan.monthlyCoins
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error subscribing to plan',
            error: error.message
        });
    }
};

// @desc    Get user's current subscription
// @route   GET /api/subscriptions/my-subscription
// @access  Private
exports.getMySubscription = async (req, res) => {
    try {
        const subscription = await UserSubscription.findOne({
            appUser: req.user._id,
            status: 'active'
        })
        .populate('subscriptionPlan')
        .sort({ createdAt: -1 });

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found'
            });
        }

        res.status(200).json({
            success: true,
            data: subscription
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription',
            error: error.message
        });
    }
};

// @desc    Get all user subscriptions (history)
// @route   GET /api/subscriptions/my-history
// @access  Private
exports.getMySubscriptionHistory = async (req, res) => {
    try {
        const subscriptions = await UserSubscription.find({ appUser: req.user._id })
            .populate('subscriptionPlan')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: subscriptions.length,
            data: subscriptions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription history',
            error: error.message
        });
    }
};

// @desc    Cancel subscription
// @route   PUT /api/subscriptions/cancel/:id
// @access  Private
exports.cancelSubscription = async (req, res) => {
    try {
        const subscription = await UserSubscription.findOne({
            _id: req.params.id,
            appUser: req.user._id
        }).populate('subscriptionPlan');

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'Subscription not found'
            });
        }

        // Check if subscription was recently purchased (within refund period, e.g., 7 days)
        const REFUND_PERIOD_DAYS = 7;
        const daysSincePurchase = Math.floor((Date.now() - subscription.createdAt) / (1000 * 60 * 60 * 24));
        
        // If within refund period, reverse referral credit
        if (daysSincePurchase <= REFUND_PERIOD_DAYS) {
            const referral = await Referral.findOne({
                referred: req.user._id,
                status: 'credited',
                condition: 'subscription'
            }).populate('referrer');

            if (referral) {
                // This is OLD referral system - NEW system uses ReferralWallet
                // Skip old system reversal as NEW system handles it separately
                // NEW system: Admin manually reverses via reverseReferralCommission if needed
            }
        }

        subscription.status = 'cancelled';
        subscription.autoRenew = false;
        await subscription.save();

        res.status(200).json({
            success: true,
            message: 'Subscription cancelled successfully',
            data: subscription
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error cancelling subscription',
            error: error.message
        });
    }
};

// @desc    Get all subscriptions (Admin)
// @route   GET /api/subscriptions/all
// @access  Private (Admin)
exports.getAllSubscriptions = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;

        let query = {};
        if (status) {
            query.status = status;
        }

        const skip = (page - 1) * limit;
        const total = await UserSubscription.countDocuments(query);
        
        const subscriptions = await UserSubscription.find(query)
            .populate('user', 'name email phone')
            .populate('plan')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: subscriptions.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: subscriptions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscriptions',
            error: error.message
        });
    }
};

// @desc    Credit monthly coins (Cron job can call this)
// @route   POST /api/subscriptions/credit-monthly-coins
// @access  Private (Admin/System)
exports.creditMonthlyCoins = async (req, res) => {
    try {
        const today = new Date();
        
        // Find all active subscriptions where next coin credit date is due
        const subscriptions = await UserSubscription.find({
            status: 'active',
            nextCoinCreditDate: { $lte: today },
            endDate: { $gt: today }
        }).populate('plan user');

        let credited = 0;
        const results = [];

        for (const subscription of subscriptions) {
            try {
                // Get or create subscription wallet
                let subscriptionWallet = await SubscriptionWallet.findOne({ user: subscription.user._id });
                if (!subscriptionWallet) {
                    subscriptionWallet = await SubscriptionWallet.create({ user: subscription.user._id });
                }

                // Add monthly benefits
                await subscriptionWallet.addBenefit(
                    subscription.plan.monthlyCoins,
                    'monthly_credit',
                    `Monthly benefits from ${subscription.plan.name}`,
                    subscription._id.toString()
                );

                // Update subscription
                subscription.lastCoinCreditDate = today;
                subscription.coinsReceived += subscription.plan.monthlyCoins;
                
                // Set next credit date (30 days later)
                const nextDate = new Date(today);
                nextDate.setDate(nextDate.getDate() + 30);
                subscription.nextCoinCreditDate = nextDate;
                
                await subscription.save();

                credited++;
                results.push({
                    user: subscription.user.name,
                    benefitsAmount: subscription.plan.monthlyCoins
                });
            } catch (err) {
                console.error(`Error crediting benefits to user ${subscription.user._id}:`, err);
            }
        }

        res.status(200).json({
            success: true,
            message: `Monthly benefits credited to ${credited} users`,
            data: results
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error crediting monthly benefits',
            error: error.message
        });
    }
};

// ========== PARTNER HOSPITAL MANAGEMENT ==========

// @desc    Add partner hospital to a plan
// @route   POST /api/subscriptions/plans/:planId/partner-hospitals
// @access  Private (Admin)
exports.addPartnerHospital = async (req, res) => {
    try {
        const { planId } = req.params;
        const { hospitalId, hospitalName, location, specialties, contactNumber, discountOffered } = req.body;

        const plan = await SubscriptionPlan.findById(planId);
        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        // Verify hospital exists
        const User = require('../models/User'); // Import the User model
        const hospital = await User.findById(hospitalId);
        if (!hospital || !['hospital', 'clinic', 'medical'].includes(hospital.role)) {
            return res.status(404).json({
                success: false,
                message: 'Hospital/Clinic not found'
            });
        }

        // Check if hospital already added
        const exists = plan.partnerHospitals.some(h => h.hospitalId.toString() === hospitalId);
        if (exists) {
            return res.status(400).json({
                success: false,
                message: 'Hospital already added to this plan'
            });
        }

        plan.partnerHospitals.push({
            hospitalId,
            hospitalName: hospitalName || hospital.name,
            location: location || hospital.address,
            specialties: specialties || [],
            contactNumber: contactNumber || hospital.phone,
            discountOffered: discountOffered || plan.benefits.discountPercentage
        });

        await plan.save();

        res.status(200).json({
            success: true,
            message: 'Partner hospital added successfully',
            data: plan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding partner hospital',
            error: error.message
        });
    }
};

// @desc    Remove partner hospital from a plan
// @route   DELETE /api/subscriptions/plans/:planId/partner-hospitals/:hospitalId
// @access  Private (Admin)
exports.removePartnerHospital = async (req, res) => {
    try {
        const { planId, hospitalId } = req.params;

        const plan = await SubscriptionPlan.findById(planId);
        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        plan.partnerHospitals = plan.partnerHospitals.filter(
            h => h.hospitalId.toString() !== hospitalId
        );

        await plan.save();

        res.status(200).json({
            success: true,
            message: 'Partner hospital removed successfully',
            data: plan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error removing partner hospital',
            error: error.message
        });
    }
};

// @desc    Get all partner hospitals for a plan
// @route   GET /api/subscriptions/plans/:id/partner-hospitals
// @access  Public
exports.getPartnerHospitals = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findById(req.params.id)
            .populate('partnerHospitals.hospitalId', 'name email phone address');

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        res.status(200).json({
            success: true,
            count: plan.partnerHospitals.length,
            data: plan.partnerHospitals
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching partner hospitals',
            error: error.message
        });
    }
};

// @desc    Get membership card details
// @route   GET /api/subscriptions/membership-card
// @access  Private
exports.getMembershipCard = async (req, res) => {
    try {
        const userId = req.user._id;

        const subscription = await UserSubscription.findOne({
            user: userId,
            status: 'active',
            endDate: { $gt: new Date() }
        }).populate('plan').populate('user', 'name email phone');

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'No active membership found'
            });
        }

        const daysRemaining = Math.ceil((subscription.endDate - new Date()) / (1000 * 60 * 60 * 24));

        res.status(200).json({
            success: true,
            data: {
                membershipId: subscription.membershipId,
                qrCode: subscription.qrCode,
                user: subscription.user,
                planName: subscription.plan.name,
                planDescription: subscription.plan.description,
                startDate: subscription.startDate,
                endDate: subscription.endDate,
                daysRemaining,
                benefits: subscription.plan.benefits,
                discounts: subscription.plan.discounts,
                partnerHospitals: subscription.plan.partnerHospitals,
                status: subscription.status,
                coinsReceived: subscription.coinsReceived
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching membership card',
            error: error.message
        });
    }
};

// @desc    Configure membership discount settings (Admin)
// @route   PUT /api/subscriptions/plans/:id/discounts
// @access  Private (Admin)
exports.configurePlanDiscounts = async (req, res) => {
    try {
        const { id } = req.params;
        const { consultations, medicines, diagnostics, procedures, hospitalization } = req.body;

        const plan = await SubscriptionPlan.findById(id);
        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        // Update discounts
        if (consultations !== undefined) plan.discounts.consultations = consultations;
        if (medicines !== undefined) plan.discounts.medicines = medicines;
        if (diagnostics !== undefined) plan.discounts.diagnostics = diagnostics;
        if (procedures !== undefined) plan.discounts.procedures = procedures;
        if (hospitalization !== undefined) plan.discounts.hospitalization = hospitalization;

        await plan.save();

        res.status(200).json({
            success: true,
            message: 'Discount settings updated successfully',
            data: plan
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating discount settings',
            error: error.message
        });
    }
};

// @desc    Get membership applicability rules
// @route   GET /api/subscriptions/plans/:id/applicability
// @access  Public
exports.getMembershipApplicability = async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findById(req.params.id);
        
        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                planName: plan.name,
                applicability: {
                    inPatient: true,
                    outPatient: true,
                    diagnosticTests: plan.discounts.diagnostics > 0,
                    medicines: plan.discounts.medicines > 0,
                    procedures: plan.discounts.procedures > 0,
                    emergencyServices: plan.benefits.prioritySupport,
                    ambulanceServices: false
                },
                discounts: plan.discounts,
                benefits: plan.benefits,
                rules: [
                    'Membership must be active at the time of service',
                    'Valid at partner hospitals only',
                    'QR code/Membership ID must be shown at registration',
                    `Discount applicable for ${plan.benefits.familyMembers} family member(s)`,
                    'Cannot be combined with other offers',
                    'Subject to terms and conditions'
                ]
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching applicability rules',
            error: error.message
        });
    }
};

// @desc    Verify membership at hospital (for Hospital Partner)
// @route   POST /api/subscriptions/verify-membership
// @access  Public (Hospital can verify)
exports.verifyMembership = async (req, res) => {
    try {
        const { membershipId, qrData } = req.body;

        if (!membershipId && !qrData) {
            return res.status(400).json({
                success: false,
                message: 'Please provide membershipId or QR code data'
            });
        }

        let subscription;

        if (membershipId) {
            subscription = await UserSubscription.findOne({ membershipId })
                .populate('plan')
                .populate('user', 'name email phone');
        } else if (qrData) {
            try {
                const parsedData = JSON.parse(qrData);
                subscription = await UserSubscription.findOne({ membershipId: parsedData.membershipId })
                    .populate('plan')
                    .populate('user', 'name email phone');
            } catch (err) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid QR code data'
                });
            }
        }

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'Membership not found',
                isValid: false
            });
        }

        // Check if membership is active and not expired
        const isValid = subscription.status === 'active' && subscription.endDate > new Date();

        res.status(200).json({
            success: true,
            isValid,
            data: isValid ? {
                membershipId: subscription.membershipId,
                userName: subscription.user.name,
                userPhone: subscription.user.phone,
                planName: subscription.plan.name,
                validUntil: subscription.endDate,
                discounts: subscription.plan.discounts,
                benefits: subscription.plan.benefits
            } : {
                message: subscription.status === 'cancelled' 
                    ? 'Membership cancelled' 
                    : 'Membership expired',
                status: subscription.status,
                endDate: subscription.endDate
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error verifying membership',
            error: error.message
        });
    }
};

// @desc    Initiate payment for subscription
// @route   POST /api/subscriptions/initiate-payment
// @access  Private
exports.initiatePayment = async (req, res) => {
    try {
        const { planId } = req.body;
        const userId = req.user._id;

        if (!planId) {
            return res.status(400).json({
                success: false,
                message: 'Please provide planId'
            });
        }

        const plan = await SubscriptionPlan.findById(planId);
        if (!plan || !plan.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found or inactive'
            });
        }

        const user = await AppUser.findById(userId);

        // Razorpay removed - Use manual payment or referral wallet instead
        return res.status(400).json({
            success: false,
            message: 'Online payment is disabled. Please use QR/UPI payment or referral wallet payment.'
        });

        // Create Razorpay order
        // const options = {
        //     amount: plan.price * 100, // Amount in paise (INR)
        //     currency: 'INR',
        //     receipt: `SUB-${userId.toString().slice(-6).toUpperCase()}-${Date.now()}`,
        //     notes: {
        //         userId: userId.toString(),
        //         planId: plan._id.toString(),
        //         planName: plan.name,
        //         userName: user.name,
        //         userEmail: user.email
        //     }
        // };

        // const razorpayOrder = await razorpay.orders.create(options);

        res.status(200).json({
            success: true,
            message: 'Payment initiated successfully',
            data: {
                orderId: razorpayOrder.id,
                amount: plan.price,
                currency: 'INR',
                planId: plan._id,
                planName: plan.name,
                razorpayKey: process.env.RAZORPAY_KEY_ID,
                user: {
                    id: userId,
                    name: user.name,
                    email: user.email,
                    phone: user.phone
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error initiating payment',
            error: error.message
        });
    }
};

// @desc    Verify payment and activate subscription
// @route   POST /api/subscriptions/verify-payment
// @access  Private
exports.verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body;
        const userId = req.user._id;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !planId) {
            return res.status(400).json({
                success: false,
                message: 'Please provide razorpay_order_id, razorpay_payment_id, razorpay_signature, and planId'
            });
        }

        // Verify Razorpay signature
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({
                success: false,
                message: 'Payment verification failed - Invalid signature'
            });
        }

        // Razorpay removed - Use manual payment verification instead
        return res.status(400).json({
            success: false,
            message: 'Online payment is disabled. Please use QR/UPI payment or referral wallet payment.'
        });

        // Fetch payment details from Razorpay
        // const payment = await razorpay.payments.fetch(razorpay_payment_id);

        if (payment.status !== 'captured' && payment.status !== 'authorized') {
            return res.status(400).json({
                success: false,
                message: 'Payment not successful'
            });
        }

        // Get plan details
        const plan = await SubscriptionPlan.findById(planId);
        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found'
            });
        }

        // Check if subscription already exists for this payment
        const existingSubscription = await UserSubscription.findOne({
            'paymentDetails.transactionId': razorpay_payment_id
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message: 'Subscription already created for this payment'
            });
        }

        // Calculate dates
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.duration);

        const nextCoinCreditDate = new Date(startDate);
        nextCoinCreditDate.setMonth(nextCoinCreditDate.getMonth() + 1);

        // Generate membership ID and QR code
        const membershipId = `MTM-${userId.toString().slice(-6).toUpperCase()}-${Date.now()}`;
        const qrData = JSON.stringify({
            membershipId,
            userId: userId.toString(),
            planName: plan.name,
            startDate,
            endDate,
            benefits: plan.benefits,
            discounts: plan.discounts
        });
        const qrCode = await QRCode.toDataURL(qrData);

        // Create subscription
        const subscription = await UserSubscription.create({
            user: userId,
            plan: planId,
            membershipId,
            qrCode,
            status: 'active',
            startDate,
            endDate,
            nextCoinCreditDate,
            paymentDetails: {
                transactionId: razorpay_payment_id,
                paymentMethod: payment.method,
                amount: payment.amount / 100, // Convert paise to rupees
                paymentDate: new Date(payment.created_at * 1000),
                paymentStatus: 'success'
            },
            coinsReceived: plan.monthlyCoins
        });

        // Create or update subscription wallet
        let subscriptionWallet = await SubscriptionWallet.findOne({ user: userId });
        if (!subscriptionWallet) {
            subscriptionWallet = await SubscriptionWallet.create({ user: userId });
        }

        // Add initial subscription benefits
        await subscriptionWallet.addBenefit(
            plan.monthlyCoins,
            'subscription_benefit',
            `Monthly benefits from ${plan.name} subscription`,
            subscription._id.toString()
        );

        // Process referral commission
        try {
            await processReferralOnSubscription(
                userId,
                subscription._id,
                plan._id,
                plan.name,
                plan.price,
                plan.referralBonus
            );
        } catch (referralError) {
            console.error('Referral processing error:', referralError);
        }

        const populatedSubscription = await UserSubscription.findById(subscription._id)
            .populate('plan')
            .populate('user', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Payment verified and subscription activated successfully',
            data: {
                subscription: populatedSubscription,
                subscriptionWallet: {
                    balance: subscriptionWallet.balance,
                    benefitsAdded: plan.monthlyCoins
                },
                payment: {
                    transactionId: razorpay_payment_id,
                    orderId: razorpay_order_id,
                    amount: payment.amount / 100,
                    status: payment.status
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error verifying payment',
            error: error.message
        });
    }
};

// @desc    Get subscription statistics (Admin Dashboard)
// @route   GET /api/subscriptions/admin/stats
// @access  Private (Admin)
exports.getSubscriptionStats = async (req, res) => {
    try {
        const totalSubscriptions = await UserSubscription.countDocuments();
        const activeSubscriptions = await UserSubscription.countDocuments({ 
            status: 'active',
            endDate: { $gt: new Date() }
        });
        const expiredSubscriptions = await UserSubscription.countDocuments({ 
            status: 'active',
            endDate: { $lt: new Date() }
        });
        const cancelledSubscriptions = await UserSubscription.countDocuments({ status: 'cancelled' });

        // Revenue calculation
        const revenueData = await UserSubscription.aggregate([
            {
                $match: {
                    'paymentDetails.paymentStatus': 'success'
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$paymentDetails.amount' },
                    avgRevenue: { $avg: '$paymentDetails.amount' }
                }
            }
        ]);

        // Popular plans
        const popularPlans = await UserSubscription.aggregate([
            {
                $match: { status: 'active' }
            },
            {
                $group: {
                    _id: '$plan',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);

        await SubscriptionPlan.populate(popularPlans, { path: '_id', select: 'name price' });

        // Today's new subscriptions
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todaySubscriptions = await UserSubscription.countDocuments({
            createdAt: { $gte: todayStart }
        });

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    total: totalSubscriptions,
                    active: activeSubscriptions,
                    expired: expiredSubscriptions,
                    cancelled: cancelledSubscriptions
                },
                revenue: {
                    total: revenueData[0]?.totalRevenue || 0,
                    average: Math.round(revenueData[0]?.avgRevenue || 0)
                },
                popularPlans: popularPlans.map(p => ({
                    plan: p._id,
                    subscriptions: p.count
                })),
                today: {
                    newSubscriptions: todaySubscriptions
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription statistics',
            error: error.message
        });
    }
};

// ============ SUBSCRIPTION WALLET APIS ============

// @desc    Get subscription wallet balance
// @route   GET /api/subscriptions/wallet/balance
// @access  Private (AppUser)
exports.getSubscriptionWalletBalance = async (req, res) => {
    try {
        let subscriptionWallet = await SubscriptionWallet.findOne({ user: req.user.id });
        
        if (!subscriptionWallet) {
            subscriptionWallet = await SubscriptionWallet.create({ user: req.user.id });
        }

        res.status(200).json({
            success: true,
            data: {
                balance: subscriptionWallet.balance,
                lifetimeEarned: subscriptionWallet.lifetimeEarned,
                lifetimeSpent: subscriptionWallet.lifetimeSpent,
                lockedBalance: subscriptionWallet.lockedBalance,
                availableBalance: subscriptionWallet.balance - subscriptionWallet.lockedBalance
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription wallet balance',
            error: error.message
        });
    }
};

// @desc    Get subscription wallet transactions
// @route   GET /api/subscriptions/wallet/transactions
// @access  Private (AppUser)
exports.getSubscriptionWalletTransactions = async (req, res) => {
    try {
        const subscriptionWallet = await SubscriptionWallet.findOne({ user: req.user.id });
        
        if (!subscriptionWallet) {
            return res.status(200).json({
                success: true,
                data: []
            });
        }

        // Sort transactions by date (newest first)
        const transactions = subscriptionWallet.transactions.sort((a, b) => 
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

// @desc    Use subscription wallet for service
// @route   POST /api/subscriptions/wallet/use
// @access  Private (AppUser)
exports.useSubscriptionWallet = async (req, res) => {
    try {
        const { amount, serviceType, serviceId, description } = req.body;

        // Validation
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        if (!serviceType || !['appointment', 'consultation', 'medicine', 'lab_test', 'other'].includes(serviceType)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid service type'
            });
        }

        if (!serviceId) {
            return res.status(400).json({
                success: false,
                message: 'Service ID is required'
            });
        }

        // Get subscription wallet
        let subscriptionWallet = await SubscriptionWallet.findOne({ user: req.user.id });
        
        if (!subscriptionWallet) {
            return res.status(400).json({
                success: false,
                message: 'No subscription wallet found. Please subscribe to a plan first.'
            });
        }

        // Check balance
        const availableBalance = subscriptionWallet.balance - subscriptionWallet.lockedBalance;
        if (availableBalance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance in subscription wallet'
            });
        }

        // Deduct amount
        await subscriptionWallet.deductForService(
            amount,
            description || `${serviceType} - ${serviceId}`,
            serviceId
        );

        res.status(200).json({
            success: true,
            message: 'Payment successful from subscription wallet',
            data: {
                amountDeducted: amount,
                remainingBalance: subscriptionWallet.balance,
                serviceType,
                serviceId
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || 'Error using subscription wallet',
            error: error.message
        });
    }
};

// ============ ADMIN SUBSCRIPTION WALLET APIS ============

// @desc    Get all subscription wallets (Admin)
// @route   GET /api/subscriptions/admin/wallets
// @access  Private (Admin)
exports.getAllSubscriptionWallets = async (req, res) => {
    try {
        const { search, page = 1, limit = 20 } = req.query;

        let query = {};
        let userQuery = {};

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

        const total = await SubscriptionWallet.countDocuments(query);
        const wallets = await SubscriptionWallet.find(query)
            .populate('user', 'name email phone referralCode')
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
            message: 'Error fetching subscription wallets',
            error: error.message
        });
    }
};

// @desc    Get subscription wallet statistics (Admin)
// @route   GET /api/subscriptions/admin/wallet-stats
// @access  Private (Admin)
exports.getSubscriptionWalletStats = async (req, res) => {
    try {
        const wallets = await SubscriptionWallet.find();

        const stats = {
            totalWallets: wallets.length,
            totalBalance: wallets.reduce((sum, w) => sum + w.balance, 0),
            totalLockedBalance: wallets.reduce((sum, w) => sum + w.lockedBalance, 0),
            totalLifetimeEarned: wallets.reduce((sum, w) => sum + w.lifetimeEarned, 0),
            totalLifetimeSpent: wallets.reduce((sum, w) => sum + w.lifetimeSpent, 0),
            avgBalancePerWallet: wallets.length > 0 ? wallets.reduce((sum, w) => sum + w.balance, 0) / wallets.length : 0,
            walletsWithBalance: wallets.filter(w => w.balance > 0).length
        };

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription wallet stats',
            error: error.message
        });
    }
};

// @desc    Get subscription wallet by user ID (Admin)
// @route   GET /api/subscriptions/admin/wallet/:userId
// @access  Private (Admin)
exports.getSubscriptionWalletByUserId = async (req, res) => {
    try {
        const wallet = await SubscriptionWallet.findOne({ user: req.params.userId })
            .populate('user', 'name email phone referralCode');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Subscription wallet not found'
            });
        }

        res.status(200).json({
            success: true,
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching subscription wallet',
            error: error.message
        });
    }
};


// const SubscriptionPlan = require('../models/SubscriptionPlan');
// const UserSubscription = require('../models/UserSubscription');
// const Wallet = require('../models/Wallet');
// const Referral = require('../models/Referral');
// const AppUser = require('../models/AppUser');
// const crypto = require('crypto');
// const QRCode = require('qrcode');
// const Razorpay = require('razorpay');
// const { sendReferralBonusNotification, sendEmail } = require('../utils/notificationHelper');
// const { processReferralOnSubscription } = require('./referralController');

// // Initialize Razorpay instance
// const razorpay = new Razorpay({
//     key_id: process.env.RAZORPAY_KEY_ID,
//     key_secret: process.env.RAZORPAY_KEY_SECRET
// });

// // ========== SUBSCRIPTION PLAN MANAGEMENT ==========

// // @desc    Create subscription plan
// // @route   POST /api/subscriptions/plans
// // @access  Private (Admin)
// exports.createPlan = async (req, res) => {
//     try {
//         const plan = await SubscriptionPlan.create(req.body);

//         res.status(201).json({
//             success: true,
//             message: 'Subscription plan created successfully',
//             data: plan
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error creating subscription plan',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all subscription plans
// // @route   GET /api/subscriptions/plans
// // @access  Public
// exports.getAllPlans = async (req, res) => {
//     try {
//         const { isActive } = req.query;
        
//         let query = {};
//         if (isActive !== undefined) {
//             query.isActive = isActive === 'true';
//         }

//         const plans = await SubscriptionPlan.find(query).sort({ price: 1 });

//         res.status(200).json({
//             success: true,
//             count: plans.length,
//             data: plans
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching subscription plans',
//             error: error.message
//         });
//     }
// };

// // @desc    Get single subscription plan
// // @route   GET /api/subscriptions/plans/:id
// // @access  Public
// exports.getPlanById = async (req, res) => {
//     try {
//         const plan = await SubscriptionPlan.findById(req.params.id);

//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: plan
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching subscription plan',
//             error: error.message
//         });
//     }
// };

// // @desc    Update subscription plan
// // @route   PUT /api/subscriptions/plans/:id
// // @access  Private (Admin)
// exports.updatePlan = async (req, res) => {
//     try {
//         const plan = await SubscriptionPlan.findByIdAndUpdate(
//             req.params.id,
//             req.body,
//             { new: true, runValidators: true }
//         );

//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             message: 'Subscription plan updated successfully',
//             data: plan
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating subscription plan',
//             error: error.message
//         });
//     }
// };

// // @desc    Delete subscription plan
// // @route   DELETE /api/subscriptions/plans/:id
// // @access  Private (Admin)
// exports.deletePlan = async (req, res) => {
//     try {
//         const plan = await SubscriptionPlan.findByIdAndDelete(req.params.id);

//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             message: 'Subscription plan deleted successfully'
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error deleting subscription plan',
//             error: error.message
//         });
//     }
// };

// // ========== USER SUBSCRIPTION MANAGEMENT ==========

// // @desc    Buy/Subscribe to a plan
// // @route   POST /api/subscriptions/subscribe
// // @access  Private
// exports.subscribeToPlan = async (req, res) => {
//     try {
//         const { planId, paymentMethod, transactionId } = req.body;
//         const userId = req.user._id;

//         // Check if plan exists
//         const plan = await SubscriptionPlan.findById(planId);
//         if (!plan || !plan.isActive) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found or inactive'
//             });
//         }

//         // Check if user already has an active subscription for the SAME plan
//         const existingSubscription = await UserSubscription.findOne({
//             user: userId,
//             plan: planId,
//             status: 'active',
//             endDate: { $gt: new Date() }
//         });

//         if (existingSubscription) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'You already have an active subscription for this plan'
//             });
//         }

//         // Calculate end date
//         const startDate = new Date();
//         const endDate = new Date(startDate);
//         endDate.setDate(endDate.getDate() + plan.duration);

//         // Calculate next coin credit date (30 days from start)
//         const nextCoinCreditDate = new Date(startDate);
//         nextCoinCreditDate.setDate(nextCoinCreditDate.getDate() + 30);

//         // Generate unique membership ID (MT-USERID-PLANID-TIMESTAMP)
//         const membershipId = `MT-${userId.toString().slice(-6).toUpperCase()}-${planId.toString().slice(-4).toUpperCase()}-${Date.now().toString().slice(-8)}`;

//         // Generate QR code with membership details
//         const qrData = JSON.stringify({
//             membershipId,
//             userId,
//             planId,
//             planName: plan.name,
//             startDate,
//             endDate,
//             benefits: plan.benefits,
//             discounts: plan.discounts
//         });
//         const qrCode = await QRCode.toDataURL(qrData);

//         // Create subscription
//         const subscription = await UserSubscription.create({
//             user: userId,
//             plan: planId,
//             membershipId,
//             qrCode,
//             status: 'active',
//             startDate,
//             endDate,
//             nextCoinCreditDate,
//             paymentDetails: {
//                 transactionId,
//                 paymentMethod,
//                 amount: plan.price,
//                 paymentDate: new Date(),
//                 paymentStatus: 'success'
//             },
//             coinsReceived: plan.monthlyCoins
//         });

//         // Create or update wallet
//         let wallet = await Wallet.findOne({ user: userId });
//         if (!wallet) {
//             wallet = await Wallet.create({ user: userId });
//         }

//         // Add initial subscription coins
//         await wallet.addCoins(
//             plan.monthlyCoins,
//             'subscription',
//             `Monthly coins from ${plan.name} subscription`,
//             subscription._id.toString()
//         );

//         // Process referral commission (new system - 50% of subscription price)
//         try {
//             await processReferralOnSubscription(
//                 userId,
//                 subscription._id,
//                 plan._id,
//                 plan.name,
//                 plan.price
//             );
//         } catch (referralError) {
//             console.error('Referral processing error:', referralError);
//             // Don't fail subscription if referral processing fails
//         }

//         const populatedSubscription = await UserSubscription.findById(subscription._id)
//             .populate('plan')
//             .populate('user', 'name email phone');

//         res.status(201).json({
//             success: true,
//             message: 'Subscription activated successfully',
//             data: {
//                 subscription: populatedSubscription,
//                 wallet: {
//                     totalCoins: wallet.totalCoins,
//                     coinsAdded: plan.monthlyCoins
//                 }
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error subscribing to plan',
//             error: error.message
//         });
//     }
// };

// // @desc    Get user's current subscription
// // @route   GET /api/subscriptions/my-subscription
// // @access  Private
// exports.getMySubscription = async (req, res) => {
//     try {
//         const subscription = await UserSubscription.findOne({
//             user: req.user._id,
//             status: 'active'
//         })
//         .populate('plan')
//         .sort({ createdAt: -1 });

//         if (!subscription) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'No active subscription found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: subscription
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching subscription',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all user subscriptions (history)
// // @route   GET /api/subscriptions/my-history
// // @access  Private
// exports.getMySubscriptionHistory = async (req, res) => {
//     try {
//         const subscriptions = await UserSubscription.find({ user: req.user._id })
//             .populate('plan')
//             .sort({ createdAt: -1 });

//         res.status(200).json({
//             success: true,
//             count: subscriptions.length,
//             data: subscriptions
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching subscription history',
//             error: error.message
//         });
//     }
// };

// // @desc    Cancel subscription
// // @route   PUT /api/subscriptions/cancel/:id
// // @access  Private
// exports.cancelSubscription = async (req, res) => {
//     try {
//         const subscription = await UserSubscription.findOne({
//             _id: req.params.id,
//             user: req.user._id
//         }).populate('plan');

//         if (!subscription) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription not found'
//             });
//         }

//         // Check if subscription was recently purchased (within refund period, e.g., 7 days)
//         const REFUND_PERIOD_DAYS = 7;
//         const daysSincePurchase = Math.floor((Date.now() - subscription.createdAt) / (1000 * 60 * 60 * 24));
        
//         // If within refund period, reverse referral credit
//         if (daysSincePurchase <= REFUND_PERIOD_DAYS) {
//             const referral = await Referral.findOne({
//                 referred: req.user._id,
//                 status: 'credited',
//                 condition: 'subscription'
//             }).populate('referrer');

//             if (referral && referral.coinsEarned > 0) {
//                 // Deduct coins from referrer's wallet
//                 const referrerWallet = await Wallet.findOne({ user: referral.referrer._id });
//                 if (referrerWallet && referrerWallet.totalCoins >= referral.coinsEarned) {
//                     const reversedAmount = referral.coinsEarned;
                    
//                     await referrerWallet.deductCoins(
//                         reversedAmount,
//                         'referral_reversal',
//                         `Referral bonus reversed: Subscription cancelled`,
//                         subscription._id.toString()
//                     );

//                     // Update referral status
//                     referral.status = 'expired';
//                     referral.coinsEarned = 0;
//                     await referral.save();

//                     // Send notification about reversal
//                     const { sendReferralReversalNotification } = require('../utils/notificationHelper');
//                     await sendReferralReversalNotification(
//                         referral.referrer._id,
//                         reversedAmount,
//                         'Subscription cancelled within refund period'
//                     );
//                 }
//             }
//         }

//         subscription.status = 'cancelled';
//         subscription.autoRenew = false;
//         await subscription.save();

//         res.status(200).json({
//             success: true,
//             message: 'Subscription cancelled successfully',
//             data: subscription
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error cancelling subscription',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all subscriptions (Admin)
// // @route   GET /api/subscriptions/all
// // @access  Private (Admin)
// exports.getAllSubscriptions = async (req, res) => {
//     try {
//         const { status, page = 1, limit = 10 } = req.query;

//         let query = {};
//         if (status) {
//             query.status = status;
//         }

//         const skip = (page - 1) * limit;
//         const total = await UserSubscription.countDocuments(query);
        
//         const subscriptions = await UserSubscription.find(query)
//             .populate('user', 'name email phone')
//             .populate('plan')
//             .sort({ createdAt: -1 })
//             .skip(skip)
//             .limit(parseInt(limit));

//         res.status(200).json({
//             success: true,
//             count: subscriptions.length,
//             total,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: subscriptions
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching subscriptions',
//             error: error.message
//         });
//     }
// };

// // @desc    Credit monthly coins (Cron job can call this)
// // @route   POST /api/subscriptions/credit-monthly-coins
// // @access  Private (Admin/System)
// exports.creditMonthlyCoins = async (req, res) => {
//     try {
//         const today = new Date();
        
//         // Find all active subscriptions where next coin credit date is due
//         const subscriptions = await UserSubscription.find({
//             status: 'active',
//             nextCoinCreditDate: { $lte: today },
//             endDate: { $gt: today }
//         }).populate('plan user');

//         let credited = 0;
//         const results = [];

//         for (const subscription of subscriptions) {
//             try {
//                 // Get or create wallet
//                 let wallet = await Wallet.findOne({ user: subscription.user._id });
//                 if (!wallet) {
//                     wallet = await Wallet.create({ user: subscription.user._id });
//                 }

//                 // Add monthly coins
//                 await wallet.addCoins(
//                     subscription.plan.monthlyCoins,
//                     'subscription',
//                     `Monthly coins from ${subscription.plan.name}`,
//                     subscription._id.toString()
//                 );

//                 // Update subscription
//                 subscription.lastCoinCreditDate = today;
//                 subscription.coinsReceived += subscription.plan.monthlyCoins;
                
//                 // Set next credit date (30 days later)
//                 const nextDate = new Date(today);
//                 nextDate.setDate(nextDate.getDate() + 30);
//                 subscription.nextCoinCreditDate = nextDate;
                
//                 await subscription.save();

//                 credited++;
//                 results.push({
//                     user: subscription.user.name,
//                     coins: subscription.plan.monthlyCoins
//                 });
//             } catch (err) {
//                 console.error(`Error crediting coins to user ${subscription.user._id}:`, err);
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: `Monthly coins credited to ${credited} users`,
//             data: results
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error crediting monthly coins',
//             error: error.message
//         });
//     }
// };

// // ========== PARTNER HOSPITAL MANAGEMENT ==========

// // @desc    Add partner hospital to a plan
// // @route   POST /api/subscriptions/plans/:planId/partner-hospitals
// // @access  Private (Admin)
// exports.addPartnerHospital = async (req, res) => {
//     try {
//         const { planId } = req.params;
//         const { hospitalId, hospitalName, location, specialties, contactNumber, discountOffered } = req.body;

//         const plan = await SubscriptionPlan.findById(planId);
//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         // Verify hospital exists
//         const User = require('../models/User'); // Import the User model
//         const hospital = await User.findById(hospitalId);
//         if (!hospital || !['hospital', 'clinic', 'medical'].includes(hospital.role)) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Hospital/Clinic not found'
//             });
//         }

//         // Check if hospital already added
//         const exists = plan.partnerHospitals.some(h => h.hospitalId.toString() === hospitalId);
//         if (exists) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Hospital already added to this plan'
//             });
//         }

//         plan.partnerHospitals.push({
//             hospitalId,
//             hospitalName: hospitalName || hospital.name,
//             location: location || hospital.address,
//             specialties: specialties || [],
//             contactNumber: contactNumber || hospital.phone,
//             discountOffered: discountOffered || plan.benefits.discountPercentage
//         });

//         await plan.save();

//         res.status(200).json({
//             success: true,
//             message: 'Partner hospital added successfully',
//             data: plan
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error adding partner hospital',
//             error: error.message
//         });
//     }
// };

// // @desc    Remove partner hospital from a plan
// // @route   DELETE /api/subscriptions/plans/:planId/partner-hospitals/:hospitalId
// // @access  Private (Admin)
// exports.removePartnerHospital = async (req, res) => {
//     try {
//         const { planId, hospitalId } = req.params;

//         const plan = await SubscriptionPlan.findById(planId);
//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         plan.partnerHospitals = plan.partnerHospitals.filter(
//             h => h.hospitalId.toString() !== hospitalId
//         );

//         await plan.save();

//         res.status(200).json({
//             success: true,
//             message: 'Partner hospital removed successfully',
//             data: plan
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error removing partner hospital',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all partner hospitals for a plan
// // @route   GET /api/subscriptions/plans/:id/partner-hospitals
// // @access  Public
// exports.getPartnerHospitals = async (req, res) => {
//     try {
//         const plan = await SubscriptionPlan.findById(req.params.id)
//             .populate('partnerHospitals.hospitalId', 'name email phone address');

//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             count: plan.partnerHospitals.length,
//             data: plan.partnerHospitals
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching partner hospitals',
//             error: error.message
//         });
//     }
// };

// // @desc    Get membership card details
// // @route   GET /api/subscriptions/membership-card
// // @access  Private
// exports.getMembershipCard = async (req, res) => {
//     try {
//         const userId = req.user._id;

//         const subscription = await UserSubscription.findOne({
//             user: userId,
//             status: 'active',
//             endDate: { $gt: new Date() }
//         }).populate('plan').populate('user', 'name email phone');

//         if (!subscription) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'No active membership found'
//             });
//         }

//         const daysRemaining = Math.ceil((subscription.endDate - new Date()) / (1000 * 60 * 60 * 24));

//         res.status(200).json({
//             success: true,
//             data: {
//                 membershipId: subscription.membershipId,
//                 qrCode: subscription.qrCode,
//                 user: subscription.user,
//                 planName: subscription.plan.name,
//                 planDescription: subscription.plan.description,
//                 startDate: subscription.startDate,
//                 endDate: subscription.endDate,
//                 daysRemaining,
//                 benefits: subscription.plan.benefits,
//                 discounts: subscription.plan.discounts,
//                 partnerHospitals: subscription.plan.partnerHospitals,
//                 status: subscription.status,
//                 coinsReceived: subscription.coinsReceived
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching membership card',
//             error: error.message
//         });
//     }
// };

// // @desc    Configure membership discount settings (Admin)
// // @route   PUT /api/subscriptions/plans/:id/discounts
// // @access  Private (Admin)
// exports.configurePlanDiscounts = async (req, res) => {
//     try {
//         const { id } = req.params;
//         const { consultations, medicines, diagnostics, procedures, hospitalization } = req.body;

//         const plan = await SubscriptionPlan.findById(id);
//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         // Update discounts
//         if (consultations !== undefined) plan.discounts.consultations = consultations;
//         if (medicines !== undefined) plan.discounts.medicines = medicines;
//         if (diagnostics !== undefined) plan.discounts.diagnostics = diagnostics;
//         if (procedures !== undefined) plan.discounts.procedures = procedures;
//         if (hospitalization !== undefined) plan.discounts.hospitalization = hospitalization;

//         await plan.save();

//         res.status(200).json({
//             success: true,
//             message: 'Discount settings updated successfully',
//             data: plan
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating discount settings',
//             error: error.message
//         });
//     }
// };

// // @desc    Get membership applicability rules
// // @route   GET /api/subscriptions/plans/:id/applicability
// // @access  Public
// exports.getMembershipApplicability = async (req, res) => {
//     try {
//         const plan = await SubscriptionPlan.findById(req.params.id);
        
//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: {
//                 planName: plan.name,
//                 applicability: {
//                     inPatient: true,
//                     outPatient: true,
//                     diagnosticTests: plan.discounts.diagnostics > 0,
//                     medicines: plan.discounts.medicines > 0,
//                     procedures: plan.discounts.procedures > 0,
//                     emergencyServices: plan.benefits.prioritySupport,
//                     ambulanceServices: false
//                 },
//                 discounts: plan.discounts,
//                 benefits: plan.benefits,
//                 rules: [
//                     'Membership must be active at the time of service',
//                     'Valid at partner hospitals only',
//                     'QR code/Membership ID must be shown at registration',
//                     `Discount applicable for ${plan.benefits.familyMembers} family member(s)`,
//                     'Cannot be combined with other offers',
//                     'Subject to terms and conditions'
//                 ]
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching applicability rules',
//             error: error.message
//         });
//     }
// };

// // @desc    Verify membership at hospital (for Hospital Partner)
// // @route   POST /api/subscriptions/verify-membership
// // @access  Public (Hospital can verify)
// exports.verifyMembership = async (req, res) => {
//     try {
//         const { membershipId, qrData } = req.body;

//         if (!membershipId && !qrData) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide membershipId or QR code data'
//             });
//         }

//         let subscription;

//         if (membershipId) {
//             subscription = await UserSubscription.findOne({ membershipId })
//                 .populate('plan')
//                 .populate('user', 'name email phone');
//         } else if (qrData) {
//             try {
//                 const parsedData = JSON.parse(qrData);
//                 subscription = await UserSubscription.findOne({ membershipId: parsedData.membershipId })
//                     .populate('plan')
//                     .populate('user', 'name email phone');
//             } catch (err) {
//                 return res.status(400).json({
//                     success: false,
//                     message: 'Invalid QR code data'
//                 });
//             }
//         }

//         if (!subscription) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Membership not found',
//                 isValid: false
//             });
//         }

//         // Check if membership is active and not expired
//         const isValid = subscription.status === 'active' && subscription.endDate > new Date();

//         res.status(200).json({
//             success: true,
//             isValid,
//             data: isValid ? {
//                 membershipId: subscription.membershipId,
//                 userName: subscription.user.name,
//                 userPhone: subscription.user.phone,
//                 planName: subscription.plan.name,
//                 validUntil: subscription.endDate,
//                 discounts: subscription.plan.discounts,
//                 benefits: subscription.plan.benefits
//             } : {
//                 message: subscription.status === 'cancelled' 
//                     ? 'Membership cancelled' 
//                     : 'Membership expired',
//                 status: subscription.status,
//                 endDate: subscription.endDate
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error verifying membership',
//             error: error.message
//         });
//     }
// };

// // @desc    Initiate payment for subscription
// // @route   POST /api/subscriptions/initiate-payment
// // @access  Private
// exports.initiatePayment = async (req, res) => {
//     try {
//         const { planId } = req.body;
//         const userId = req.user._id;

//         if (!planId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide planId'
//             });
//         }

//         const plan = await SubscriptionPlan.findById(planId);
//         if (!plan || !plan.isActive) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found or inactive'
//             });
//         }

//         const user = await AppUser.findById(userId);

//         // Create Razorpay order
//         const options = {
//             amount: plan.price * 100, // Amount in paise (INR)
//             currency: 'INR',
//             receipt: `SUB-${userId.toString().slice(-6).toUpperCase()}-${Date.now()}`,
//             notes: {
//                 userId: userId.toString(),
//                 planId: plan._id.toString(),
//                 planName: plan.name,
//                 userName: user.name,
//                 userEmail: user.email
//             }
//         };

//         const razorpayOrder = await razorpay.orders.create(options);

//         res.status(200).json({
//             success: true,
//             message: 'Payment initiated successfully',
//             data: {
//                 orderId: razorpayOrder.id,
//                 amount: plan.price,
//                 currency: 'INR',
//                 planId: plan._id,
//                 planName: plan.name,
//                 razorpayKey: process.env.RAZORPAY_KEY_ID,
//                 user: {
//                     id: userId,
//                     name: user.name,
//                     email: user.email,
//                     phone: user.phone
//                 }
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error initiating payment',
//             error: error.message
//         });
//     }
// };

// // @desc    Verify payment and activate subscription
// // @route   POST /api/subscriptions/verify-payment
// // @access  Private
// exports.verifyPayment = async (req, res) => {
//     try {
//         const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body;
//         const userId = req.user._id;

//         if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !planId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide razorpay_order_id, razorpay_payment_id, razorpay_signature, and planId'
//             });
//         }

//         // Verify Razorpay signature
//         const body = razorpay_order_id + '|' + razorpay_payment_id;
//         const expectedSignature = crypto
//             .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
//             .update(body.toString())
//             .digest('hex');

//         if (expectedSignature !== razorpay_signature) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Payment verification failed - Invalid signature'
//             });
//         }

//         // Fetch payment details from Razorpay
//         const payment = await razorpay.payments.fetch(razorpay_payment_id);

//         if (payment.status !== 'captured' && payment.status !== 'authorized') {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Payment not successful'
//             });
//         }

//         // Get plan details
//         const plan = await SubscriptionPlan.findById(planId);
//         if (!plan) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Subscription plan not found'
//             });
//         }

//         // Check if subscription already exists for this payment
//         const existingSubscription = await UserSubscription.findOne({
//             'paymentDetails.transactionId': razorpay_payment_id
//         });

//         if (existingSubscription) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Subscription already created for this payment'
//             });
//         }

//         // Calculate dates
//         const startDate = new Date();
//         const endDate = new Date(startDate);
//         endDate.setDate(endDate.getDate() + plan.duration);

//         const nextCoinCreditDate = new Date(startDate);
//         nextCoinCreditDate.setMonth(nextCoinCreditDate.getMonth() + 1);

//         // Generate membership ID and QR code
//         const membershipId = `MTM-${userId.toString().slice(-6).toUpperCase()}-${Date.now()}`;
//         const qrData = JSON.stringify({
//             membershipId,
//             userId: userId.toString(),
//             planName: plan.name,
//             startDate,
//             endDate,
//             benefits: plan.benefits,
//             discounts: plan.discounts
//         });
//         const qrCode = await QRCode.toDataURL(qrData);

//         // Create subscription
//         const subscription = await UserSubscription.create({
//             user: userId,
//             plan: planId,
//             membershipId,
//             qrCode,
//             status: 'active',
//             startDate,
//             endDate,
//             nextCoinCreditDate,
//             paymentDetails: {
//                 transactionId: razorpay_payment_id,
//                 paymentMethod: payment.method,
//                 amount: payment.amount / 100, // Convert paise to rupees
//                 paymentDate: new Date(payment.created_at * 1000),
//                 paymentStatus: 'success'
//             },
//             coinsReceived: plan.monthlyCoins
//         });

//         // Create or update wallet
//         let wallet = await Wallet.findOne({ user: userId });
//         if (!wallet) {
//             wallet = await Wallet.create({ user: userId });
//         }

//         // Add initial subscription coins
//         await wallet.addCoins(
//             plan.monthlyCoins,
//             'subscription',
//             `Monthly coins from ${plan.name} subscription`,
//             subscription._id.toString()
//         );

//         // Process referral commission
//         try {
//             await processReferralOnSubscription(
//                 userId,
//                 subscription._id,
//                 plan._id,
//                 plan.name,
//                 plan.price
//             );
//         } catch (referralError) {
//             console.error('Referral processing error:', referralError);
//         }

//         const populatedSubscription = await UserSubscription.findById(subscription._id)
//             .populate('plan')
//             .populate('user', 'name email phone');

//         res.status(200).json({
//             success: true,
//             message: 'Payment verified and subscription activated successfully',
//             data: {
//                 subscription: populatedSubscription,
//                 wallet: {
//                     totalCoins: wallet.totalCoins,
//                     coinsAdded: plan.monthlyCoins
//                 },
//                 payment: {
//                     transactionId: razorpay_payment_id,
//                     orderId: razorpay_order_id,
//                     amount: payment.amount / 100,
//                     status: payment.status
//                 }
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error verifying payment',
//             error: error.message
//         });
//     }
// };

// // @desc    Get subscription statistics (Admin Dashboard)
// // @route   GET /api/subscriptions/admin/stats
// // @access  Private (Admin)
// exports.getSubscriptionStats = async (req, res) => {
//     try {
//         const totalSubscriptions = await UserSubscription.countDocuments();
//         const activeSubscriptions = await UserSubscription.countDocuments({ 
//             status: 'active',
//             endDate: { $gt: new Date() }
//         });
//         const expiredSubscriptions = await UserSubscription.countDocuments({ 
//             status: 'active',
//             endDate: { $lt: new Date() }
//         });
//         const cancelledSubscriptions = await UserSubscription.countDocuments({ status: 'cancelled' });

//         // Revenue calculation
//         const revenueData = await UserSubscription.aggregate([
//             {
//                 $match: {
//                     'paymentDetails.paymentStatus': 'success'
//                 }
//             },
//             {
//                 $group: {
//                     _id: null,
//                     totalRevenue: { $sum: '$paymentDetails.amount' },
//                     avgRevenue: { $avg: '$paymentDetails.amount' }
//                 }
//             }
//         ]);

//         // Popular plans
//         const popularPlans = await UserSubscription.aggregate([
//             {
//                 $match: { status: 'active' }
//             },
//             {
//                 $group: {
//                     _id: '$plan',
//                     count: { $sum: 1 }
//                 }
//             },
//             { $sort: { count: -1 } },
//             { $limit: 5 }
//         ]);

//         await SubscriptionPlan.populate(popularPlans, { path: '_id', select: 'name price' });

//         // Today's new subscriptions
//         const todayStart = new Date();
//         todayStart.setHours(0, 0, 0, 0);
//         const todaySubscriptions = await UserSubscription.countDocuments({
//             createdAt: { $gte: todayStart }
//         });

//         res.status(200).json({
//             success: true,
//             data: {
//                 overview: {
//                     total: totalSubscriptions,
//                     active: activeSubscriptions,
//                     expired: expiredSubscriptions,
//                     cancelled: cancelledSubscriptions
//                 },
//                 revenue: {
//                     total: revenueData[0]?.totalRevenue || 0,
//                     average: Math.round(revenueData[0]?.avgRevenue || 0)
//                 },
//                 popularPlans: popularPlans.map(p => ({
//                     plan: p._id,
//                     subscriptions: p.count
//                 })),
//                 today: {
//                     newSubscriptions: todaySubscriptions
//                 }
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching subscription statistics',
//             error: error.message
//         });
//     }
// };





// // const SubscriptionPlan = require('../models/SubscriptionPlan');
// // const UserSubscription = require('../models/UserSubscription');
// // const Wallet = require('../models/Wallet');
// // const Referral = require('../models/Referral');
// // const AppUser = require('../models/AppUser');
// // const crypto = require('crypto');
// // const QRCode = require('qrcode');
// // const { sendReferralBonusNotification, sendEmail } = require('../utils/notificationHelper');
// // const { processReferralOnSubscription } = require('./referralController');

// // // ========== SUBSCRIPTION PLAN MANAGEMENT ==========

// // // @desc    Create subscription plan
// // // @route   POST /api/subscriptions/plans
// // // @access  Private (Admin)
// // exports.createPlan = async (req, res) => {
// //     try {
// //         const plan = await SubscriptionPlan.create(req.body);

// //         res.status(201).json({
// //             success: true,
// //             message: 'Subscription plan created successfully',
// //             data: plan
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error creating subscription plan',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get all subscription plans
// // // @route   GET /api/subscriptions/plans
// // // @access  Public
// // exports.getAllPlans = async (req, res) => {
// //     try {
// //         const { isActive } = req.query;
        
// //         let query = {};
// //         if (isActive !== undefined) {
// //             query.isActive = isActive === 'true';
// //         }

// //         const plans = await SubscriptionPlan.find(query).sort({ price: 1 });

// //         res.status(200).json({
// //             success: true,
// //             count: plans.length,
// //             data: plans
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching subscription plans',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get single subscription plan
// // // @route   GET /api/subscriptions/plans/:id
// // // @access  Public
// // exports.getPlanById = async (req, res) => {
// //     try {
// //         const plan = await SubscriptionPlan.findById(req.params.id);

// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         res.status(200).json({
// //             success: true,
// //             data: plan
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching subscription plan',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Update subscription plan
// // // @route   PUT /api/subscriptions/plans/:id
// // // @access  Private (Admin)
// // exports.updatePlan = async (req, res) => {
// //     try {
// //         const plan = await SubscriptionPlan.findByIdAndUpdate(
// //             req.params.id,
// //             req.body,
// //             { new: true, runValidators: true }
// //         );

// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         res.status(200).json({
// //             success: true,
// //             message: 'Subscription plan updated successfully',
// //             data: plan
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error updating subscription plan',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Delete subscription plan
// // // @route   DELETE /api/subscriptions/plans/:id
// // // @access  Private (Admin)
// // exports.deletePlan = async (req, res) => {
// //     try {
// //         const plan = await SubscriptionPlan.findByIdAndDelete(req.params.id);

// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         res.status(200).json({
// //             success: true,
// //             message: 'Subscription plan deleted successfully'
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error deleting subscription plan',
// //             error: error.message
// //         });
// //     }
// // };

// // // ========== USER SUBSCRIPTION MANAGEMENT ==========

// // // @desc    Buy/Subscribe to a plan
// // // @route   POST /api/subscriptions/subscribe
// // // @access  Private
// // exports.subscribeToPlan = async (req, res) => {
// //     try {
// //         const { planId, paymentMethod, transactionId } = req.body;
// //         const userId = req.user._id;

// //         // Check if plan exists
// //         const plan = await SubscriptionPlan.findById(planId);
// //         if (!plan || !plan.isActive) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found or inactive'
// //             });
// //         }

// //         // Check if user already has an active subscription for the SAME plan
// //         const existingSubscription = await UserSubscription.findOne({
// //             user: userId,
// //             plan: planId,
// //             status: 'active',
// //             endDate: { $gt: new Date() }
// //         });

// //         if (existingSubscription) {
// //             return res.status(400).json({
// //                 success: false,
// //                 message: 'You already have an active subscription for this plan'
// //             });
// //         }

// //         // Calculate end date
// //         const startDate = new Date();
// //         const endDate = new Date(startDate);
// //         endDate.setDate(endDate.getDate() + plan.duration);

// //         // Calculate next coin credit date (30 days from start)
// //         const nextCoinCreditDate = new Date(startDate);
// //         nextCoinCreditDate.setDate(nextCoinCreditDate.getDate() + 30);

// //         // Generate unique membership ID (MT-USERID-PLANID-TIMESTAMP)
// //         const membershipId = `MT-${userId.toString().slice(-6).toUpperCase()}-${planId.toString().slice(-4).toUpperCase()}-${Date.now().toString().slice(-8)}`;

// //         // Generate QR code with membership details
// //         const qrData = JSON.stringify({
// //             membershipId,
// //             userId,
// //             planId,
// //             planName: plan.name,
// //             startDate,
// //             endDate,
// //             benefits: plan.benefits,
// //             discounts: plan.discounts
// //         });
// //         const qrCode = await QRCode.toDataURL(qrData);

// //         // Create subscription
// //         const subscription = await UserSubscription.create({
// //             user: userId,
// //             plan: planId,
// //             membershipId,
// //             qrCode,
// //             status: 'active',
// //             startDate,
// //             endDate,
// //             nextCoinCreditDate,
// //             paymentDetails: {
// //                 transactionId,
// //                 paymentMethod,
// //                 amount: plan.price,
// //                 paymentDate: new Date(),
// //                 paymentStatus: 'success'
// //             },
// //             coinsReceived: plan.monthlyCoins
// //         });

// //         // Create or update wallet
// //         let wallet = await Wallet.findOne({ user: userId });
// //         if (!wallet) {
// //             wallet = await Wallet.create({ user: userId });
// //         }

// //         // Add initial subscription coins
// //         await wallet.addCoins(
// //             plan.monthlyCoins,
// //             'subscription',
// //             `Monthly coins from ${plan.name} subscription`,
// //             subscription._id.toString()
// //         );

// //         // Process referral commission (new system - 50% of subscription price)
// //         try {
// //             await processReferralOnSubscription(
// //                 userId,
// //                 subscription._id,
// //                 plan._id,
// //                 plan.name,
// //                 plan.price
// //             );
// //         } catch (referralError) {
// //             console.error('Referral processing error:', referralError);
// //             // Don't fail subscription if referral processing fails
// //         }

// //         const populatedSubscription = await UserSubscription.findById(subscription._id)
// //             .populate('plan')
// //             .populate('user', 'name email phone');

// //         res.status(201).json({
// //             success: true,
// //             message: 'Subscription activated successfully',
// //             data: {
// //                 subscription: populatedSubscription,
// //                 wallet: {
// //                     totalCoins: wallet.totalCoins,
// //                     coinsAdded: plan.monthlyCoins
// //                 }
// //             }
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error subscribing to plan',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get user's current subscription
// // // @route   GET /api/subscriptions/my-subscription
// // // @access  Private
// // exports.getMySubscription = async (req, res) => {
// //     try {
// //         const subscription = await UserSubscription.findOne({
// //             user: req.user._id,
// //             status: 'active'
// //         })
// //         .populate('plan')
// //         .sort({ createdAt: -1 });

// //         if (!subscription) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'No active subscription found'
// //             });
// //         }

// //         res.status(200).json({
// //             success: true,
// //             data: subscription
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching subscription',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get all user subscriptions (history)
// // // @route   GET /api/subscriptions/my-history
// // // @access  Private
// // exports.getMySubscriptionHistory = async (req, res) => {
// //     try {
// //         const subscriptions = await UserSubscription.find({ user: req.user._id })
// //             .populate('plan')
// //             .sort({ createdAt: -1 });

// //         res.status(200).json({
// //             success: true,
// //             count: subscriptions.length,
// //             data: subscriptions
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching subscription history',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Cancel subscription
// // // @route   PUT /api/subscriptions/cancel/:id
// // // @access  Private
// // exports.cancelSubscription = async (req, res) => {
// //     try {
// //         const subscription = await UserSubscription.findOne({
// //             _id: req.params.id,
// //             user: req.user._id
// //         }).populate('plan');

// //         if (!subscription) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription not found'
// //             });
// //         }

// //         // Check if subscription was recently purchased (within refund period, e.g., 7 days)
// //         const REFUND_PERIOD_DAYS = 7;
// //         const daysSincePurchase = Math.floor((Date.now() - subscription.createdAt) / (1000 * 60 * 60 * 24));
        
// //         // If within refund period, reverse referral credit
// //         if (daysSincePurchase <= REFUND_PERIOD_DAYS) {
// //             const referral = await Referral.findOne({
// //                 referred: req.user._id,
// //                 status: 'credited',
// //                 condition: 'subscription'
// //             }).populate('referrer');

// //             if (referral && referral.coinsEarned > 0) {
// //                 // Deduct coins from referrer's wallet
// //                 const referrerWallet = await Wallet.findOne({ user: referral.referrer._id });
// //                 if (referrerWallet && referrerWallet.totalCoins >= referral.coinsEarned) {
// //                     const reversedAmount = referral.coinsEarned;
                    
// //                     await referrerWallet.deductCoins(
// //                         reversedAmount,
// //                         'referral_reversal',
// //                         `Referral bonus reversed: Subscription cancelled`,
// //                         subscription._id.toString()
// //                     );

// //                     // Update referral status
// //                     referral.status = 'expired';
// //                     referral.coinsEarned = 0;
// //                     await referral.save();

// //                     // Send notification about reversal
// //                     const { sendReferralReversalNotification } = require('../utils/notificationHelper');
// //                     await sendReferralReversalNotification(
// //                         referral.referrer._id,
// //                         reversedAmount,
// //                         'Subscription cancelled within refund period'
// //                     );
// //                 }
// //             }
// //         }

// //         subscription.status = 'cancelled';
// //         subscription.autoRenew = false;
// //         await subscription.save();

// //         res.status(200).json({
// //             success: true,
// //             message: 'Subscription cancelled successfully',
// //             data: subscription
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error cancelling subscription',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get all subscriptions (Admin)
// // // @route   GET /api/subscriptions/all
// // // @access  Private (Admin)
// // exports.getAllSubscriptions = async (req, res) => {
// //     try {
// //         const { status, page = 1, limit = 10 } = req.query;

// //         let query = {};
// //         if (status) {
// //             query.status = status;
// //         }

// //         const skip = (page - 1) * limit;
// //         const total = await UserSubscription.countDocuments(query);
        
// //         const subscriptions = await UserSubscription.find(query)
// //             .populate('user', 'name email phone')
// //             .populate('plan')
// //             .sort({ createdAt: -1 })
// //             .skip(skip)
// //             .limit(parseInt(limit));

// //         res.status(200).json({
// //             success: true,
// //             count: subscriptions.length,
// //             total,
// //             page: parseInt(page),
// //             pages: Math.ceil(total / limit),
// //             data: subscriptions
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching subscriptions',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Credit monthly coins (Cron job can call this)
// // // @route   POST /api/subscriptions/credit-monthly-coins
// // // @access  Private (Admin/System)
// // exports.creditMonthlyCoins = async (req, res) => {
// //     try {
// //         const today = new Date();
        
// //         // Find all active subscriptions where next coin credit date is due
// //         const subscriptions = await UserSubscription.find({
// //             status: 'active',
// //             nextCoinCreditDate: { $lte: today },
// //             endDate: { $gt: today }
// //         }).populate('plan user');

// //         let credited = 0;
// //         const results = [];

// //         for (const subscription of subscriptions) {
// //             try {
// //                 // Get or create wallet
// //                 let wallet = await Wallet.findOne({ user: subscription.user._id });
// //                 if (!wallet) {
// //                     wallet = await Wallet.create({ user: subscription.user._id });
// //                 }

// //                 // Add monthly coins
// //                 await wallet.addCoins(
// //                     subscription.plan.monthlyCoins,
// //                     'subscription',
// //                     `Monthly coins from ${subscription.plan.name}`,
// //                     subscription._id.toString()
// //                 );

// //                 // Update subscription
// //                 subscription.lastCoinCreditDate = today;
// //                 subscription.coinsReceived += subscription.plan.monthlyCoins;
                
// //                 // Set next credit date (30 days later)
// //                 const nextDate = new Date(today);
// //                 nextDate.setDate(nextDate.getDate() + 30);
// //                 subscription.nextCoinCreditDate = nextDate;
                
// //                 await subscription.save();

// //                 credited++;
// //                 results.push({
// //                     user: subscription.user.name,
// //                     coins: subscription.plan.monthlyCoins
// //                 });
// //             } catch (err) {
// //                 console.error(`Error crediting coins to user ${subscription.user._id}:`, err);
// //             }
// //         }

// //         res.status(200).json({
// //             success: true,
// //             message: `Monthly coins credited to ${credited} users`,
// //             data: results
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error crediting monthly coins',
// //             error: error.message
// //         });
// //     }
// // };

// // // ========== PARTNER HOSPITAL MANAGEMENT ==========

// // // @desc    Add partner hospital to a plan
// // // @route   POST /api/subscriptions/plans/:planId/partner-hospitals
// // // @access  Private (Admin)
// // exports.addPartnerHospital = async (req, res) => {
// //     try {
// //         const { planId } = req.params;
// //         const { hospitalId, hospitalName, location, specialties, contactNumber, discountOffered } = req.body;

// //         const plan = await SubscriptionPlan.findById(planId);
// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         // Verify hospital exists
// //         const User = require('../models/User'); // Import the User model
// //         const hospital = await User.findById(hospitalId);
// //         if (!hospital || !['hospital', 'clinic', 'medical'].includes(hospital.role)) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Hospital/Clinic not found'
// //             });
// //         }

// //         // Check if hospital already added
// //         const exists = plan.partnerHospitals.some(h => h.hospitalId.toString() === hospitalId);
// //         if (exists) {
// //             return res.status(400).json({
// //                 success: false,
// //                 message: 'Hospital already added to this plan'
// //             });
// //         }

// //         plan.partnerHospitals.push({
// //             hospitalId,
// //             hospitalName: hospitalName || hospital.name,
// //             location: location || hospital.address,
// //             specialties: specialties || [],
// //             contactNumber: contactNumber || hospital.phone,
// //             discountOffered: discountOffered || plan.benefits.discountPercentage
// //         });

// //         await plan.save();

// //         res.status(200).json({
// //             success: true,
// //             message: 'Partner hospital added successfully',
// //             data: plan
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error adding partner hospital',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Remove partner hospital from a plan
// // // @route   DELETE /api/subscriptions/plans/:planId/partner-hospitals/:hospitalId
// // // @access  Private (Admin)
// // exports.removePartnerHospital = async (req, res) => {
// //     try {
// //         const { planId, hospitalId } = req.params;

// //         const plan = await SubscriptionPlan.findById(planId);
// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         plan.partnerHospitals = plan.partnerHospitals.filter(
// //             h => h.hospitalId.toString() !== hospitalId
// //         );

// //         await plan.save();

// //         res.status(200).json({
// //             success: true,
// //             message: 'Partner hospital removed successfully',
// //             data: plan
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error removing partner hospital',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get all partner hospitals for a plan
// // // @route   GET /api/subscriptions/plans/:id/partner-hospitals
// // // @access  Public
// // exports.getPartnerHospitals = async (req, res) => {
// //     try {
// //         const plan = await SubscriptionPlan.findById(req.params.id)
// //             .populate('partnerHospitals.hospitalId', 'name email phone address');

// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         res.status(200).json({
// //             success: true,
// //             count: plan.partnerHospitals.length,
// //             data: plan.partnerHospitals
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching partner hospitals',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get membership card details
// // // @route   GET /api/subscriptions/membership-card
// // // @access  Private
// // exports.getMembershipCard = async (req, res) => {
// //     try {
// //         const userId = req.user._id;

// //         const subscription = await UserSubscription.findOne({
// //             user: userId,
// //             status: 'active',
// //             endDate: { $gt: new Date() }
// //         }).populate('plan').populate('user', 'name email phone');

// //         if (!subscription) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'No active membership found'
// //             });
// //         }

// //         const daysRemaining = Math.ceil((subscription.endDate - new Date()) / (1000 * 60 * 60 * 24));

// //         res.status(200).json({
// //             success: true,
// //             data: {
// //                 membershipId: subscription.membershipId,
// //                 qrCode: subscription.qrCode,
// //                 user: subscription.user,
// //                 planName: subscription.plan.name,
// //                 planDescription: subscription.plan.description,
// //                 startDate: subscription.startDate,
// //                 endDate: subscription.endDate,
// //                 daysRemaining,
// //                 benefits: subscription.plan.benefits,
// //                 discounts: subscription.plan.discounts,
// //                 partnerHospitals: subscription.plan.partnerHospitals,
// //                 status: subscription.status,
// //                 coinsReceived: subscription.coinsReceived
// //             }
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching membership card',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Configure membership discount settings (Admin)
// // // @route   PUT /api/subscriptions/plans/:id/discounts
// // // @access  Private (Admin)
// // exports.configurePlanDiscounts = async (req, res) => {
// //     try {
// //         const { id } = req.params;
// //         const { consultations, medicines, diagnostics, procedures, hospitalization } = req.body;

// //         const plan = await SubscriptionPlan.findById(id);
// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         // Update discounts
// //         if (consultations !== undefined) plan.discounts.consultations = consultations;
// //         if (medicines !== undefined) plan.discounts.medicines = medicines;
// //         if (diagnostics !== undefined) plan.discounts.diagnostics = diagnostics;
// //         if (procedures !== undefined) plan.discounts.procedures = procedures;
// //         if (hospitalization !== undefined) plan.discounts.hospitalization = hospitalization;

// //         await plan.save();

// //         res.status(200).json({
// //             success: true,
// //             message: 'Discount settings updated successfully',
// //             data: plan
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error updating discount settings',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get membership applicability rules
// // // @route   GET /api/subscriptions/plans/:id/applicability
// // // @access  Public
// // exports.getMembershipApplicability = async (req, res) => {
// //     try {
// //         const plan = await SubscriptionPlan.findById(req.params.id);
        
// //         if (!plan) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found'
// //             });
// //         }

// //         res.status(200).json({
// //             success: true,
// //             data: {
// //                 planName: plan.name,
// //                 applicability: {
// //                     inPatient: true,
// //                     outPatient: true,
// //                     diagnosticTests: plan.discounts.diagnostics > 0,
// //                     medicines: plan.discounts.medicines > 0,
// //                     procedures: plan.discounts.procedures > 0,
// //                     emergencyServices: plan.benefits.prioritySupport,
// //                     ambulanceServices: false
// //                 },
// //                 discounts: plan.discounts,
// //                 benefits: plan.benefits,
// //                 rules: [
// //                     'Membership must be active at the time of service',
// //                     'Valid at partner hospitals only',
// //                     'QR code/Membership ID must be shown at registration',
// //                     `Discount applicable for ${plan.benefits.familyMembers} family member(s)`,
// //                     'Cannot be combined with other offers',
// //                     'Subject to terms and conditions'
// //                 ]
// //             }
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching applicability rules',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Verify membership at hospital (for Hospital Partner)
// // // @route   POST /api/subscriptions/verify-membership
// // // @access  Public (Hospital can verify)
// // exports.verifyMembership = async (req, res) => {
// //     try {
// //         const { membershipId, qrData } = req.body;

// //         if (!membershipId && !qrData) {
// //             return res.status(400).json({
// //                 success: false,
// //                 message: 'Please provide membershipId or QR code data'
// //             });
// //         }

// //         let subscription;

// //         if (membershipId) {
// //             subscription = await UserSubscription.findOne({ membershipId })
// //                 .populate('plan')
// //                 .populate('user', 'name email phone');
// //         } else if (qrData) {
// //             try {
// //                 const parsedData = JSON.parse(qrData);
// //                 subscription = await UserSubscription.findOne({ membershipId: parsedData.membershipId })
// //                     .populate('plan')
// //                     .populate('user', 'name email phone');
// //             } catch (err) {
// //                 return res.status(400).json({
// //                     success: false,
// //                     message: 'Invalid QR code data'
// //                 });
// //             }
// //         }

// //         if (!subscription) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Membership not found',
// //                 isValid: false
// //             });
// //         }

// //         // Check if membership is active and not expired
// //         const isValid = subscription.status === 'active' && subscription.endDate > new Date();

// //         res.status(200).json({
// //             success: true,
// //             isValid,
// //             data: isValid ? {
// //                 membershipId: subscription.membershipId,
// //                 userName: subscription.user.name,
// //                 userPhone: subscription.user.phone,
// //                 planName: subscription.plan.name,
// //                 validUntil: subscription.endDate,
// //                 discounts: subscription.plan.discounts,
// //                 benefits: subscription.plan.benefits
// //             } : {
// //                 message: subscription.status === 'cancelled' 
// //                     ? 'Membership cancelled' 
// //                     : 'Membership expired',
// //                 status: subscription.status,
// //                 endDate: subscription.endDate
// //             }
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error verifying membership',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Initiate payment for subscription
// // // @route   POST /api/subscriptions/initiate-payment
// // // @access  Private
// // exports.initiatePayment = async (req, res) => {
// //     try {
// //         const { planId, paymentMethod } = req.body;
// //         const userId = req.user._id;

// //         if (!planId || !paymentMethod) {
// //             return res.status(400).json({
// //                 success: false,
// //                 message: 'Please provide planId and paymentMethod'
// //             });
// //         }

// //         // Validate payment method
// //         const validMethods = ['card', 'upi', 'netbanking', 'wallet'];
// //         if (!validMethods.includes(paymentMethod)) {
// //             return res.status(400).json({
// //                 success: false,
// //                 message: 'Invalid payment method. Use: card, upi, netbanking, or wallet'
// //             });
// //         }

// //         const plan = await SubscriptionPlan.findById(planId);
// //         if (!plan || !plan.isActive) {
// //             return res.status(404).json({
// //                 success: false,
// //                 message: 'Subscription plan not found or inactive'
// //             });
// //         }

// //         const user = await AppUser.findById(userId);

// //         // Generate payment order ID
// //         const orderId = `SUB-${userId.toString().slice(-6).toUpperCase()}-${Date.now()}`;

// //         // TODO: Integrate with payment gateway (Razorpay, Stripe, etc.)
// //         // For now, return mock payment data
// //         const paymentData = {
// //             orderId,
// //             amount: plan.price,
// //             currency: 'INR',
// //             planId: plan._id,
// //             planName: plan.name,
// //             paymentMethod,
// //             user: {
// //                 id: userId,
// //                 name: user.name,
// //                 email: user.email,
// //                 phone: user.phone
// //             },
// //             // Payment gateway specific data would go here
// //             // razorpayOrderId: razorpayOrder.id,
// //             // razorpayKey: process.env.RAZORPAY_KEY_ID,
// //             timestamp: new Date()
// //         };

// //         res.status(200).json({
// //             success: true,
// //             message: 'Payment initiated successfully',
// //             data: paymentData,
// //             note: 'Complete the payment and call /api/subscriptions/subscribe with transactionId'
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error initiating payment',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Verify payment and activate subscription
// // // @route   POST /api/subscriptions/verify-payment
// // // @access  Private
// // exports.verifyPayment = async (req, res) => {
// //     try {
// //         const { orderId, transactionId, paymentSignature } = req.body;

// //         if (!orderId || !transactionId) {
// //             return res.status(400).json({
// //                 success: false,
// //                 message: 'Please provide orderId and transactionId'
// //             });
// //         }

// //         // TODO: Verify payment with payment gateway
// //         // For Razorpay:
// //         // const crypto = require('crypto');
// //         // const expectedSignature = crypto
// //         //     .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
// //         //     .update(orderId + '|' + transactionId)
// //         //     .digest('hex');
// //         // 
// //         // if (expectedSignature !== paymentSignature) {
// //         //     return res.status(400).json({
// //         //         success: false,
// //         //         message: 'Payment verification failed'
// //         //     });
// //         // }

// //         // Payment verified - call subscribeToPlan internally or return success
// //         res.status(200).json({
// //             success: true,
// //             message: 'Payment verified successfully',
// //             data: {
// //                 orderId,
// //                 transactionId,
// //                 status: 'verified',
// //                 message: 'You can now call /api/subscriptions/subscribe to activate membership'
// //             }
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error verifying payment',
// //             error: error.message
// //         });
// //     }
// // };

// // // @desc    Get subscription statistics (Admin Dashboard)
// // // @route   GET /api/subscriptions/admin/stats
// // // @access  Private (Admin)
// // exports.getSubscriptionStats = async (req, res) => {
// //     try {
// //         const totalSubscriptions = await UserSubscription.countDocuments();
// //         const activeSubscriptions = await UserSubscription.countDocuments({ 
// //             status: 'active',
// //             endDate: { $gt: new Date() }
// //         });
// //         const expiredSubscriptions = await UserSubscription.countDocuments({ 
// //             status: 'active',
// //             endDate: { $lt: new Date() }
// //         });
// //         const cancelledSubscriptions = await UserSubscription.countDocuments({ status: 'cancelled' });

// //         // Revenue calculation
// //         const revenueData = await UserSubscription.aggregate([
// //             {
// //                 $match: {
// //                     'paymentDetails.paymentStatus': 'success'
// //                 }
// //             },
// //             {
// //                 $group: {
// //                     _id: null,
// //                     totalRevenue: { $sum: '$paymentDetails.amount' },
// //                     avgRevenue: { $avg: '$paymentDetails.amount' }
// //                 }
// //             }
// //         ]);

// //         // Popular plans
// //         const popularPlans = await UserSubscription.aggregate([
// //             {
// //                 $match: { status: 'active' }
// //             },
// //             {
// //                 $group: {
// //                     _id: '$plan',
// //                     count: { $sum: 1 }
// //                 }
// //             },
// //             { $sort: { count: -1 } },
// //             { $limit: 5 }
// //         ]);

// //         await SubscriptionPlan.populate(popularPlans, { path: '_id', select: 'name price' });

// //         // Today's new subscriptions
// //         const todayStart = new Date();
// //         todayStart.setHours(0, 0, 0, 0);
// //         const todaySubscriptions = await UserSubscription.countDocuments({
// //             createdAt: { $gte: todayStart }
// //         });

// //         res.status(200).json({
// //             success: true,
// //             data: {
// //                 overview: {
// //                     total: totalSubscriptions,
// //                     active: activeSubscriptions,
// //                     expired: expiredSubscriptions,
// //                     cancelled: cancelledSubscriptions
// //                 },
// //                 revenue: {
// //                     total: revenueData[0]?.totalRevenue || 0,
// //                     average: Math.round(revenueData[0]?.avgRevenue || 0)
// //                 },
// //                 popularPlans: popularPlans.map(p => ({
// //                     plan: p._id,
// //                     subscriptions: p.count
// //                 })),
// //                 today: {
// //                     newSubscriptions: todaySubscriptions
// //                 }
// //             }
// //         });
// //     } catch (error) {
// //         res.status(500).json({
// //             success: false,
// //             message: 'Error fetching subscription statistics',
// //             error: error.message
// //         });
// //     }
// // };


// ============ REFERRAL WALLET SUBSCRIPTION PAYMENT ============

// @desc    Request subscription payment from another user's referral wallet
// @route   POST /api/subscriptions/request-referral-payment
// @access  Private (AppUser)
exports.requestReferralWalletPayment = async (req, res) => {
    try {
        const { planId, payerPhone } = req.body;
        const requesterId = req.user._id;

        if (!planId || !payerPhone) {
            return res.status(400).json({
                success: false,
                message: 'Please provide planId and payer phone number'
            });
        }

        // Check if plan exists
        const plan = await SubscriptionPlan.findById(planId);
        if (!plan || !plan.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found or inactive'
            });
        }

        // Find payer by phone
        const payer = await AppUser.findOne({ phone: payerPhone });
        if (!payer) {
            return res.status(404).json({
                success: false,
                message: 'User with this phone number not found'
            });
        }

        // Can't request from self
        if (payer._id.toString() === requesterId.toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot request payment from yourself'
            });
        }

        // Check payer's referral wallet balance
        const payerWallet = await ReferralWallet.findOne({ user: payer._id });
        if (!payerWallet || payerWallet.balance < plan.price) {
            return res.status(400).json({
                success: false,
                message: `This user does not have sufficient balance in referral wallet. Required: ₹${plan.price}, Available: ₹${payerWallet?.balance || 0}`
            });
        }

        // Check if requester already has active subscription for this plan
        const existingSubscription = await UserSubscription.findOne({
            user: requesterId,
            plan: planId,
            status: 'active',
            endDate: { $gt: new Date() }
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription for this plan'
            });
        }

        // Check for pending request for same plan
        const pendingRequest = await PaymentRequest.findOne({
            requester: requesterId,
            subscriptionPlan: planId,
            status: 'pending'
        });

        if (pendingRequest) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending payment request for this plan'
            });
        }

        // Create payment request
        const requestId = `RW${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
        
        const paymentRequest = await PaymentRequest.create({
            requestId,
            requestType: 'referral_wallet_subscription',
            payer: payer._id,
            requester: requesterId,
            subscriptionPlan: planId,
            amount: plan.price,
            purpose: `Subscription payment request for ${plan.name}`,
            status: 'pending',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours expiry
        });

        // Send notification to payer
        await Notification.create({
            user: payer._id,
            title: 'Subscription Payment Request',
            message: `${req.user.name} has requested ₹${plan.price} from your referral wallet to purchase ${plan.name} subscription.`,
            type: 'payment',
            data: {
                paymentRequestId: paymentRequest._id,
                requestId: requestId,
                amount: plan.price,
                planName: plan.name,
                requesterName: req.user.name
            }
        });

        const populatedRequest = await PaymentRequest.findById(paymentRequest._id)
            .populate('payer', 'name phone email')
            .populate('requester', 'name phone email')
            .populate('subscriptionPlan');

        res.status(201).json({
            success: true,
            message: 'Payment request sent successfully. Waiting for approval.',
            data: populatedRequest
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error creating payment request',
            error: error.message
        });
    }
};

// @desc    Get my pending payment requests (as payer - requests I need to approve/reject)
// @route   GET /api/subscriptions/my-payment-requests
// @access  Private (AppUser)
exports.getMyPaymentRequests = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status = 'pending' } = req.query;

        const query = {
            payer: userId,
            requestType: 'referral_wallet_subscription'
        };

        if (status) {
            query.status = status;
        }

        const requests = await PaymentRequest.find(query)
            .populate('requester', 'name phone email')
            .populate('subscriptionPlan')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching payment requests',
            error: error.message
        });
    }
};

// @desc    Get my sent payment requests (as requester)
// @route   GET /api/subscriptions/my-sent-requests
// @access  Private (AppUser)
exports.getMySentRequests = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status } = req.query;

        const query = {
            requester: userId,
            requestType: 'referral_wallet_subscription'
        };

        if (status) {
            query.status = status;
        }

        const requests = await PaymentRequest.find(query)
            .populate('payer', 'name phone email')
            .populate('subscriptionPlan')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching sent requests',
            error: error.message
        });
    }
};

// @desc    Approve payment request and activate subscription
// @route   POST /api/subscriptions/approve-payment/:requestId
// @access  Private (AppUser - Payer)
exports.approvePaymentRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const payerId = req.user._id;

        // Find payment request
        const paymentRequest = await PaymentRequest.findById(requestId)
            .populate('requester', 'name phone email')
            .populate('subscriptionPlan');

        if (!paymentRequest) {
            return res.status(404).json({
                success: false,
                message: 'Payment request not found'
            });
        }

        // Verify this is the payer
        if (paymentRequest.payer.toString() !== payerId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to approve this request'
            });
        }

        // Check if already processed
        if (paymentRequest.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `This request has already been ${paymentRequest.status}`
            });
        }

        // Check if expired
        if (paymentRequest.expiresAt && paymentRequest.expiresAt < new Date()) {
            paymentRequest.status = 'expired';
            await paymentRequest.save();
            return res.status(400).json({
                success: false,
                message: 'This payment request has expired'
            });
        }

        // Check payer's referral wallet balance
        const payerWallet = await ReferralWallet.findOne({ user: payerId });
        if (!payerWallet || payerWallet.balance < paymentRequest.amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient balance in referral wallet. Required: ₹${paymentRequest.amount}, Available: ₹${payerWallet?.balance || 0}`
            });
        }

        const plan = paymentRequest.subscriptionPlan;
        const requesterId = paymentRequest.requester._id;

        // Check if requester already has active subscription
        const existingSubscription = await UserSubscription.findOne({
            appUser: requesterId,
            subscriptionPlan: plan._id,
            status: 'active',
            endDate: { $gt: new Date() }
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message: 'User already has an active subscription for this plan'
            });
        }

        // Deduct from payer's referral wallet
        const transactionId = `RWSUB${Date.now()}`;

        // Calculate subscription dates
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.duration);

        // Generate membership ID
        const membershipId = `MT-${requesterId.toString().slice(-6).toUpperCase()}-${plan._id.toString().slice(-4).toUpperCase()}-${Date.now().toString().slice(-8)}`;

        // Generate QR code
        const qrData = JSON.stringify({
            membershipId,
            userId: requesterId,
            planId: plan._id,
            planName: plan.name,
            startDate,
            endDate,
            benefits: plan.benefits,
            discounts: plan.discounts
        });
        const qrCode = await QRCode.toDataURL(qrData);

        // Use MongoDB transaction so wallet deduction + subscription creation are atomic
        const session = await mongoose.startSession();
        let subscription;
        try {
            await session.withTransaction(async () => {
                // Deduct wallet balance
                payerWallet.transactions.push({
                    type: 'debit',
                    amount: paymentRequest.amount,
                    source: 'withdrawal',
                    description: `Subscription payment for ${paymentRequest.requester.name} - ${plan.name}`,
                    referenceId: transactionId,
                    balanceAfter: payerWallet.balance - paymentRequest.amount
                });
                payerWallet.balance -= paymentRequest.amount;
                payerWallet.lifetimeWithdrawn += paymentRequest.amount;
                await payerWallet.save({ session });

                // Create subscription with membershipId and qrCode
                const created = await UserSubscription.create([{
                    appUser: requesterId,
                    subscriptionPlan: plan._id,
                    membershipId,
                    qrCode,
                    status: 'active',
                    startDate,
                    endDate,
                    paymentMethod: 'referral_wallet',
                    paymentId: transactionId,
                    paymentStatus: 'completed',
                    transactionId,
                    totalCoinsAllocated: plan.monthlyCoins || 0,
                    coinsRemaining: plan.monthlyCoins || 0
                }], { session });
                subscription = created[0];
            });
        } finally {
            session.endSession();
        }

        // Update requester's subscriptionStatus to active
        await AppUser.findByIdAndUpdate(requesterId, {
            subscriptionStatus: 'active'
        });

        // Create or update requester's subscription wallet
        let subscriptionWallet = await SubscriptionWallet.findOne({ user: requesterId });
        if (!subscriptionWallet) {
            subscriptionWallet = await SubscriptionWallet.create({ user: requesterId });
        }

        await subscriptionWallet.addBenefit(
            plan.monthlyCoins,
            'subscription_benefit',
            `Monthly benefits from ${plan.name} subscription (Paid by referral wallet)`,
            subscription._id.toString()
        );

        // Process referral commission for requester
        try {
            await processReferralOnSubscription(
                requesterId,
                subscription._id,
                plan._id,
                plan.name,
                plan.price,
                plan.referralBonus
            );
        } catch (referralError) {
            console.error('Referral processing error:', referralError);
        }

        // Update payment request
        paymentRequest.status = 'approved';
        paymentRequest.approvedAt = new Date();
        paymentRequest.paidAt = new Date();
        paymentRequest.transactionId = transactionId;
        await paymentRequest.save();

        // Send notifications
        await Notification.create({
            user: requesterId,
            title: 'Subscription Activated! 🎉',
            message: `${req.user.name} approved your payment request. Your ${plan.name} subscription is now active!`,
            type: 'subscription',
            data: {
                subscriptionId: subscription._id,
                planName: plan.name,
                paidBy: req.user.name
            }
        });

        await Notification.create({
            user: payerId,
            title: 'Payment Approved',
            message: `You successfully paid ₹${paymentRequest.amount} from your referral wallet for ${paymentRequest.requester.name}'s ${plan.name} subscription.`,
            type: 'payment',
            data: {
                amount: paymentRequest.amount,
                newBalance: payerWallet.balance
            }
        });

        const populatedSubscription = await UserSubscription.findById(subscription._id)
            .populate('subscriptionPlan')
            .populate('appUser', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Payment approved and subscription activated successfully',
            data: {
                subscription: populatedSubscription,
                paymentRequest,
                payerWallet: {
                    previousBalance: payerWallet.balance + paymentRequest.amount,
                    deducted: paymentRequest.amount,
                    newBalance: payerWallet.balance
                },
                subscriptionWallet: {
                    balance: subscriptionWallet.balance,
                    benefitsAdded: plan.monthlyCoins
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error approving payment request',
            error: error.message
        });
    }
};

// @desc    Reject payment request
// @route   POST /api/subscriptions/reject-payment/:requestId
// @access  Private (AppUser - Payer)
exports.rejectPaymentRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { reason } = req.body;
        const payerId = req.user._id;

        // Find payment request
        const paymentRequest = await PaymentRequest.findById(requestId)
            .populate('requester', 'name phone email')
            .populate('subscriptionPlan');

        if (!paymentRequest) {
            return res.status(404).json({
                success: false,
                message: 'Payment request not found'
            });
        }

        // Verify this is the payer
        if (paymentRequest.payer.toString() !== payerId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to reject this request'
            });
        }

        // Check if already processed
        if (paymentRequest.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `This request has already been ${paymentRequest.status}`
            });
        }

        // Update payment request
        paymentRequest.status = 'rejected';
        paymentRequest.rejectedAt = new Date();
        paymentRequest.rejectionReason = reason || 'No reason provided';
        await paymentRequest.save();

        // Send notification to requester
        await Notification.create({
            user: paymentRequest.requester._id,
            title: 'Payment Request Rejected',
            message: `${req.user.name} rejected your subscription payment request. ${reason ? 'Reason: ' + reason : ''}`,
            type: 'payment_rejected',
            metadata: {
                paymentRequestId: paymentRequest._id,
                amount: paymentRequest.amount,
                planName: paymentRequest.subscriptionPlan.name,
                reason: reason || 'No reason provided'
            }
        });

        res.status(200).json({
            success: true,
            message: 'Payment request rejected successfully',
            data: paymentRequest
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error rejecting payment request',
            error: error.message
        });
    }
};

// @desc    Cancel my sent payment request (as requester)
// @route   DELETE /api/subscriptions/cancel-request/:requestId
// @access  Private (AppUser - Requester)
exports.cancelPaymentRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const requesterId = req.user._id;

        const paymentRequest = await PaymentRequest.findById(requestId);

        if (!paymentRequest) {
            return res.status(404).json({
                success: false,
                message: 'Payment request not found'
            });
        }

        // Verify this is the requester
        if (paymentRequest.requester.toString() !== requesterId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to cancel this request'
            });
        }

        // Can only cancel pending requests
        if (paymentRequest.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Cannot cancel a ${paymentRequest.status} request`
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
        res.status(500).json({
            success: false,
            message: 'Error cancelling payment request',
            error: error.message
        });
    }
};


// ============ MANUAL PAYMENT SYSTEM (QR/UPI) ============

// ========== ADMIN APIS - PAYMENT SETTINGS ==========

// @desc    Set/Update payment settings (QR code, UPI ID)
// @route   POST /api/subscriptions/admin/payment-settings
// @access  Private (Admin)
exports.setPaymentSettings = async (req, res) => {
    try {
        const { upiId, upiName, qrCodeImage, instructions } = req.body;

        if (!upiId || !upiName || !qrCodeImage) {
            return res.status(400).json({
                success: false,
                message: 'Please provide upiId, upiName, and qrCodeImage'
            });
        }

        // Check if settings already exist (only one document should exist)
        let settings = await PaymentSettings.findOne();

        if (settings) {
            // Update existing
            settings.upiId = upiId;
            settings.upiName = upiName;
            settings.qrCodeImage = qrCodeImage;
            if (instructions) settings.instructions = instructions;
            settings.updatedBy = req.user._id;
            await settings.save();
        } else {
            // Create new
            settings = await PaymentSettings.create({
                upiId,
                upiName,
                qrCodeImage,
                instructions: instructions || 'Please scan the QR code or use UPI ID to make payment. Upload transaction ID and screenshot after payment.',
                updatedBy: req.user._id
            });
        }

        res.status(200).json({
            success: true,
            message: 'Payment settings updated successfully',
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating payment settings',
            error: error.message
        });
    }
};

// @desc    Get payment settings
// @route   GET /api/subscriptions/payment-settings
// @access  Public
exports.getPaymentSettings = async (req, res) => {
    try {
        let settings = await PaymentSettings.findOne();

        if (!settings) {
            return res.status(404).json({
                success: false,
                message: 'Payment settings not configured. Please contact admin.'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                upiId: settings.upiId,
                upiName: settings.upiName,
                qrCodeImage: settings.qrCodeImage,
                instructions: settings.instructions,
                isActive: settings.isActive
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching payment settings',
            error: error.message
        });
    }
};

// @desc    Upload/Update card template images (for all app user cards)
// @route   PUT /api/subscriptions/admin/card-template-images
// @access  Private (Admin)
exports.updateCardTemplateImages = async (req, res) => {
    const fs = require('fs');
    const path = require('path');

    try {
        let settings = await PaymentSettings.findOne();

        if (!settings) {
            // Create settings if doesn't exist
            settings = await PaymentSettings.create({
                upiId: 'temp@upi',
                upiName: 'Temporary',
                qrCodeImage: 'temp.jpg',
                updatedBy: req.user._id
            });
        }

        // Update front image if provided
        if (req.files && req.files.cardFrontImage) {
            // Delete old front image if exists
            if (settings.cardFrontImage) {
                const oldPath = path.join(__dirname, '..', settings.cardFrontImage);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            // Set new front image path
            settings.cardFrontImage = 'uploads/cards/' + req.files.cardFrontImage[0].filename;
        }

        // Update back image if provided
        if (req.files && req.files.cardBackImage) {
            // Delete old back image if exists
            if (settings.cardBackImage) {
                const oldPath = path.join(__dirname, '..', settings.cardBackImage);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            // Set new back image path
            settings.cardBackImage = 'uploads/cards/' + req.files.cardBackImage[0].filename;
        }

        settings.updatedBy = req.user._id;
        await settings.save();

        res.json({
            success: true,
            message: 'Card template images updated successfully',
            data: {
                cardFrontImage: settings.cardFrontImage,
                cardBackImage: settings.cardBackImage
            }
        });

    } catch (error) {
        // Clean up uploaded files on error
        if (req.files) {
            if (req.files.cardFrontImage) {
                fs.unlinkSync(req.files.cardFrontImage[0].path);
            }
            if (req.files.cardBackImage) {
                fs.unlinkSync(req.files.cardBackImage[0].path);
            }
        }

        console.error('Update card template images error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update card template images',
            error: error.message
        });
    }
};

// @desc    Delete card template image
// @route   DELETE /api/subscriptions/admin/card-template-images/:imageType
// @access  Private (Admin)
exports.deleteCardTemplateImage = async (req, res) => {
    const fs = require('fs');
    const path = require('path');

    try {
        const { imageType } = req.params;

        if (!['front', 'back'].includes(imageType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid image type. Must be "front" or "back"'
            });
        }

        const settings = await PaymentSettings.findOne();

        if (!settings) {
            return res.status(404).json({
                success: false,
                message: 'Payment settings not found'
            });
        }

        const imageField = imageType === 'front' ? 'cardFrontImage' : 'cardBackImage';
        const imagePath = settings[imageField];

        if (!imagePath) {
            return res.status(404).json({
                success: false,
                message: `No ${imageType} template image found`
            });
        }

        // Delete file from filesystem
        const fullPath = path.join(__dirname, '..', imagePath);
        if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
        }

        // Update database
        settings[imageField] = null;
        settings.updatedBy = req.user._id;
        await settings.save();

        res.json({
            success: true,
            message: `${imageType.charAt(0).toUpperCase() + imageType.slice(1)} template image deleted successfully`
        });

    } catch (error) {
        console.error('Delete card template image error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete card template image',
            error: error.message
        });
    }
};

// @desc    Get card template images (for app users to see their card design)
// @route   GET /api/subscriptions/card-template-images
// @access  Public
exports.getCardTemplateImages = async (req, res) => {
    try {
        const settings = await PaymentSettings.findOne().select('cardFrontImage cardBackImage');

        res.json({
            success: true,
            data: {
                cardFrontImage: settings?.cardFrontImage || null,
                cardBackImage: settings?.cardBackImage || null
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch card template images',
            error: error.message
        });
    }
};

// ========== USER APIS - SUBMIT PAYMENT PROOF ==========

// @desc    Submit payment proof (transaction ID + screenshot)
// @route   POST /api/subscriptions/submit-payment-proof
// @access  Private (AppUser)
exports.submitPaymentProof = async (req, res) => {
    try {
        const { planId, transactionId, amount, screenshot, utrNumber, paymentMethod } = req.body;
        const userId = req.user._id;

        if (!planId || !transactionId || !amount || !screenshot) {
            return res.status(400).json({
                success: false,
                message: 'Please provide planId, transactionId, amount, and screenshot'
            });
        }

        // Check if plan exists
        const plan = await SubscriptionPlan.findById(planId);
        if (!plan || !plan.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Subscription plan not found or inactive'
            });
        }

        // Validate amount matches plan price
        if (amount !== plan.price) {
            return res.status(400).json({
                success: false,
                message: `Amount mismatch. Plan price is ₹${plan.price} but you entered ₹${amount}`
            });
        }

        // Check for duplicate transaction ID
        const existingProof = await SubscriptionPaymentProof.findOne({ transactionId });
        if (existingProof) {
            return res.status(400).json({
                success: false,
                message: 'This transaction ID has already been submitted'
            });
        }

        // Check if user already has pending proof for same plan
        const pendingProof = await SubscriptionPaymentProof.findOne({
            user: userId,
            plan: planId,
            status: 'pending'
        });

        if (pendingProof) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending payment proof for this plan. Please wait for admin verification.'
            });
        }

        // Check if user already has active subscription
        const activeSubscription = await UserSubscription.findOne({
            user: userId,
            plan: planId,
            status: 'active',
            endDate: { $gt: new Date() }
        });

        if (activeSubscription) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription for this plan'
            });
        }

        // Create payment proof
        const paymentProof = await SubscriptionPaymentProof.create({
            user: userId,
            plan: planId,
            transactionId,
            amount,
            screenshot,
            utrNumber: utrNumber || '',
            paymentMethod: paymentMethod || 'upi',
            status: 'pending'
        });

        const populatedProof = await SubscriptionPaymentProof.findById(paymentProof._id)
            .populate('user', 'name email phone')
            .populate('plan', 'name price duration');

        res.status(201).json({
            success: true,
            message: 'Payment proof submitted successfully. Please wait for admin verification.',
            data: populatedProof
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error submitting payment proof',
            error: error.message
        });
    }
};

// @desc    Get my payment proofs
// @route   GET /api/subscriptions/my-payment-proofs
// @access  Private (AppUser)
exports.getMyPaymentProofs = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status } = req.query;

        const query = { user: userId };
        if (status) query.status = status;

        const proofs = await SubscriptionPaymentProof.find(query)
            .populate('plan', 'name price duration')
            .populate('subscription')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: proofs.length,
            data: proofs
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching payment proofs',
            error: error.message
        });
    }
};

// ========== ADMIN APIS - VERIFY PAYMENT PROOFS ==========

// @desc    Get all payment proofs (Admin)
// @route   GET /api/subscriptions/admin/payment-proofs
// @access  Private (Admin)
exports.getAllPaymentProofs = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;

        const skip = (page - 1) * limit;

        const proofs = await SubscriptionPaymentProof.find(query)
            .populate('user', 'name email phone')
            .populate('plan', 'name price duration')
            .populate('verifiedBy', 'name email')
            .populate('subscription')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await SubscriptionPaymentProof.countDocuments(query);

        res.status(200).json({
            success: true,
            count: proofs.length,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / limit),
            data: proofs
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching payment proofs',
            error: error.message
        });
    }
};

// @desc    Approve payment proof and activate subscription
// @route   POST /api/subscriptions/admin/approve-payment/:proofId
// @access  Private (Admin)
exports.approvePaymentProof = async (req, res) => {
    try {
        const { proofId } = req.params;
        const { adminNotes } = req.body;
        const adminId = req.user._id;

        const paymentProof = await SubscriptionPaymentProof.findById(proofId)
            .populate('user', 'name email phone')
            .populate('plan');

        if (!paymentProof) {
            return res.status(404).json({
                success: false,
                message: 'Payment proof not found'
            });
        }

        if (paymentProof.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `This payment proof has already been ${paymentProof.status}`
            });
        }

        const plan = paymentProof.plan;
        const userId = paymentProof.user._id;

        // Check if user already has active subscription (double check)
        const existingSubscription = await UserSubscription.findOne({
            user: userId,
            plan: plan._id,
            status: 'active',
            endDate: { $gt: new Date() }
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message: 'User already has an active subscription for this plan'
            });
        }

        // Calculate subscription dates
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.duration);

        const nextCoinCreditDate = new Date(startDate);
        nextCoinCreditDate.setDate(nextCoinCreditDate.getDate() + 30);

        // Generate membership ID
        const membershipId = `MT-${userId.toString().slice(-6).toUpperCase()}-${plan._id.toString().slice(-4).toUpperCase()}-${Date.now().toString().slice(-8)}`;

        // Generate QR code
        const qrData = JSON.stringify({
            membershipId,
            userId,
            planId: plan._id,
            planName: plan.name,
            startDate,
            endDate,
            benefits: plan.benefits,
            discounts: plan.discounts
        });
        const qrCode = await QRCode.toDataURL(qrData);

        // Create subscription
        const subscription = await UserSubscription.create({
            user: userId,
            plan: plan._id,
            membershipId,
            qrCode,
            status: 'active',
            startDate,
            endDate,
            nextCoinCreditDate,
            paymentDetails: {
                transactionId: paymentProof.transactionId,
                paymentMethod: 'manual_upi',
                amount: plan.price,
                paymentDate: paymentProof.paymentDate,
                paymentStatus: 'success'
            },
            coinsReceived: plan.monthlyCoins
        });

        // Create or update subscription wallet
        let subscriptionWallet = await SubscriptionWallet.findOne({ user: userId });
        if (!subscriptionWallet) {
            subscriptionWallet = await SubscriptionWallet.create({ user: userId });
        }

        await subscriptionWallet.addBenefit(
            plan.monthlyCoins,
            'subscription_benefit',
            `Monthly benefits from ${plan.name} subscription`,
            subscription._id.toString()
        );

        // Process referral commission
        try {
            await processReferralOnSubscription(
                userId,
                subscription._id,
                plan._id,
                plan.name,
                plan.price,
                plan.referralBonus
            );
        } catch (referralError) {
            console.error('Referral processing error:', referralError);
        }

        // Update payment proof
        paymentProof.status = 'approved';
        paymentProof.verifiedBy = adminId;
        paymentProof.verifiedAt = new Date();
        paymentProof.subscription = subscription._id;
        paymentProof.adminNotes = adminNotes || '';
        await paymentProof.save();

        // Send notification to user
        await Notification.create({
            user: userId,
            title: 'Subscription Activated! 🎉',
            message: `Your payment has been verified. Your ${plan.name} subscription is now active!`,
            type: 'subscription_success',
            metadata: {
                subscriptionId: subscription._id,
                planName: plan.name,
                transactionId: paymentProof.transactionId
            }
        });

        const populatedSubscription = await UserSubscription.findById(subscription._id)
            .populate('plan')
            .populate('user', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Payment approved and subscription activated successfully',
            data: {
                subscription: populatedSubscription,
                paymentProof,
                subscriptionWallet: {
                    balance: subscriptionWallet.balance,
                    benefitsAdded: plan.monthlyCoins
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error approving payment proof',
            error: error.message
        });
    }
};

// @desc    Reject payment proof
// @route   POST /api/subscriptions/admin/reject-payment/:proofId
// @access  Private (Admin)
exports.rejectPaymentProof = async (req, res) => {
    try {
        const { proofId } = req.params;
        const { rejectionReason, adminNotes } = req.body;
        const adminId = req.user._id;

        if (!rejectionReason) {
            return res.status(400).json({
                success: false,
                message: 'Please provide rejection reason'
            });
        }

        const paymentProof = await SubscriptionPaymentProof.findById(proofId)
            .populate('user', 'name email phone')
            .populate('plan', 'name price');

        if (!paymentProof) {
            return res.status(404).json({
                success: false,
                message: 'Payment proof not found'
            });
        }

        if (paymentProof.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `This payment proof has already been ${paymentProof.status}`
            });
        }

        // Update payment proof
        paymentProof.status = 'rejected';
        paymentProof.verifiedBy = adminId;
        paymentProof.verifiedAt = new Date();
        paymentProof.rejectionReason = rejectionReason;
        paymentProof.adminNotes = adminNotes || '';
        await paymentProof.save();

        // Send notification to user
        await Notification.create({
            user: paymentProof.user._id,
            title: 'Payment Verification Failed',
            message: `Your payment proof has been rejected. Reason: ${rejectionReason}`,
            type: 'payment_rejected',
            metadata: {
                transactionId: paymentProof.transactionId,
                planName: paymentProof.plan.name,
                reason: rejectionReason
            }
        });

        res.status(200).json({
            success: true,
            message: 'Payment proof rejected successfully',
            data: paymentProof
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error rejecting payment proof',
            error: error.message
        });
    }
};


// ============ FILE UPLOAD APIS ============

// @desc    Upload QR Code (Admin)
// @route   POST /api/subscriptions/upload-qr-code
// @access  Private (Admin)
exports.uploadQRCodeImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a QR code image'
            });
        }

        const qrCodeUrl = `/uploads/payment/qr/${req.file.filename}`;

        res.status(200).json({
            success: true,
            message: 'QR code uploaded successfully',
            data: {
                filename: req.file.filename,
                url: qrCodeUrl,
                fullUrl: `${req.protocol}://${req.get('host')}${qrCodeUrl}`
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error uploading QR code',
            error: error.message
        });
    }
};

// @desc    Upload Payment Screenshot (User)
// @route   POST /api/subscriptions/upload-screenshot
// @access  Private (AppUser)
exports.uploadPaymentScreenshot = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a screenshot'
            });
        }

        const screenshotUrl = `/uploads/payment/screenshots/${req.file.filename}`;

        res.status(200).json({
            success: true,
            message: 'Screenshot uploaded successfully',
            data: {
                filename: req.file.filename,
                url: screenshotUrl,
                fullUrl: `${req.protocol}://${req.get('host')}${screenshotUrl}`
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error uploading screenshot',
            error: error.message
        });
    }
};

// ========== ADMIN COIN MANAGEMENT ==========

// @desc    Admin: Add coins to user's subscription wallet
// @route   POST /api/subscriptions/admin/add-coins
// @access  Private (Admin)
exports.adminAddCoins = async (req, res) => {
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

        // Find or create subscription wallet
        let wallet = await SubscriptionWallet.findOne({ user: userId });
        if (!wallet) {
            wallet = await SubscriptionWallet.create({ user: userId });
        }

        // Add coins using the model method
        await wallet.addBenefit(
            amount,
            'admin_adjustment',
            description || `Admin adjustment: ${amount} coins added by ${req.admin.name}`,
            req.admin._id.toString()
        );

        // Populate user details
        await wallet.populate('user', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Coins added successfully',
            data: {
                wallet,
                transaction: wallet.transactions[wallet.transactions.length - 1]
            }
        });
    } catch (error) {
        console.error('Admin add coins error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding coins',
            error: error.message
        });
    }
};

// @desc    Admin: Deduct coins from user's subscription wallet
// @route   POST /api/subscriptions/admin/deduct-coins
// @access  Private (Admin)
exports.adminDeductCoins = async (req, res) => {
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

        let wallet = await SubscriptionWallet.findOne({ user: userId });
        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Subscription wallet not found for this user'
            });
        }

        if (wallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient balance. Current balance: ${wallet.balance}`
            });
        }

        // Deduct coins
        wallet.balance -= amount;
        wallet.lifetimeSpent += amount;
        
        wallet.transactions.push({
            type: 'debit',
            amount,
            source: 'admin_adjustment',
            description: description || `Admin adjustment: ${amount} coins deducted by ${req.admin.name}`,
            referenceId: req.admin._id.toString(),
            balanceAfter: wallet.balance
        });

        await wallet.save();
        await wallet.populate('user', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Coins deducted successfully',
            data: {
                wallet,
                transaction: wallet.transactions[wallet.transactions.length - 1]
            }
        });
    } catch (error) {
        console.error('Admin deduct coins error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deducting coins',
            error: error.message
        });
    }
};

// @desc    Admin: Get history of coin additions
// @route   GET /api/subscriptions/admin/coin-history
// @access  Private (Admin)
exports.getAdminCoinHistory = async (req, res) => {
    try {
        const { page = 1, limit = 50, userId, action } = req.query;

        // Build aggregation pipeline
        const pipeline = [
            // Unwind transactions array
            { $unwind: '$transactions' },
            // Filter for admin actions only
            {
                $match: {
                    'transactions.source': { $in: ['admin_adjustment', 'admin_bonus'] }
                }
            }
        ];

        // Filter by user if specified
        if (userId) {
            pipeline.unshift({ $match: { user: mongoose.Types.ObjectId(userId) } });
        }

        // Filter by action type if specified
        if (action) {
            const source = 'admin_adjustment';
            pipeline.push({ $match: { 'transactions.source': source } });
        }

        // Sort by transaction date (newest first)
        pipeline.push({ $sort: { 'transactions.date': -1 } });

        // Add user lookup
        pipeline.push({
            $lookup: {
                from: 'appusers',
                localField: 'user',
                foreignField: '_id',
                as: 'userDetails'
            }
        });

        pipeline.push({ $unwind: '$userDetails' });

        // Project fields
        pipeline.push({
            $project: {
                userId: '$user',
                userName: '$userDetails.name',
                userEmail: '$userDetails.email',
                userPhone: '$userDetails.phone',
                transaction: '$transactions',
                currentBalance: '$balance'
            }
        });

        // Get total count
        const countPipeline = [...pipeline, { $count: 'total' }];
        const countResult = await SubscriptionWallet.aggregate(countPipeline);
        const total = countResult[0]?.total || 0;

        // Add pagination
        pipeline.push({ $skip: (page - 1) * limit });
        pipeline.push({ $limit: parseInt(limit) });

        const history = await SubscriptionWallet.aggregate(pipeline);

        res.status(200).json({
            success: true,
            count: history.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: history
        });
    } catch (error) {
        console.error('Get admin coin history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching coin history',
            error: error.message
        });
    }
};

// @desc    App User: Get my subscription coin transaction history
// @route   GET /api/subscriptions/my-coin-history
// @access  Private (App User)
exports.getMyCoinHistory = async (req, res) => {
    try {
        const { page = 1, limit = 50, type } = req.query;

        const wallet = await SubscriptionWallet.findOne({ user: req.user._id });

        if (!wallet) {
            return res.status(200).json({
                success: true,
                data: {
                    transactions: [],
                    balance: 0,
                    lifetimeEarned: 0,
                    lifetimeSpent: 0
                }
            });
        }

        let transactions = wallet.transactions;

        // Filter by type if specified
        if (type) {
            transactions = transactions.filter(t => t.type === type);
        }

        // Sort by date (newest first)
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Paginate
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + parseInt(limit);
        const paginatedTransactions = transactions.slice(startIndex, endIndex);

        res.status(200).json({
            success: true,
            data: {
                transactions: paginatedTransactions,
                balance: wallet.balance,
                lifetimeEarned: wallet.lifetimeEarned,
                lifetimeSpent: wallet.lifetimeSpent,
                total: transactions.length,
                page: parseInt(page),
                pages: Math.ceil(transactions.length / limit)
            }
        });
    } catch (error) {
        console.error('Get my coin history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching coin history',
            error: error.message
        });
    }
};

