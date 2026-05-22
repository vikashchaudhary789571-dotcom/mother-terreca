const Wallet = require('../models/Wallet');
const SubscriptionWallet = require('../models/SubscriptionWallet');
const Referral = require('../models/Referral');
const AppUser = require('../models/AppUser');
const User = require('../models/User');
const CoinExchange = require('../models/CoinExchange');
const ConversionRate = require('../models/ConversionRate');
const CoinTransfer = require('../models/CoinTransfer');
const PaymentRequest = require('../models/PaymentRequest');
const ProviderWallet = require('../models/ProviderWallet');

// ============ NEW PROVIDER EARNING APIs ============

// @desc    Get provider earnings summary (Today, Monthly, Lifetime)
// @route   GET /api/wallet/provider-earnings
// @access  Private (Provider - Hospital/Clinic/Medical)
exports.getProviderEarnings = async (req, res) => {
    try {
        // Verify user is a provider
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Provider access only.'
            });
        }

        let wallet = await Wallet.findOne({ user: req.user._id });
        
        if (!wallet) {
            // Create new wallet if doesn't exist
            wallet = await Wallet.create({ 
                user: req.user._id,
                userModel: 'User'
            });
        }

        // Get earnings summary using the new method
        const earnings = wallet.getEarningsSummary();
        
        res.status(200).json({
            success: true,
            data: {
                todayRupees: earnings.today,
                monthlyRupees: earnings.monthly,
                totalRupees: earnings.lifetime,
                walletBalance: earnings.walletBalance,
                lastDailyReset: earnings.lastDailyReset,
                lastMonthlyReset: earnings.lastMonthlyReset
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching provider earnings',
            error: error.message
        });
    }
};

// @desc    Get today's earnings specifically
// @route   GET /api/wallet/today-earnings
// @access  Private (Provider)
exports.getTodayEarnings = async (req, res) => {
    try {
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Provider access only.'
            });
        }

        const wallet = await Wallet.findOne({ user: req.user._id });
        
        res.status(200).json({
            success: true,
            data: {
                todayEarnings: wallet?.todayEarnings || 0,
                lastReset: wallet?.lastDailyReset || null
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching today earnings',
            error: error.message
        });
    }
};

// @desc    Get monthly earnings specifically
// @route   GET /api/wallet/monthly-earnings
// @access  Private (Provider)
exports.getMonthlyEarnings = async (req, res) => {
    try {
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Provider access only.'
            });
        }

        const wallet = await Wallet.findOne({ user: req.user._id });
        
        res.status(200).json({
            success: true,
            data: {
                monthlyEarnings: wallet?.monthlyEarnings || 0,
                lastReset: wallet?.lastMonthlyReset || null
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching monthly earnings',
            error: error.message
        });
    }
};

// @desc    Get lifetime earnings specifically
// @route   GET /api/wallet/lifetime-earnings
// @access  Private (Provider)
exports.getLifetimeEarnings = async (req, res) => {
    try {
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Provider access only.'
            });
        }

        const wallet = await Wallet.findOne({ user: req.user._id });
        
        res.status(200).json({
            success: true,
            data: {
                lifetimeEarnings: wallet?.lifetimeEarnings || 0
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching lifetime earnings',
            error: error.message
        });
    }
};

// @desc    Reset all provider daily earnings (Admin only)
// @route   POST /api/wallet/reset-daily-earnings
// @access  Private (Admin)
exports.resetAllDailyEarnings = async (req, res) => {
    try {
        const result = await Wallet.resetAllDailyEarnings();
        
        res.status(200).json({
            success: true,
            message: `Daily earnings reset for ${result.modifiedCount} providers`,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error resetting daily earnings',
            error: error.message
        });
    }
};

// @desc    Reset all provider monthly earnings (Admin only)
// @route   POST /api/wallet/reset-monthly-earnings
// @access  Private (Admin)
exports.resetAllMonthlyEarnings = async (req, res) => {
    try {
        const result = await Wallet.resetAllMonthlyEarnings();
        
        res.status(200).json({
            success: true,
            message: `Monthly earnings reset for ${result.modifiedCount} providers`,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error resetting monthly earnings',
            error: error.message
        });
    }
};

// @desc    Get user's wallet
// @route   GET /api/wallet/my-wallet
// @access  Private
exports.getMyWallet = async (req, res) => {
    try {
        let wallet = await Wallet.findOne({ user: req.user._id });

        if (!wallet) {
            const providerRoles = ['hospital', 'clinic', 'medical'];
            const userModel = providerRoles.includes(req.user?.role) ? 'User' : 'AppUser';
            wallet = await Wallet.create({ user: req.user._id, userModel });
        }

        res.status(200).json({
            success: true,
            data: {
                // Balance Summary (Top)
                balances: {
                    coins: wallet.totalCoins,
                    rupees: wallet.rupeeBalance,
                    lockedCoins: wallet.lockedCoins
                },
                // Lifetime Stats
                lifetime: {
                    coinsEarned: wallet.lifetimeEarned,
                    coinsSpent: wallet.lifetimeSpent,
                    rupeesEarned: wallet.lifetimeRupeesEarned || 0,
                    rupeesWithdrawn: wallet.lifetimeRupeesWithdrawn || 0
                },
                // Full wallet object
                wallet: wallet
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet',
            error: error.message
        });
    }
};

// @desc    Get wallet transactions
// @route   GET /api/wallet/transactions
// @access  Private
exports.getTransactions = async (req, res) => {
    try {
        const { type, source, page = 1, limit = 20 } = req.query;

        const wallet = await Wallet.findOne({ user: req.user._id });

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
        res.status(500).json({
            success: false,
            message: 'Error fetching transactions',
            error: error.message
        });
    }
};

// @desc    Generate referral code for user
// @route   POST /api/wallet/generate-referral
// @access  Private
exports.generateReferralCode = async (req, res) => {
    try {
        const user = await AppUser.findById(req.user._id);
        
        // Generate unique referral code
        const referralCode = `${user.name.substring(0, 3).toUpperCase()}${user._id.toString().substring(0, 6).toUpperCase()}`;

        res.status(200).json({
            success: true,
            data: {
                referralCode,
                shareMessage: `Join Mother Teresa Healthcare using my referral code ${referralCode} and get 20 bonus coins!`
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error generating referral code',
            error: error.message
        });
    }
};

// @desc    Apply referral code during signup
// @route   POST /api/wallet/apply-referral
// @access  Private
exports.applyReferral = async (req, res) => {
    try {
        const { referralCode } = req.body;
        const userId = req.user._id;

        if (!referralCode) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a referral code'
            });
        }

        // Check if user already used a referral
        const existingReferral = await Referral.findOne({ referred: userId });
        if (existingReferral) {
            return res.status(400).json({
                success: false,
                message: 'You have already used a referral code'
            });
        }

        // Find referrer by extracting user ID from code
        const referrerIdPart = referralCode.substring(3).toLowerCase();
        const referrer = await AppUser.findOne({
            _id: { $regex: `^${referrerIdPart}`, $options: 'i' }
        });

        if (!referrer) {
            return res.status(404).json({
                success: false,
                message: 'Invalid referral code'
            });
        }

        if (referrer._id.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: 'You cannot use your own referral code'
            });
        }

        // Create referral record
        const referral = await Referral.create({
            referrer: referrer._id,
            referred: userId,
            referralCode,
            status: 'completed',
            conditionMet: true,
            conditionMetDate: new Date()
        });

        // Get or create wallets
        let referrerWallet = await Wallet.findOne({ user: referrer._id });
        if (!referrerWallet) {
            referrerWallet = await Wallet.create({ user: referrer._id });
        }

        let userWallet = await Wallet.findOne({ user: userId });
        if (!userWallet) {
            userWallet = await Wallet.create({ user: userId });
        }

        // Add coins to referrer
        await referrerWallet.addCoins(
            referral.referralBonus,
            'referral',
            `Referral bonus for inviting ${req.user.name}`,
            referral._id.toString()
        );

        // Add coins to referred user
        await userWallet.addCoins(
            referral.joinBonus,
            'referral',
            `Welcome bonus through referral code ${referralCode}`,
            referral._id.toString()
        );

        res.status(200).json({
            success: true,
            message: `Congratulations! You received ${referral.joinBonus} bonus coins`,
            data: {
                coinsReceived: referral.joinBonus,
                totalCoins: userWallet.totalCoins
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

// @desc    Get referral stats
// @route   GET /api/wallet/referral-stats
// @access  Private
exports.getReferralStats = async (req, res) => {
    try {
        const userId = req.user._id;

        const totalReferrals = await Referral.countDocuments({ referrer: userId });
        const completedReferrals = await Referral.countDocuments({ 
            referrer: userId, 
            status: 'completed' 
        });
        
        const referrals = await Referral.find({ referrer: userId })
            .populate('referred', 'name email createdAt')
            .sort({ createdAt: -1 });

        const totalCoinsEarned = referrals.reduce((sum, ref) => sum + ref.coinsEarned, 0);

        res.status(200).json({
            success: true,
            data: {
                totalReferrals,
                completedReferrals,
                pendingReferrals: totalReferrals - completedReferrals,
                totalCoinsEarned,
                referrals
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

// @desc    Admin: Add coins to user
// @route   POST /api/wallet/add-coins
// @access  Private (Admin)
exports.addCoinsToUser = async (req, res) => {
    try {
        const { userId, amount, description } = req.body;

        if (!userId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide userId and amount'
            });
        }

        let wallet = await Wallet.findOne({ user: userId });
        if (!wallet) {
            wallet = await Wallet.create({ user: userId });
        }

        await wallet.addCoins(
            amount,
            'admin',
            description || 'Coins added by admin',
            req.user._id
        );

        res.status(200).json({
            success: true,
            message: 'Coins added successfully',
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding coins',
            error: error.message
        });
    }
};

// @desc    Admin: Deduct coins from user
// @route   POST /api/wallet/deduct-coins
// @access  Private (Admin)
exports.deductCoinsFromUser = async (req, res) => {
    try {
        const { userId, amount, description } = req.body;

        if (!userId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide userId and amount'
            });
        }

        const wallet = await Wallet.findOne({ user: userId });
        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        await wallet.deductCoins(
            amount,
            'admin',
            description || 'Coins deducted by admin',
            req.user._id
        );

        res.status(200).json({
            success: true,
            message: 'Coins deducted successfully',
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || 'Error deducting coins',
            error: error.message
        });
    }
};

// @desc    Admin: Get all wallets
// @route   GET /api/wallet/admin/all
// @access  Private (Admin)
exports.getAllWallets = async (req, res) => {
    try {
        const { search, page = 1, limit = 20 } = req.query;

        let query = {};
        
        if (search) {
            const userSearch = await AppUser.find({
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                    { phone: { $regex: search, $options: 'i' } }
                ]
            }).select('_id');
            
            const userIds = userSearch.map(user => user._id);
            query.user = { $in: userIds };
        }

        const wallets = await Wallet.find(query)
            .populate('user', 'name email phone')
            .sort({ totalCoins: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Wallet.countDocuments(query);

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
            message: 'Error fetching wallets',
            error: error.message
        });
    }
};

// @desc    Admin: Get wallet by user ID
// @route   GET /api/wallet/admin/:userId
// @access  Private (Admin)
exports.getWalletByUserId = async (req, res) => {
    try {
        const wallet = await Wallet.findOne({ user: req.params.userId })
            .populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        res.status(200).json({
            success: true,
            data: wallet
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet',
            error: error.message
        });
    }
};

// @desc    Admin: Get wallet statistics
// @route   GET /api/wallet/admin/stats
// @access  Private (Admin)
exports.getWalletStats = async (req, res) => {
    try {
        console.log('getWalletStats called - Starting...');
        
        const totalWallets = await Wallet.countDocuments();
        console.log('Total wallets:', totalWallets);
        
        // Initialize with defaults
        let totalCoinsInSystem = 0;
        let totalLockedCoins = 0;
        let lifetimeEarned = 0;
        let lifetimeSpent = 0;
        
        // If no wallets exist, return zero stats
        if (totalWallets === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    totalWallets: 0,
                    totalCoinsInSystem: 0,
                    totalLockedCoins: 0,
                    lifetimeEarned: 0,
                    lifetimeSpent: 0,
                    avgCoinsPerWallet: 0
                }
            });
        }
        
        // Perform all aggregations in one query for better performance
        const statsResult = await Wallet.aggregate([
            {
                $group: {
                    _id: null,
                    totalCoins: { $sum: "$totalCoins" },
                    lockedCoins: { $sum: "$lockedCoins" },
                    earned: { $sum: "$lifetimeEarned" },
                    spent: { $sum: "$lifetimeSpent" }
                }
            }
        ]);
        
        if (statsResult && statsResult.length > 0) {
            totalCoinsInSystem = statsResult[0].totalCoins || 0;
            totalLockedCoins = statsResult[0].lockedCoins || 0;
            lifetimeEarned = statsResult[0].earned || 0;
            lifetimeSpent = statsResult[0].spent || 0;
        }

        const avgCoinsPerWallet = totalWallets > 0 
            ? totalCoinsInSystem / totalWallets 
            : 0;

        console.log('Wallet stats calculated successfully');

        res.status(200).json({
            success: true,
            data: {
                totalWallets,
                totalCoinsInSystem,
                totalLockedCoins,
                lifetimeEarned,
                lifetimeSpent,
                avgCoinsPerWallet: Math.round(avgCoinsPerWallet * 100) / 100
            }
        });
    } catch (error) {
        console.error('Error in getWalletStats:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet statistics',
            error: error.message
        });
    }
};

// @desc    Admin: Get recent wallet transactions
// @route   GET /api/wallet/admin/transactions
// @access  Private (Admin)
exports.getRecentTransactions = async (req, res) => {
    try {
        const { page = 1, limit = 20, type, source } = req.query;

        // Find wallets that have transactions
        let wallets = await Wallet.find({ "transactions.0": { $exists: true } })
            .populate('user', 'name email');

        // Flatten all transactions
        let allTransactions = [];
        wallets.forEach(wallet => {
            wallet.transactions.forEach(transaction => {
                allTransactions.push({
                    _id: transaction._id,
                    type: transaction.type,
                    amount: transaction.amount,
                    source: transaction.source,
                    description: transaction.description,
                    referenceId: transaction.referenceId,
                    balanceAfter: transaction.balanceAfter,
                    date: transaction.date,
                    user: wallet.user,
                    walletId: wallet._id
                });
            });
        });

        // Apply filters
        if (type) {
            allTransactions = allTransactions.filter(t => t.type === type);
        }
        
        if (source) {
            allTransactions = allTransactions.filter(t => t.source === source);
        }

        // Sort by date (newest first)
        allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedTransactions = allTransactions.slice(startIndex, endIndex);

        res.status(200).json({
            success: true,
            count: paginatedTransactions.length,
            total: allTransactions.length,
            page: parseInt(page),
            pages: Math.ceil(allTransactions.length / limit),
            data: {
                transactions: paginatedTransactions
            }
        });
    } catch (error) {
        console.error('Error in getRecentTransactions:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transactions',
            error: error.message
        });
    }
};

// @desc    Exchange coins to rupees (Admin only)
// @route   POST /api/wallet/admin/exchange-coins
// @access  Private/Admin
exports.exchangeCoinsToRupees = async (req, res) => {
    try {
        const { userId, coinAmount, paymentMethod, notes, userModel } = req.body;

        console.log('Exchange request received:', { userId, coinAmount, userModel });

        if (!userId || !coinAmount) {
            return res.status(400).json({
                success: false,
                message: 'User ID and coin amount are required'
            });
        }

        if (!userModel || !['AppUser', 'User'].includes(userModel)) {
            return res.status(400).json({
                success: false,
                message: 'Valid userModel (AppUser or User) is required'
            });
        }

        // Get current conversion rate
        let currentRate;
        try {
            currentRate = await ConversionRate.getCurrentRate();
            console.log('Current conversion rate:', currentRate);
        } catch (rateError) {
            console.error('Error getting conversion rate:', rateError);
            return res.status(500).json({
                success: false,
                message: 'Failed to get conversion rate',
                error: rateError.message
            });
        }

        // Calculate rupee amount based on dynamic rate
        const rupeeAmount = (coinAmount / currentRate.coinValue) * currentRate.rupeeValue;
        const roundedRupeeAmount = Math.round(rupeeAmount * 100) / 100; // Round to 2 decimal places

        // Get user's wallet or create if doesn't exist
        let wallet = await Wallet.findOne({ user: userId });
        
        if (!wallet) {
            console.log('Wallet not found, creating new wallet for user:', userId);
            wallet = await Wallet.create({ 
                user: userId,
                totalCoins: 0,
                transactions: []
            });
        }

        console.log('Wallet found/created:', { totalCoins: wallet.totalCoins, userId });

        // Check if user has enough coins
        if (wallet.totalCoins < coinAmount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient coins. User has ${wallet.totalCoins} coins, but ${coinAmount} coins are required`
            });
        }

        // Deduct coins from user's wallet
        wallet.totalCoins -= coinAmount;
        wallet.lifetimeSpent = (wallet.lifetimeSpent || 0) + coinAmount;
        
        // Add rupees to user's wallet (Digital Payment)
        wallet.rupeeBalance = (wallet.rupeeBalance || 0) + roundedRupeeAmount;
        wallet.lifetimeRupeesEarned = (wallet.lifetimeRupeesEarned || 0) + roundedRupeeAmount;
        
        const adminId = req.admin?._id || req.admin?.id;
        console.log('Admin ID:', adminId);
        
        // Add coin debit transaction
        wallet.transactions.push({
            type: 'debit',
            amount: coinAmount,
            currency: 'coins',
            source: 'coin_exchange',
            description: `${coinAmount} coins exchanged for ₹${roundedRupeeAmount} at rate ${currentRate.coinValue}:${currentRate.rupeeValue}`,
            balanceAfter: wallet.totalCoins,
            referenceId: adminId
        });

        // Add rupee credit transaction
        wallet.transactions.push({
            type: 'credit',
            amount: roundedRupeeAmount,
            currency: 'rupees',
            source: 'coin_exchange',
            description: `₹${roundedRupeeAmount} credited from ${coinAmount} coins exchange at rate ${currentRate.coinValue}:${currentRate.rupeeValue}`,
            balanceAfter: wallet.rupeeBalance,
            referenceId: adminId
        });

        await wallet.save();
        console.log('Wallet saved successfully - Coins deducted, Rupees added');

        // Create exchange record
        const exchange = await CoinExchange.create({
            user: userId,
            userModel: userModel,
            admin: adminId,
            coinAmount,
            rupeeAmount: roundedRupeeAmount,
            conversionRate: `${currentRate.coinValue}:${currentRate.rupeeValue}`,
            status: 'completed',
            paymentMethod: paymentMethod || 'cash',
            notes: notes || 'Cash payment'
        });

        console.log('Exchange record created:', exchange._id);

        // Populate user details for response
        const populatedExchange = await CoinExchange.findById(exchange._id)
            .populate('user', 'name email phone')
            .populate('admin', 'name email');

        res.status(200).json({
            success: true,
            message: `Successfully exchanged ${coinAmount} coins for ₹${roundedRupeeAmount}. Rupees added to wallet.`,
            data: {
                exchange: populatedExchange,
                newCoinBalance: wallet.totalCoins,
                newRupeeBalance: wallet.rupeeBalance
            }
        });
    } catch (error) {
        console.error('Error in exchangeCoinsToRupees:', error.message);
        console.error('Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error exchanging coins',
            error: error.message
        });
    }
};

// @desc    Get coin exchange history (Admin only)
// @route   GET /api/wallet/admin/exchange-history
// @access  Private/Admin
exports.getCoinExchangeHistory = async (req, res) => {
    try {
        const { page = 1, limit = 20, userId, status } = req.query;

        let query = {};
        
        if (userId) {
            query.user = userId;
        }
        
        if (status) {
            query.status = status;
        }

        const exchanges = await CoinExchange.find(query)
            .populate('user', 'name email phone')
            .populate('admin', 'name email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .lean()
            .exec();

        const count = await CoinExchange.countDocuments(query);

        res.status(200).json({
            success: true,
            data: exchanges || [],
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            total: count
        });
    } catch (error) {
        console.error('Error in getCoinExchangeHistory:', error);
        console.error('Error details:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error fetching exchange history',
            error: error.message
        });
    }
};

// @desc    Get exchange statistics (Admin only)
// @route   GET /api/wallet/admin/exchange-stats
// @access  Private/Admin
exports.getExchangeStats = async (req, res) => {
    try {
        const stats = await CoinExchange.aggregate([
            {
                $group: {
                    _id: null,
                    totalExchanges: { $sum: 1 },
                    totalCoinsExchanged: { $sum: '$coinAmount' },
                    totalRupeesGiven: { $sum: '$rupeeAmount' }
                }
            }
        ]);

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const todayStats = await CoinExchange.aggregate([
            {
                $match: {
                    createdAt: { $gte: todayStart }
                }
            },
            {
                $group: {
                    _id: null,
                    todayExchanges: { $sum: 1 },
                    todayCoinsExchanged: { $sum: '$coinAmount' },
                    todayRupeesGiven: { $sum: '$rupeeAmount' }
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                overall: stats[0] || {
                    totalExchanges: 0,
                    totalCoinsExchanged: 0,
                    totalRupeesGiven: 0
                },
                today: todayStats[0] || {
                    todayExchanges: 0,
                    todayCoinsExchanged: 0,
                    todayRupeesGiven: 0
                }
            }
        });
    } catch (error) {
        console.error('Error in getExchangeStats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching exchange statistics',
            error: error.message
        });
    }
};

// @desc    Search all users (AppUser and User) for coin exchange
// @route   GET /api/wallet/admin/search-users
// @access  Private/Admin
exports.searchUsersForExchange = async (req, res) => {
    try {
        const { search, limit = 50 } = req.query;

        let appUsersQuery = {};
        let usersQuery = {};

        // If search term is provided, filter by it
        if (search && search.trim()) {
            const searchRegex = { $regex: search, $options: 'i' };
            appUsersQuery = {
                $or: [
                    { name: searchRegex },
                    { email: searchRegex },
                    { phone: searchRegex }
                ]
            };
            usersQuery = {
                $or: [
                    { name: searchRegex },
                    { email: searchRegex },
                    { phone: searchRegex }
                ]
            };
        }
        
        // Get AppUsers
        const appUsers = await AppUser.find(appUsersQuery)
        .select('name email phone')
        .populate('wallet', 'totalCoins')
        .limit(parseInt(limit))
        .lean();

        // Add userModel field to identify type
        const appUsersWithType = appUsers.map(user => ({
            ...user,
            userModel: 'AppUser',
            userType: 'App User'
        }));

        // Get Users (Hospital/Clinic/Medical)
        const users = await User.find(usersQuery)
        .select('name email phone role')
        .limit(parseInt(limit))
        .lean();

        // For Users, we need to find or create wallet
        const usersWithWallet = await Promise.all(users.map(async (user) => {
            let wallet = await Wallet.findOne({ user: user._id });
            
            // Get user type based on role
            let userType = 'User';
            if (user.role === 'hospital') userType = 'Hospital';
            else if (user.role === 'clinic') userType = 'Clinic';
            else if (user.role === 'medical') userType = 'Medical Store';

            return {
                ...user,
                wallet: wallet ? { totalCoins: wallet.totalCoins } : { totalCoins: 0 },
                userModel: 'User',
                userType
            };
        }));

        // Return separately for table display
        res.status(200).json({
            success: true,
            count: appUsersWithType.length + usersWithWallet.length,
            data: {
                appUsers: appUsersWithType.sort((a, b) => a.name.localeCompare(b.name)),
                users: usersWithWallet.sort((a, b) => a.name.localeCompare(b.name))
            }
        });
    } catch (error) {
        console.error('Error in searchUsersForExchange:', error);
        res.status(500).json({
            success: false,
            message: 'Error searching users',
            error: error.message
        });
    }
};

// @desc    Request withdrawal (User)
// @route   POST /api/wallet/request-withdrawal
// @access  Private/AppUser
exports.requestWithdrawal = async (req, res) => {
    try {
        const { amount, paymentMethod, upiId, bankDetails } = req.body;
        const userId = req.user._id;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        if (!paymentMethod || !['upi', 'bank_transfer', 'cash'].includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid payment method (upi, bank_transfer, or cash)'
            });
        }

        // Validate payment details
        if (paymentMethod === 'upi' && !upiId) {
            return res.status(400).json({
                success: false,
                message: 'UPI ID is required for UPI withdrawal'
            });
        }

        if (paymentMethod === 'bank_transfer' && (!bankDetails || !bankDetails.accountNumber || !bankDetails.ifscCode)) {
            return res.status(400).json({
                success: false,
                message: 'Bank account details are required for bank transfer'
            });
        }

        // Get user's wallet
        let wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Check if user has enough rupee balance
        if (wallet.rupeeBalance < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient rupee balance. Available: ₹${wallet.rupeeBalance}`
            });
        }

        // Create withdrawal request
        const withdrawal = {
            amount,
            paymentMethod,
            upiId: paymentMethod === 'upi' ? upiId : undefined,
            bankDetails: paymentMethod === 'bank_transfer' ? bankDetails : undefined,
            status: 'pending',
            requestedAt: new Date()
        };

        wallet.withdrawals.push(withdrawal);
        await wallet.save();

        res.status(200).json({
            success: true,
            message: 'Withdrawal request submitted successfully. It will be processed soon.',
            data: {
                withdrawal: wallet.withdrawals[wallet.withdrawals.length - 1],
                currentBalance: wallet.rupeeBalance
            }
        });
    } catch (error) {
        console.error('Error in requestWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating withdrawal request',
            error: error.message
        });
    }
};

