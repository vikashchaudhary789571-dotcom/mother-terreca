const DailySettlement = require('../models/DailySettlement');
const Wallet = require('../models/Wallet'); // Using Wallet model for providers (Hospital/Clinic/Medical)
const AdminWallet = require('../models/AdminWallet');
const User = require('../models/User');
const Admin = require('../models/Admin');

// ==================== CRON JOB FUNCTION ====================
// This function runs daily at midnight to transfer all provider coins to admin

exports.processDailySettlement = async () => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const year = yesterday.getFullYear();
    const month = yesterday.getMonth() + 1; // 1-12 
    const day = yesterday.getDate();
    
    console.log(`💰 [DAILY SETTLEMENT] Starting for ${yesterday.toDateString()}`);
    
    try {
        // Get all provider wallets (Hospital/Clinic/Medical) with coins > 0
        // First get all provider user IDs
        const providers = await User.find({
            role: { $in: ['hospital', 'clinic', 'medical'] },
            isActive: true
        }).select('_id name email role');
        
        const providerIds = providers.map(p => p._id);
        
        // Get wallets for these providers with coins > 0
        // Check both userModel: 'User' and wallets without userModel (legacy)
        const providerWallets = await Wallet.find({
            user: { $in: providerIds },
            $or: [
                { userModel: 'User' },
                { userModel: { $exists: false } },
                { userModel: null }
            ],
            totalCoins: { $gt: 0 }
        }).populate('user', 'name email role');
        
        console.log(`📊 Found ${providerWallets.length} providers with coins to settle`);
        
        let totalCoinsTransferred = 0;
        let successCount = 0;
        let failCount = 0;
        
        for (const wallet of providerWallets) {
            try {
                const provider = wallet.user;
                if (!provider) continue;
                
                // Calculate available coins (totalCoins - lockedCoins)
                const availableCoins = (wallet.totalCoins || 0) - (wallet.lockedCoins || 0);
                const coinsToTransfer = availableCoins;
                
                if (coinsToTransfer <= 0) continue;
                
                // Get today's transactions to record as source
                const startOfYesterday = new Date(yesterday);
                startOfYesterday.setHours(0, 0, 0, 0);
                const endOfYesterday = new Date(yesterday);
                endOfYesterday.setHours(23, 59, 59, 999);
                
                const todayTransactions = wallet.transactions.filter(t => {
                    const txDate = new Date(t.date);
                    return t.type === 'credit' && txDate >= startOfYesterday && txDate <= endOfYesterday;
                });
                
                // Create settlement record
                const settlement = await DailySettlement.create({
                    provider: provider._id,
                    providerName: provider.name,
                    providerRole: provider.role,
                    providerEmail: provider.email,
                    settlementDate: yesterday,
                    year,
                    month,
                    day,
                    coinsTransferred: coinsToTransfer,
                    sourceTransactions: todayTransactions.map(t => ({
                        transactionId: t._id?.toString(),
                        amount: t.amount,
                        source: t.source,
                        description: t.description,
                        date: t.date
                    })),
                    status: 'completed',
                    processedAt: now
                });
                
                // Deduct coins from provider wallet (Wallet model)
                wallet.totalCoins -= coinsToTransfer;
                wallet.lifetimeSpent = (wallet.lifetimeSpent || 0) + coinsToTransfer;
                
                // IMPORTANT: Preserve earning tracking fields
                // Don't reset todayEarnings and monthlyEarnings here
                // They should only reset at actual midnight/mo nth end
                
                wallet.transactions.push({
                    type: 'debit',
                    amount: coinsToTransfer,
                    source: 'withdrawal', // Using 'withdrawal' as it's a valid enum in Wallet model
                    description: `Daily auto-settlement to admin for ${yesterday.toDateString()}`,
                    referenceId: settlement._id.toString(),
                    balanceAfter: wallet.totalCoins,
                    date: now
                });
                
                await wallet.save();
                
                // ========== ADD COINS TO ADMIN WALLET ==========
                await AdminWallet.addSettlementCoins({
                    settlementId: settlement._id,
                    providerId: provider._id,
                    providerName: provider.name,
                    providerRole: provider.role,
                    coinsAmount: coinsToTransfer,
                    settlementDate: yesterday
                });
                
                totalCoinsTransferred += coinsToTransfer;
                successCount++;
                
                console.log(`✅ Settled ${coinsToTransfer} coins from ${provider.name} (${provider.role}) → Admin Wallet`);
                
            } catch (err) {
                console.error(`❌ Error settling for wallet ${wallet._id}:`, err.message);
                failCount++;
                
                // Only record failed settlement if we have valid provider info
                const providerRole = wallet.user?.role;
                if (wallet.user?._id && ['hospital', 'clinic', 'medical'].includes(providerRole)) {
                    try {
                        await DailySettlement.create({
                            provider: wallet.user._id,
                            providerName: wallet.user.name || 'Unknown',
                            providerRole: providerRole,
                            settlementDate: yesterday,
                            year,
                            month,
                            day,
                            coinsTransferred: 0,
                            status: 'failed',
                            errorMessage: err.message,
                            processedAt: now
                        });
                    } catch (recordErr) {
                        console.error(`❌ Could not record failed settlement:`, recordErr.message);
                    }
                }
            }
        }
        
        console.log(`💰 [DAILY SETTLEMENT] Complete! Transferred: ${totalCoinsTransferred} coins to Admin Wallet, Success: ${successCount}, Failed: ${failCount}`);
        
        return {
            success: true,
            totalCoinsTransferred,
            successCount,
            failCount,
            date: yesterday
        };
        
    } catch (error) {
        console.error('❌ [DAILY SETTLEMENT] Critical error:', error);
        throw error;
    }
};

