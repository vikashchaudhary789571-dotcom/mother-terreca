const mongoose = require('mongoose');
require('dotenv').config();

async function testSettlement() {
    try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
        console.log('✅ Connected to MongoDB');
        
        const { processDailySettlement } = require('./controllers/dailySettlementController');
        
        console.log('\n🔄 Triggering daily settlement manually...\n');
        
        await processDailySettlement();
        
        console.log('\n✅ Settlement process complete!');
        
        // Check admin wallet after settlement
        const AdminWallet = require('./models/AdminWallet');
        const adminWallet = await AdminWallet.findOne({ isMainWallet: true });
        
        console.log('\n--- Admin Wallet After Settlement ---');
        console.log(`Total Coins: ${adminWallet.totalCoins}`);
        console.log(`Available Coins: ${adminWallet.availableCoins}`);
        
        await mongoose.connection.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

testSettlement();