// @desc    Get user's withdrawal requests
// @route   GET /api/wallet/my-withdrawals
// @access  Private/AppUser
exports.getMyWithdrawals = async (req, res) => {
    try {
        const userId = req.user._id;
        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        res.status(200).json({
            success: true,
            data: wallet.withdrawals.sort((a, b) => b.requestedAt - a.requestedAt)
        });
    } catch (error) {
        console.error('Error in getMyWithdrawals:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching withdrawals',
            error: error.message
        });
    }
};

// @desc    Get all withdrawal requests (Admin)
// @route   GET /api/wallet/admin/withdrawals
// @access  Private/Admin
exports.getAllWithdrawals = async (req, res) => {
    try {
        const { status, page = 1, limit = 20, startDate, endDate } = req.query;

        let query = {};
        if (status) {
            query = { 'withdrawals.status': status };
        }

        const wallets = await Wallet.find(query)
            .populate('user', 'name email phone')
            .lean();

        // Extract and flatten all withdrawals
        let allWithdrawals = [];
        wallets.forEach(wallet => {
            if (wallet.withdrawals && wallet.withdrawals.length > 0) {
                wallet.withdrawals.forEach(withdrawal => {
                    if (!status || withdrawal.status === status) {
                        // Date filtering
                        let includeWithdrawal = true;
                        if (startDate || endDate) {
                            const withdrawalDate = new Date(withdrawal.requestedAt);
                            if (startDate) {
                                const start = new Date(startDate);
                                if (withdrawalDate < start) includeWithdrawal = false;
                            }
                            if (endDate) {
                                const end = new Date(endDate);
                                end.setHours(23, 59, 59, 999);
                                if (withdrawalDate > end) includeWithdrawal = false;
                            }
                        }
                        
                        if (includeWithdrawal) {
                            allWithdrawals.push({
                                ...withdrawal,
                                userId: wallet.user._id,
                                userName: wallet.user.name,
                                userEmail: wallet.user.email,
                                userPhone: wallet.user.phone,
                                walletId: wallet._id
                            });
                        }
                    }
                });
            }
        });

        // Sort by requested date
        allWithdrawals.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

        // Pagination
        const skip = (page - 1) * limit;
        const paginatedWithdrawals = allWithdrawals.slice(skip, skip + parseInt(limit));

        res.status(200).json({
            success: true,
            count: paginatedWithdrawals.length,
            total: allWithdrawals.length,
            page: parseInt(page),
            pages: Math.ceil(allWithdrawals.length / limit),
            data: paginatedWithdrawals
        });
    } catch (error) {
        console.error('Error in getAllWithdrawals:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching withdrawals',
            error: error.message
        });
    }
};

// @desc    Approve/Process withdrawal (Admin)
// @route   PUT /api/wallet/admin/withdrawal/:walletId/:withdrawalId/approve
// @access  Private/Admin
exports.approveWithdrawal = async (req, res) => {
    try {
        const { walletId, withdrawalId } = req.params;
        const { transactionId, remarks } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const withdrawal = wallet.withdrawals.id(withdrawalId);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Withdrawal is already ${withdrawal.status}`
            });
        }

        // Check if wallet has enough balance
        if (wallet.rupeeBalance < withdrawal.amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient wallet balance'
            });
        }

        // Deduct rupees from wallet
        wallet.rupeeBalance -= withdrawal.amount;
        wallet.lifetimeRupeesWithdrawn = (wallet.lifetimeRupeesWithdrawn || 0) + withdrawal.amount;

        // Add withdrawal transaction
        wallet.transactions.push({
            type: 'debit',
            amount: withdrawal.amount,
            currency: 'rupees',
            source: 'withdrawal',
            description: `₹${withdrawal.amount} withdrawn via ${withdrawal.paymentMethod}${transactionId ? ` (Txn: ${transactionId})` : ''}`,
            balanceAfter: wallet.rupeeBalance,
            referenceId: withdrawalId
        });

        // Update withdrawal status
        withdrawal.status = 'completed';
        withdrawal.processedAt = new Date();
        withdrawal.processedBy = adminId;
        withdrawal.transactionId = transactionId;
        withdrawal.remarks = remarks;

        await wallet.save();

        res.status(200).json({
            success: true,
            message: `Withdrawal of ₹${withdrawal.amount} approved successfully`,
            data: {
                withdrawal,
                newBalance: wallet.rupeeBalance
            }
        });
    } catch (error) {
        console.error('Error in approveWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: 'Error approving withdrawal',
            error: error.message
        });
    }
};

// @desc    Reject withdrawal (Admin)
// @route   PUT /api/wallet/admin/withdrawal/:walletId/:withdrawalId/reject
// @access  Private/Admin
exports.rejectWithdrawal = async (req, res) => {
    try {
        const { walletId, withdrawalId } = req.params;
        const { remarks } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const withdrawal = wallet.withdrawals.id(withdrawalId);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Withdrawal is already ${withdrawal.status}`
            });
        }

        // Update withdrawal status
        withdrawal.status = 'rejected';
        withdrawal.processedAt = new Date();
        withdrawal.processedBy = adminId;
        withdrawal.remarks = remarks || 'Rejected by admin';

        await wallet.save();

        res.status(200).json({
            success: true,
            message: 'Withdrawal request rejected',
            data: withdrawal
        });
    } catch (error) {
        console.error('Error in rejectWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: 'Error rejecting withdrawal',
            error: error.message
        });
    }
};

// ======================
// Coin Exchange Requests
// ======================

// @desc    Request coin to rupee exchange (User/AppUser)
// @route   POST /api/wallet/request-coin-exchange
// @access  Private (AppUser/User Auth)
exports.requestCoinExchange = async (req, res) => {
    try {
        const { coinsToExchange, coins } = req.body;
        const coinsAmount = coinsToExchange || coins; // Accept both field names

        if (!coinsAmount || coinsAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid number of coins to exchange'
            });
        }

        // Get user's wallet
        const wallet = await Wallet.findOne({ user: req.user._id });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Check if user has enough coins
        if (wallet.totalCoins < coinsAmount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient coins. You have ${wallet.totalCoins} coins available`
            });
        }

        // Get current conversion rate
        const conversionRate = await ConversionRate.findOne({ isActive: true });

        if (!conversionRate || !conversionRate.coinValue || !conversionRate.rupeeValue) {
            return res.status(400).json({
                success: false,
                message: 'No active conversion rate found. Please contact admin to set up conversion rate.'
            });
        }

        // Calculate conversion: coinValue coins = rupeeValue rupees
        const coinsPerRupee = conversionRate.coinValue / conversionRate.rupeeValue;
        const expectedRupees = Math.floor((coinsAmount / coinsPerRupee) * 100) / 100;

        // Create exchange request
        wallet.coinExchangeRequests.push({
            coinsToExchange: coinsAmount,
            conversionRate: coinsPerRupee,
            expectedRupees,
            status: 'pending'
        });

        await wallet.save();

        res.status(201).json({
            success: true,
            message: 'Coin exchange request submitted successfully',
            data: {
                coinsToExchange: coinsAmount,
                expectedRupees,
                conversionRate: coinsPerRupee,
                status: 'pending'
            }
        });
    } catch (error) {
        console.error('Error in requestCoinExchange:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating coin exchange request',
            error: error.message
        });
    }
};

// @desc    Get my coin exchange requests
// @route   GET /api/wallet/my-coin-exchange-requests
// @access  Private (AppUser/User Auth)
exports.getMyCoinExchangeRequests = async (req, res) => {
    try {
        const { status } = req.query;

        const wallet = await Wallet.findOne({ user: req.user._id });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        let requests = wallet.coinExchangeRequests;

        // Filter by status
        if (status) {
            requests = requests.filter(r => r.status === status);
        }

        // Sort by date (newest first)
        requests.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        console.error('Error in getMyCoinExchangeRequests:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching coin exchange requests',
            error: error.message
        });
    }
};

// @desc    Get all coin exchange requests (Admin)
// @route   GET /api/wallet/admin/coin-exchange-requests
// @access  Private (Admin Auth)
exports.getAllCoinExchangeRequests = async (req, res) => {
    try {
        const { status } = req.query;

        // Find all wallets with coin exchange requests
        const wallets = await Wallet.find({
            'coinExchangeRequests.0': { $exists: true }
        }).populate('user', 'name email phone');

        let allRequests = [];

        wallets.forEach(wallet => {
            wallet.coinExchangeRequests.forEach(request => {
                allRequests.push({
                    _id: request._id,
                    walletId: wallet._id,
                    user: wallet.user,
                    coinsToExchange: request.coinsToExchange,
                    conversionRate: request.conversionRate,
                    expectedRupees: request.expectedRupees,
                    status: request.status,
                    requestedAt: request.requestedAt,
                    processedAt: request.processedAt,
                    processedBy: request.processedBy,
                    actualRate: request.actualRate,
                    actualRupees: request.actualRupees,
                    remarks: request.remarks
                });
            });
        });

        // Filter by status
        if (status) {
            allRequests = allRequests.filter(r => r.status === status);
        }

        // Sort by date (newest first)
        allRequests.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

        res.status(200).json({
            success: true,
            count: allRequests.length,
            data: allRequests
        });
    } catch (error) {
        console.error('Error in getAllCoinExchangeRequests:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching coin exchange requests',
            error: error.message
        });
    }
};

// @desc    Approve coin exchange request (Admin)
// @route   PUT /api/wallet/admin/coin-exchange-requests/:walletId/:requestId/approve
// @access  Private (Admin Auth)
exports.approveCoinExchangeRequest = async (req, res) => {
    try {
        const { walletId, requestId } = req.params;
        const { actualRate, remarks } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const request = wallet.coinExchangeRequests.id(requestId);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Coin exchange request not found'
            });
        }

        if (request.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Request is already ${request.status}`
            });
        }

        // Check if user still has enough coins
        if (wallet.totalCoins < request.coinsToExchange) {
            return res.status(400).json({
                success: false,
                message: 'User does not have enough coins for this exchange'
            });
        }

        // Use actual rate if provided, otherwise use requested rate
        const rate = actualRate || request.conversionRate;
        const actualRupees = Math.floor((request.coinsToExchange / rate) * 100) / 100;

        // Deduct coins
        wallet.totalCoins -= request.coinsToExchange;
        wallet.lifetimeSpent += request.coinsToExchange;

        // Add rupees
        wallet.rupeeBalance += actualRupees;
        wallet.lifetimeRupeesEarned += actualRupees;

        // Add transactions
        wallet.transactions.push({
            type: 'debit',
            amount: request.coinsToExchange,
            currency: 'coins',
            source: 'coin_exchange',
            description: `Exchanged ${request.coinsToExchange} coins to ₹${actualRupees}`,
            referenceId: requestId.toString(),
            balanceAfter: wallet.totalCoins
        });

        wallet.transactions.push({
            type: 'credit',
            amount: actualRupees,
            currency: 'rupees',
            source: 'coin_exchange',
            description: `Received ₹${actualRupees} from ${request.coinsToExchange} coins`,
            referenceId: requestId.toString(),
            balanceAfter: wallet.rupeeBalance
        });

        // Update request status
        request.status = 'approved';
        request.processedAt = new Date();
        request.processedBy = adminId;
        request.actualRate = rate;
        request.actualRupees = actualRupees;
        request.remarks = remarks;

        await wallet.save();

        // Create CoinExchange record
        await CoinExchange.create({
            user: wallet.user._id,
            userModel: 'AppUser',
            admin: adminId,
            coinAmount: request.coinsToExchange,
            rupeeAmount: actualRupees,
            conversionRate: `${rate}:1`,
            status: 'completed'
        });

        res.status(200).json({
            success: true,
            message: 'Coin exchange request approved successfully',
            data: {
                coinsDeducted: request.coinsToExchange,
                rupeesAdded: actualRupees,
                conversionRate: rate,
                newCoinBalance: wallet.totalCoins,
                newRupeeBalance: wallet.rupeeBalance
            }
        });
    } catch (error) {
        console.error('Error in approveCoinExchangeRequest:', error);
        res.status(500).json({
            success: false,
            message: 'Error approving coin exchange request',
            error: error.message
        });
    }
};