// ==================== PROVIDER APIs ====================

// @desc    Get day-wise settlement records for logged-in provider
// @route   GET /api/settlements/daywise
// @access  Private (Hospital/Clinic/Medical)
exports.getProviderDaywiseRecords = async (req, res) => {
    try {
        const { year, month } = req.query;
        const currentDate = new Date();
        
        const queryYear = parseInt(year) || currentDate.getFullYear();
        const queryMonth = parseInt(month) || (currentDate.getMonth() + 1);
        
        const settlements = await DailySettlement.getDaywiseSummary(
            req.user._id,
            queryYear,
            queryMonth
        );
        
        // Calculate totals
        const totalCoins = settlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        res.status(200).json({
            success: true,
            year: queryYear,
            month: queryMonth,
            totalDays: settlements.length,
            totalCoinsTransferred: totalCoins,
            data: settlements
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching day-wise records',
            error: error.message
        });
    }
};

// @desc    Get month-wise settlement records for logged-in provider
// @route   GET /api/settlements/monthwise
// @access  Private (Hospital/Clinic/Medical)
exports.getProviderMonthwiseRecords = async (req, res) => {
    try {
        const { year } = req.query;
        const currentDate = new Date();
        const queryYear = parseInt(year) || currentDate.getFullYear();
        
        const monthlyData = await DailySettlement.getMonthwiseSummary(
            req.user._id,
            queryYear
        );
        
        // Format response
        const formattedData = monthlyData.map(m => ({
            month: m._id,
            monthName: getMonthName(m._id),
            totalCoins: m.totalCoins,
            totalDays: m.totalDays,
            dailyAverage: Math.round(m.totalCoins / m.totalDays)
        }));
        
        const yearTotal = formattedData.reduce((sum, m) => sum + m.totalCoins, 0);
        
        res.status(200).json({
            success: true,
            year: queryYear,
            totalMonths: formattedData.length,
            yearTotalCoins: yearTotal,
            data: formattedData
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching month-wise records',
            error: error.message
        });
    }
};

