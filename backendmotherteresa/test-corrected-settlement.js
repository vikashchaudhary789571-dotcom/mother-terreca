const mongoose = require('mongoose');
const Wallet = require('./models/Wallet');
const User = require('./models/User');
const AppUser = require('./models/AppUser');
const DailySettlement = require('./models/DailySettlement');
const AdminWallet = require('./models/AdminWallet');
require('dotenv').config();

async function testCorrectedSettlement() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  console.log('Testing corrected settlement logic...');
  
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const year = yesterday.getFullYear();
  const month = yesterday.getMonth() + 1;
  const day = yesterday.getDate();
  
  // Get all provider users (hospital/clinic/medical)
  const providers = await User.find({
    role: { $in: ['hospital', 'clinic', 'medical'] },
    isActive: true
  }).select('_id name email role');
  
  console.log('Providers found:', providers.length);
  
  const providerIds = providers.map(p => p._id);
  
  // Get wallets for these providers with coins > 0
  // We need to handle that Wallet.user can reference either AppUser or User
  const providerWallets = await Wallet.find({
    user: { $in: providerIds },
    totalCoins: { $gt: 0 }
  });
  
  console.log('Provider wallets with coins found:', providerWallets.length);
  
  // Now populate the user data manually since automatic population fails
  for (const wallet of providerWallets) {
    try {
      // Try to find user in User model first (since these are providers)
      let provider = await User.findById(wallet.user);
      
      if (!provider) {
        console.log(`Provider not found for wallet ${wallet._id}, user ${wallet.user}`);
        continue;
      }
      
      console.log(`Processing ${provider.name} (${provider.role}): ${wallet.totalCoins} coins`);
      
      // Calculate available coins
      const availableCoins = (wallet.totalCoins || 0) - (wallet.lockedCoins || 0);
      const coinsToTransfer = availableCoins;
      
      if (coinsToTransfer <= 0) {
        console.log('No coins to transfer');
        continue;
      }
      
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
        status: 'completed',
        processedAt: now
      });
      
      console.log(`Created settlement record: ${coinsToTransfer} coins`);
      
      // Deduct coins from provider wallet
      wallet.totalCoins -= coinsToTransfer;
      wallet.lifetimeSpent = (wallet.lifetimeSpent || 0) + coinsToTransfer;
      
      wallet.transactions.push({
        type: 'debit',
        amount: coinsToTransfer,
        source: 'withdrawal',
        description: `Daily auto-settlement to admin for ${yesterday.toDateString()}`,
        referenceId: settlement._id.toString(),
        balanceAfter: wallet.totalCoins,
        date: now
      });
      
      await wallet.save();
      console.log('Updated wallet balance');
      
      // Add coins to admin wallet
      await AdminWallet.addSettlementCoins({
        settlementId: settlement._id,
        providerId: provider._id,
        providerName: provider.name,
        providerRole: provider.role,
        coinsAmount: coinsToTransfer,
        settlementDate: yesterday
      });
      
      console.log(`✅ Successfully transferred ${coinsToTransfer} coins from ${provider.name} to Admin Wallet`);
      
    } catch (err) {
      console.error(`❌ Error processing wallet ${wallet._id}:`, err.message);
    }
  }
  
  await mongoose.connection.close();
  console.log('Test completed');
}

testCorrectedSettlement().catch(console.error);