// @desc    Reject coin exchange request (Admin)
// @route   PUT /api/wallet/admin/coin-exchange-requests/:walletId/:requestId/reject
// @access  Private (Admin Auth)
exports.rejectCoinExchangeRequest = async (req, res) => {
    try {
        const { walletId, requestId } = req.params;
        const { remarks } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const request = wallet.coinExchangeRequests.id(requestId);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Coin exchange request not found'
            });
        }

        if (request.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Request is already ${request.status}`
            });
        }

        // Update request status
        request.status = 'rejected';
        request.processedAt = new Date();
        request.processedBy = adminId;
        request.remarks = remarks || 'Rejected by admin';

        await wallet.save();

        res.status(200).json({
            success: true,
            message: 'Coin exchange request rejected',
            data: request
        });
    } catch (error) {
        console.error('Error in rejectCoinExchangeRequest:', error);
        res.status(500).json({
            success: false,
            message: 'Error rejecting coin exchange request',
            error: error.message
        });
    }
};
// ======================
// Coin Transfer (P2P)
// ======================

// @desc    Transfer coins to another user (AppUser or User)
// @route   POST /api/wallet/transfer-coins
// @access  Private (AppUser/User Auth)
exports.transferCoins = async (req, res) => {
    try {
        const { receiverEmail, receiverUniqueId, amount, note } = req.body;
        const senderId = req.user._id;

        // Validation - at least one identifier required
        if ((!receiverEmail && !receiverUniqueId) || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide receiver email or unique ID, and amount'
            });
        }

        if (amount < 1) {
            return res.status(400).json({
                success: false,
                message: 'Transfer amount must be at least 1 coin'
            });
        }

        // Get sender's subscription wallet
        const senderWallet = await SubscriptionWallet.findOne({ user: senderId });
        if (!senderWallet) {
            return res.status(404).json({
                success: false,
                message: 'Subscription wallet not found. Please purchase a subscription first.'
            });
        }

        // Check sufficient balance
        if (senderWallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient coins. You have ${senderWallet.balance} coins available`
            });
        }

        // Find receiver (check both AppUser and User models)
        // Try by uniqueID first (if provided), then by email
        let receiver = null;
        let receiverModel = null;
        
        // Priority 1: Search by uniqueID (only in User model - providers)
        if (receiverUniqueId) {
            receiver = await User.findOne({ uniqueID: receiverUniqueId });
            if (receiver) {
                receiverModel = 'User';
            }
        }
        
        // Priority 2: Search by email (if uniqueID not found or not provided)
        if (!receiver && receiverEmail) {
            receiver = await AppUser.findOne({ email: receiverEmail });
            if (receiver) receiverModel = 'AppUser';
            
            if (!receiver) {
                receiver = await User.findOne({ email: receiverEmail });
                if (receiver) receiverModel = 'User';
            }
        }

        if (!receiver) {
            const searchedBy = receiverUniqueId ? 'unique ID' : 'email';
            return res.status(404).json({
                success: false,
                message: `Receiver not found with this ${searchedBy}`
            });
        }

        // Check if sending to self
        if (receiver._id.toString() === senderId) {
            return res.status(400).json({
                success: false,
                message: 'You cannot transfer coins to yourself'
            });
        }

        // Get or create receiver's wallet (hospital/clinic still use OLD wallet for receiving)
        let receiverWallet = await Wallet.findOne({ user: receiver._id });
        if (!receiverWallet) {
            receiverWallet = await Wallet.create({ 
                user: receiver._id,
                userModel: 'User' // Important: Required for settlement to find provider wallets
            });
        }

        // Store balances before transfer
        const senderBalanceBefore = senderWallet.balance;
        const receiverBalanceBefore = receiverWallet.totalCoins;

        // Deduct from sender using SubscriptionWallet method
        await senderWallet.deductForService(
            amount,
            `Transferred ${amount} coins to ${receiver.name}`,
            receiver._id.toString()
        );

        // Add to receiver (hospital/clinic)
        receiverWallet.totalCoins += amount;
        receiverWallet.lifetimeEarned += amount;

        // Generate unique transaction ID
        const transactionId = `CT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        // Create transfer record
        const transfer = await CoinTransfer.create({
            sender: senderId,
            senderModel: 'AppUser',
            receiver: receiver._id,
            receiverModel,
            amount,
            note: note || '',
            status: 'completed',
            transactionId,
            senderBalanceBefore,
            senderBalanceAfter: senderWallet.balance,
            receiverBalanceBefore,
            receiverBalanceAfter: receiverWallet.totalCoins
        });

        // Add transaction to receiver wallet only (sender already tracked in SubscriptionWallet)
        receiverWallet.transactions.push({
            type: 'credit',
            amount,
            currency: 'coins',
            source: 'admin',
            description: `Received ${amount} coins from ${req.user.name || 'User'}`,
            referenceId: transfer.transactionId,
            balanceAfter: receiverWallet.totalCoins
        });

        // Save receiver wallet (sender already saved in deductForService)
        await receiverWallet.save();

        res.status(200).json({
            success: true,
            message: `Successfully transferred ${amount} coins to ${receiver.name}`,
            data: {
                transactionId: transfer.transactionId,
                amount,
                receiver: {
                    name: receiver.name,
                    email: receiver.email,
                    uniqueID: receiver.uniqueID || null,
                    role: receiver.role || null
                },
                yourBalance: senderWallet.balance,
                timestamp: transfer.createdAt
            }
        });
    } catch (error) {
        console.error('Error in transferCoins:', error);
        res.status(500).json({
            success: false,
            message: 'Error transferring coins',
            error: error.message
        });
    }
};

// @desc    Get all transfers (sent + received)
// @route   GET /api/wallet/my-transfers
// @access  Private (AppUser/User Auth)
exports.getMyTransfers = async (req, res) => {
    try {
        const userId = req.user._id;
        const { page = 1, limit = 20 } = req.query;

        const skip = (page - 1) * limit;

        // Get sent and received transfers
        const transfers = await CoinTransfer.find({
            $or: [{ sender: userId }, { receiver: userId }]
        })
            .populate('sender', 'name email')
            .populate('receiver', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await CoinTransfer.countDocuments({
            $or: [{ sender: userId }, { receiver: userId }]
        });

        // Categorize transfers
        const categorized = transfers.map(transfer => ({
            ...transfer.toObject(),
            type: transfer.sender._id.toString() === userId ? 'sent' : 'received'
        }));

        res.status(200).json({
            success: true,
            count: transfers.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: categorized
        });
    } catch (error) {
        console.error('Error in getMyTransfers:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transfers',
            error: error.message
        });
    }
};

// @desc    Get sent transfers only
// @route   GET /api/wallet/sent-transfers
// @access  Private (AppUser/User Auth)
exports.getSentTransfers = async (req, res) => {
    try {
        const userId = req.user._id;
        const { page = 1, limit = 20 } = req.query;

        const skip = (page - 1) * limit;

        const transfers = await CoinTransfer.find({ sender: userId })
            .populate('receiver', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await CoinTransfer.countDocuments({ sender: userId });

        const totalSent = await CoinTransfer.aggregate([
            { $match: { sender: mongoose.Types.ObjectId(userId) } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        res.status(200).json({
            success: true,
            count: transfers.length,
            total,
            totalAmountSent: totalSent[0]?.total || 0,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: transfers
        });
    } catch (error) {
        console.error('Error in getSentTransfers:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching sent transfers',
            error: error.message
        });
    }
};

// @desc    Get received transfers only
// @route   GET /api/wallet/received-transfers
// @access  Private (AppUser/User Auth)
exports.getReceivedTransfers = async (req, res) => {
    try {
        const userId = req.user._id;
        const { page = 1, limit = 20 } = req.query;

        const skip = (page - 1) * limit;

        const transfers = await CoinTransfer.find({ receiver: userId })
            .populate('sender', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await CoinTransfer.countDocuments({ receiver: userId });

        const totalReceived = await CoinTransfer.aggregate([
            { $match: { receiver: mongoose.Types.ObjectId(userId) } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        res.status(200).json({
            success: true,
            count: transfers.length,
            total,
            totalAmountReceived: totalReceived[0]?.total || 0,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: transfers
        });
    } catch (error) {
        console.error('Error in getReceivedTransfers:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching received transfers',
            error: error.message
        });
    }
};

// ======================
// RUPEE WALLET MANAGEMENT (Admin)
// ======================

// @desc    Admin: Add rupees directly to user wallet (for referral bonus, promotional credits etc)
// @route   POST /api/wallet/admin/add-rupees
// @access  Private/Admin
exports.addRupeesToUser = async (req, res) => {
    try {
        const { userId, amount, description, source = 'admin' } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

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

        // Get or create wallet
        let wallet = await Wallet.findOne({ user: userId });
        if (!wallet) {
            wallet = await Wallet.create({ user: userId });
        }

        const referenceId = `ADMIN-CREDIT-${Date.now()}-${adminId}`;

        // Add rupees
        await wallet.addRupees(
            amount,
            source,
            description || `₹${amount} credited by admin`,
            referenceId
        );

        // Get user details for response
        const user = await AppUser.findById(userId).select('name email phone');

        res.status(200).json({
            success: true,
            message: `₹${amount} credited successfully to ${user?.name || 'user'}'s wallet`,
            data: {
                userId,
                userName: user?.name,
                amountCredited: amount,
                newBalance: wallet.rupeeBalance,
                transactionId: referenceId
            }
        });
    } catch (error) {
        console.error('Error in addRupeesToUser:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding rupees to wallet',
            error: error.message
        });
    }
};

// @desc    Admin: Deduct rupees from user wallet
// @route   POST /api/wallet/admin/deduct-rupees
// @access  Private/Admin
exports.deductRupeesFromUser = async (req, res) => {
    try {
        const { userId, amount, description, source = 'admin' } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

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

        const wallet = await Wallet.findOne({ user: userId });
        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found for this user'
            });
        }

        if (wallet.rupeeBalance < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient balance. User has ₹${wallet.rupeeBalance}`
            });
        }

        const referenceId = `ADMIN-DEBIT-${Date.now()}-${adminId}`;

        // Deduct rupees
        await wallet.deductRupees(
            amount,
            source,
            description || `₹${amount} deducted by admin`,
            referenceId
        );

        const user = await AppUser.findById(userId).select('name email phone');

        res.status(200).json({
            success: true,
            message: `₹${amount} deducted successfully from ${user?.name || 'user'}'s wallet`,
            data: {
                userId,
                userName: user?.name,
                amountDeducted: amount,
                newBalance: wallet.rupeeBalance,
                transactionId: referenceId
            }
        });
    } catch (error) {
        console.error('Error in deductRupeesFromUser:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error deducting rupees from wallet',
            error: error.message
        });
    }
};

// @desc    Admin: Bulk credit rupees to multiple users (for referral bonuses)
// @route   POST /api/wallet/admin/bulk-credit-rupees
// @access  Private/Admin
exports.bulkCreditRupees = async (req, res) => {
    try {
        const { credits } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        if (!credits || !Array.isArray(credits) || credits.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of credits [{userId, amount, description}]'
            });
        }

        const results = [];
        let successCount = 0;
        let failureCount = 0;

        for (const credit of credits) {
            try {
                const { userId, amount, description } = credit;

                if (!userId || !amount || amount <= 0) {
                    results.push({
                        userId,
                        success: false,
                        message: 'Invalid userId or amount'
                    });
                    failureCount++;
                    continue;
                }

                let wallet = await Wallet.findOne({ user: userId });
                if (!wallet) {
                    wallet = await Wallet.create({ user: userId });
                }

                const referenceId = `BULK-CREDIT-${Date.now()}-${adminId}`;

                await wallet.addRupees(
                    amount,
                    'admin',
                    description || `₹${amount} credited (bulk credit)`,
                    referenceId
                );

                results.push({
                    userId,
                    success: true,
                    amount,
                    newBalance: wallet.rupeeBalance
                });
                successCount++;
            } catch (err) {
                results.push({
                    userId: credit.userId,
                    success: false,
                    message: err.message
                });
                failureCount++;
            }
        }

        res.status(200).json({
            success: true,
            message: `Bulk credit completed. Success: ${successCount}, Failed: ${failureCount}`,
            data: {
                successCount,
                failureCount,
                results
            }
        });
    } catch (error) {
        console.error('Error in bulkCreditRupees:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing bulk credit',
            error: error.message
        });
    }
};

// ======================
// HOSPITAL PAYMENT APIS (Using Wallet Balance)
// ======================

// @desc    Use wallet balance to pay at hospital (for co-payments, treatments etc)
// @route   POST /api/wallet/pay-hospital
// @access  Private/AppUser
exports.payAtHospital = async (req, res) => {
    try {
        const { amount, hospitalId, hospitalName, serviceType, serviceDescription, appointmentId } = req.body;
        const userId = req.user._id;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        if (!serviceType) {
            return res.status(400).json({
                success: false,
                message: 'Please provide service type (consultation, treatment, diagnostic, pharmacy, other)'
            });
        }

        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Check balance (can use either rupees or coins based on preference)
        if (wallet.rupeeBalance < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient wallet balance. Available: ₹${wallet.rupeeBalance}`,
                data: {
                    availableBalance: wallet.rupeeBalance,
                    requiredAmount: amount
                }
            });
        }

        // Generate payment transaction ID
        const paymentTransactionId = `HP-${userId.toString().slice(-6)}-${Date.now()}`;

        // Deduct from wallet
        await wallet.deductRupees(
            amount,
            'service_used',
            `Payment at ${hospitalName || 'Hospital'} - ${serviceType}: ${serviceDescription || 'Service'}`,
            paymentTransactionId
        );

        // Create hospital payment record
        const paymentRecord = {
            userId,
            transactionId: paymentTransactionId,
            amount,
            hospitalId,
            hospitalName,
            serviceType,
            serviceDescription,
            appointmentId,
            status: 'completed',
            paidAt: new Date(),
            balanceAfter: wallet.rupeeBalance
        };

        res.status(200).json({
            success: true,
            message: `Payment of ₹${amount} successful at ${hospitalName || 'Hospital'}`,
            data: {
                payment: paymentRecord,
                wallet: {
                    previousBalance: wallet.rupeeBalance + amount,
                    amountPaid: amount,
                    newBalance: wallet.rupeeBalance
                }
            }
        });
    } catch (error) {
        console.error('Error in payAtHospital:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error processing payment',
            error: error.message
        });
    }
};

// @desc    Get hospital payment history
// @route   GET /api/wallet/hospital-payments
// @access  Private/AppUser
exports.getHospitalPaymentHistory = async (req, res) => {
    try {
        const userId = req.user._id;
        const { page = 1, limit = 20, hospitalId, serviceType } = req.query;

        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Filter transactions for hospital payments (service_used source)
        let hospitalPayments = wallet.transactions.filter(t => 
            t.source === 'service_used' && t.type === 'debit'
        );

        // Sort by date (newest first)
        hospitalPayments.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedPayments = hospitalPayments.slice(startIndex, endIndex);

        // Calculate total spent at hospitals
        const totalSpent = hospitalPayments.reduce((sum, p) => sum + p.amount, 0);

        res.status(200).json({
            success: true,
            count: paginatedPayments.length,
            total: hospitalPayments.length,
            totalSpent,
            page: parseInt(page),
            pages: Math.ceil(hospitalPayments.length / limit),
            data: paginatedPayments
        });
    } catch (error) {
        console.error('Error in getHospitalPaymentHistory:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching hospital payment history',
            error: error.message
        });
    }
};

// @desc    Check wallet balance before payment (pre-payment validation)
// @route   POST /api/wallet/check-balance
// @access  Private/AppUser
exports.checkBalanceForPayment = async (req, res) => {
    try {
        const { amount } = req.body;
        const userId = req.user._id;

        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const hasSufficientBalance = wallet.rupeeBalance >= amount;
        const shortfall = hasSufficientBalance ? 0 : amount - wallet.rupeeBalance;

        res.status(200).json({
            success: true,
            data: {
                currentBalance: wallet.rupeeBalance,
                requestedAmount: amount,
                hasSufficientBalance,
                shortfall,
                coinsAvailable: wallet.totalCoins,
                message: hasSufficientBalance 
                    ? 'Sufficient balance available for payment' 
                    : `Insufficient balance. You need ₹${shortfall} more.`
            }
        });
    } catch (error) {
        console.error('Error in checkBalanceForPayment:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking balance',
            error: error.message
        });
    }
};

// ======================
// WALLET AUDIT TRAIL
// ======================

// @desc    Get complete wallet audit trail (Admin)
// @route   GET /api/wallet/admin/audit-trail/:userId
// @access  Private/Admin
exports.getWalletAuditTrail = async (req, res) => {
    try {
        const { userId } = req.params;
        const { startDate, endDate, type, source, currency, page = 1, limit = 50 } = req.query;

        const wallet = await Wallet.findOne({ user: userId })
            .populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        let transactions = [...wallet.transactions];

        // Filter by date range
        if (startDate) {
            transactions = transactions.filter(t => new Date(t.date) >= new Date(startDate));
        }
        if (endDate) {
            transactions = transactions.filter(t => new Date(t.date) <= new Date(endDate));
        }

        // Filter by type
        if (type) {
            transactions = transactions.filter(t => t.type === type);
        }

        // Filter by source
        if (source) {
            transactions = transactions.filter(t => t.source === source);
        }

        // Filter by currency
        if (currency) {
            transactions = transactions.filter(t => t.currency === currency);
        }

        // Sort by date (newest first)
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Calculate summary
        const summary = {
            totalCredits: transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0),
            totalDebits: transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0),
            coinCredits: transactions.filter(t => t.type === 'credit' && t.currency === 'coins').reduce((sum, t) => sum + t.amount, 0),
            coinDebits: transactions.filter(t => t.type === 'debit' && t.currency === 'coins').reduce((sum, t) => sum + t.amount, 0),
            rupeeCredits: transactions.filter(t => t.type === 'credit' && t.currency === 'rupees').reduce((sum, t) => sum + t.amount, 0),
            rupeeDebits: transactions.filter(t => t.type === 'debit' && t.currency === 'rupees').reduce((sum, t) => sum + t.amount, 0),
            transactionsBySource: {}
        };

        // Group by source
        transactions.forEach(t => {
            if (!summary.transactionsBySource[t.source]) {
                summary.transactionsBySource[t.source] = { count: 0, totalAmount: 0 };
            }
            summary.transactionsBySource[t.source].count++;
            summary.transactionsBySource[t.source].totalAmount += t.amount;
        });

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedTransactions = transactions.slice(startIndex, endIndex);

        res.status(200).json({
            success: true,
            data: {
                user: wallet.user,
                currentBalance: {
                    coins: wallet.totalCoins,
                    rupees: wallet.rupeeBalance,
                    lockedCoins: wallet.lockedCoins
                },
                lifetimeStats: {
                    coinsEarned: wallet.lifetimeEarned,
                    coinsSpent: wallet.lifetimeSpent,
                    rupeesEarned: wallet.lifetimeRupeesEarned,
                    rupeesWithdrawn: wallet.lifetimeRupeesWithdrawn
                },
                summary,
                transactions: paginatedTransactions,
                pagination: {
                    total: transactions.length,
                    page: parseInt(page),
                    pages: Math.ceil(transactions.length / limit)
                }
            }
        });
    } catch (error) {
        console.error('Error in getWalletAuditTrail:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching audit trail',
            error: error.message
        });
    }
};

// @desc    Export wallet transactions (Admin - for reconciliation)
// @route   GET /api/wallet/admin/export/:userId
// @access  Private/Admin
exports.exportWalletTransactions = async (req, res) => {
    try {
        const { userId } = req.params;
        const { startDate, endDate, format = 'json' } = req.query;

        const wallet = await Wallet.findOne({ user: userId })
            .populate('user', 'name email phone');

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        let transactions = [...wallet.transactions];

        // Filter by date range
        if (startDate) {
            transactions = transactions.filter(t => new Date(t.date) >= new Date(startDate));
        }
        if (endDate) {
            transactions = transactions.filter(t => new Date(t.date) <= new Date(endDate));
        }

        // Sort by date
        transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

        // Format for export
        const exportData = transactions.map(t => ({
            date: t.date,
            type: t.type,
            amount: t.amount,
            currency: t.currency || 'coins',
            source: t.source,
            description: t.description,
            referenceId: t.referenceId,
            balanceAfter: t.balanceAfter
        }));

        res.status(200).json({
            success: true,
            data: {
                user: {
                    id: wallet.user._id,
                    name: wallet.user.name,
                    email: wallet.user.email,
                    phone: wallet.user.phone
                },
                exportDate: new Date(),
                dateRange: {
                    from: startDate || 'All time',
                    to: endDate || 'Present'
                },
                totalTransactions: exportData.length,
                transactions: exportData
            }
        });
    } catch (error) {
        console.error('Error in exportWalletTransactions:', error);
        res.status(500).json({
            success: false,
            message: 'Error exporting transactions',
            error: error.message
        });
    }
};

// @desc    Get wallet summary for all users (Admin Dashboard KPI)
// @route   GET /api/wallet/admin/summary
// @access  Private/Admin
exports.getWalletsSummary = async (req, res) => {
    try {
        // Total wallets
        const totalWallets = await Wallet.countDocuments();

        // Aggregate statistics
        const stats = await Wallet.aggregate([
            {
                $group: {
                    _id: null,
                    totalCoins: { $sum: '$totalCoins' },
                    totalRupees: { $sum: '$rupeeBalance' },
                    totalLockedCoins: { $sum: '$lockedCoins' },
                    totalLifetimeCoinsEarned: { $sum: '$lifetimeEarned' },
                    totalLifetimeCoinsSpent: { $sum: '$lifetimeSpent' },
                    totalLifetimeRupeesEarned: { $sum: '$lifetimeRupeesEarned' },
                    totalLifetimeRupeesWithdrawn: { $sum: '$lifetimeRupeesWithdrawn' }
                }
            }
        ]);

        // Referral earnings
        const referralStats = await Referral.aggregate([
            { $match: { status: 'credited' } },
            {
                $group: {
                    _id: null,
                    totalReferralEarnings: { $sum: '$commission.amount' },
                    totalReferrals: { $sum: 1 }
                }
            }
        ]);

        // Pending referral commissions
        const pendingReferrals = await Referral.aggregate([
            { $match: { status: 'confirmed' } },
            {
                $group: {
                    _id: null,
                    pendingCommissions: { $sum: '$commission.amount' },
                    pendingCount: { $sum: 1 }
                }
            }
        ]);

        // Today's activity
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        // Get wallets with transactions from today
        const walletsWithTodayTransactions = await Wallet.aggregate([
            { $unwind: '$transactions' },
            { $match: { 'transactions.date': { $gte: todayStart } } },
            {
                $group: {
                    _id: null,
                    todayCredits: {
                        $sum: { $cond: [{ $eq: ['$transactions.type', 'credit'] }, '$transactions.amount', 0] }
                    },
                    todayDebits: {
                        $sum: { $cond: [{ $eq: ['$transactions.type', 'debit'] }, '$transactions.amount', 0] }
                    },
                    todayTransactionCount: { $sum: 1 }
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalWallets,
                    totalCoinsInSystem: stats[0]?.totalCoins || 0,
                    totalRupeesInSystem: stats[0]?.totalRupees || 0,
                    totalLockedCoins: stats[0]?.totalLockedCoins || 0
                },
                lifetime: {
                    coinsEarned: stats[0]?.totalLifetimeCoinsEarned || 0,
                    coinsSpent: stats[0]?.totalLifetimeCoinsSpent || 0,
                    rupeesEarned: stats[0]?.totalLifetimeRupeesEarned || 0,
                    rupeesWithdrawn: stats[0]?.totalLifetimeRupeesWithdrawn || 0
                },
                referrals: {
                    totalCreditedReferrals: referralStats[0]?.totalReferrals || 0,
                    totalReferralEarnings: referralStats[0]?.totalReferralEarnings || 0,
                    pendingReferralCount: pendingReferrals[0]?.pendingCount || 0,
                    pendingCommissions: pendingReferrals[0]?.pendingCommissions || 0
                },
                today: {
                    totalCredits: walletsWithTodayTransactions[0]?.todayCredits || 0,
                    totalDebits: walletsWithTodayTransactions[0]?.todayDebits || 0,
                    transactionCount: walletsWithTodayTransactions[0]?.todayTransactionCount || 0
                }
            }
        });
    } catch (error) {
        console.error('Error in getWalletsSummary:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet summary',
            error: error.message
        });
    }
};

// ============ QR CODE PAYMENT SYSTEM ============

// @desc    Validate QR payment request
// @route   POST /api/wallet/validate-qr-payment
// @access  Private (AppUser)
exports.validateQRPayment = async (req, res) => {
    try {
        const { qrData } = req.body;
        const appUserId = req.user._id;

        if (!qrData) {
            return res.status(400).json({
                success: false,
                message: 'QR data is required'
            });
        }

        // Parse QR data
        let parsedData;
        try {
            parsedData = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: 'Invalid QR code format'
            });
        }

        const { requestId, receiverId, amount } = parsedData;

        if (!requestId || !receiverId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid QR code data'
            });
        }

        // Find payment request
        const paymentRequest = await PaymentRequest.findOne({ requestId })
            .populate('receiver', 'name email role');

        if (!paymentRequest) {
            return res.status(404).json({
                success: false,
                message: 'Payment request not found'
            });
        }

        // Check if valid
        if (!paymentRequest.isValid()) {
            await paymentRequest.save(); // Save updated status
            return res.status(400).json({
                success: false,
                message: `Payment request is ${paymentRequest.status}`,
                details: {
                    status: paymentRequest.status,
                    expiresAt: paymentRequest.expiresAt
                }
            });
        }

        // Get app user subscription wallet (QR payments use subscription coins)
        const appUserWallet = await SubscriptionWallet.findOne({ user: appUserId });
        if (!appUserWallet) {
            return res.status(404).json({
                success: false,
                message: 'Subscription wallet not found. Please purchase a subscription first.'
            });
        }

        // Check if amount is required (dynamic payment)
        const paymentAmount = paymentRequest.amount || amount;
        if (!paymentAmount) {
            return res.status(400).json({
                success: false,
                message: 'Payment amount is required'
            });
        }

        // Check sufficient balance
        if (appUserWallet.balance < paymentAmount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient coins. You have ${appUserWallet.balance} coins, but need ${paymentAmount} coins`,
                details: {
                    required: paymentAmount,
                    available: appUserWallet.balance,
                    shortfall: paymentAmount - appUserWallet.balance
                }
            });
        }

        // Return validation success with payment details
        res.status(200).json({
            success: true,
            message: 'Payment request is valid',
            data: {
                paymentRequest: {
                    requestId: paymentRequest.requestId,
                    receiver: {
                        id: paymentRequest.receiver._id,
                        name: paymentRequest.receiver.name,
                        email: paymentRequest.receiver.email,
                        role: paymentRequest.receiver.role
                    },
                    amount: paymentAmount,
                    purpose: paymentRequest.purpose,
                    expiresAt: paymentRequest.expiresAt
                },
                yourBalance: appUserWallet.balance,
                balanceAfterPayment: appUserWallet.balance - paymentAmount
            }
        });

    } catch (error) {
        console.error('Error in validateQRPayment:', error);
        res.status(500).json({
            success: false,
            message: 'Error validating QR payment',
            error: error.message
        });
    }
};

