const AdminWallet = require('../models/AdminWallet');
const DailySettlement = require('../models/DailySettlement');
const ConversionRate = require('../models/ConversionRate');

// ==================== ADMIN WALLET CONTROLLER ====================
// Production-level admin wallet management

// @desc    Get admin wallet overview
// @route   GET /api/admin-wallet/overview
// @access  Private (Admin)
exports.getWalletOverview = async (req, res) => {
    try {
        const wallet = await AdminWallet.getMainWallet();
        
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;
        
        // Get current month summary
        const currentMonthSummary = await AdminWallet.getMonthlySummary(currentYear, currentMonth);
        
        // Get today's summary
        const todaySummary = await AdminWallet.getDailySummary(now);
        
        // Get recent transactions (last 10)
        const recentTransactions = wallet.transactions
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 10);
        
        res.status(200).json({
            success: true,
            data: {
                balances: {
                    totalCoins: wallet.totalCoins,
                    availableCoins: wallet.availableCoins,
                    rupeeBalance: wallet.rupeeBalance
                },
                lifetime: {
                    coinsReceived: wallet.lifetimeCoinsReceived,
                    coinsWithdrawn: wallet.lifetimeCoinsWithdrawn,
                    coinsConverted: wallet.lifetimeCoinsConverted,
                    rupeesEarned: wallet.lifetimeRupeesEarned,
                    rupeesWithdrawn: wallet.lifetimeRupeesWithdrawn
                },
                today: todaySummary,
                currentMonth: currentMonthSummary,
                recentTransactions,
                lastSettlementDate: wallet.lastSettlementDate,
                lastUpdated: wallet.lastUpdated
            }
        });
    } catch (error) {
        console.error('Error getting wallet overview:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet overview',
            error: error.message
        });
    }
};

// @desc    Get wallet balances only
// @route   GET /api/admin-wallet/balances
// @access  Private (Admin)
exports.getWalletBalances = async (req, res) => {
    try {
        const wallet = await AdminWallet.getMainWallet();
        
        res.status(200).json({
            success: true,
            data: {
                totalCoins: wallet.totalCoins,
                availableCoins: wallet.availableCoins,
                rupeeBalance: wallet.rupeeBalance,
                lifetimeCoinsReceived: wallet.lifetimeCoinsReceived,
                lifetimeCoinsConverted: wallet.lifetimeCoinsConverted,
                lifetimeRupeesEarned: wallet.lifetimeRupeesEarned
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching balances',
            error: error.message
        });
    }
};

// @desc    Get transaction history with filters
// @route   GET /api/admin-wallet/transactions
// @access  Private (Admin)
exports.getTransactions = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            startDate,
            endDate,
            source,
            currency,
            type
        } = req.query;
        
        const result = await AdminWallet.getTransactions({
            page: parseInt(page),
            limit: parseInt(limit),
            startDate,
            endDate,
            source,
            currency,
            type
        });
        
        res.status(200).json({
            success: true,
            data: result.transactions,
            pagination: result.pagination
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching transactions',
            error: error.message
        });
    }
};