// @desc    Get settlement summary for logged-in provider
// @route   GET /api/settlements/summary
// @access  Private (Hospital/Clinic/Medical)
exports.getProviderSettlementSummary = async (req, res) => {
    try {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth() + 1;
        
        // Get current month total
        const currentMonthSettlements = await DailySettlement.find({
            provider: req.user._id,
            year: currentYear,
            month: currentMonth
        });
        
        const currentMonthTotal = currentMonthSettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Get previous month total
        const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
        const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
        
        const prevMonthSettlements = await DailySettlement.find({
            provider: req.user._id,
            year: prevYear,
            month: prevMonth
        });
        
        const prevMonthTotal = prevMonthSettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Get year total
        const yearSettlements = await DailySettlement.find({
            provider: req.user._id,
            year: currentYear
        });
        
        const yearTotal = yearSettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Get all-time total
        const allTimeSettlements = await DailySettlement.find({
            provider: req.user._id
        });
        
        const allTimeTotal = allTimeSettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Get provider wallet balance (using Wallet model)
        let wallet = await Wallet.findOne({ user: req.user._id });
        
        // Calculate available coins
        const availableCoins = wallet ? (wallet.totalCoins || 0) - (wallet.lockedCoins || 0) : 0;
        
        res.status(200).json({
            success: true,
            data: {
                currentMonth: {
                    month: getMonthName(currentMonth),
                    year: currentYear,
                    totalCoins: currentMonthTotal,
                    daysSettled: currentMonthSettlements.length
                },
                previousMonth: {
                    month: getMonthName(prevMonth),
                    year: prevYear,
                    totalCoins: prevMonthTotal,
                    daysSettled: prevMonthSettlements.length
                },
                currentYear: {
                    year: currentYear,
                    totalCoins: yearTotal,
                    monthsWithData: [...new Set(yearSettlements.map(s => s.month))].length
                },
                allTime: {
                    totalCoins: allTimeTotal,
                    totalSettlements: allTimeSettlements.length
                },
                walletBalance: {
                    available: availableCoins,
                    total: wallet?.totalCoins || 0,
                    lifetimeEarned: wallet?.lifetimeEarned || 0
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching settlement summary',
            error: error.message
        });
    }
};

// ==================== ADMIN APIs ====================

// @desc    Get all providers day-wise records for a specific date or all
// @route   GET /api/settlements/admin/daily
// @access  Private (Admin)
exports.getAdminDailyRecords = async (req, res) => {
    try {
        const { date, role, search, page = 1, limit = 50 } = req.query;
        
        let settlements;
        let queryDate = null;
        
        if (date) {
            // If date is provided, get settlements for that specific date
            queryDate = new Date(date);
            settlements = await DailySettlement.getDailySummaryForAdmin(queryDate);
        } else {
            // If no date, get ALL settlements (sorted by date descending - recent first)
            settlements = await DailySettlement.find()
                .sort({ settlementDate: -1 })
                .populate('provider', 'name email role phone')
                .lean();
            
            // Transform data to match expected format
            settlements = settlements.map(s => ({
                _id: s._id,
                providerId: s.provider?._id,
                providerName: s.provider?.name || s.providerName || 'Unknown',
                providerEmail: s.provider?.email || s.providerEmail || 'N/A',
                providerRole: s.provider?.role || s.providerRole || 'unknown',
                coinsTransferred: s.coinsTransferred,
                status: s.status,
                settlementDate: s.settlementDate,
                year: s.year,
                month: s.month,
                day: s.day,
                walletBalanceBefore: s.walletBalanceBefore,
                walletBalanceAfter: s.walletBalanceAfter
            }));
        }
        
        // Apply role filter
        if (role) {
            settlements = settlements.filter(s => s.providerRole === role);
        }
        
        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            settlements = settlements.filter(s => 
                s.providerName?.toLowerCase().includes(searchLower) ||
                s.providerEmail?.toLowerCase().includes(searchLower)
            );
        }
        
        const totalCoins = settlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Group by role for stats
        const byRole = {
            hospital: settlements.filter(s => s.providerRole === 'hospital'),
            clinic: settlements.filter(s => s.providerRole === 'clinic'),
            medical: settlements.filter(s => s.providerRole === 'medical')
        };
        
        // Pagination
        const total = settlements.length;
        const totalPages = Math.ceil(total / limit);
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + parseInt(limit);
        const paginatedSettlements = settlements.slice(startIndex, endIndex);
        
        res.status(200).json({
            success: true,
            date: queryDate ? queryDate.toDateString() : 'All Time',
            totalProviders: total,
            totalCoinsReceived: totalCoins,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages
            },
            byRole: {
                hospital: {
                    count: byRole.hospital.length,
                    coins: byRole.hospital.reduce((sum, s) => sum + s.coinsTransferred, 0)
                },
                clinic: {
                    count: byRole.clinic.length,
                    coins: byRole.clinic.reduce((sum, s) => sum + s.coinsTransferred, 0)
                },
                medical: {
                    count: byRole.medical.length,
                    coins: byRole.medical.reduce((sum, s) => sum + s.coinsTransferred, 0)
                }
            },
            data: paginatedSettlements
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching daily records',
            error: error.message
        });
    }
};

// @desc    Get all providers month-wise summary
// @route   GET /api/settlements/admin/monthwise
// @access  Private (Admin)
exports.getAdminMonthwiseRecords = async (req, res) => {
    try {
        const { year, month } = req.query;
        const currentDate = new Date();
        const queryYear = parseInt(year) || currentDate.getFullYear();
        const queryMonth = month ? parseInt(month) : null;
        
        const monthlyData = await DailySettlement.getAllProvidersMonthwiseSummary(
            queryYear,
            queryMonth
        );
        
        // Format response
        const formattedData = monthlyData.map(m => ({
            month: m._id,
            monthName: getMonthName(m._id),
            grandTotal: m.grandTotal,
            providerCount: m.providers.length,
            providers: m.providers.sort((a, b) => b.totalCoins - a.totalCoins)
        }));
        
        const yearTotal = formattedData.reduce((sum, m) => sum + m.grandTotal, 0);
        
        res.status(200).json({
            success: true,
            year: queryYear,
            month: queryMonth ? getMonthName(queryMonth) : 'All Months',
            yearTotalCoins: yearTotal,
            data: formattedData
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching month-wise records',
            error: error.message
        });
    }
};

