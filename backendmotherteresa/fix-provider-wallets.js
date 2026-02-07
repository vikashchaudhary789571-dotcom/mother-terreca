/**
 * Script to fix existing provider wallets that don't have userModel set
 * This is required for the daily settlement cron job to work properly
 * 
 * Run with: node fix-provider-wallets.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');

async function fixProviderWallets() {
  try {
    await connectDB();
    console.log('🔌 Connected to database');

    const User = require('./models/User');
    const Wallet = require('./models/Wallet');

    // Get all provider user IDs
    const providers = await User.find({
      role: { $in: ['hospital', 'clinic', 'medical'] }
    }).select('_id name email role');

    console.log(`📊 Found ${providers.length} providers`);

    const providerIds = providers.map(p => p._id);

    // Find wallets for these providers that don't have userModel set
    const walletsToFix = await Wallet.find({
      user: { $in: providerIds },
      $or: [
        { userModel: { $exists: false } },
        { userModel: null }
      ]
    });

    console.log(`🔧 Found ${walletsToFix.length} provider wallets without userModel`);

    // Update each wallet
    let fixedCount = 0;
    for (const wallet of walletsToFix) {
      wallet.userModel = 'User';
      await wallet.save();
      fixedCount++;
      console.log(`✅ Fixed wallet for user: ${wallet.user}`);
    }

    console.log(`\n✨ Fixed ${fixedCount} provider wallets`);

    // Verify the fix
    const remainingBroken = await Wallet.countDocuments({
      user: { $in: providerIds },
      $or: [
        { userModel: { $exists: false } },
        { userModel: null }
      ]
    });

    console.log(`📋 Remaining wallets without userModel: ${remainingBroken}`);

    // Show summary of provider wallets with coins
    const walletsWithCoins = await Wallet.find({
      user: { $in: providerIds },
      totalCoins: { $gt: 0 }
    }).populate('user', 'name role');

    console.log(`\n💰 Provider wallets with coins > 0:`);
    for (const wallet of walletsWithCoins) {
      console.log(`   - ${wallet.user?.name || 'Unknown'} (${wallet.user?.role || 'unknown'}): ${wallet.totalCoins} coins, userModel: ${wallet.userModel || 'NOT SET'}`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixProviderWallets();