// @desc    Transfer coins via QR code
// @route   POST /api/wallet/qr-payment
// @access  Private (AppUser)
exports.qrPayment = async (req, res) => {
    try {
        const { qrData, amount: customAmount, note } = req.body;
        const appUserId = req.user._id;

        if (!qrData) {
            return res.status(400).json({
                success: false,
                message: 'QR data is required'
            });
        }

        // Parse QR data
        let parsedData;
        try {
            parsedData = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: 'Invalid QR code format'
            });
        }

        const { requestId, receiverId } = parsedData;

        // Find payment request
        const paymentRequest = await PaymentRequest.findOne({ requestId })
            .populate('receiver', 'name email role');

        if (!paymentRequest) {
            return res.status(404).json({
                success: false,
                message: 'Payment request not found'
            });
        }

        // Validate payment request
        if (!paymentRequest.isValid()) {
            await paymentRequest.save();
            return res.status(400).json({
                success: false,
                message: `Payment request is ${paymentRequest.status}`
            });
        }

        // Check receiver exists
        const receiver = await User.findById(receiverId);
        if (!receiver) {
            return res.status(404).json({
                success: false,
                message: 'Receiver not found'
            });
        }

        // Determine payment amount
        const paymentAmount = paymentRequest.amount || customAmount;
        if (!paymentAmount || paymentAmount < 1) {
            return res.status(400).json({
                success: false,
                message: 'Valid payment amount is required'
            });
        }

        // Get sender subscription wallet
        const senderWallet = await SubscriptionWallet.findOne({ user: appUserId });
        if (!senderWallet) {
            return res.status(404).json({
                success: false,
                message: 'Subscription wallet not found. Please purchase a subscription first.'
            });
        }

        // Check sufficient balance
        if (senderWallet.balance < paymentAmount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient coins. You have ${senderWallet.balance} coins`
            });
        }

        // Get or create receiver wallet (hospital/clinic use Wallet collection for receiving)
        let receiverWallet = await Wallet.findOne({ user: receiverId });
        if (!receiverWallet) {
            receiverWallet = await Wallet.create({ 
                user: receiverId,
                userModel: 'User' // Important: Required for settlement to find provider wallets
            });
        }

        // Store balances before transfer
        const senderBalanceBefore = senderWallet.balance;
        const receiverBalanceBefore = receiverWallet.totalCoins;

        // Deduct from sender using SubscriptionWallet method
        await senderWallet.deductForService(
            paymentAmount,
            `QR Payment to ${receiver.name} - ${paymentRequest.purpose || 'Service'}`,
            paymentRequest._id.toString()
        );

        // Add to receiver (hospital/clinic) wallet
        receiverWallet.totalCoins = (receiverWallet.totalCoins || 0) + paymentAmount;
        receiverWallet.lifetimeEarned = (receiverWallet.lifetimeEarned || 0) + paymentAmount;
        receiverWallet.transactions.push({
            type: 'credit',
            amount: paymentAmount,
            source: 'qr_payment',
            description: `Received QR payment from ${req.user.name} - ${paymentRequest.purpose || 'Service'}`,
            referenceId: paymentRequest._id.toString(),
            balanceAfter: receiverWallet.totalCoins,
            date: new Date()
        });
        await receiverWallet.save();

        // Generate unique transaction ID
        const transactionId = `QR-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        // Create transfer record
        const transfer = await CoinTransfer.create({
            sender: appUserId,
            senderModel: 'AppUser',
            receiver: receiverId,
            receiverModel: 'User',
            amount: paymentAmount,
            note: note || paymentRequest.purpose || 'QR Payment',
            status: 'completed',
            transactionId,
            senderBalanceBefore,
            senderBalanceAfter: senderWallet.balance,
            receiverBalanceBefore,
            receiverBalanceAfter: receiverWallet.totalCoins
        });

        // Receiver wallet already saved in addCoins method, no need to save again

        // Update payment request
        if (paymentRequest.amount) {
            // Fixed amount - mark as completed
            paymentRequest.status = 'completed';
        }
        paymentRequest.usageCount += 1;
        paymentRequest.paidBy = appUserId;
        paymentRequest.paidAmount = paymentAmount;
        paymentRequest.paidAt = new Date();
        paymentRequest.transactionId = transfer.transactionId;

        // Check if max usage reached
        if (paymentRequest.maxUsageCount && paymentRequest.usageCount >= paymentRequest.maxUsageCount) {
            paymentRequest.status = 'completed';
        }

        await paymentRequest.save();

        res.status(200).json({
            success: true,
            message: `Successfully paid ${paymentAmount} coins to ${receiver.name}`,
            data: {
                transactionId: transfer.transactionId,
                amount: paymentAmount,
                receiver: {
                    name: receiver.name,
                    email: receiver.email,
                    role: receiver.role
                },
                purpose: paymentRequest.purpose,
                yourBalance: senderWallet.balance,
                timestamp: transfer.createdAt
            }
        });

    } catch (error) {
        console.error('Error in qrPayment:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing QR payment',
            error: error.message
        });
    }
};



// const Wallet = require('../models/Wallet');
// const Referral = require('../models/Referral');
// const AppUser = require('../models/AppUser');
// const User = require('../models/User');
// const CoinExchange = require('../models/CoinExchange');
// const ConversionRate = require('../models/ConversionRate');
// const CoinTransfer = require('../models/CoinTransfer');
// const PaymentRequest = require('../models/PaymentRequest');

// // @desc    Get user's wallet
// // @route   GET /api/wallet/my-wallet
// // @access  Private
// exports.getMyWallet = async (req, res) => {
//     try {
//         let wallet = await Wallet.findOne({ user: req.user._id });

//         if (!wallet) {
//             wallet = await Wallet.create({ user: req.user._id });
//         }

//         res.status(200).json({
//             success: true,
//             data: {
//                 // Balance Summary (Top)
//                 balances: {
//                     coins: wallet.totalCoins,
//                     rupees: wallet.rupeeBalance,
//                     lockedCoins: wallet.lockedCoins
//                 },
//                 // Lifetime Stats
//                 lifetime: {
//                     coinsEarned: wallet.lifetimeEarned,
//                     coinsSpent: wallet.lifetimeSpent,
//                     rupeesEarned: wallet.lifetimeRupeesEarned || 0,
//                     rupeesWithdrawn: wallet.lifetimeRupeesWithdrawn || 0
//                 },
//                 // Full wallet object
//                 wallet: wallet
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching wallet',
//             error: error.message
//         });
//     }
// };

// // @desc    Get wallet transactions
// // @route   GET /api/wallet/transactions
// // @access  Private
// exports.getTransactions = async (req, res) => {
//     try {
//         const { type, source, page = 1, limit = 20 } = req.query;

//         const wallet = await Wallet.findOne({ user: req.user._id });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         let transactions = wallet.transactions;

//         // Filter by type
//         if (type) {
//             transactions = transactions.filter(t => t.type === type);
//         }

//         // Filter by source
//         if (source) {
//             transactions = transactions.filter(t => t.source === source);
//         }

//         // Sort by date (newest first)
//         transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

//         // Pagination
//         const startIndex = (page - 1) * limit;
//         const endIndex = page * limit;
//         const paginatedTransactions = transactions.slice(startIndex, endIndex);

//         res.status(200).json({
//             success: true,
//             count: paginatedTransactions.length,
//             total: transactions.length,
//             page: parseInt(page),
//             pages: Math.ceil(transactions.length / limit),
//             data: {
//                 totalCoins: wallet.totalCoins,
//                 transactions: paginatedTransactions
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching transactions',
//             error: error.message
//         });
//     }
// };

// // @desc    Generate referral code for user
// // @route   POST /api/wallet/generate-referral
// // @access  Private
// exports.generateReferralCode = async (req, res) => {
//     try {
//         const user = await AppUser.findById(req.user._id);
        
//         // Generate unique referral code
//         const referralCode = `${user.name.substring(0, 3).toUpperCase()}${user._id.toString().substring(0, 6).toUpperCase()}`;

//         res.status(200).json({
//             success: true,
//             data: {
//                 referralCode,
//                 shareMessage: `Join Mother Teresa Healthcare using my referral code ${referralCode} and get 20 bonus coins!`
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error generating referral code',
//             error: error.message
//         });
//     }
// };

// // @desc    Apply referral code during signup
// // @route   POST /api/wallet/apply-referral
// // @access  Private
// exports.applyReferral = async (req, res) => {
//     try {
//         const { referralCode } = req.body;
//         const userId = req.user._id;

//         if (!referralCode) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a referral code'
//             });
//         }

//         // Check if user already used a referral
//         const existingReferral = await Referral.findOne({ referred: userId });
//         if (existingReferral) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'You have already used a referral code'
//             });
//         }

//         // Find referrer by extracting user ID from code
//         const referrerIdPart = referralCode.substring(3).toLowerCase();
//         const referrer = await AppUser.findOne({
//             _id: { $regex: `^${referrerIdPart}`, $options: 'i' }
//         });

//         if (!referrer) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Invalid referral code'
//             });
//         }

//         if (referrer._id.toString() === userId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'You cannot use your own referral code'
//             });
//         }

//         // Create referral record
//         const referral = await Referral.create({
//             referrer: referrer._id,
//             referred: userId,
//             referralCode,
//             status: 'completed',
//             conditionMet: true,
//             conditionMetDate: new Date()
//         });

//         // Get or create wallets
//         let referrerWallet = await Wallet.findOne({ user: referrer._id });
//         if (!referrerWallet) {
//             referrerWallet = await Wallet.create({ user: referrer._id });
//         }

//         let userWallet = await Wallet.findOne({ user: userId });
//         if (!userWallet) {
//             userWallet = await Wallet.create({ user: userId });
//         }

//         // Add coins to referrer
//         await referrerWallet.addCoins(
//             referral.referralBonus,
//             'referral',
//             `Referral bonus for inviting ${req.user.name}`,
//             referral._id.toString()
//         );

//         // Add coins to referred user
//         await userWallet.addCoins(
//             referral.joinBonus,
//             'referral',
//             `Welcome bonus through referral code ${referralCode}`,
//             referral._id.toString()
//         );

//         res.status(200).json({
//             success: true,
//             message: `Congratulations! You received ${referral.joinBonus} bonus coins`,
//             data: {
//                 coinsReceived: referral.joinBonus,
//                 totalCoins: userWallet.totalCoins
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

// // @desc    Get referral stats
// // @route   GET /api/wallet/referral-stats
// // @access  Private
// exports.getReferralStats = async (req, res) => {
//     try {
//         const userId = req.user._id;

//         const totalReferrals = await Referral.countDocuments({ referrer: userId });
//         const completedReferrals = await Referral.countDocuments({ 
//             referrer: userId, 
//             status: 'completed' 
//         });
        
//         const referrals = await Referral.find({ referrer: userId })
//             .populate('referred', 'name email createdAt')
//             .sort({ createdAt: -1 });

//         const totalCoinsEarned = referrals.reduce((sum, ref) => sum + ref.coinsEarned, 0);

//         res.status(200).json({
//             success: true,
//             data: {
//                 totalReferrals,
//                 completedReferrals,
//                 pendingReferrals: totalReferrals - completedReferrals,
//                 totalCoinsEarned,
//                 referrals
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

// // @desc    Admin: Add coins to user
// // @route   POST /api/wallet/add-coins
// // @access  Private (Admin)
// exports.addCoinsToUser = async (req, res) => {
//     try {
//         const { userId, amount, description } = req.body;

//         if (!userId || !amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide userId and amount'
//             });
//         }

//         let wallet = await Wallet.findOne({ user: userId });
//         if (!wallet) {
//             wallet = await Wallet.create({ user: userId });
//         }

//         await wallet.addCoins(
//             amount,
//             'admin',
//             description || 'Coins added by admin',
//             req.user._id
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Coins added successfully',
//             data: wallet
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error adding coins',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Deduct coins from user
// // @route   POST /api/wallet/deduct-coins
// // @access  Private (Admin)
// exports.deductCoinsFromUser = async (req, res) => {
//     try {
//         const { userId, amount, description } = req.body;

//         if (!userId || !amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide userId and amount'
//             });
//         }

//         const wallet = await Wallet.findOne({ user: userId });
//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         await wallet.deductCoins(
//             amount,
//             'admin',
//             description || 'Coins deducted by admin',
//             req.user._id
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Coins deducted successfully',
//             data: wallet
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: error.message || 'Error deducting coins',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Get all wallets
// // @route   GET /api/wallet/admin/all
// // @access  Private (Admin)
// exports.getAllWallets = async (req, res) => {
//     try {
//         const { search, page = 1, limit = 20 } = req.query;

//         let query = {};
        
//         if (search) {
//             const userSearch = await AppUser.find({
//                 $or: [
//                     { name: { $regex: search, $options: 'i' } },
//                     { email: { $regex: search, $options: 'i' } },
//                     { phone: { $regex: search, $options: 'i' } }
//                 ]
//             }).select('_id');
            
//             const userIds = userSearch.map(user => user._id);
//             query.user = { $in: userIds };
//         }

//         const wallets = await Wallet.find(query)
//             .populate('user', 'name email phone')
//             .sort({ totalCoins: -1 })
//             .skip((page - 1) * limit)
//             .limit(parseInt(limit));

//         const total = await Wallet.countDocuments(query);

//         res.status(200).json({
//             success: true,
//             count: wallets.length,
//             total,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: wallets
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching wallets',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Get wallet by user ID
// // @route   GET /api/wallet/admin/:userId
// // @access  Private (Admin)
// exports.getWalletByUserId = async (req, res) => {
//     try {
//         const wallet = await Wallet.findOne({ user: req.params.userId })
//             .populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: wallet
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching wallet',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Get wallet statistics
// // @route   GET /api/wallet/admin/stats
// // @access  Private (Admin)
// exports.getWalletStats = async (req, res) => {
//     try {
//         console.log('getWalletStats called - Starting...');
        
//         const totalWallets = await Wallet.countDocuments();
//         console.log('Total wallets:', totalWallets);
        
//         // Initialize with defaults
//         let totalCoinsInSystem = 0;
//         let totalLockedCoins = 0;
//         let lifetimeEarned = 0;
//         let lifetimeSpent = 0;
        
//         // If no wallets exist, return zero stats
//         if (totalWallets === 0) {
//             return res.status(200).json({
//                 success: true,
//                 data: {
//                     totalWallets: 0,
//                     totalCoinsInSystem: 0,
//                     totalLockedCoins: 0,
//                     lifetimeEarned: 0,
//                     lifetimeSpent: 0,
//                     avgCoinsPerWallet: 0
//                 }
//             });
//         }
        
//         // Perform all aggregations in one query for better performance
//         const statsResult = await Wallet.aggregate([
//             {
//                 $group: {
//                     _id: null,
//                     totalCoins: { $sum: "$totalCoins" },
//                     lockedCoins: { $sum: "$lockedCoins" },
//                     earned: { $sum: "$lifetimeEarned" },
//                     spent: { $sum: "$lifetimeSpent" }
//                 }
//             }
//         ]);
        
//         if (statsResult && statsResult.length > 0) {
//             totalCoinsInSystem = statsResult[0].totalCoins || 0;
//             totalLockedCoins = statsResult[0].lockedCoins || 0;
//             lifetimeEarned = statsResult[0].earned || 0;
//             lifetimeSpent = statsResult[0].spent || 0;
//         }

//         const avgCoinsPerWallet = totalWallets > 0 
//             ? totalCoinsInSystem / totalWallets 
//             : 0;

//         console.log('Wallet stats calculated successfully');

//         res.status(200).json({
//             success: true,
//             data: {
//                 totalWallets,
//                 totalCoinsInSystem,
//                 totalLockedCoins,
//                 lifetimeEarned,
//                 lifetimeSpent,
//                 avgCoinsPerWallet: Math.round(avgCoinsPerWallet * 100) / 100
//             }
//         });
//     } catch (error) {
//         console.error('Error in getWalletStats:', error);
//         console.error('Error stack:', error.stack);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching wallet statistics',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Get recent wallet transactions
// // @route   GET /api/wallet/admin/transactions
// // @access  Private (Admin)
// exports.getRecentTransactions = async (req, res) => {
//     try {
//         const { page = 1, limit = 20, type, source } = req.query;

//         // Find wallets that have transactions
//         let wallets = await Wallet.find({ "transactions.0": { $exists: true } })
//             .populate('user', 'name email');

//         // Flatten all transactions
//         let allTransactions = [];
//         wallets.forEach(wallet => {
//             wallet.transactions.forEach(transaction => {
//                 allTransactions.push({
//                     _id: transaction._id,
//                     type: transaction.type,
//                     amount: transaction.amount,
//                     source: transaction.source,
//                     description: transaction.description,
//                     referenceId: transaction.referenceId,
//                     balanceAfter: transaction.balanceAfter,
//                     date: transaction.date,
//                     user: wallet.user,
//                     walletId: wallet._id
//                 });
//             });
//         });

//         // Apply filters
//         if (type) {
//             allTransactions = allTransactions.filter(t => t.type === type);
//         }
        
//         if (source) {
//             allTransactions = allTransactions.filter(t => t.source === source);
//         }

//         // Sort by date (newest first)
//         allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

//         // Pagination
//         const startIndex = (page - 1) * limit;
//         const endIndex = page * limit;
//         const paginatedTransactions = allTransactions.slice(startIndex, endIndex);

//         res.status(200).json({
//             success: true,
//             count: paginatedTransactions.length,
//             total: allTransactions.length,
//             page: parseInt(page),
//             pages: Math.ceil(allTransactions.length / limit),
//             data: {
//                 transactions: paginatedTransactions
//             }
//         });
//     } catch (error) {
//         console.error('Error in getRecentTransactions:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching transactions',
//             error: error.message
//         });
//     }
// };

// // @desc    Exchange coins to rupees (Admin only)
// // @route   POST /api/wallet/admin/exchange-coins
// // @access  Private/Admin
// exports.exchangeCoinsToRupees = async (req, res) => {
//     try {
//         const { userId, coinAmount, paymentMethod, notes, userModel } = req.body;

//         console.log('Exchange request received:', { userId, coinAmount, userModel });

//         if (!userId || !coinAmount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'User ID and coin amount are required'
//             });
//         }

