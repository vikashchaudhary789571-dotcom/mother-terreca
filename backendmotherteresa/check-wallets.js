const mongoose = require('mongoose');
require('dotenv').config();

async function checkWallets() {
    try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
        console.log('✅ Connected to MongoDB');
        
        const Wallet = require('./models/Wallet');
        const User = require('./models/User');
        
        // Get all providers
        const providers = await User.find({
            role: { $in: ['hospital', 'clinic', 'medical'] },
            isActive: true
        }).select('_id name role');
        
        console.log(`\n📊 Total Providers found: ${providers.length}`);
        
        const providerIds = providers.map(p => p._id);
        
        // Get ALL wallets for providers
        const allWallets = await Wallet.find({
            user: { $in: providerIds }
        }).populate('user', 'name role');
        
        console.log(`📊 Total Provider Wallets: ${allWallets.length}`);
        
        // Get wallets with coins > 0
        const walletsWithCoins = await Wallet.find({
            user: { $in: providerIds },
            totalCoins: { $gt: 0 }
        }).populate('user', 'name role');
        
        console.log(`💰 Wallets with coins > 0: ${walletsWithCoins.length}`);
        
        console.log('\n--- All Provider Wallets ---');
        for (const w of allWallets) {
            console.log(`- ${w.user?.name || 'Unknown'} (${w.user?.role || 'N/A'}): ${w.totalCoins} coins, userModel: ${w.userModel}`);
        }
        
        console.log('\n--- Wallets with Coins ---');
        for (const w of walletsWithCoins) {
            console.log(`- ${w.user?.name || 'Unknown'} (${w.user?.role || 'N/A'}): ${w.totalCoins} coins`);
        }
        
        // Check AdminWallet
        const AdminWallet = require('./models/AdminWallet');
        const adminWallet = await AdminWallet.findOne({ isMainWallet: true });
        
        console.log('\n--- Admin Wallet ---');
        if (adminWallet) {
            console.log(`Total Coins: ${adminWallet.totalCoins}`);
            console.log(`Available Coins: ${adminWallet.availableCoins}`);
            console.log(`Lifetime Received: ${adminWallet.lifetimeCoinsReceived}`);
            console.log(`Last Settlement: ${adminWallet.lastSettlementDate}`);
        } else {
            console.log('Admin wallet not found!');
        }
        
        // Check recent settlements
        const DailySettlement = require('./models/DailySettlement');
        const recentSettlements = await DailySettlement.find().sort({ processedAt: -1 }).limit(5);
        
        console.log('\n--- Recent Settlements ---');
        for (const s of recentSettlements) {
            console.log(`- ${s.providerName} (${s.providerRole}): ${s.coinsTransferred} coins on ${s.settlementDate} - Status: ${s.status}`);
        }
        
        await mongoose.connection.close();
        console.log('\n✅ Done');
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkWallets();