// @desc    Get daily summaries for a month
// @route   GET /api/admin-wallet/daily-summaries
// @access  Private (Admin)
exports.getDailySummaries = async (req, res) => {
    try {
        const { year, month } = req.query;
        const currentDate = new Date();
        
        const queryYear = parseInt(year) || currentDate.getFullYear();
        const queryMonth = parseInt(month) || (currentDate.getMonth() + 1);
        
        const wallet = await AdminWallet.getMainWallet();
        
        // Filter daily summaries for the requested month
        const dailySummaries = wallet.dailySummaries
            .filter(s => s.year === queryYear && s.month === queryMonth)
            .sort((a, b) => a.day - b.day);
        
        // Calculate totals for the month
        const monthTotal = dailySummaries.reduce((acc, day) => {
            acc.totalCoins += day.totalCoinsReceived;
            acc.totalProviders += day.totalProvidersSettled;
            acc.hospitalCoins += day.hospitalCoins;
            acc.clinicCoins += day.clinicCoins;
            acc.medicalCoins += day.medicalCoins;
            return acc;
        }, {
            totalCoins: 0,
            totalProviders: 0,
            hospitalCoins: 0,
            clinicCoins: 0,
            medicalCoins: 0
        });
        
        res.status(200).json({
            success: true,
            data: {
                year: queryYear,
                month: queryMonth,
                totalDays: dailySummaries.length,
                monthTotal,
                dailySummaries
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching daily summaries',
            error: error.message
        });
    }
};

// @desc    Get monthly summaries for a year
// @route   GET /api/admin-wallet/monthly-summaries
// @access  Private (Admin)
exports.getMonthlySummaries = async (req, res) => {
    try {
        const { year } = req.query;
        const queryYear = parseInt(year) || new Date().getFullYear();
        
        const yearlySummary = await AdminWallet.getYearlySummary(queryYear);
        
        res.status(200).json({
            success: true,
            data: yearlySummary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching monthly summaries',
            error: error.message
        });
    }
};

// @desc    Get specific day summary
// @route   GET /api/admin-wallet/day-summary
// @access  Private (Admin)
exports.getDaySummary = async (req, res) => {
    try {
        const { date } = req.query;
        
        if (!date) {
            return res.status(400).json({
                success: false,
                message: 'Date is required (format: YYYY-MM-DD)'
            });
        }
        
        const queryDate = new Date(date);
        
        if (isNaN(queryDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: 'Invalid date format. Use YYYY-MM-DD'
            });
        }
        
        const daySummary = await AdminWallet.getDailySummary(queryDate);
        
        // Get settlements for that day
        const settlements = await DailySettlement.find({
            year: queryDate.getFullYear(),
            month: queryDate.getMonth() + 1,
            day: queryDate.getDate()
        }).populate('provider', 'name email role');
        
        res.status(200).json({
            success: true,
            data: {
                date: queryDate,
                summary: daySummary,
                settlements,
                settlementsCount: settlements.length
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching day summary',
            error: error.message
        });
    }
};

// @desc    Convert coins to rupees
// @route   POST /api/admin-wallet/convert-coins
// @access  Private (Admin)
exports.convertCoinsToRupees = async (req, res) => {
    try {
        const { coinsAmount } = req.body;
        
        if (!coinsAmount || coinsAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid coins amount greater than 0'
            });
        }
        
        // Get current conversion rate
        let conversionRate = 0.1; // Default: 1 coin = 0.1 rupees
        
        try {
            const rateDoc = await ConversionRate.findOne().sort({ createdAt: -1 });
            if (rateDoc && rateDoc.coinToRupee) {
                conversionRate = rateDoc.coinToRupee;
            }
        } catch (err) {
            console.log('Using default conversion rate');
        }
        
        const result = await AdminWallet.convertCoinsToRupees(
            coinsAmount,
            conversionRate,
            req.admin._id
        );
        
        res.status(200).json({
            success: true,
            message: `Successfully converted ${coinsAmount} coins to ₹${result.rupeesReceived}`,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || 'Error converting coins',
            error: error.message
        });
    }
};