//         if (!userModel || !['AppUser', 'User'].includes(userModel)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Valid userModel (AppUser or User) is required'
//             });
//         }

//         // Get current conversion rate
//         let currentRate;
//         try {
//             currentRate = await ConversionRate.getCurrentRate();
//             console.log('Current conversion rate:', currentRate);
//         } catch (rateError) {
//             console.error('Error getting conversion rate:', rateError);
//             return res.status(500).json({
//                 success: false,
//                 message: 'Failed to get conversion rate',
//                 error: rateError.message
//             });
//         }

//         // Calculate rupee amount based on dynamic rate
//         const rupeeAmount = (coinAmount / currentRate.coinValue) * currentRate.rupeeValue;
//         const roundedRupeeAmount = Math.round(rupeeAmount * 100) / 100; // Round to 2 decimal places

//         // Get user's wallet or create if doesn't exist
//         let wallet = await Wallet.findOne({ user: userId });
        
//         if (!wallet) {
//             console.log('Wallet not found, creating new wallet for user:', userId);
//             wallet = await Wallet.create({ 
//                 user: userId,
//                 totalCoins: 0,
//                 transactions: []
//             });
//         }

//         console.log('Wallet found/created:', { totalCoins: wallet.totalCoins, userId });

//         // Check if user has enough coins
//         if (wallet.totalCoins < coinAmount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient coins. User has ${wallet.totalCoins} coins, but ${coinAmount} coins are required`
//             });
//         }

//         // Deduct coins from user's wallet
//         wallet.totalCoins -= coinAmount;
//         wallet.lifetimeSpent = (wallet.lifetimeSpent || 0) + coinAmount;
        
//         // Add rupees to user's wallet (Digital Payment)
//         wallet.rupeeBalance = (wallet.rupeeBalance || 0) + roundedRupeeAmount;
//         wallet.lifetimeRupeesEarned = (wallet.lifetimeRupeesEarned || 0) + roundedRupeeAmount;
        
//         const adminId = req.admin?._id || req.admin?.id;
//         console.log('Admin ID:', adminId);
        
//         // Add coin debit transaction
//         wallet.transactions.push({
//             type: 'debit',
//             amount: coinAmount,
//             currency: 'coins',
//             source: 'coin_exchange',
//             description: `${coinAmount} coins exchanged for ₹${roundedRupeeAmount} at rate ${currentRate.coinValue}:${currentRate.rupeeValue}`,
//             balanceAfter: wallet.totalCoins,
//             referenceId: adminId
//         });

//         // Add rupee credit transaction
//         wallet.transactions.push({
//             type: 'credit',
//             amount: roundedRupeeAmount,
//             currency: 'rupees',
//             source: 'coin_exchange',
//             description: `₹${roundedRupeeAmount} credited from ${coinAmount} coins exchange at rate ${currentRate.coinValue}:${currentRate.rupeeValue}`,
//             balanceAfter: wallet.rupeeBalance,
//             referenceId: adminId
//         });

//         await wallet.save();
//         console.log('Wallet saved successfully - Coins deducted, Rupees added');

//         // Create exchange record
//         const exchange = await CoinExchange.create({
//             user: userId,
//             userModel: userModel,
//             admin: adminId,
//             coinAmount,
//             rupeeAmount: roundedRupeeAmount,
//             conversionRate: `${currentRate.coinValue}:${currentRate.rupeeValue}`,
//             status: 'completed',
//             paymentMethod: paymentMethod || 'cash',
//             notes: notes || 'Cash payment'
//         });

//         console.log('Exchange record created:', exchange._id);

//         // Populate user details for response
//         const populatedExchange = await CoinExchange.findById(exchange._id)
//             .populate('user', 'name email phone')
//             .populate('admin', 'name email');

//         res.status(200).json({
//             success: true,
//             message: `Successfully exchanged ${coinAmount} coins for ₹${roundedRupeeAmount}. Rupees added to wallet.`,
//             data: {
//                 exchange: populatedExchange,
//                 newCoinBalance: wallet.totalCoins,
//                 newRupeeBalance: wallet.rupeeBalance
//             }
//         });
//     } catch (error) {
//         console.error('Error in exchangeCoinsToRupees:', error.message);
//         console.error('Error stack:', error.stack);
//         res.status(500).json({
//             success: false,
//             message: 'Error exchanging coins',
//             error: error.message
//         });
//     }
// };

// // @desc    Get coin exchange history (Admin only)
// // @route   GET /api/wallet/admin/exchange-history
// // @access  Private/Admin
// exports.getCoinExchangeHistory = async (req, res) => {
//     try {
//         const { page = 1, limit = 20, userId, status } = req.query;

//         let query = {};
        
//         if (userId) {
//             query.user = userId;
//         }
        
//         if (status) {
//             query.status = status;
//         }

//         const exchanges = await CoinExchange.find(query)
//             .populate('user', 'name email phone')
//             .populate('admin', 'name email')
//             .sort({ createdAt: -1 })
//             .limit(limit * 1)
//             .skip((page - 1) * limit)
//             .lean()
//             .exec();

//         const count = await CoinExchange.countDocuments(query);

//         res.status(200).json({
//             success: true,
//             data: exchanges || [],
//             totalPages: Math.ceil(count / limit),
//             currentPage: parseInt(page),
//             total: count
//         });
//     } catch (error) {
//         console.error('Error in getCoinExchangeHistory:', error);
//         console.error('Error details:', error.stack);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching exchange history',
//             error: error.message
//         });
//     }
// };

// // @desc    Get exchange statistics (Admin only)
// // @route   GET /api/wallet/admin/exchange-stats
// // @access  Private/Admin
// exports.getExchangeStats = async (req, res) => {
//     try {
//         const stats = await CoinExchange.aggregate([
//             {
//                 $group: {
//                     _id: null,
//                     totalExchanges: { $sum: 1 },
//                     totalCoinsExchanged: { $sum: '$coinAmount' },
//                     totalRupeesGiven: { $sum: '$rupeeAmount' }
//                 }
//             }
//         ]);

//         const todayStart = new Date();
//         todayStart.setHours(0, 0, 0, 0);

//         const todayStats = await CoinExchange.aggregate([
//             {
//                 $match: {
//                     createdAt: { $gte: todayStart }
//                 }
//             },
//             {
//                 $group: {
//                     _id: null,
//                     todayExchanges: { $sum: 1 },
//                     todayCoinsExchanged: { $sum: '$coinAmount' },
//                     todayRupeesGiven: { $sum: '$rupeeAmount' }
//                 }
//             }
//         ]);

//         res.status(200).json({
//             success: true,
//             data: {
//                 overall: stats[0] || {
//                     totalExchanges: 0,
//                     totalCoinsExchanged: 0,
//                     totalRupeesGiven: 0
//                 },
//                 today: todayStats[0] || {
//                     todayExchanges: 0,
//                     todayCoinsExchanged: 0,
//                     todayRupeesGiven: 0
//                 }
//             }
//         });
//     } catch (error) {
//         console.error('Error in getExchangeStats:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching exchange statistics',
//             error: error.message
//         });
//     }
// };

// // @desc    Search all users (AppUser and User) for coin exchange
// // @route   GET /api/wallet/admin/search-users
// // @access  Private/Admin
// exports.searchUsersForExchange = async (req, res) => {
//     try {
//         const { search, limit = 50 } = req.query;

//         let appUsersQuery = {};
//         let usersQuery = {};

//         // If search term is provided, filter by it
//         if (search && search.trim()) {
//             const searchRegex = { $regex: search, $options: 'i' };
//             appUsersQuery = {
//                 $or: [
//                     { name: searchRegex },
//                     { email: searchRegex },
//                     { phone: searchRegex }
//                 ]
//             };
//             usersQuery = {
//                 $or: [
//                     { name: searchRegex },
//                     { email: searchRegex },
//                     { phone: searchRegex }
//                 ]
//             };
//         }
        
//         // Get AppUsers
//         const appUsers = await AppUser.find(appUsersQuery)
//         .select('name email phone')
//         .populate('wallet', 'totalCoins')
//         .limit(parseInt(limit))
//         .lean();

//         // Add userModel field to identify type
//         const appUsersWithType = appUsers.map(user => ({
//             ...user,
//             userModel: 'AppUser',
//             userType: 'App User'
//         }));

//         // Get Users (Hospital/Clinic/Medical)
//         const users = await User.find(usersQuery)
//         .select('name email phone role')
//         .limit(parseInt(limit))
//         .lean();

//         // For Users, we need to find or create wallet
//         const usersWithWallet = await Promise.all(users.map(async (user) => {
//             let wallet = await Wallet.findOne({ user: user._id });
            
//             // Get user type based on role
//             let userType = 'User';
//             if (user.role === 'hospital') userType = 'Hospital';
//             else if (user.role === 'clinic') userType = 'Clinic';
//             else if (user.role === 'medical') userType = 'Medical Store';

//             return {
//                 ...user,
//                 wallet: wallet ? { totalCoins: wallet.totalCoins } : { totalCoins: 0 },
//                 userModel: 'User',
//                 userType
//             };
//         }));

//         // Return separately for table display
//         res.status(200).json({
//             success: true,
//             count: appUsersWithType.length + usersWithWallet.length,
//             data: {
//                 appUsers: appUsersWithType.sort((a, b) => a.name.localeCompare(b.name)),
//                 users: usersWithWallet.sort((a, b) => a.name.localeCompare(b.name))
//             }
//         });
//     } catch (error) {
//         console.error('Error in searchUsersForExchange:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error searching users',
//             error: error.message
//         });
//     }
// };

// // @desc    Request withdrawal (User)
// // @route   POST /api/wallet/request-withdrawal
// // @access  Private/AppUser
// exports.requestWithdrawal = async (req, res) => {
//     try {
//         const { amount, paymentMethod, upiId, bankDetails } = req.body;
//         const userId = req.user._id;

//         if (!amount || amount <= 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a valid amount'
//             });
//         }

//         if (!paymentMethod || !['upi', 'bank_transfer', 'cash'].includes(paymentMethod)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a valid payment method (upi, bank_transfer, or cash)'
//             });
//         }

//         // Validate payment details
//         if (paymentMethod === 'upi' && !upiId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'UPI ID is required for UPI withdrawal'
//             });
//         }

//         if (paymentMethod === 'bank_transfer' && (!bankDetails || !bankDetails.accountNumber || !bankDetails.ifscCode)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Bank account details are required for bank transfer'
//             });
//         }

//         // Get user's wallet
//         let wallet = await Wallet.findOne({ user: userId });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         // Check if user has enough rupee balance
//         if (wallet.rupeeBalance < amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient rupee balance. Available: ₹${wallet.rupeeBalance}`
//             });
//         }

//         // Create withdrawal request
//         const withdrawal = {
//             amount,
//             paymentMethod,
//             upiId: paymentMethod === 'upi' ? upiId : undefined,
//             bankDetails: paymentMethod === 'bank_transfer' ? bankDetails : undefined,
//             status: 'pending',
//             requestedAt: new Date()
//         };

//         wallet.withdrawals.push(withdrawal);
//         await wallet.save();

//         res.status(200).json({
//             success: true,
//             message: 'Withdrawal request submitted successfully. It will be processed soon.',
//             data: {
//                 withdrawal: wallet.withdrawals[wallet.withdrawals.length - 1],
//                 currentBalance: wallet.rupeeBalance
//             }
//         });
//     } catch (error) {
//         console.error('Error in requestWithdrawal:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error creating withdrawal request',
//             error: error.message
//         });
//     }
// };

// // @desc    Get user's withdrawal requests
// // @route   GET /api/wallet/my-withdrawals
// // @access  Private/AppUser
// exports.getMyWithdrawals = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const wallet = await Wallet.findOne({ user: userId });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         res.status(200).json({
//             success: true,
//             data: wallet.withdrawals.sort((a, b) => b.requestedAt - a.requestedAt)
//         });
//     } catch (error) {
//         console.error('Error in getMyWithdrawals:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching withdrawals',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all withdrawal requests (Admin)
// // @route   GET /api/wallet/admin/withdrawals
// // @access  Private/Admin
// exports.getAllWithdrawals = async (req, res) => {
//     try {
//         const { status, page = 1, limit = 20 } = req.query;

//         let query = {};
//         if (status) {
//             query = { 'withdrawals.status': status };
//         }

//         const wallets = await Wallet.find(query)
//             .populate('user', 'name email phone')
//             .lean();

//         // Extract and flatten all withdrawals
//         let allWithdrawals = [];
//         wallets.forEach(wallet => {
//             if (wallet.withdrawals && wallet.withdrawals.length > 0) {
//                 wallet.withdrawals.forEach(withdrawal => {
//                     if (!status || withdrawal.status === status) {
//                         allWithdrawals.push({
//                             ...withdrawal,
//                             userId: wallet.user._id,
//                             userName: wallet.user.name,
//                             userEmail: wallet.user.email,
//                             userPhone: wallet.user.phone,
//                             walletId: wallet._id
//                         });
//                     }
//                 });
//             }
//         });

//         // Sort by requested date
//         allWithdrawals.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

//         // Pagination
//         const skip = (page - 1) * limit;
//         const paginatedWithdrawals = allWithdrawals.slice(skip, skip + parseInt(limit));

//         res.status(200).json({
//             success: true,
//             count: paginatedWithdrawals.length,
//             total: allWithdrawals.length,
//             page: parseInt(page),
//             pages: Math.ceil(allWithdrawals.length / limit),
//             data: paginatedWithdrawals
//         });
//     } catch (error) {
//         console.error('Error in getAllWithdrawals:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching withdrawals',
//             error: error.message
//         });
//     }
// };

// // @desc    Approve/Process withdrawal (Admin)
// // @route   PUT /api/wallet/admin/withdrawal/:walletId/:withdrawalId/approve
// // @access  Private/Admin
// exports.approveWithdrawal = async (req, res) => {
//     try {
//         const { walletId, withdrawalId } = req.params;
//         const { transactionId, remarks } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         const withdrawal = wallet.withdrawals.id(withdrawalId);

//         if (!withdrawal) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Withdrawal request not found'
//             });
//         }

//         if (withdrawal.status !== 'pending') {
//             return res.status(400).json({
//                 success: false,
//                 message: `Withdrawal is already ${withdrawal.status}`
//             });
//         }

//         // Check if wallet has enough balance
//         if (wallet.rupeeBalance < withdrawal.amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Insufficient wallet balance'
//             });
//         }

//         // Deduct rupees from wallet
//         wallet.rupeeBalance -= withdrawal.amount;
//         wallet.lifetimeRupeesWithdrawn = (wallet.lifetimeRupeesWithdrawn || 0) + withdrawal.amount;

//         // Add withdrawal transaction
//         wallet.transactions.push({
//             type: 'debit',
//             amount: withdrawal.amount,
//             currency: 'rupees',
//             source: 'withdrawal',
//             description: `₹${withdrawal.amount} withdrawn via ${withdrawal.paymentMethod}${transactionId ? ` (Txn: ${transactionId})` : ''}`,
//             balanceAfter: wallet.rupeeBalance,
//             referenceId: withdrawalId
//         });

//         // Update withdrawal status
//         withdrawal.status = 'completed';
//         withdrawal.processedAt = new Date();
//         withdrawal.processedBy = adminId;
//         withdrawal.transactionId = transactionId;
//         withdrawal.remarks = remarks;

//         await wallet.save();

//         res.status(200).json({
//             success: true,
//             message: `Withdrawal of ₹${withdrawal.amount} approved successfully`,
//             data: {
//                 withdrawal,
//                 newBalance: wallet.rupeeBalance
//             }
//         });
//     } catch (error) {
//         console.error('Error in approveWithdrawal:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error approving withdrawal',
//             error: error.message
//         });
//     }
// };

// // @desc    Reject withdrawal (Admin)
// // @route   PUT /api/wallet/admin/withdrawal/:walletId/:withdrawalId/reject
// // @access  Private/Admin
// exports.rejectWithdrawal = async (req, res) => {
//     try {
//         const { walletId, withdrawalId } = req.params;
//         const { remarks } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         const withdrawal = wallet.withdrawals.id(withdrawalId);

//         if (!withdrawal) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Withdrawal request not found'
//             });
//         }

//         if (withdrawal.status !== 'pending') {
//             return res.status(400).json({
//                 success: false,
//                 message: `Withdrawal is already ${withdrawal.status}`
//             });
//         }

//         // Update withdrawal status
//         withdrawal.status = 'rejected';
//         withdrawal.processedAt = new Date();
//         withdrawal.processedBy = adminId;
//         withdrawal.remarks = remarks || 'Rejected by admin';

//         await wallet.save();

//         res.status(200).json({
//             success: true,
//             message: 'Withdrawal request rejected',
//             data: withdrawal
//         });
//     } catch (error) {
//         console.error('Error in rejectWithdrawal:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error rejecting withdrawal',
//             error: error.message
//         });
//     }
// };

// // ======================
// // Coin Exchange Requests
// // ======================

// // @desc    Request coin to rupee exchange (User/AppUser)
// // @route   POST /api/wallet/request-coin-exchange
// // @access  Private (AppUser/User Auth)
// exports.requestCoinExchange = async (req, res) => {
//     try {
//         const { coinsToExchange, coins } = req.body;
//         const coinsAmount = coinsToExchange || coins; // Accept both field names

//         if (!coinsAmount || coinsAmount <= 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a valid number of coins to exchange'
//             });
//         }

//         // Get user's wallet
//         const wallet = await Wallet.findOne({ user: req.user._id });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         // Check if user has enough coins
//         if (wallet.totalCoins < coinsAmount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient coins. You have ${wallet.totalCoins} coins available`
//             });
//         }

//         // Get current conversion rate
//         const conversionRate = await ConversionRate.findOne({ isActive: true });

//         if (!conversionRate || !conversionRate.coinValue || !conversionRate.rupeeValue) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'No active conversion rate found. Please contact admin to set up conversion rate.'
//             });
//         }

//         // Calculate conversion: coinValue coins = rupeeValue rupees
//         const coinsPerRupee = conversionRate.coinValue / conversionRate.rupeeValue;
//         const expectedRupees = Math.floor((coinsAmount / coinsPerRupee) * 100) / 100;

//         // Create exchange request
//         wallet.coinExchangeRequests.push({
//             coinsToExchange: coinsAmount,
//             conversionRate: coinsPerRupee,
//             expectedRupees,
//             status: 'pending'
//         });

//         await wallet.save();

//         res.status(201).json({
//             success: true,
//             message: 'Coin exchange request submitted successfully',
//             data: {
//                 coinsToExchange: coinsAmount,
//                 expectedRupees,
//                 conversionRate: coinsPerRupee,
//                 status: 'pending'
//             }
//         });
//     } catch (error) {
//         console.error('Error in requestCoinExchange:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error creating coin exchange request',
//             error: error.message
//         });
//     }
// };

// // @desc    Get my coin exchange requests
// // @route   GET /api/wallet/my-coin-exchange-requests
// // @access  Private (AppUser/User Auth)
// exports.getMyCoinExchangeRequests = async (req, res) => {
//     try {
//         const { status } = req.query;

//         const wallet = await Wallet.findOne({ user: req.user._id });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         let requests = wallet.coinExchangeRequests;

//         // Filter by status
//         if (status) {
//             requests = requests.filter(r => r.status === status);
//         }

//         // Sort by date (newest first)
//         requests.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

//         res.status(200).json({
//             success: true,
//             count: requests.length,
//             data: requests
//         });
//     } catch (error) {
//         console.error('Error in getMyCoinExchangeRequests:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching coin exchange requests',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all coin exchange requests (Admin)
// // @route   GET /api/wallet/admin/coin-exchange-requests
// // @access  Private (Admin Auth)
// exports.getAllCoinExchangeRequests = async (req, res) => {
//     try {
//         const { status } = req.query;

//         // Find all wallets with coin exchange requests
//         const wallets = await Wallet.find({
//             'coinExchangeRequests.0': { $exists: true }
//         }).populate('user', 'name email phone');

//         let allRequests = [];

//         wallets.forEach(wallet => {
//             wallet.coinExchangeRequests.forEach(request => {
//                 allRequests.push({
//                     _id: request._id,
//                     walletId: wallet._id,
//                     user: wallet.user,
//                     coinsToExchange: request.coinsToExchange,
//                     conversionRate: request.conversionRate,
//                     expectedRupees: request.expectedRupees,
//                     status: request.status,
//                     requestedAt: request.requestedAt,
//                     processedAt: request.processedAt,
//                     processedBy: request.processedBy,
//                     actualRate: request.actualRate,
//                     actualRupees: request.actualRupees,
//                     remarks: request.remarks
//                 });
//             });
//         });

//         // Filter by status
//         if (status) {
//             allRequests = allRequests.filter(r => r.status === status);
//         }

//         // Sort by date (newest first)
//         allRequests.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

