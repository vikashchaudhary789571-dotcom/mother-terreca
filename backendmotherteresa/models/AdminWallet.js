const mongoose = require('mongoose');

// ==================== ADMIN WALLET SCHEMA ====================
// Central wallet for admin to receive all provider settlements

const adminWalletSchema = new mongoose.Schema({
    // Single admin wallet - use findOneAndUpdate with upsert
    isMainWallet: {
        type: Boolean,
        default: true,
        unique: true
    },
    
    // Total coins received from all providers
    totalCoins: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // Available coins (can be withdrawn/converted)
    availableCoins: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // Lifetime statistics
    lifetimeCoinsReceived: {
        type: Number,
        default: 0
    },
    lifetimeCoinsWithdrawn: {
        type: Number,
        default: 0
    },
    lifetimeCoinsConverted: {
        type: Number,
        default: 0
    },
    
    // Rupee balance (after conversion from coins)
    rupeeBalance: {
        type: Number,
        default: 0,
        min: 0
    },
    lifetimeRupeesEarned: {
        type: Number,
        default: 0
    },
    lifetimeRupeesWithdrawn: {
        type: Number,
        default: 0
    },
    
    // Transaction history
    transactions: [{
        type: {
            type: String,
            enum: ['credit', 'debit'],
            required: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0
        },
        currency: {
            type: String,
            enum: ['coins', 'rupees'],
            default: 'coins'
        },
        source: {
            type: String,
            enum: [
                'daily_settlement',      // From provider daily settlement
                'manual_transfer',       // Manual coin transfer from provider
                'coin_conversion',       // Converted coins to rupees
                'withdrawal',            // Withdrawn rupees
                'adjustment',            // Manual adjustment
                'refund'                 // Refund to provider
            ],
            required: true
        },
        description: {
            type: String,
            required: true
        },
        
        // Reference to settlement/provider if applicable
        settlementId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'DailySettlement'
        },
        providerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        providerName: String,
        providerRole: {
            type: String,
            enum: ['hospital', 'clinic', 'medical']
        },
        
        // Balance after transaction
        balanceAfter: {
            type: Number,
            required: true
        },
        
        // Metadata
        date: {
            type: Date,
            default: Date.now
        },
        processedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin'
        }
    }],
    
    // Daily summaries for quick access
    dailySummaries: [{
        date: {
            type: Date,
            required: true
        },
        year: Number,
        month: Number,
        day: Number,
        totalCoinsReceived: {
            type: Number,
            default: 0
        },
        totalProvidersSettled: {
            type: Number,
            default: 0
        },
        hospitalCoins: {
            type: Number,
            default: 0
        },
        clinicCoins: {
            type: Number,
            default: 0
        },
        medicalCoins: {
            type: Number,
            default: 0
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // Monthly summaries
    monthlySummaries: [{
        year: {
            type: Number,
            required: true
        },
        month: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },
        totalCoinsReceived: {
            type: Number,
            default: 0
        },
        totalProvidersSettled: {
            type: Number,
            default: 0
        },
        hospitalCoins: {
            type: Number,
            default: 0
        },
        clinicCoins: {
            type: Number,
            default: 0
        },
        medicalCoins: {
            type: Number,
            default: 0
        },
        totalDays: {
            type: Number,
            default: 0
        },
        averagePerDay: {
            type: Number,
            default: 0
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        updatedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    lastSettlementDate: {
        type: Date
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Indexes for efficient queries (isMainWallet already has unique:true so no need for separate index)
adminWalletSchema.index({ 'transactions.date': -1 });
adminWalletSchema.index({ 'dailySummaries.date': -1 });
adminWalletSchema.index({ 'monthlySummaries.year': -1, 'monthlySummaries.month': -1 });

// ==================== STATIC METHODS ====================

// Get or create the main admin wallet
adminWalletSchema.statics.getMainWallet = async function() {
    let wallet = await this.findOne({ isMainWallet: true });
    
    if (!wallet) {
        wallet = await this.create({ isMainWallet: true });
    }
    
    return wallet;
};

// Add coins from daily settlement
adminWalletSchema.statics.addSettlementCoins = async function(settlementData) {
    const {
        settlementId,
        providerId,
        providerName,
        providerRole,
        coinsAmount,
        settlementDate,
        processedBy
    } = settlementData;
    
    const wallet = await this.getMainWallet();
    
    const year = settlementDate.getFullYear();
    const month = settlementDate.getMonth() + 1;
    const day = settlementDate.getDate();
    
    // Update wallet balances
    wallet.totalCoins += coinsAmount;
    wallet.availableCoins += coinsAmount;
    wallet.lifetimeCoinsReceived += coinsAmount;
    
    // Add transaction record
    wallet.transactions.push({
        type: 'credit',
        amount: coinsAmount,
        currency: 'coins',
        source: 'daily_settlement',
        description: `Daily settlement from ${providerName} (${providerRole}) for ${settlementDate.toDateString()}`,
        settlementId,
        providerId,
        providerName,
        providerRole,
        balanceAfter: wallet.totalCoins,
        date: new Date(),
        processedBy
    });
    
    // Update or create daily summary
    const existingDailySummary = wallet.dailySummaries.find(s => 
        s.year === year && s.month === month && s.day === day
    );
    
    if (existingDailySummary) {
        existingDailySummary.totalCoinsReceived += coinsAmount;
        existingDailySummary.totalProvidersSettled += 1;
        
        if (providerRole === 'hospital') existingDailySummary.hospitalCoins += coinsAmount;
        else if (providerRole === 'clinic') existingDailySummary.clinicCoins += coinsAmount;
        else if (providerRole === 'medical') existingDailySummary.medicalCoins += coinsAmount;
    } else {
        const newDailySummary = {
            date: settlementDate,
            year,
            month,
            day,
            totalCoinsReceived: coinsAmount,
            totalProvidersSettled: 1,
            hospitalCoins: providerRole === 'hospital' ? coinsAmount : 0,
            clinicCoins: providerRole === 'clinic' ? coinsAmount : 0,
            medicalCoins: providerRole === 'medical' ? coinsAmount : 0
        };
        wallet.dailySummaries.push(newDailySummary);
    }
    
    // Update or create monthly summary
    const existingMonthlySummary = wallet.monthlySummaries.find(s => 
        s.year === year && s.month === month
    );
    
    if (existingMonthlySummary) {
        existingMonthlySummary.totalCoinsReceived += coinsAmount;
        existingMonthlySummary.totalProvidersSettled += 1;
        
        if (providerRole === 'hospital') existingMonthlySummary.hospitalCoins += coinsAmount;
        else if (providerRole === 'clinic') existingMonthlySummary.clinicCoins += coinsAmount;
        else if (providerRole === 'medical') existingMonthlySummary.medicalCoins += coinsAmount;
        
        // Recalculate average
        const daysInMonth = wallet.dailySummaries.filter(s => s.year === year && s.month === month).length;
        existingMonthlySummary.totalDays = daysInMonth;
        existingMonthlySummary.averagePerDay = Math.round(existingMonthlySummary.totalCoinsReceived / daysInMonth);
        existingMonthlySummary.updatedAt = new Date();
    } else {
        wallet.monthlySummaries.push({
            year,
            month,
            totalCoinsReceived: coinsAmount,
            totalProvidersSettled: 1,
            hospitalCoins: providerRole === 'hospital' ? coinsAmount : 0,
            clinicCoins: providerRole === 'clinic' ? coinsAmount : 0,
            medicalCoins: providerRole === 'medical' ? coinsAmount : 0,
            totalDays: 1,
            averagePerDay: coinsAmount
        });
    }
    
    wallet.lastSettlementDate = new Date();
    wallet.lastUpdated = new Date();
    
    await wallet.save();
    
    return wallet;
};

// Get daily summary for a specific date
adminWalletSchema.statics.getDailySummary = async function(date) {
    const wallet = await this.getMainWallet();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    return wallet.dailySummaries.find(s => 
        s.year === year && s.month === month && s.day === day
    ) || {
        date,
        year,
        month,
        day,
        totalCoinsReceived: 0,
        totalProvidersSettled: 0,
        hospitalCoins: 0,
        clinicCoins: 0,
        medicalCoins: 0
    };
};

// Get monthly summary
adminWalletSchema.statics.getMonthlySummary = async function(year, month) {
    const wallet = await this.getMainWallet();
    
    return wallet.monthlySummaries.find(s => 
        s.year === year && s.month === month
    ) || {
        year,
        month,
        totalCoinsReceived: 0,
        totalProvidersSettled: 0,
        hospitalCoins: 0,
        clinicCoins: 0,
        medicalCoins: 0,
        totalDays: 0,
        averagePerDay: 0
    };
};

// Get yearly summary
adminWalletSchema.statics.getYearlySummary = async function(year) {
    const wallet = await this.getMainWallet();
    
    const monthlyData = wallet.monthlySummaries.filter(s => s.year === year);
    
    const summary = {
        year,
        totalCoinsReceived: 0,
        totalProvidersSettled: 0,
        hospitalCoins: 0,
        clinicCoins: 0,
        medicalCoins: 0,
        monthlyBreakdown: []
    };
    
    monthlyData.forEach(m => {
        summary.totalCoinsReceived += m.totalCoinsReceived;
        summary.totalProvidersSettled += m.totalProvidersSettled;
        summary.hospitalCoins += m.hospitalCoins;
        summary.clinicCoins += m.clinicCoins;
        summary.medicalCoins += m.medicalCoins;
        summary.monthlyBreakdown.push(m);
    });
    
    return summary;
};

// Get transactions with pagination
adminWalletSchema.statics.getTransactions = async function(options = {}) {
    const {
        page = 1,
        limit = 20,
        startDate,
        endDate,
        source,
        currency,
        type
    } = options;
    
    const wallet = await this.getMainWallet();
    
    let transactions = wallet.transactions;
    
    // Apply filters
    if (startDate) {
        transactions = transactions.filter(t => new Date(t.date) >= new Date(startDate));
    }
    if (endDate) {
        transactions = transactions.filter(t => new Date(t.date) <= new Date(endDate));
    }
    if (source) {
        transactions = transactions.filter(t => t.source === source);
    }
    if (currency) {
        transactions = transactions.filter(t => t.currency === currency);
    }
    if (type) {
        transactions = transactions.filter(t => t.type === type);
    }
    
    // Sort by date descending
    transactions = transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Pagination
    const total = transactions.length;
    const totalPages = Math.ceil(total / limit);
    const skip = (page - 1) * limit;
    
    transactions = transactions.slice(skip, skip + limit);
    
    return {
        transactions,
        pagination: {
            currentPage: page,
            totalPages,
            totalItems: total,
            itemsPerPage: limit,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        }
    };
};

// Convert coins to rupees
adminWalletSchema.statics.convertCoinsToRupees = async function(coinsAmount, conversionRate, processedBy) {
    const wallet = await this.getMainWallet();
    
    if (wallet.availableCoins < coinsAmount) {
        throw new Error('Insufficient coins for conversion');
    }
    
    const rupeesAmount = coinsAmount * conversionRate;
    
    // Deduct coins
    wallet.availableCoins -= coinsAmount;
    wallet.totalCoins -= coinsAmount;
    wallet.lifetimeCoinsConverted += coinsAmount;
    
    // Add rupees
    wallet.rupeeBalance += rupeesAmount;
    wallet.lifetimeRupeesEarned += rupeesAmount;
    
    // Add transaction records
    wallet.transactions.push({
        type: 'debit',
        amount: coinsAmount,
        currency: 'coins',
        source: 'coin_conversion',
        description: `Converted ${coinsAmount} coins to ₹${rupeesAmount} at rate ${conversionRate}`,
        balanceAfter: wallet.totalCoins,
        date: new Date(),
        processedBy
    });
    
    wallet.transactions.push({
        type: 'credit',
        amount: rupeesAmount,
        currency: 'rupees',
        source: 'coin_conversion',
        description: `Received ₹${rupeesAmount} from ${coinsAmount} coins conversion`,
        balanceAfter: wallet.rupeeBalance,
        date: new Date(),
        processedBy
    });
    
    wallet.lastUpdated = new Date();
    await wallet.save();
    
    return {
        coinsDeducted: coinsAmount,
        rupeesReceived: rupeesAmount,
        conversionRate,
        newCoinBalance: wallet.availableCoins,
        newRupeeBalance: wallet.rupeeBalance
    };
};

module.exports = mongoose.model('AdminWallet', adminWalletSchema);