// @desc    Get provider-wise earnings report
// @route   GET /api/admin-wallet/provider-report
// @access  Private (Admin)
exports.getProviderReport = async (req, res) => {
    try {
        const { year, month, role } = req.query;
        const currentDate = new Date();
        
        const queryYear = parseInt(year) || currentDate.getFullYear();
        const queryMonth = parseInt(month);
        
        // Build query
        const matchQuery = { year: queryYear, status: 'completed' };
        if (queryMonth) matchQuery.month = queryMonth;
        if (role && ['hospital', 'clinic', 'medical'].includes(role)) {
            matchQuery.providerRole = role;
        }
        
        // Aggregate settlements by provider
        const providerReport = await DailySettlement.aggregate([
            { $match: matchQuery },
            {
                $group: {
                    _id: '$provider',
                    providerName: { $first: '$providerName' },
                    providerRole: { $first: '$providerRole' },
                    providerEmail: { $first: '$providerEmail' },
                    totalCoins: { $sum: '$coinsTransferred' },
                    settlementsCount: { $sum: 1 },
                    firstSettlement: { $min: '$settlementDate' },
                    lastSettlement: { $max: '$settlementDate' }
                }
            },
            { $sort: { totalCoins: -1 } }
        ]);
        
        // Calculate totals
        const totals = providerReport.reduce((acc, p) => {
            acc.totalCoins += p.totalCoins;
            acc.totalSettlements += p.settlementsCount;
            
            if (p.providerRole === 'hospital') acc.hospitalCoins += p.totalCoins;
            else if (p.providerRole === 'clinic') acc.clinicCoins += p.totalCoins;
            else if (p.providerRole === 'medical') acc.medicalCoins += p.totalCoins;
            
            return acc;
        }, {
            totalCoins: 0,
            totalSettlements: 0,
            hospitalCoins: 0,
            clinicCoins: 0,
            medicalCoins: 0
        });
        
        res.status(200).json({
            success: true,
            data: {
                filters: { year: queryYear, month: queryMonth, role },
                totals,
                providersCount: providerReport.length,
                providers: providerReport
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error generating provider report',
            error: error.message
        });
    }
};

// @desc    Get dashboard stats for admin
// @route   GET /api/admin-wallet/dashboard-stats
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
    try {
        const wallet = await AdminWallet.getMainWallet();
        const now = new Date();
        
        // Today's stats
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        
        const todaySettlements = await DailySettlement.countDocuments({
            settlementDate: { $gte: todayStart },
            status: 'completed'
        });
        
        const todayCoins = await DailySettlement.aggregate([
            { $match: { settlementDate: { $gte: todayStart }, status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$coinsTransferred' } } }
        ]);
        
        // This week's stats
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - 7);
        
        const weekCoins = await DailySettlement.aggregate([
            { $match: { settlementDate: { $gte: weekStart }, status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$coinsTransferred' } } }
        ]);
        
        // This month's stats
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        
        const monthCoins = await DailySettlement.aggregate([
            { $match: { settlementDate: { $gte: monthStart }, status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$coinsTransferred' } } }
        ]);
        
        // Role-wise breakdown this month
        const roleWiseMonthly = await DailySettlement.aggregate([
            { $match: { settlementDate: { $gte: monthStart }, status: 'completed' } },
            {
                $group: {
                    _id: '$providerRole',
                    totalCoins: { $sum: '$coinsTransferred' },
                    count: { $sum: 1 }
                }
            }
        ]);
        
        const roleBreakdown = {
            hospital: { coins: 0, count: 0 },
            clinic: { coins: 0, count: 0 },
            medical: { coins: 0, count: 0 }
        };
        
        roleWiseMonthly.forEach(r => {
            if (roleBreakdown[r._id]) {
                roleBreakdown[r._id] = { coins: r.totalCoins, count: r.count };
            }
        });
        
        res.status(200).json({
            success: true,
            data: {
                balances: {
                    totalCoins: wallet.totalCoins,
                    availableCoins: wallet.availableCoins,
                    rupeeBalance: wallet.rupeeBalance
                },
                today: {
                    settlements: todaySettlements,
                    coins: todayCoins[0]?.total || 0
                },
                thisWeek: {
                    coins: weekCoins[0]?.total || 0
                },
                thisMonth: {
                    coins: monthCoins[0]?.total || 0,
                    roleBreakdown
                },
                lifetime: {
                    coinsReceived: wallet.lifetimeCoinsReceived,
                    coinsConverted: wallet.lifetimeCoinsConverted,
                    rupeesEarned: wallet.lifetimeRupeesEarned
                },
                lastSettlement: wallet.lastSettlementDate
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard stats',
            error: error.message
        });
    }
};

// @desc    Get comparison report (current vs previous period)
// @route   GET /api/admin-wallet/comparison-report
// @access  Private (Admin)
exports.getComparisonReport = async (req, res) => {
    try {
        const { period = 'month' } = req.query; // 'week', 'month', 'year'
        const now = new Date();
        
        let currentStart, previousStart, previousEnd;
        
        if (period === 'week') {
            currentStart = new Date(now);
            currentStart.setDate(currentStart.getDate() - 7);
            
            previousStart = new Date(currentStart);
            previousStart.setDate(previousStart.getDate() - 7);
            previousEnd = currentStart;
        } else if (period === 'month') {
            currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
            
            previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            previousEnd = currentStart;
        } else {
            // Year
            currentStart = new Date(now.getFullYear(), 0, 1);
            
            previousStart = new Date(now.getFullYear() - 1, 0, 1);
            previousEnd = currentStart;
        }
        
        // Current period stats
        const currentStats = await DailySettlement.aggregate([
            { $match: { settlementDate: { $gte: currentStart }, status: 'completed' } },
            {
                $group: {
                    _id: null,
                    totalCoins: { $sum: '$coinsTransferred' },
                    settlementsCount: { $sum: 1 },
                    uniqueProviders: { $addToSet: '$provider' }
                }
            }
        ]);
        
        // Previous period stats
        const previousStats = await DailySettlement.aggregate([
            { $match: { settlementDate: { $gte: previousStart, $lt: previousEnd }, status: 'completed' } },
            {
                $group: {
                    _id: null,
                    totalCoins: { $sum: '$coinsTransferred' },
                    settlementsCount: { $sum: 1 },
                    uniqueProviders: { $addToSet: '$provider' }
                }
            }
        ]);
        
        const current = currentStats[0] || { totalCoins: 0, settlementsCount: 0, uniqueProviders: [] };
        const previous = previousStats[0] || { totalCoins: 0, settlementsCount: 0, uniqueProviders: [] };
        
        // Calculate growth percentages
        const coinsGrowth = previous.totalCoins > 0 
            ? Math.round(((current.totalCoins - previous.totalCoins) / previous.totalCoins) * 100) 
            : 100;
        
        const settlementsGrowth = previous.settlementsCount > 0 
            ? Math.round(((current.settlementsCount - previous.settlementsCount) / previous.settlementsCount) * 100) 
            : 100;
        
        res.status(200).json({
            success: true,
            data: {
                period,
                current: {
                    startDate: currentStart,
                    totalCoins: current.totalCoins,
                    settlementsCount: current.settlementsCount,
                    uniqueProviders: current.uniqueProviders?.length || 0
                },
                previous: {
                    startDate: previousStart,
                    endDate: previousEnd,
                    totalCoins: previous.totalCoins,
                    settlementsCount: previous.settlementsCount,
                    uniqueProviders: previous.uniqueProviders?.length || 0
                },
                growth: {
                    coins: coinsGrowth,
                    coinsDirection: coinsGrowth >= 0 ? 'up' : 'down',
                    settlements: settlementsGrowth,
                    settlementsDirection: settlementsGrowth >= 0 ? 'up' : 'down'
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error generating comparison report',
            error: error.message
        });
    }
};

// @desc    Export wallet data (for Excel/CSV)
// @route   GET /api/admin-wallet/export
// @access  Private (Admin)
exports.exportWalletData = async (req, res) => {
    try {
        const { type = 'settlements', year, month, format = 'json' } = req.query;
        
        const queryYear = parseInt(year) || new Date().getFullYear();
        const queryMonth = parseInt(month);
        
        let data;
        
        if (type === 'settlements') {
            const matchQuery = { year: queryYear, status: 'completed' };
            if (queryMonth) matchQuery.month = queryMonth;
            
            data = await DailySettlement.find(matchQuery)
                .populate('provider', 'name email role')
                .sort({ settlementDate: -1 })
                .lean();
        } else if (type === 'transactions') {
            const wallet = await AdminWallet.getMainWallet();
            
            data = wallet.transactions
                .filter(t => {
                    const txDate = new Date(t.date);
                    if (txDate.getFullYear() !== queryYear) return false;
                    if (queryMonth && (txDate.getMonth() + 1) !== queryMonth) return false;
                    return true;
                })
                .sort((a, b) => new Date(b.date) - new Date(a.date));
        } else if (type === 'daily-summaries') {
            const wallet = await AdminWallet.getMainWallet();
            
            data = wallet.dailySummaries
                .filter(s => {
                    if (s.year !== queryYear) return false;
                    if (queryMonth && s.month !== queryMonth) return false;
                    return true;
                })
                .sort((a, b) => new Date(b.date) - new Date(a.date));
        } else {
            return res.status(400).json({
                success: false,
                message: 'Invalid export type. Use: settlements, transactions, or daily-summaries'
            });
        }
        
        res.status(200).json({
            success: true,
            exportType: type,
            filters: { year: queryYear, month: queryMonth },
            count: data.length,
            data
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error exporting data',
            error: error.message
        });
    }
};
