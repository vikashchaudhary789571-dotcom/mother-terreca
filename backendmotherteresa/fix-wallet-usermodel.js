const mongoose = require('mongoose');
require('dotenv').config();

async function fixWalletUserModels() {
    try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 30000 });
        console.log('✅ Connected to MongoDB');
        
        const Wallet = require('./models/Wallet');
        const User = require('./models/User');
        
        // Get providers (hospital/clinic/medical)
        const providers = await User.find({
            role: { $in: ['hospital', 'clinic', 'medical'] }
        }).select('_id name role');
        
        const providerIds = providers.map(p => p._id);
        
        console.log(`\n📊 Found ${providers.length} providers`);
        
        // Find wallets with undefined/null userModel for providers
        const walletsToFix = await Wallet.find({
            user: { $in: providerIds },
            $or: [
                { userModel: { $exists: false } },
                { userModel: null },
                { userModel: '' }
            ]
        });
        
        console.log(`🔧 Found ${walletsToFix.length} wallets to fix`);
        
        for (const wallet of walletsToFix) {
            const provider = providers.find(p => p._id.toString() === wallet.user.toString());
            console.log(`\nFixing wallet ${wallet._id} for ${provider?.name || 'Unknown'}`);
            console.log(`  Current userModel: ${wallet.userModel}`);
            
            // Use updateOne to bypass validation
            await Wallet.updateOne(
                { _id: wallet._id },
                { $set: { userModel: 'User' } }
            );
            
            console.log(`  ✅ Set userModel to 'User'`);
        }
        
        // Verify fixes
        const fixedWallets = await Wallet.find({
            user: { $in: providerIds }
        });
        
        console.log('\n--- Verification ---');
        for (const w of fixedWallets) {
            const provider = providers.find(p => p._id.toString() === w.user.toString());
            console.log(`${provider?.name || 'Unknown'}: userModel = ${w.userModel}, totalCoins = ${w.totalCoins}`);
        }
        
        await mongoose.connection.close();
        console.log('\n✅ Done!');
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

fixWalletUserModels();
