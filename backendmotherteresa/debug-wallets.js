const mongoose = require('mongoose');
require('dotenv').config();

async function debugWallets() {
    try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
        console.log('✅ Connected to MongoDB');
        
        const Wallet = require('./models/Wallet');
        const User = require('./models/User');
        
        // Get all wallets with coins > 0
        const allWalletsWithCoins = await Wallet.find({
            totalCoins: { $gt: 0 }
        });
        
        console.log(`\n💰 ALL Wallets with coins > 0: ${allWalletsWithCoins.length}\n`);
        
        for (const w of allWalletsWithCoins) {
            console.log(`Wallet ID: ${w._id}`);
            console.log(`  User ID: ${w.user}`);
            console.log(`  userModel: ${w.userModel}`);
            console.log(`  totalCoins: ${w.totalCoins}`);
            
            // Try to find the user
            if (w.user) {
                const userFromUserModel = await User.findById(w.user);
                console.log(`  User in User model: ${userFromUserModel ? userFromUserModel.name + ' (' + userFromUserModel.role + ')' : 'NOT FOUND'}`);
            }
            console.log('---');
        }
        
        // Check providers without wallets
        const providers = await User.find({
            role: { $in: ['hospital', 'clinic', 'medical'] },
            isActive: true
        }).select('_id name role');
        
        console.log(`\n👤 Total Providers: ${providers.length}`);
        
        let providersWithWallet = 0;
        let providersWithCoins = 0;
        
        for (const p of providers) {
            const wallet = await Wallet.findOne({ user: p._id });
            if (wallet) {
                providersWithWallet++;
                if (wallet.totalCoins > 0) {
                    providersWithCoins++;
                    console.log(`  ✅ ${p.name} (${p.role}) - Wallet: ${wallet.totalCoins} coins`);
                }
            }
        }
        
        console.log(`\n📊 Providers with wallets: ${providersWithWallet}/${providers.length}`);
        console.log(`📊 Providers with coins > 0: ${providersWithCoins}/${providers.length}`);
        
        await mongoose.connection.close();
        console.log('\n✅ Done');
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

debugWallets();