//         res.status(200).json({
//             success: true,
//             count: allRequests.length,
//             data: allRequests
//         });
//     } catch (error) {
//         console.error('Error in getAllCoinExchangeRequests:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching coin exchange requests',
//             error: error.message
//         });
//     }
// };

// // @desc    Approve coin exchange request (Admin)
// // @route   PUT /api/wallet/admin/coin-exchange-requests/:walletId/:requestId/approve
// // @access  Private (Admin Auth)
// exports.approveCoinExchangeRequest = async (req, res) => {
//     try {
//         const { walletId, requestId } = req.params;
//         const { actualRate, remarks } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         const request = wallet.coinExchangeRequests.id(requestId);

//         if (!request) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Coin exchange request not found'
//             });
//         }

//         if (request.status !== 'pending') {
//             return res.status(400).json({
//                 success: false,
//                 message: `Request is already ${request.status}`
//             });
//         }

//         // Check if user still has enough coins
//         if (wallet.totalCoins < request.coinsToExchange) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'User does not have enough coins for this exchange'
//             });
//         }

//         // Use actual rate if provided, otherwise use requested rate
//         const rate = actualRate || request.conversionRate;
//         const actualRupees = Math.floor((request.coinsToExchange / rate) * 100) / 100;

//         // Deduct coins
//         wallet.totalCoins -= request.coinsToExchange;
//         wallet.lifetimeSpent += request.coinsToExchange;

//         // Add rupees
//         wallet.rupeeBalance += actualRupees;
//         wallet.lifetimeRupeesEarned += actualRupees;

//         // Add transactions
//         wallet.transactions.push({
//             type: 'debit',
//             amount: request.coinsToExchange,
//             currency: 'coins',
//             source: 'coin_exchange',
//             description: `Exchanged ${request.coinsToExchange} coins to ₹${actualRupees}`,
//             referenceId: requestId.toString(),
//             balanceAfter: wallet.totalCoins
//         });

//         wallet.transactions.push({
//             type: 'credit',
//             amount: actualRupees,
//             currency: 'rupees',
//             source: 'coin_exchange',
//             description: `Received ₹${actualRupees} from ${request.coinsToExchange} coins`,
//             referenceId: requestId.toString(),
//             balanceAfter: wallet.rupeeBalance
//         });

//         // Update request status
//         request.status = 'approved';
//         request.processedAt = new Date();
//         request.processedBy = adminId;
//         request.actualRate = rate;
//         request.actualRupees = actualRupees;
//         request.remarks = remarks;

//         await wallet.save();

//         // Create CoinExchange record
//         await CoinExchange.create({
//             user: wallet.user._id,
//             userModel: 'AppUser',
//             admin: adminId,
//             coinAmount: request.coinsToExchange,
//             rupeeAmount: actualRupees,
//             conversionRate: `${rate}:1`,
//             status: 'completed'
//         });

//         res.status(200).json({
//             success: true,
//             message: 'Coin exchange request approved successfully',
//             data: {
//                 coinsDeducted: request.coinsToExchange,
//                 rupeesAdded: actualRupees,
//                 conversionRate: rate,
//                 newCoinBalance: wallet.totalCoins,
//                 newRupeeBalance: wallet.rupeeBalance
//             }
//         });
//     } catch (error) {
//         console.error('Error in approveCoinExchangeRequest:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error approving coin exchange request',
//             error: error.message
//         });
//     }
// };

// // @desc    Reject coin exchange request (Admin)
// // @route   PUT /api/wallet/admin/coin-exchange-requests/:walletId/:requestId/reject
// // @access  Private (Admin Auth)
// exports.rejectCoinExchangeRequest = async (req, res) => {
//     try {
//         const { walletId, requestId } = req.params;
//         const { remarks } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         const wallet = await Wallet.findById(walletId).populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         const request = wallet.coinExchangeRequests.id(requestId);

//         if (!request) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Coin exchange request not found'
//             });
//         }

//         if (request.status !== 'pending') {
//             return res.status(400).json({
//                 success: false,
//                 message: `Request is already ${request.status}`
//             });
//         }

//         // Update request status
//         request.status = 'rejected';
//         request.processedAt = new Date();
//         request.processedBy = adminId;
//         request.remarks = remarks || 'Rejected by admin';

//         await wallet.save();

//         res.status(200).json({
//             success: true,
//             message: 'Coin exchange request rejected',
//             data: request
//         });
//     } catch (error) {
//         console.error('Error in rejectCoinExchangeRequest:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error rejecting coin exchange request',
//             error: error.message
//         });
//     }
// };
// // ======================
// // Coin Transfer (P2P)
// // ======================

// // @desc    Transfer coins to another user (AppUser or User)
// // @route   POST /api/wallet/transfer-coins
// // @access  Private (AppUser/User Auth)
// exports.transferCoins = async (req, res) => {
//     try {
//         const { receiverEmail, amount, note } = req.body;
//         const senderId = req.user._id;

//         // Validation
//         if (!receiverEmail || !amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide receiver email and amount'
//             });
//         }

//         if (amount < 1) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Transfer amount must be at least 1 coin'
//             });
//         }

//         // Get sender's wallet
//         const senderWallet = await Wallet.findOne({ user: senderId });
//         if (!senderWallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Sender wallet not found'
//             });
//         }

//         // Check sufficient balance
//         if (senderWallet.totalCoins < amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient coins. You have ${senderWallet.totalCoins} coins available`
//             });
//         }

//         // Find receiver (check both AppUser and User models)
//         let receiver = await AppUser.findOne({ email: receiverEmail });
//         let receiverModel = 'AppUser';

//         if (!receiver) {
//             receiver = await User.findOne({ email: receiverEmail });
//             receiverModel = 'User';
//         }

//         if (!receiver) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Receiver not found with this email'
//             });
//         }

//         // Check if sending to self
//         if (receiver._id.toString() === senderId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'You cannot transfer coins to yourself'
//             });
//         }

//         // Get or create receiver's wallet
//         let receiverWallet = await Wallet.findOne({ user: receiver._id });
//         if (!receiverWallet) {
//             receiverWallet = await Wallet.create({ user: receiver._id });
//         }

//         // Store balances before transfer
//         const senderBalanceBefore = senderWallet.totalCoins;
//         const receiverBalanceBefore = receiverWallet.totalCoins;

//         // Deduct from sender
//         senderWallet.totalCoins -= amount;
//         senderWallet.lifetimeSpent += amount;

//         // Add to receiver
//         receiverWallet.totalCoins += amount;
//         receiverWallet.lifetimeEarned += amount;

//         // Create transfer record
//         const transfer = await CoinTransfer.create({
//             sender: senderId,
//             senderModel: 'AppUser',
//             receiver: receiver._id,
//             receiverModel,
//             amount,
//             note: note || '',
//             status: 'completed',
//             senderBalanceBefore,
//             senderBalanceAfter: senderWallet.totalCoins,
//             receiverBalanceBefore,
//             receiverBalanceAfter: receiverWallet.totalCoins
//         });

//         // Add transactions to both wallets
//         senderWallet.transactions.push({
//             type: 'debit',
//             amount,
//             currency: 'coins',
//             source: 'admin',
//             description: `Transferred ${amount} coins to ${receiver.name}`,
//             referenceId: transfer.transactionId,
//             balanceAfter: senderWallet.totalCoins
//         });

//         receiverWallet.transactions.push({
//             type: 'credit',
//             amount,
//             currency: 'coins',
//             source: 'admin',
//             description: `Received ${amount} coins from ${req.user.name || 'User'}`,
//             referenceId: transfer.transactionId,
//             balanceAfter: receiverWallet.totalCoins
//         });

//         // Save both wallets
//         await senderWallet.save();
//         await receiverWallet.save();

//         res.status(200).json({
//             success: true,
//             message: `Successfully transferred ${amount} coins to ${receiver.name}`,
//             data: {
//                 transactionId: transfer.transactionId,
//                 amount,
//                 receiver: {
//                     name: receiver.name,
//                     email: receiver.email
//                 },
//                 yourBalance: senderWallet.totalCoins,
//                 timestamp: transfer.createdAt
//             }
//         });
//     } catch (error) {
//         console.error('Error in transferCoins:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error transferring coins',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all transfers (sent + received)
// // @route   GET /api/wallet/my-transfers
// // @access  Private (AppUser/User Auth)
// exports.getMyTransfers = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const { page = 1, limit = 20 } = req.query;

//         const skip = (page - 1) * limit;

//         // Get sent and received transfers
//         const transfers = await CoinTransfer.find({
//             $or: [{ sender: userId }, { receiver: userId }]
//         })
//             .populate('sender', 'name email')
//             .populate('receiver', 'name email')
//             .sort({ createdAt: -1 })
//             .skip(skip)
//             .limit(parseInt(limit));

//         const total = await CoinTransfer.countDocuments({
//             $or: [{ sender: userId }, { receiver: userId }]
//         });

//         // Categorize transfers
//         const categorized = transfers.map(transfer => ({
//             ...transfer.toObject(),
//             type: transfer.sender._id.toString() === userId ? 'sent' : 'received'
//         }));

//         res.status(200).json({
//             success: true,
//             count: transfers.length,
//             total,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: categorized
//         });
//     } catch (error) {
//         console.error('Error in getMyTransfers:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching transfers',
//             error: error.message
//         });
//     }
// };

// // @desc    Get sent transfers only
// // @route   GET /api/wallet/sent-transfers
// // @access  Private (AppUser/User Auth)
// exports.getSentTransfers = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const { page = 1, limit = 20 } = req.query;

//         const skip = (page - 1) * limit;

//         const transfers = await CoinTransfer.find({ sender: userId })
//             .populate('receiver', 'name email')
//             .sort({ createdAt: -1 })
//             .skip(skip)
//             .limit(parseInt(limit));

//         const total = await CoinTransfer.countDocuments({ sender: userId });

//         const totalSent = await CoinTransfer.aggregate([
//             { $match: { sender: mongoose.Types.ObjectId(userId) } },
//             { $group: { _id: null, total: { $sum: '$amount' } } }
//         ]);

//         res.status(200).json({
//             success: true,
//             count: transfers.length,
//             total,
//             totalAmountSent: totalSent[0]?.total || 0,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: transfers
//         });
//     } catch (error) {
//         console.error('Error in getSentTransfers:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching sent transfers',
//             error: error.message
//         });
//     }
// };

// // @desc    Get received transfers only
// // @route   GET /api/wallet/received-transfers
// // @access  Private (AppUser/User Auth)
// exports.getReceivedTransfers = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const { page = 1, limit = 20 } = req.query;

//         const skip = (page - 1) * limit;

//         const transfers = await CoinTransfer.find({ receiver: userId })
//             .populate('sender', 'name email')
//             .sort({ createdAt: -1 })
//             .skip(skip)
//             .limit(parseInt(limit));

//         const total = await CoinTransfer.countDocuments({ receiver: userId });

//         const totalReceived = await CoinTransfer.aggregate([
//             { $match: { receiver: mongoose.Types.ObjectId(userId) } },
//             { $group: { _id: null, total: { $sum: '$amount' } } }
//         ]);

//         res.status(200).json({
//             success: true,
//             count: transfers.length,
//             total,
//             totalAmountReceived: totalReceived[0]?.total || 0,
//             page: parseInt(page),
//             pages: Math.ceil(total / limit),
//             data: transfers
//         });
//     } catch (error) {
//         console.error('Error in getReceivedTransfers:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching received transfers',
//             error: error.message
//         });
//     }
// };

// // ======================
// // RUPEE WALLET MANAGEMENT (Admin)
// // ======================

// // @desc    Admin: Add rupees directly to user wallet (for referral bonus, promotional credits etc)
// // @route   POST /api/wallet/admin/add-rupees
// // @access  Private/Admin
// exports.addRupeesToUser = async (req, res) => {
//     try {
//         const { userId, amount, description, source = 'admin' } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         if (!userId || !amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide userId and amount'
//             });
//         }

//         if (amount <= 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Amount must be greater than 0'
//             });
//         }

//         // Get or create wallet
//         let wallet = await Wallet.findOne({ user: userId });
//         if (!wallet) {
//             wallet = await Wallet.create({ user: userId });
//         }

//         const referenceId = `ADMIN-CREDIT-${Date.now()}-${adminId}`;

//         // Add rupees
//         await wallet.addRupees(
//             amount,
//             source,
//             description || `₹${amount} credited by admin`,
//             referenceId
//         );

//         // Get user details for response
//         const user = await AppUser.findById(userId).select('name email phone');

//         res.status(200).json({
//             success: true,
//             message: `₹${amount} credited successfully to ${user?.name || 'user'}'s wallet`,
//             data: {
//                 userId,
//                 userName: user?.name,
//                 amountCredited: amount,
//                 newBalance: wallet.rupeeBalance,
//                 transactionId: referenceId
//             }
//         });
//     } catch (error) {
//         console.error('Error in addRupeesToUser:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error adding rupees to wallet',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Deduct rupees from user wallet
// // @route   POST /api/wallet/admin/deduct-rupees
// // @access  Private/Admin
// exports.deductRupeesFromUser = async (req, res) => {
//     try {
//         const { userId, amount, description, source = 'admin' } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         if (!userId || !amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide userId and amount'
//             });
//         }

//         if (amount <= 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Amount must be greater than 0'
//             });
//         }

//         const wallet = await Wallet.findOne({ user: userId });
//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found for this user'
//             });
//         }

//         if (wallet.rupeeBalance < amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient balance. User has ₹${wallet.rupeeBalance}`
//             });
//         }

//         const referenceId = `ADMIN-DEBIT-${Date.now()}-${adminId}`;

//         // Deduct rupees
//         await wallet.deductRupees(
//             amount,
//             source,
//             description || `₹${amount} deducted by admin`,
//             referenceId
//         );

//         const user = await AppUser.findById(userId).select('name email phone');

//         res.status(200).json({
//             success: true,
//             message: `₹${amount} deducted successfully from ${user?.name || 'user'}'s wallet`,
//             data: {
//                 userId,
//                 userName: user?.name,
//                 amountDeducted: amount,
//                 newBalance: wallet.rupeeBalance,
//                 transactionId: referenceId
//             }
//         });
//     } catch (error) {
//         console.error('Error in deductRupeesFromUser:', error);
//         res.status(500).json({
//             success: false,
//             message: error.message || 'Error deducting rupees from wallet',
//             error: error.message
//         });
//     }
// };

// // @desc    Admin: Bulk credit rupees to multiple users (for referral bonuses)
// // @route   POST /api/wallet/admin/bulk-credit-rupees
// // @access  Private/Admin
// exports.bulkCreditRupees = async (req, res) => {
//     try {
//         const { credits } = req.body;
//         const adminId = req.admin?._id || req.admin?.id;

//         if (!credits || !Array.isArray(credits) || credits.length === 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide an array of credits [{userId, amount, description}]'
//             });
//         }

//         const results = [];
//         let successCount = 0;
//         let failureCount = 0;

//         for (const credit of credits) {
//             try {
//                 const { userId, amount, description } = credit;

//                 if (!userId || !amount || amount <= 0) {
//                     results.push({
//                         userId,
//                         success: false,
//                         message: 'Invalid userId or amount'
//                     });
//                     failureCount++;
//                     continue;
//                 }

//                 let wallet = await Wallet.findOne({ user: userId });
//                 if (!wallet) {
//                     wallet = await Wallet.create({ user: userId });
//                 }

//                 const referenceId = `BULK-CREDIT-${Date.now()}-${adminId}`;

//                 await wallet.addRupees(
//                     amount,
//                     'admin',
//                     description || `₹${amount} credited (bulk credit)`,
//                     referenceId
//                 );

//                 results.push({
//                     userId,
//                     success: true,
//                     amount,
//                     newBalance: wallet.rupeeBalance
//                 });
//                 successCount++;
//             } catch (err) {
//                 results.push({
//                     userId: credit.userId,
//                     success: false,
//                     message: err.message
//                 });
//                 failureCount++;
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: `Bulk credit completed. Success: ${successCount}, Failed: ${failureCount}`,
//             data: {
//                 successCount,
//                 failureCount,
//                 results
//             }
//         });
//     } catch (error) {
//         console.error('Error in bulkCreditRupees:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error processing bulk credit',
//             error: error.message
//         });
//     }
// };

// // ======================
// // HOSPITAL PAYMENT APIS (Using Wallet Balance)
// // ======================

// // @desc    Use wallet balance to pay at hospital (for co-payments, treatments etc)
// // @route   POST /api/wallet/pay-hospital
// // @access  Private/AppUser
// exports.payAtHospital = async (req, res) => {
//     try {
//         const { amount, hospitalId, hospitalName, serviceType, serviceDescription, appointmentId } = req.body;
//         const userId = req.user._id;

//         if (!amount || amount <= 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a valid amount'
//             });
//         }

//         if (!serviceType) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide service type (consultation, treatment, diagnostic, pharmacy, other)'
//             });
//         }

//         const wallet = await Wallet.findOne({ user: userId });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         // Check balance (can use either rupees or coins based on preference)
//         if (wallet.rupeeBalance < amount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient wallet balance. Available: ₹${wallet.rupeeBalance}`,
//                 data: {
//                     availableBalance: wallet.rupeeBalance,
//                     requiredAmount: amount
//                 }
//             });
//         }

//         // Generate payment transaction ID
//         const paymentTransactionId = `HP-${userId.toString().slice(-6)}-${Date.now()}`;

//         // Deduct from wallet
//         await wallet.deductRupees(
//             amount,
//             'service_used',
//             `Payment at ${hospitalName || 'Hospital'} - ${serviceType}: ${serviceDescription || 'Service'}`,
//             paymentTransactionId
//         );

//         // Create hospital payment record
//         const paymentRecord = {
//             userId,
//             transactionId: paymentTransactionId,
//             amount,
//             hospitalId,
//             hospitalName,
//             serviceType,
//             serviceDescription,
//             appointmentId,
//             status: 'completed',
//             paidAt: new Date(),
//             balanceAfter: wallet.rupeeBalance
//         };

//         res.status(200).json({
//             success: true,
//             message: `Payment of ₹${amount} successful at ${hospitalName || 'Hospital'}`,
//             data: {
//                 payment: paymentRecord,
//                 wallet: {
//                     previousBalance: wallet.rupeeBalance + amount,
//                     amountPaid: amount,
//                     newBalance: wallet.rupeeBalance
//                 }
//             }
//         });
//     } catch (error) {
//         console.error('Error in payAtHospital:', error);
//         res.status(500).json({
//             success: false,
//             message: error.message || 'Error processing payment',
//             error: error.message
//         });
//     }
// };

// // @desc    Get hospital payment history
// // @route   GET /api/wallet/hospital-payments
// // @access  Private/AppUser
// exports.getHospitalPaymentHistory = async (req, res) => {
//     try {
//         const userId = req.user._id;
//         const { page = 1, limit = 20, hospitalId, serviceType } = req.query;

//         const wallet = await Wallet.findOne({ user: userId });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         // Filter transactions for hospital payments (service_used source)
//         let hospitalPayments = wallet.transactions.filter(t => 
//             t.source === 'service_used' && t.type === 'debit'
//         );

//         // Sort by date (newest first)
//         hospitalPayments.sort((a, b) => new Date(b.date) - new Date(a.date));

//         // Pagination
//         const startIndex = (page - 1) * limit;
//         const endIndex = page * limit;
//         const paginatedPayments = hospitalPayments.slice(startIndex, endIndex);

//         // Calculate total spent at hospitals
//         const totalSpent = hospitalPayments.reduce((sum, p) => sum + p.amount, 0);

//         res.status(200).json({
//             success: true,
//             count: paginatedPayments.length,
//             total: hospitalPayments.length,
//             totalSpent,
//             page: parseInt(page),
//             pages: Math.ceil(hospitalPayments.length / limit),
//             data: paginatedPayments
//         });
//     } catch (error) {
//         console.error('Error in getHospitalPaymentHistory:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching hospital payment history',
//             error: error.message
//         });
//     }
// };

// // @desc    Check wallet balance before payment (pre-payment validation)
// // @route   POST /api/wallet/check-balance
// // @access  Private/AppUser
// exports.checkBalanceForPayment = async (req, res) => {
//     try {
//         const { amount } = req.body;
//         const userId = req.user._id;

//         const wallet = await Wallet.findOne({ user: userId });

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         const hasSufficientBalance = wallet.rupeeBalance >= amount;
//         const shortfall = hasSufficientBalance ? 0 : amount - wallet.rupeeBalance;

//         res.status(200).json({
//             success: true,
//             data: {
//                 currentBalance: wallet.rupeeBalance,
//                 requestedAmount: amount,
//                 hasSufficientBalance,
//                 shortfall,
//                 coinsAvailable: wallet.totalCoins,
//                 message: hasSufficientBalance 
//                     ? 'Sufficient balance available for payment' 
//                     : `Insufficient balance. You need ₹${shortfall} more.`
//             }
//         });
//     } catch (error) {
//         console.error('Error in checkBalanceForPayment:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error checking balance',
//             error: error.message
//         });
//     }
// };