// @desc    Get specific provider's settlement history (Admin view)
// @route   GET /api/settlements/admin/provider/:providerId
// @access  Private (Admin)
exports.getAdminProviderHistory = async (req, res) => {
    try {
        const { providerId } = req.params;
        const { year, month, page = 1, limit = 30 } = req.query;
        
        const query = { provider: providerId };
        
        if (year) query.year = parseInt(year);
        if (month) query.month = parseInt(month);
        
        const total = await DailySettlement.countDocuments(query);
        const settlements = await DailySettlement.find(query)
            .sort({ settlementDate: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit))
            .populate('provider', 'name email role');
        
        const totalCoins = settlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Get provider info
        const provider = await User.findById(providerId).select('name email role phone');
        
        res.status(200).json({
            success: true,
            provider: provider,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            },
            totalCoinsInView: totalCoins,
            data: settlements
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching provider history',
            error: error.message
        });
    }
};

// @desc    Get all providers with settlement summaries (Admin)
// @route   GET /api/settlements/admin/providers
// @access  Private (Admin)
exports.getAdminAllProviders = async (req, res) => {
    try {
        const { role, search, year, month, page = 1, limit = 50 } = req.query;
        
        const currentYear = year ? parseInt(year) : new Date().getFullYear();
        const queryMonth = month ? parseInt(month) : null;
        
        // Build aggregation pipeline
        const matchStage = { year: currentYear };
        if (queryMonth) matchStage.month = queryMonth;
        
        // Get all providers with their settlement totals
        let providersWithSettlements = await DailySettlement.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$provider',
                    providerName: { $first: '$providerName' },
                    providerRole: { $first: '$providerRole' },
                    totalCoinsTransferred: { $sum: '$coinsTransferred' },
                    totalSettlements: { $sum: 1 },
                    lastSettlementDate: { $max: '$settlementDate' }
                }
            },
            { $sort: { totalCoinsTransferred: -1 } }
        ]);
        
        // Apply role filter if specified
        if (role) {
            providersWithSettlements = providersWithSettlements.filter(p => p.providerRole === role);
        }
        
        // Apply search filter if specified
        if (search) {
            const searchLower = search.toLowerCase();
            providersWithSettlements = providersWithSettlements.filter(p => 
                p.providerName?.toLowerCase().includes(searchLower)
            );
        }
        
        // Get additional provider details from User model
        const providerIds = providersWithSettlements.map(p => p._id);
        const providerDetails = await User.find({ _id: { $in: providerIds } })
            .select('name email phone role')
            .lean();
        
        // Create a map for quick lookup
        const providerMap = {};
        providerDetails.forEach(p => {
            providerMap[p._id.toString()] = p;
        });
        
        // Merge settlement data with provider details
        const enrichedProviders = providersWithSettlements.map(p => {
            const details = providerMap[p._id.toString()] || {};
            return {
                _id: p._id,
                name: p.providerName,
                email: details.email || 'N/A',
                phone: details.phone || 'N/A',
                role: p.providerRole,
                totalCoinsTransferred: p.totalCoinsTransferred,
                totalSettlements: p.totalSettlements,
                lastSettlementDate: p.lastSettlementDate,
                averagePerSettlement: Math.round(p.totalCoinsTransferred / p.totalSettlements)
            };
        });
        
        // Pagination
        const total = enrichedProviders.length;
        const totalPages = Math.ceil(total / limit);
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + parseInt(limit);
        const paginatedProviders = enrichedProviders.slice(startIndex, endIndex);
        
        // Calculate totals
        const totalCoins = enrichedProviders.reduce((sum, p) => sum + p.totalCoinsTransferred, 0);
        
        res.status(200).json({
            success: true,
            year: currentYear,
            month: queryMonth ? getMonthName(queryMonth) : 'All Months',
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages
            },
            summary: {
                totalProviders: total,
                totalCoinsTransferred: totalCoins,
                byRole: {
                    hospital: enrichedProviders.filter(p => p.role === 'hospital').length,
                    clinic: enrichedProviders.filter(p => p.role === 'clinic').length,
                    medical: enrichedProviders.filter(p => p.role === 'medical').length
                }
            },
            data: paginatedProviders
        });
    } catch (error) {
        console.error('Error in getAdminAllProviders:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching providers with settlements',
            error: error.message
        });
    }
};

