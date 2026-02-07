const mongoose = require('mongoose');

// Daily Settlement - Auto transfer of provider coins to admin
// Records day-wise and month-wise coin transfers from providers to admin

const dailySettlementSchema = new mongoose.Schema({
    // Provider (Hospital/Clinic/Medical) who earned coins
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    providerName: String,
    providerRole: {
        type: String,
        enum: ['hospital', 'clinic', 'medical']
    },
    providerEmail: String,
    
    // Settlement date (date for which coins were settled)
    settlementDate: {
        type: Date,
        required: true
    },
    
    // Year and month for easy querying
    year: {
        type: Number,
        required: true
    },
    month: {
        type: Number,
        required: true, // 1-12
    },
    day: {
        type: Number,
        required: true // 1-31
    },
    
    // Coins transferred
    coinsTransferred: {
        type: Number,
        required: true,
        min: 0
    },
    
    // Source transactions that were settled
    sourceTransactions: [{
        transactionId: String,
        amount: Number,
        source: String,
        description: String,
        date: Date
    }],
    
    // Status
    status: {
        type: String,
        enum: ['completed', 'failed', 'partial'],
        default: 'completed'
    },
    
    // Admin who received the coins
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    
    // Error message if failed
    errorMessage: String,
    
    // Processing timestamp
    processedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Compound index for efficient date queries
dailySettlementSchema.index({ provider: 1, settlementDate: -1 });
dailySettlementSchema.index({ year: 1, month: 1 });
dailySettlementSchema.index({ provider: 1, year: 1, month: 1 });
dailySettlementSchema.index({ settlementDate: -1 });

// Static method to get day-wise summary for a provider
dailySettlementSchema.statics.getDaywiseSummary = async function(providerId, year, month) {
    return this.find({
        provider: providerId,
        year: year,
        month: month
    }).sort({ day: -1 });
};

// Static method to get month-wise summary for a provider
dailySettlementSchema.statics.getMonthwiseSummary = async function(providerId, year) {
    return this.aggregate([
        {
            $match: {
                provider: new mongoose.Types.ObjectId(providerId),
                year: year
            }
        },
        {
            $group: {
                _id: '$month',
                totalCoins: { $sum: '$coinsTransferred' },
                totalDays: { $sum: 1 },
                settlements: { $push: '$$ROOT' }
            }
        },
        { $sort: { _id: -1 } }
    ]);
};

// Static method to get all providers' month-wise summary (for admin)
dailySettlementSchema.statics.getAllProvidersMonthwiseSummary = async function(year, month) {
    const match = { year: year };
    if (month) match.month = month;
    
    return this.aggregate([
        { $match: match },
        {
            $group: {
                _id: { provider: '$provider', month: '$month' },
                providerName: { $first: '$providerName' },
                providerRole: { $first: '$providerRole' },
                providerEmail: { $first: '$providerEmail' },
                totalCoins: { $sum: '$coinsTransferred' },
                totalDays: { $sum: 1 }
            }
        },
        {
            $group: {
                _id: '$_id.month',
                providers: {
                    $push: {
                        provider: '$_id.provider',
                        providerName: '$providerName',
                        providerRole: '$providerRole',
                        providerEmail: '$providerEmail',
                        totalCoins: '$totalCoins',
                        totalDays: '$totalDays'
                    }
                },
                grandTotal: { $sum: '$totalCoins' }
            }
        },
        { $sort: { _id: -1 } }
    ]);
};

// Static method to get daily summary for all providers (for admin)
dailySettlementSchema.statics.getDailySummaryForAdmin = async function(date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    return this.find({
        settlementDate: { $gte: startOfDay, $lte: endOfDay }
    }).populate('provider', 'name email role');
};

module.exports = mongoose.model('DailySettlement', dailySettlementSchema);