// // ======================
// // WALLET AUDIT TRAIL
// // ======================

// // @desc    Get complete wallet audit trail (Admin)
// // @route   GET /api/wallet/admin/audit-trail/:userId
// // @access  Private/Admin
// exports.getWalletAuditTrail = async (req, res) => {
//     try {
//         const { userId } = req.params;
//         const { startDate, endDate, type, source, currency, page = 1, limit = 50 } = req.query;

//         const wallet = await Wallet.findOne({ user: userId })
//             .populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         let transactions = [...wallet.transactions];

//         // Filter by date range
//         if (startDate) {
//             transactions = transactions.filter(t => new Date(t.date) >= new Date(startDate));
//         }
//         if (endDate) {
//             transactions = transactions.filter(t => new Date(t.date) <= new Date(endDate));
//         }

//         // Filter by type
//         if (type) {
//             transactions = transactions.filter(t => t.type === type);
//         }

//         // Filter by source
//         if (source) {
//             transactions = transactions.filter(t => t.source === source);
//         }

//         // Filter by currency
//         if (currency) {
//             transactions = transactions.filter(t => t.currency === currency);
//         }

//         // Sort by date (newest first)
//         transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

//         // Calculate summary
//         const summary = {
//             totalCredits: transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0),
//             totalDebits: transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0),
//             coinCredits: transactions.filter(t => t.type === 'credit' && t.currency === 'coins').reduce((sum, t) => sum + t.amount, 0),
//             coinDebits: transactions.filter(t => t.type === 'debit' && t.currency === 'coins').reduce((sum, t) => sum + t.amount, 0),
//             rupeeCredits: transactions.filter(t => t.type === 'credit' && t.currency === 'rupees').reduce((sum, t) => sum + t.amount, 0),
//             rupeeDebits: transactions.filter(t => t.type === 'debit' && t.currency === 'rupees').reduce((sum, t) => sum + t.amount, 0),
//             transactionsBySource: {}
//         };

//         // Group by source
//         transactions.forEach(t => {
//             if (!summary.transactionsBySource[t.source]) {
//                 summary.transactionsBySource[t.source] = { count: 0, totalAmount: 0 };
//             }
//             summary.transactionsBySource[t.source].count++;
//             summary.transactionsBySource[t.source].totalAmount += t.amount;
//         });

//         // Pagination
//         const startIndex = (page - 1) * limit;
//         const endIndex = page * limit;
//         const paginatedTransactions = transactions.slice(startIndex, endIndex);

//         res.status(200).json({
//             success: true,
//             data: {
//                 user: wallet.user,
//                 currentBalance: {
//                     coins: wallet.totalCoins,
//                     rupees: wallet.rupeeBalance,
//                     lockedCoins: wallet.lockedCoins
//                 },
//                 lifetimeStats: {
//                     coinsEarned: wallet.lifetimeEarned,
//                     coinsSpent: wallet.lifetimeSpent,
//                     rupeesEarned: wallet.lifetimeRupeesEarned,
//                     rupeesWithdrawn: wallet.lifetimeRupeesWithdrawn
//                 },
//                 summary,
//                 transactions: paginatedTransactions,
//                 pagination: {
//                     total: transactions.length,
//                     page: parseInt(page),
//                     pages: Math.ceil(transactions.length / limit)
//                 }
//             }
//         });
//     } catch (error) {
//         console.error('Error in getWalletAuditTrail:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching audit trail',
//             error: error.message
//         });
//     }
// };

// // @desc    Export wallet transactions (Admin - for reconciliation)
// // @route   GET /api/wallet/admin/export/:userId
// // @access  Private/Admin
// exports.exportWalletTransactions = async (req, res) => {
//     try {
//         const { userId } = req.params;
//         const { startDate, endDate, format = 'json' } = req.query;

//         const wallet = await Wallet.findOne({ user: userId })
//             .populate('user', 'name email phone');

//         if (!wallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Wallet not found'
//             });
//         }

//         let transactions = [...wallet.transactions];

//         // Filter by date range
//         if (startDate) {
//             transactions = transactions.filter(t => new Date(t.date) >= new Date(startDate));
//         }
//         if (endDate) {
//             transactions = transactions.filter(t => new Date(t.date) <= new Date(endDate));
//         }

//         // Sort by date
//         transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

//         // Format for export
//         const exportData = transactions.map(t => ({
//             date: t.date,
//             type: t.type,
//             amount: t.amount,
//             currency: t.currency || 'coins',
//             source: t.source,
//             description: t.description,
//             referenceId: t.referenceId,
//             balanceAfter: t.balanceAfter
//         }));

//         res.status(200).json({
//             success: true,
//             data: {
//                 user: {
//                     id: wallet.user._id,
//                     name: wallet.user.name,
//                     email: wallet.user.email,
//                     phone: wallet.user.phone
//                 },
//                 exportDate: new Date(),
//                 dateRange: {
//                     from: startDate || 'All time',
//                     to: endDate || 'Present'
//                 },
//                 totalTransactions: exportData.length,
//                 transactions: exportData
//             }
//         });
//     } catch (error) {
//         console.error('Error in exportWalletTransactions:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error exporting transactions',
//             error: error.message
//         });
//     }
// };

// // @desc    Get wallet summary for all users (Admin Dashboard KPI)
// // @route   GET /api/wallet/admin/summary
// // @access  Private/Admin
// exports.getWalletsSummary = async (req, res) => {
//     try {
//         // Total wallets
//         const totalWallets = await Wallet.countDocuments();

//         // Aggregate statistics
//         const stats = await Wallet.aggregate([
//             {
//                 $group: {
//                     _id: null,
//                     totalCoins: { $sum: '$totalCoins' },
//                     totalRupees: { $sum: '$rupeeBalance' },
//                     totalLockedCoins: { $sum: '$lockedCoins' },
//                     totalLifetimeCoinsEarned: { $sum: '$lifetimeEarned' },
//                     totalLifetimeCoinsSpent: { $sum: '$lifetimeSpent' },
//                     totalLifetimeRupeesEarned: { $sum: '$lifetimeRupeesEarned' },
//                     totalLifetimeRupeesWithdrawn: { $sum: '$lifetimeRupeesWithdrawn' }
//                 }
//             }
//         ]);

//         // Referral earnings
//         const referralStats = await Referral.aggregate([
//             { $match: { status: 'credited' } },
//             {
//                 $group: {
//                     _id: null,
//                     totalReferralEarnings: { $sum: '$commission.amount' },
//                     totalReferrals: { $sum: 1 }
//                 }
//             }
//         ]);

//         // Pending referral commissions
//         const pendingReferrals = await Referral.aggregate([
//             { $match: { status: 'confirmed' } },
//             {
//                 $group: {
//                     _id: null,
//                     pendingCommissions: { $sum: '$commission.amount' },
//                     pendingCount: { $sum: 1 }
//                 }
//             }
//         ]);

//         // Today's activity
//         const todayStart = new Date();
//         todayStart.setHours(0, 0, 0, 0);

//         // Get wallets with transactions from today
//         const walletsWithTodayTransactions = await Wallet.aggregate([
//             { $unwind: '$transactions' },
//             { $match: { 'transactions.date': { $gte: todayStart } } },
//             {
//                 $group: {
//                     _id: null,
//                     todayCredits: {
//                         $sum: { $cond: [{ $eq: ['$transactions.type', 'credit'] }, '$transactions.amount', 0] }
//                     },
//                     todayDebits: {
//                         $sum: { $cond: [{ $eq: ['$transactions.type', 'debit'] }, '$transactions.amount', 0] }
//                     },
//                     todayTransactionCount: { $sum: 1 }
//                 }
//             }
//         ]);

//         res.status(200).json({
//             success: true,
//             data: {
//                 overview: {
//                     totalWallets,
//                     totalCoinsInSystem: stats[0]?.totalCoins || 0,
//                     totalRupeesInSystem: stats[0]?.totalRupees || 0,
//                     totalLockedCoins: stats[0]?.totalLockedCoins || 0
//                 },
//                 lifetime: {
//                     coinsEarned: stats[0]?.totalLifetimeCoinsEarned || 0,
//                     coinsSpent: stats[0]?.totalLifetimeCoinsSpent || 0,
//                     rupeesEarned: stats[0]?.totalLifetimeRupeesEarned || 0,
//                     rupeesWithdrawn: stats[0]?.totalLifetimeRupeesWithdrawn || 0
//                 },
//                 referrals: {
//                     totalCreditedReferrals: referralStats[0]?.totalReferrals || 0,
//                     totalReferralEarnings: referralStats[0]?.totalReferralEarnings || 0,
//                     pendingReferralCount: pendingReferrals[0]?.pendingCount || 0,
//                     pendingCommissions: pendingReferrals[0]?.pendingCommissions || 0
//                 },
//                 today: {
//                     totalCredits: walletsWithTodayTransactions[0]?.todayCredits || 0,
//                     totalDebits: walletsWithTodayTransactions[0]?.todayDebits || 0,
//                     transactionCount: walletsWithTodayTransactions[0]?.todayTransactionCount || 0
//                 }
//             }
//         });
//     } catch (error) {
//         console.error('Error in getWalletsSummary:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching wallet summary',
//             error: error.message
//         });
//     }
// };

// // ============ QR CODE PAYMENT SYSTEM ============

// // @desc    Validate QR payment request
// // @route   POST /api/wallet/validate-qr-payment
// // @access  Private (AppUser)
// exports.validateQRPayment = async (req, res) => {
//     try {
//         const { qrData } = req.body;
//         const appUserId = req.user._id;

//         if (!qrData) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'QR data is required'
//             });
//         }

//         // Parse QR data
//         let parsedData;
//         try {
//             parsedData = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
//         } catch (error) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Invalid QR code format'
//             });
//         }

//         const { requestId, receiverId, amount } = parsedData;

//         if (!requestId || !receiverId) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Invalid QR code data'
//             });
//         }

//         // Find payment request
//         const paymentRequest = await PaymentRequest.findOne({ requestId })
//             .populate('receiver', 'name email role');

//         if (!paymentRequest) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Payment request not found'
//             });
//         }

//         // Check if valid
//         if (!paymentRequest.isValid()) {
//             await paymentRequest.save(); // Save updated status
//             return res.status(400).json({
//                 success: false,
//                 message: `Payment request is ${paymentRequest.status}`,
//                 details: {
//                     status: paymentRequest.status,
//                     expiresAt: paymentRequest.expiresAt
//                 }
//             });
//         }

//         // Get app user wallet
//         const appUserWallet = await Wallet.findOne({ user: appUserId });
//         if (!appUserWallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Your wallet not found'
//             });
//         }

//         // Check if amount is required (dynamic payment)
//         const paymentAmount = paymentRequest.amount || amount;
//         if (!paymentAmount) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Payment amount is required'
//             });
//         }

//         // Check sufficient balance
//         if (appUserWallet.totalCoins < paymentAmount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient coins. You have ${appUserWallet.totalCoins} coins, but need ${paymentAmount} coins`,
//                 details: {
//                     required: paymentAmount,
//                     available: appUserWallet.totalCoins,
//                     shortfall: paymentAmount - appUserWallet.totalCoins
//                 }
//             });
//         }

//         // Return validation success with payment details
//         res.status(200).json({
//             success: true,
//             message: 'Payment request is valid',
//             data: {
//                 paymentRequest: {
//                     requestId: paymentRequest.requestId,
//                     receiver: {
//                         id: paymentRequest.receiver._id,
//                         name: paymentRequest.receiver.name,
//                         email: paymentRequest.receiver.email,
//                         role: paymentRequest.receiver.role
//                     },
//                     amount: paymentAmount,
//                     purpose: paymentRequest.purpose,
//                     expiresAt: paymentRequest.expiresAt
//                 },
//                 yourBalance: appUserWallet.totalCoins,
//                 balanceAfterPayment: appUserWallet.totalCoins - paymentAmount
//             }
//         });

//     } catch (error) {
//         console.error('Error in validateQRPayment:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error validating QR payment',
//             error: error.message
//         });
//     }
// };

// // @desc    Transfer coins via QR code
// // @route   POST /api/wallet/qr-payment
// // @access  Private (AppUser)
// exports.qrPayment = async (req, res) => {
//     try {
//         const { qrData, amount: customAmount, note } = req.body;
//         const appUserId = req.user._id;

//         if (!qrData) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'QR data is required'
//             });
//         }

//         // Parse QR data
//         let parsedData;
//         try {
//             parsedData = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
//         } catch (error) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Invalid QR code format'
//             });
//         }

//         const { requestId, receiverId } = parsedData;

//         // Find payment request
//         const paymentRequest = await PaymentRequest.findOne({ requestId })
//             .populate('receiver', 'name email role');

//         if (!paymentRequest) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Payment request not found'
//             });
//         }

//         // Validate payment request
//         if (!paymentRequest.isValid()) {
//             await paymentRequest.save();
//             return res.status(400).json({
//                 success: false,
//                 message: `Payment request is ${paymentRequest.status}`
//             });
//         }

//         // Check receiver exists
//         const receiver = await User.findById(receiverId);
//         if (!receiver) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Receiver not found'
//             });
//         }

//         // Determine payment amount
//         const paymentAmount = paymentRequest.amount || customAmount;
//         if (!paymentAmount || paymentAmount < 1) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Valid payment amount is required'
//             });
//         }

//         // Get sender wallet
//         const senderWallet = await Wallet.findOne({ user: appUserId });
//         if (!senderWallet) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Your wallet not found'
//             });
//         }

//         // Check sufficient balance
//         if (senderWallet.totalCoins < paymentAmount) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Insufficient coins. You have ${senderWallet.totalCoins} coins`
//             });
//         }

//         // Get or create receiver wallet
//         let receiverWallet = await Wallet.findOne({ user: receiverId });
//         if (!receiverWallet) {
//             receiverWallet = await Wallet.create({ user: receiverId });
//         }

//         // Store balances before transfer
//         const senderBalanceBefore = senderWallet.totalCoins;
//         const receiverBalanceBefore = receiverWallet.totalCoins;

//         // Deduct from sender
//         senderWallet.totalCoins -= paymentAmount;
//         senderWallet.lifetimeSpent += paymentAmount;

//         // Add to receiver
//         receiverWallet.totalCoins += paymentAmount;
//         receiverWallet.lifetimeEarned += paymentAmount;

//         // Create transfer record
//         const transfer = await CoinTransfer.create({
//             sender: appUserId,
//             senderModel: 'AppUser',
//             receiver: receiverId,
//             receiverModel: 'User',
//             amount: paymentAmount,
//             note: note || paymentRequest.purpose || 'QR Payment',
//             status: 'completed',
//             senderBalanceBefore,
//             senderBalanceAfter: senderWallet.totalCoins,
//             receiverBalanceBefore,
//             receiverBalanceAfter: receiverWallet.totalCoins
//         });

//         // Add transactions to both wallets
//         senderWallet.transactions.push({
//             type: 'debit',
//             amount: paymentAmount,
//             currency: 'coins',
//             source: 'admin',
//             description: `QR Payment to ${receiver.name} - ${paymentRequest.purpose || 'Service'}`,
//             referenceId: transfer.transactionId,
//             balanceAfter: senderWallet.totalCoins
//         });

//         receiverWallet.transactions.push({
//             type: 'credit',
//             amount: paymentAmount,
//             currency: 'coins',
//             source: 'admin',
//             description: `Received QR payment from ${req.user.name} - ${paymentRequest.purpose || 'Service'}`,
//             referenceId: transfer.transactionId,
//             balanceAfter: receiverWallet.totalCoins
//         });

//         // Save both wallets
//         await senderWallet.save();
//         await receiverWallet.save();

//         // Update payment request
//         if (paymentRequest.amount) {
//             // Fixed amount - mark as completed
//             paymentRequest.status = 'completed';
//         }
//         paymentRequest.usageCount += 1;
//         paymentRequest.paidBy = appUserId;
//         paymentRequest.paidAmount = paymentAmount;
//         paymentRequest.paidAt = new Date();
//         paymentRequest.transactionId = transfer.transactionId;

//         // Check if max usage reached
//         if (paymentRequest.maxUsageCount && paymentRequest.usageCount >= paymentRequest.maxUsageCount) {
//             paymentRequest.status = 'completed';
//         }

//         await paymentRequest.save();

//         res.status(200).json({
//             success: true,
//             message: `Successfully paid ${paymentAmount} coins to ${receiver.name}`,
//             data: {
//                 transactionId: transfer.transactionId,
//                 amount: paymentAmount,
//                 receiver: {
//                     name: receiver.name,
//                     email: receiver.email,
//                     role: receiver.role
//                 },
//                 purpose: paymentRequest.purpose,
//                 yourBalance: senderWallet.totalCoins,
//                 timestamp: transfer.createdAt
//             }
//         });

//     } catch (error) {
//         console.error('Error in qrPayment:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error processing QR payment',
//             error: error.message
//         });
//     }
// };
// ============ HOSPITAL/CLINIC/MEDICAL WITHDRAWAL SYSTEM ============

