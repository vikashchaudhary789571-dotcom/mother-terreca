const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const cron = require('node-cron');
const connectDB = require('./config/db');
const { securityHeaders } = require('./middlewares/security');
const logger = require('./utils/logger');

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Security headers
app.use(securityHeaders);

// Middleware - CORS enabled for all origins
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.apiRequest(req);
  next();
});

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/app-users', require('./routes/appUserRoutes'));
app.use('/api/subscriptions', require('./routes/subscriptionRoutes'));
app.use('/api/wallet', require('./routes/walletRoutes'));
app.use('/api/referrals', require('./routes/referralRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/conversion-rate', require('./routes/conversionRateRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/videos', require('./routes/videoRoutes'));
app.use('/api/support', require('./routes/supportQueryRoutes'));
app.use('/api/app-support', require('./routes/appUserSupportRoutes'));
app.use('/api/free-camps', require('./routes/freeCampRoutes'));
app.use('/api/hospital-appointments', require('./routes/hospitalAppointmentRoutes'));
app.use('/api/specializations', require('./routes/specializationRoutes'));
app.use('/api/app-advertisements', require('./routes/appAdvertisementRoutes'));
app.use('/api/hospital-advertisements', require('./routes/hospitalAdvertisementRoutes'));
app.use('/api/diseases', require('./routes/diseaseRoutes'));
app.use('/api/terms', require('./routes/termsAndConditionsRoutes'));
app.use('/api/payment-cards', require('./routes/paymentCardRoutes'));
app.use('/api/settlements', require('./routes/settlementRoutes'));
app.use('/api/admin-wallet', require('./routes/adminWalletRoutes'));
app.use('/api/social-media', require('./routes/socialMediaRoutes'));
app.use('/api/bank-details', require('./routes/bankDetailsRoutes'));
app.use('/api/payment-proofs', require('./routes/paymentProofRoutes'));
app.use('/api/privacy-policy', require('./routes/privacyPolicyRoutes'));
app.use('/api/subscription-plans', require('./routes/subscriptionPlanRoutes'));
app.use('/api/agreements', require('./routes/providerAgreementRoutes'));

// Health check route
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Mother Teresa Healthcare API is running',
        version: '1.0.0'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

const PORT = process.env.PORT || 5000;

// ==================== CRON JOBS ====================

// Auto-expire videos - runs every hour
cron.schedule('0 * * * *', async () => {
    try {
        const Video = require('./models/Video');
        const now = new Date();
        
        const result = await Video.updateMany(
            {
                publish_status: 'published',
                end_date: { $ne: null, $lte: now }
            },
            {
                $set: { publish_status: 'expired' }
            }
        );
        
        if (result.modifiedCount > 0) {
            console.log(`⏰ [CRON] Auto-expired ${result.modifiedCount} videos at ${now.toISOString()}`);
            logger.info(`Auto-expired ${result.modifiedCount} videos`, { timestamp: now });
        }
    } catch (error) {
        console.error('❌ [CRON] Error auto-expiring videos:', error.message);
        logger.error('Cron job error - video expiry', { error: error.message });
    }
});

// Also run at midnight (00:00) every day
cron.schedule('0 0 * * *', async () => {
    try {
        const Video = require('./models/Video');
        const now = new Date();
        
        const result = await Video.updateMany(
            {
                publish_status: 'published',
                end_date: { $ne: null, $lte: now }
            },
            {
                $set: { publish_status: 'expired' }
            }
        );
        
        console.log(`🌙 [CRON MIDNIGHT] Checked for expired videos. Expired: ${result.modifiedCount}`);
        logger.info(`Midnight cron - expired ${result.modifiedCount} videos`, { timestamp: now });
    } catch (error) {
        console.error('❌ [CRON MIDNIGHT] Error:', error.message);
    }
});

// Daily Settlement - Transfer provider coins to admin at 11:59 PM every day
cron.schedule('59 23 * * *', async () => {
    try {
        console.log('💰 [CRON] Starting daily settlement...');
        const { processDailySettlement } = require('./controllers/dailySettlementController');
        const result = await processDailySettlement();
        console.log('💰 [CRON] Daily settlement completed:', result);
        logger.info('Daily settlement completed', result);
    } catch (error) {
        console.error('❌ [CRON] Daily settlement error:', error.message);
        logger.error('Daily settlement cron error', { error: error.message });
    }
});

// Daily Earning Reset - Reset provider today earnings at midnight (00:00) every day
cron.schedule('0 0 * * *', async () => {
    try {
        console.log('🌅 [CRON] Starting daily earning reset...');
        const Wallet = require('./models/Wallet');
        const result = await Wallet.resetAllDailyEarnings();
        console.log('🌅 [CRON] Daily earning reset completed:', result);
        logger.info('Daily earning reset completed', result);
    } catch (error) {
        console.error('❌ [CRON] Daily earning reset error:', error.message);
        logger.error('Daily earning reset cron error', { error: error.message });
    }
});

// Monthly Earning Reset - Reset provider monthly earnings on 1st of every month
cron.schedule('0 0 1 * *', async () => {
    try {
        console.log('📅 [CRON] Starting monthly earning reset...');
        const Wallet = require('./models/Wallet');
        const result = await Wallet.resetAllMonthlyEarnings();
        console.log('📅 [CRON] Monthly earning reset completed:', result);
        logger.info('Monthly earning reset completed', result);
    } catch (error) {
        console.error('❌ [CRON] Monthly earning reset error:', error.message);
        logger.error('Monthly earning reset cron error', { error: error.message });
    }
});

console.log('✅ Cron jobs scheduled: Video auto-expiry (every hour + midnight), Daily Settlement (11:59 PM), Daily Earning Reset (00:00), Monthly Earning Reset (1st of month)');

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