// @desc    Get settlement statistics for admin dashboard
// @route   GET /api/settlements/admin/stats
// @access  Private (Admin)
exports.getAdminSettlementStats = async (req, res) => {
    try {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth() + 1;
        
        // Today's settlements
        const todayStart = new Date(currentDate);
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(currentDate);
        todayEnd.setHours(23, 59, 59, 999);
        
        const todaySettlements = await DailySettlement.find({
            settlementDate: { $gte: todayStart, $lte: todayEnd }
        });
        
        const todayTotal = todaySettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Current month settlements
        const monthSettlements = await DailySettlement.find({
            year: currentYear,
            month: currentMonth
        });
        
        const monthTotal = monthSettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // Current year settlements
        const yearSettlements = await DailySettlement.find({
            year: currentYear
        });
        
        const yearTotal = yearSettlements.reduce((sum, s) => sum + s.coinsTransferred, 0);
        
        // All time
        const allTimeResult = await DailySettlement.aggregate([
            { $group: { _id: null, total: { $sum: '$coinsTransferred' }, count: { $sum: 1 } } }
        ]);
        
        const allTimeTotal = allTimeResult[0]?.total || 0;
        const allTimeCount = allTimeResult[0]?.count || 0;
        
        // Top providers this month
        const topProviders = await DailySettlement.aggregate([
            { $match: { year: currentYear, month: currentMonth } },
            {
                $group: {
                    _id: '$provider',
                    providerName: { $first: '$providerName' },
                    providerRole: { $first: '$providerRole' },
                    totalCoins: { $sum: '$coinsTransferred' }
                }
            },
            { $sort: { totalCoins: -1 } },
            { $limit: 10 }
        ]);
        
        // Pending coins in provider wallets (using Wallet model)
        // First get provider IDs
        const providerUsers = await User.find({
            role: { $in: ['hospital', 'clinic', 'medical'] }
        }).select('_id');
        const providerUserIds = providerUsers.map(p => p._id);
        
        const pendingWallets = await Wallet.aggregate([
            { $match: { user: { $in: providerUserIds }, totalCoins: { $gt: 0 } } },
            { 
                $project: {
                    availableCoins: { $subtract: ['$totalCoins', { $ifNull: ['$lockedCoins', 0] }] }
                }
            },
            { $match: { availableCoins: { $gt: 0 } } },
            { $group: { _id: null, total: { $sum: '$availableCoins' }, count: { $sum: 1 } } }
        ]);
        
        const pendingCoins = pendingWallets[0]?.total || 0;
        const pendingCount = pendingWallets[0]?.count || 0;
        
        res.status(200).json({
            success: true,
            data: {
                today: {
                    date: currentDate.toDateString(),
                    coinsReceived: todayTotal,
                    providersSettled: todaySettlements.length
                },
                currentMonth: {
                    month: getMonthName(currentMonth),
                    year: currentYear,
                    coinsReceived: monthTotal,
                    daysWithSettlements: [...new Set(monthSettlements.map(s => s.day))].length
                },
                currentYear: {
                    year: currentYear,
                    coinsReceived: yearTotal,
                    monthsWithData: [...new Set(yearSettlements.map(s => s.month))].length
                },
                allTime: {
                    coinsReceived: allTimeTotal,
                    totalSettlements: allTimeCount
                },
                pending: {
                    coinsInProviderWallets: pendingCoins,
                    providersWithBalance: pendingCount,
                    note: 'Will be auto-settled at midnight'
                },
                topProvidersThisMonth: topProviders
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching settlement stats',
            error: error.message
        });
    }
};

// @desc    Manually trigger daily settlement (Admin only - for testing/recovery)
// @route   POST /api/settlements/admin/trigger
// @access  Private (Admin)
exports.triggerManualSettlement = async (req, res) => {
    try {
        const { forDate } = req.body;
        
        // Optional: Run for a specific date
        const result = await exports.processDailySettlement();
        
        res.status(200).json({
            success: true,
            message: 'Manual settlement triggered successfully',
            result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error triggering manual settlement',
            error: error.message
        });
    }
};

// Helper function to get month name
function getMonthName(monthNum) {
    const months = [
        '', 'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[monthNum] || '';
}