// @desc    Request withdrawal for Hospital/Clinic/Medical users
// @route   POST /api/wallet/provider/request-withdrawal
// @access  Private/User (Hospital/Clinic/Medical)
exports.requestProviderWithdrawal = async (req, res) => {
    try {
        const { amount, paymentMethod, upiId, bankDetails } = req.body;
        const userId = req.user._id;

        console.log('🏥 Provider Withdrawal Request:', {
            userId,
            userRole: req.user.role,
            amount,
            paymentMethod
        });

        // Validate user is hospital/clinic/medical
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Only Hospital, Clinic, or Medical users can request withdrawals'
            });
        }

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        if (!paymentMethod || !['upi', 'bank_transfer', 'cash'].includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid payment method (upi, bank_transfer, or cash)'
            });
        }

        // Validate payment details
        if (paymentMethod === 'upi' && !upiId) {
            return res.status(400).json({
                success: false,
                message: 'UPI ID is required for UPI withdrawal'
            });
        }

        if (paymentMethod === 'bank_transfer') {
            if (!bankDetails || !bankDetails.accountNumber || !bankDetails.ifscCode) {
                return res.status(400).json({
                    success: false,
                    message: 'Bank account details (accountNumber, ifscCode, accountHolderName, bankName) are required for bank transfer'
                });
            }
        }

        // Get provider's wallet
        let wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            console.log('💰 Creating new wallet for provider:', userId);
            wallet = await Wallet.create({ 
                user: userId,
                userModel: 'User' // Important: Required for settlement to find provider wallets
            });
        }

        // Check if provider has enough coins
        const availableCoins = wallet.totalCoins - wallet.lockedCoins;
        if (availableCoins < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient coins. Available: ${availableCoins} coins (${wallet.lockedCoins} locked)`
            });
        }

        // Lock the coins for withdrawal
        wallet.lockedCoins += amount;

        // Create withdrawal request
        const withdrawal = {
            amount,
            paymentMethod,
            upiId: paymentMethod === 'upi' ? upiId : undefined,
            bankDetails: paymentMethod === 'bank_transfer' ? bankDetails : undefined,
            status: 'pending',
            requestedAt: new Date()
        };

        wallet.withdrawals.push(withdrawal);

        // Add transaction record
        wallet.transactions.push({
            type: 'debit',
            amount,
            currency: 'coins',
            source: 'withdrawal',
            description: `Withdrawal request - ${paymentMethod}`,
            referenceId: wallet.withdrawals[wallet.withdrawals.length - 1]._id.toString(),
            balanceAfter: wallet.totalCoins - wallet.lockedCoins
        });

        await wallet.save();

        console.log('✅ Provider withdrawal request created:', {
            withdrawalId: wallet.withdrawals[wallet.withdrawals.length - 1]._id,
            amount,
            lockedCoins: wallet.lockedCoins
        });

        res.status(200).json({
            success: true,
            message: 'Withdrawal request submitted successfully. Admin will process it soon.',
            data: {
                withdrawal: wallet.withdrawals[wallet.withdrawals.length - 1],
                availableBalance: wallet.totalCoins - wallet.lockedCoins,
                lockedCoins: wallet.lockedCoins
            }
        });
    } catch (error) {
        console.error('❌ Error in requestProviderWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating withdrawal request',
            error: error.message
        });
    }
};

// @desc    Get provider's withdrawal requests
// @route   GET /api/wallet/provider/my-withdrawals
// @access  Private/User (Hospital/Clinic/Medical)
exports.getProviderWithdrawals = async (req, res) => {
    try {
        const userId = req.user._id;

        // Validate user is hospital/clinic/medical
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Only Hospital, Clinic, or Medical users can access this'
            });
        }

        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                withdrawals: wallet.withdrawals.sort((a, b) => b.requestedAt - a.requestedAt),
                totalCoins: wallet.totalCoins,
                lockedCoins: wallet.lockedCoins,
                availableCoins: wallet.totalCoins - wallet.lockedCoins
            }
        });
    } catch (error) {
        console.error('❌ Error in getProviderWithdrawals:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching withdrawals',
            error: error.message
        });
    }
};

// @desc    Get provider's wallet details
// @route   GET /api/wallet/provider/my-wallet
// @access  Private/User (Hospital/Clinic/Medical)
exports.getProviderWallet = async (req, res) => {
    try {
        const userId = req.user._id;

        // Validate user is hospital/clinic/medical
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Only Hospital, Clinic, or Medical users can access this'
            });
        }

        let wallet = await Wallet.findOne({ user: userId }).populate('user', 'name email phone role');

        if (!wallet) {
            console.log('💰 Creating new wallet for provider:', userId);
            wallet = await Wallet.create({ 
                user: userId,
                userModel: 'User' // Important: Required for settlement to find provider wallets
            });
            wallet = await Wallet.findById(wallet._id).populate('user', 'name email phone role');
        }

        // Calculate stats
        const pendingWithdrawals = wallet.withdrawals.filter(w => w.status === 'pending').length;
        const approvedWithdrawals = wallet.withdrawals.filter(w => w.status === 'approved').length;
        const totalWithdrawn = wallet.withdrawals
            .filter(w => w.status === 'approved')
            .reduce((sum, w) => sum + w.amount, 0);

        res.status(200).json({
            success: true,
            data: {
                wallet: {
                    totalCoins: wallet.totalCoins,
                    lockedCoins: wallet.lockedCoins,
                    availableCoins: wallet.totalCoins - wallet.lockedCoins,
                    lifetimeEarned: wallet.lifetimeEarned,
                    lifetimeSpent: wallet.lifetimeSpent,
                    rupeeBalance: wallet.rupeeBalance
                },
                withdrawalStats: {
                    pending: pendingWithdrawals,
                    approved: approvedWithdrawals,
                    totalWithdrawn
                },
                recentTransactions: wallet.transactions.slice(-10).reverse(),
                user: wallet.user
            }
        });
    } catch (error) {
        console.error('❌ Error in getProviderWallet:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet details',
            error: error.message
        });
    }
};

// ============================================================================
// PROVIDER WALLET APIS (Hospital/Clinic/Medical - User Model)
// ============================================================================

// @desc    Get provider's wallet (Hospital/Clinic/Medical)
// @route   GET /api/wallet/provider/my-wallet
// @access  Private/User (Hospital/Clinic/Medical)
exports.getMyProviderWallet = async (req, res) => {
    try {
        const userId = req.user._id;
        console.log('📥 getMyProviderWallet request from user:', userId, 'Role:', req.user.role);

        // Validate user is hospital/clinic/medical
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            console.log('❌ Invalid role for provider wallet:', req.user.role);
            return res.status(403).json({
                success: false,
                message: 'Only Hospital, Clinic, or Medical users can access provider wallet'
            });
        }

        // Use Wallet model (same as AppUsers) for providers
        let wallet = await Wallet.findOne({ user: userId }).populate('user', 'name email role');

        if (!wallet) {
            console.log('⚠️ No wallet found, creating new Wallet for provider');
            wallet = await Wallet.create({ 
                user: userId,
                userModel: 'User' // Important: Required for settlement to find provider wallets
            });
            wallet = await Wallet.findById(wallet._id).populate('user', 'name email role');
        }

        console.log('✅ Provider Wallet found:', {
            totalCoins: wallet.totalCoins,
            lockedCoins: wallet.lockedCoins,
            availableCoins: wallet.totalCoins - wallet.lockedCoins,
            lifetimeEarned: wallet.lifetimeEarned,
            lifetimeSpent: wallet.lifetimeSpent
        });

        // Calculate withdrawal stats
        const pendingWithdrawals = wallet.withdrawals ? wallet.withdrawals.filter(w => w.status === 'pending').length : 0;
        const approvedWithdrawals = wallet.withdrawals ? wallet.withdrawals.filter(w => w.status === 'approved' || w.status === 'completed').length : 0;
        const totalWithdrawnAmount = wallet.withdrawals 
            ? wallet.withdrawals.filter(w => w.status === 'approved' || w.status === 'completed').reduce((sum, w) => sum + w.amount, 0)
            : 0;

        res.status(200).json({
            success: true,
            data: {
                wallet: {
                    totalCoins: wallet.totalCoins || 0,
                    availableCoins: (wallet.totalCoins || 0) - (wallet.lockedCoins || 0),
                    lockedCoins: wallet.lockedCoins || 0,
                    lifetimeEarned: wallet.lifetimeEarned || 0,
                    lifetimeWithdrawn: wallet.lifetimeSpent || 0
                },
                withdrawalStats: {
                    pending: pendingWithdrawals,
                    approved: approvedWithdrawals,
                    totalWithdrawn: totalWithdrawnAmount
                },
                recentTransactions: wallet.transactions ? wallet.transactions.slice(-10).reverse() : [],
                user: {
                    name: wallet.user?.name || '',
                    email: wallet.user?.email || '',
                    role: wallet.user?.role || ''
                }
            }
        });
    } catch (error) {
        console.error('❌ Error in getMyProviderWallet:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching provider wallet',
            error: error.message
        });
    }
};

// @desc    Request withdrawal (Provider - Hospital/Clinic/Medical)
// @route   POST /api/wallet/provider/request-withdrawal
// @access  Private/User (Hospital/Clinic/Medical)
exports.requestProviderWithdrawal = async (req, res) => {
    try {
        const { amount, paymentMethod, upiId, bankDetails, cashDetails, remarks } = req.body;
        const userId = req.user._id;

        console.log('🏥 Provider Withdrawal Request:', {
            userId,
            userRole: req.user.role,
            amount,
            paymentMethod,
            body: req.body
        });

        // Validate user is hospital/clinic/medical
        if (!['hospital', 'clinic', 'medical'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Only Hospital, Clinic, or Medical users can request withdrawals'
            });
        }

        // Validation
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount (minimum 1 coin)'
            });
        }

        if (!paymentMethod || !['upi', 'bank_transfer', 'cash'].includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid payment method (upi, bank_transfer, or cash)'
            });
        }

        // Validate payment details
        if (paymentMethod === 'upi' && !upiId) {
            return res.status(400).json({
                success: false,
                message: 'UPI ID is required for UPI withdrawal'
            });
        }

        if (paymentMethod === 'bank_transfer') {
            if (!bankDetails || !bankDetails.accountNumber || !bankDetails.ifscCode || 
                !bankDetails.accountHolderName || !bankDetails.bankName) {
                return res.status(400).json({
                    success: false,
                    message: 'Complete bank details (accountNumber, ifscCode, accountHolderName, bankName) are required'
                });
            }
        }

        // Use Wallet model (same as getMyProviderWallet)
        console.log('🔍 Looking for wallet with userId:', userId, 'Type:', typeof userId);
        let wallet = await Wallet.findOne({ user: userId });

        console.log('🔍 Wallet found:', wallet ? `YES (ID: ${wallet._id})` : 'NO');

        if (!wallet) {
            console.log('💰 Creating new wallet for provider:', userId);
            wallet = await Wallet.create({ user: userId });
            console.log('💰 New wallet created with ID:', wallet._id);
        }

        // Check available coins
        const availableCoins = (wallet.totalCoins || 0) - (wallet.lockedCoins || 0);
        if (availableCoins < amount) {
            return res.status(400).json({
                success: false,
                message: `Insufficient available coins. You have ${availableCoins} coins available`,
                data: {
                    availableCoins: availableCoins,
                    lockedCoins: wallet.lockedCoins || 0,
                    totalCoins: wallet.totalCoins || 0
                }
            });
        }

        // Lock coins for this withdrawal
        wallet.lockedCoins = (wallet.lockedCoins || 0) + amount;

        // Create withdrawal request
        const withdrawal = {
            amount,
            paymentMethod,
            upiId: paymentMethod === 'upi' ? upiId : undefined,
            bankDetails: paymentMethod === 'bank_transfer' ? bankDetails : undefined,
            cashDetails: paymentMethod === 'cash' ? cashDetails : undefined,
            remarks: remarks || '',
            status: 'pending',
            requestedAt: new Date()
        };

        // Initialize withdrawals array if not exists
        if (!wallet.withdrawals) {
            wallet.withdrawals = [];
        }

        wallet.withdrawals.push(withdrawal);

        // Add transaction record
        if (!wallet.transactions) {
            wallet.transactions = [];
        }

        wallet.transactions.push({
            type: 'debit',
            amount,
            currency: 'coins',
            source: 'withdrawal',
            description: `Withdrawal request - ${paymentMethod}`,
            referenceId: `WD-${Date.now()}`,
            balanceAfter: wallet.totalCoins - wallet.lockedCoins
        });

        console.log('💾 Saving wallet with withdrawal... WalletId:', wallet._id, 'UserId:', wallet.user);
        console.log('💾 Withdrawals before save:', wallet.withdrawals.length);

        await wallet.save();

        // Verify save by re-fetching
        const verifyWallet = await Wallet.findById(wallet._id);
        console.log('✅ Verification - Withdrawals after save:', verifyWallet?.withdrawals?.length);

        console.log('✅ Provider withdrawal request created:', {
            walletId: wallet._id,
            walletUserId: wallet.user,
            withdrawalId: wallet.withdrawals[wallet.withdrawals.length - 1]._id,
            amount,
            lockedCoins: wallet.lockedCoins,
            totalWithdrawals: wallet.withdrawals.length
        });

        res.status(200).json({
            success: true,
            message: `Withdrawal request of ${amount} coins submitted successfully. Coins are locked until admin processes your request.`,
            data: {
                withdrawal: wallet.withdrawals[wallet.withdrawals.length - 1],
                wallet: {
                    totalCoins: wallet.totalCoins,
                    availableCoins: wallet.totalCoins - wallet.lockedCoins,
                    lockedCoins: wallet.lockedCoins
                }
            }
        });
    } catch (error) {
        console.error('❌ Error in requestProviderWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error creating withdrawal request',
            error: error.message
        });
    }
};

// @desc    Get provider's withdrawal history
// @route   GET /api/wallet/provider/my-withdrawals
// @access  Private/User (Hospital/Clinic/Medical)
exports.getMyProviderWithdrawals = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status, page = 1, limit = 20 } = req.query;

        console.log('📋 getMyProviderWithdrawals called for userId:', userId);

        // Use Wallet model (same as other provider APIs)
        const wallet = await Wallet.findOne({ user: userId });

        console.log('📋 Wallet found:', wallet ? 'YES' : 'NO');
        console.log('📋 Wallet withdrawals count:', wallet?.withdrawals?.length || 0);
        if (wallet?.withdrawals?.length > 0) {
            console.log('📋 Withdrawal details:', JSON.stringify(wallet.withdrawals, null, 2));
        }

        if (!wallet) {
            console.log('📋 No wallet found, returning empty');
            return res.status(200).json({
                success: true,
                count: 0,
                totalPages: 0,
                currentPage: 1,
                stats: { total: 0, pending: 0, completed: 0, rejected: 0, totalAmountWithdrawn: 0 },
                data: []
            });
        }

        let withdrawals = wallet.withdrawals || [];

        // Filter by status if provided
        if (status && ['pending', 'approved', 'rejected', 'completed'].includes(status)) {
            withdrawals = withdrawals.filter(w => w.status === status);
        }

        // Sort by most recent first
        withdrawals.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedWithdrawals = withdrawals.slice(startIndex, endIndex);

        // Calculate stats
        const stats = {
            total: withdrawals.length,
            pending: withdrawals.filter(w => w.status === 'pending').length,
            completed: withdrawals.filter(w => w.status === 'completed' || w.status === 'approved').length,
            rejected: withdrawals.filter(w => w.status === 'rejected').length,
            totalAmountWithdrawn: withdrawals
                .filter(w => w.status === 'completed' || w.status === 'approved')
                .reduce((sum, w) => sum + w.amount, 0)
        };

        res.status(200).json({
            success: true,
            count: paginatedWithdrawals.length,
            totalPages: Math.ceil(withdrawals.length / limit),
            currentPage: parseInt(page),
            stats,
            data: paginatedWithdrawals
        });
    } catch (error) {
        console.error('Error in getMyProviderWithdrawals:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching withdrawal history',
            error: error.message
        });
    }
};

// ============================================================================
// ADMIN APIS FOR PROVIDER WITHDRAWALS
// ============================================================================

// @desc    Get all provider withdrawal requests (Admin)
// @route   GET /api/wallet/admin/provider-withdrawals
// @access  Private/Admin
exports.getAllProviderWithdrawals = async (req, res) => {
    try {
        const { status, role, page = 1, limit = 20 } = req.query;

        console.log('🔍 Admin: Fetching all provider withdrawals');

        // Get all wallets that belong to hospital/clinic/medical users
        // First, get all wallets and filter by user role
        const User = require('../models/User');
        const providerUsers = await User.find({ 
            role: role ? role : { $in: ['hospital', 'clinic', 'medical'] }
        }).select('_id');
        
        const providerUserIds = providerUsers.map(u => u._id);
        console.log('🔍 Found provider users:', providerUserIds.length);

        // Use Wallet model instead of ProviderWallet
        let wallets = await Wallet.find({ user: { $in: providerUserIds } });
        
        console.log('🔍 Found wallets with withdrawals:', wallets.filter(w => w.withdrawals?.length > 0).length);

        // Populate user details manually since Wallet.user refs AppUser
        for (let wallet of wallets) {
            const user = await User.findById(wallet.user).select('name email phone role hospitalName clinicName');
            wallet._doc.userDetails = user;
        }

        // Collect all withdrawals with wallet info
        let allWithdrawals = [];
        wallets.forEach(wallet => {
            if (wallet.withdrawals && wallet.withdrawals.length > 0) {
                wallet.withdrawals.forEach(withdrawal => {
                    allWithdrawals.push({
                        withdrawalId: withdrawal._id,
                        walletId: wallet._id,
                        user: wallet._doc.userDetails, // Use populated user details
                        amount: withdrawal.amount,
                        status: withdrawal.status,
                        paymentMethod: withdrawal.paymentMethod,
                        upiId: withdrawal.upiId,
                        bankDetails: withdrawal.bankDetails,
                        requestedAt: withdrawal.requestedAt,
                        processedAt: withdrawal.processedAt,
                        processedBy: withdrawal.processedBy,
                        transactionId: withdrawal.transactionId,
                        remarks: withdrawal.remarks
                    });
                });
            }
        });
        
        console.log('📊 Total withdrawals found:', allWithdrawals.length);
        // Filter by status if provided
        if (status && ['pending', 'approved', 'rejected', 'completed'].includes(status)) {
            allWithdrawals = allWithdrawals.filter(w => w.status === status);
        }

        // Sort by most recent first
        allWithdrawals.sort((a, b) => b.requestedAt - a.requestedAt);

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const paginatedWithdrawals = allWithdrawals.slice(startIndex, endIndex);

        // Calculate stats
        const stats = {
            total: allWithdrawals.length,
            pending: allWithdrawals.filter(w => w.status === 'pending').length,
            completed: allWithdrawals.filter(w => w.status === 'completed').length,
            rejected: allWithdrawals.filter(w => w.status === 'rejected').length,
            totalAmount: allWithdrawals
                .filter(w => w.status === 'completed')
                .reduce((sum, w) => sum + w.amount, 0)
        };

        res.status(200).json({
            success: true,
            count: paginatedWithdrawals.length,
            totalPages: Math.ceil(allWithdrawals.length / limit),
            currentPage: parseInt(page),
            stats,
            data: paginatedWithdrawals
        });
    } catch (error) {
        console.error('Error in getAllProviderWithdrawals:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching provider withdrawals',
            error: error.message
        });
    }
};

// @desc    Approve provider withdrawal (Admin)
// @route   PUT /api/wallet/admin/provider-withdrawal/:walletId/:withdrawalId/approve
// @access  Private/Admin
exports.approveProviderWithdrawal = async (req, res) => {
    try {
        const { walletId, withdrawalId } = req.params;
        const { transactionId, remarks } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        console.log('✅ Admin approving withdrawal:', { walletId, withdrawalId });

        // Handle payment proof upload
        let paymentProofUrl = null;
        if (req.file) {
            paymentProofUrl = `/uploads/payment/proofs/${req.file.filename}`;
            console.log('📸 Payment proof uploaded:', paymentProofUrl);
        }

        // Use Wallet model instead of ProviderWallet
        const wallet = await Wallet.findById(walletId);

        if (!wallet) {
            console.log('❌ Wallet not found:', walletId);
            return res.status(404).json({
                success: false,
                message: 'Provider wallet not found'
            });
        }

        // Get user details from User model
        const User = require('../models/User');
        const user = await User.findById(wallet.user).select('name email role hospitalName clinicName');

        const withdrawal = wallet.withdrawals.id(withdrawalId);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Withdrawal is already ${withdrawal.status}`
            });
        }

        // Check if locked coins are sufficient
        if (wallet.lockedCoins < withdrawal.amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient locked coins. Something went wrong.'
            });
        }

        // Deduct locked coins and total coins
        wallet.lockedCoins = (wallet.lockedCoins || 0) - withdrawal.amount;
        wallet.totalCoins = (wallet.totalCoins || 0) - withdrawal.amount;
        wallet.lifetimeSpent = (wallet.lifetimeSpent || 0) + withdrawal.amount;

        // Add transaction record
        if (!wallet.transactions) wallet.transactions = [];
        wallet.transactions.push({
            type: 'debit',
            amount: withdrawal.amount,
            currency: 'coins',
            source: 'withdrawal',
            description: `Withdrawal approved - ${withdrawal.paymentMethod}${transactionId ? ` (Txn: ${transactionId})` : ''}`,
            referenceId: withdrawalId,
            balanceAfter: wallet.totalCoins
        });

        // Update withdrawal status
        withdrawal.status = 'completed';
        withdrawal.processedAt = new Date();
        withdrawal.processedBy = adminId;
        withdrawal.transactionId = transactionId;
        withdrawal.remarks = remarks;
        withdrawal.paymentProof = paymentProofUrl;

        await wallet.save();

        console.log('✅ Withdrawal approved:', { withdrawalId, amount: withdrawal.amount, userName: user?.name, paymentProof: paymentProofUrl });

        res.status(200).json({
            success: true,
            message: `Withdrawal of ${withdrawal.amount} coins approved successfully for ${user?.name || 'Provider'}`,
            data: {
                withdrawal,
                wallet: {
                    totalCoins: wallet.totalCoins,
                    availableCoins: wallet.totalCoins - wallet.lockedCoins,
                    lockedCoins: wallet.lockedCoins,
                    lifetimeWithdrawn: wallet.lifetimeSpent
                }
            }
        });
    } catch (error) {
        console.error('Error in approveProviderWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error approving provider withdrawal',
            error: error.message
        });
    }
};

// @desc    Reject provider withdrawal (Admin)
// @route   PUT /api/wallet/admin/provider-withdrawal/:walletId/:withdrawalId/reject
// @access  Private/Admin
exports.rejectProviderWithdrawal = async (req, res) => {
    try {
        const { walletId, withdrawalId } = req.params;
        const { remarks } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        console.log('❌ Admin rejecting withdrawal:', { walletId, withdrawalId });

        // Use Wallet model instead of ProviderWallet
        const wallet = await Wallet.findById(walletId);

        if (!wallet) {
            console.log('❌ Wallet not found:', walletId);
            return res.status(404).json({
                success: false,
                message: 'Provider wallet not found'
            });
        }

        // Get user details from User model
        const User = require('../models/User');
        const user = await User.findById(wallet.user).select('name email role hospitalName clinicName');

        const withdrawal = wallet.withdrawals.id(withdrawalId);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Withdrawal is already ${withdrawal.status}`
            });
        }

        // Unlock the coins
        wallet.lockedCoins = Math.max(0, (wallet.lockedCoins || 0) - withdrawal.amount);

        // Update withdrawal status
        withdrawal.status = 'rejected';
        withdrawal.processedAt = new Date();
        withdrawal.processedBy = adminId;
        withdrawal.remarks = remarks || 'Rejected by admin';

        await wallet.save();

        console.log('❌ Withdrawal rejected:', { withdrawalId, amount: withdrawal.amount, userName: user?.name });

        res.status(200).json({
            success: true,
            message: `Withdrawal request rejected. ${withdrawal.amount} coins unlocked.`,
            data: {
                withdrawal,
                wallet: {
                    totalCoins: wallet.totalCoins,
                    availableCoins: wallet.totalCoins - wallet.lockedCoins,
                    lockedCoins: wallet.lockedCoins
                }
            }
        });
    } catch (error) {
        console.error('Error in rejectProviderWithdrawal:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error rejecting provider withdrawal',
            error: error.message
        });
    }
};