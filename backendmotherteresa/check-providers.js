const mongoose = require('mongoose');
const User = require('./models/User');
const Wallet = require('./models/Wallet');
const AppUser = require('./models/AppUser');
require('dotenv').config();

async function checkWallets() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  // Get all providers (hospital/clinic/medical)
  const providers = await User.find({
    role: { $in: ['hospital', 'clinic', 'medical'] },
    isActive: true
  }).select('_id name email role');
  
  console.log('Providers found:', providers.length);
  
  const providerIds = providers.map(p => p._id);
  
  // Get wallets for these providers with coins > 0
  const providerWallets = await Wallet.find({
    user: { $in: providerIds },
    totalCoins: { $gt: 0 }
  });

  console.log('Provider wallets with coins:');
  for (const wallet of providerWallets) {
    const user = await User.findById(wallet.user);
    if (user) {
      console.log('- ', user.name, '(' + user.role + ')', ':', wallet.totalCoins, 'coins');
    }
  }
  
  // Check if there are any recent settlements
  const DailySettlement = require('./models/DailySettlement');
  const recentSettlements = await DailySettlement.find({})
    .sort({ settlementDate: -1 })
    .limit(10);
  
  console.log('\nRecent settlements:');
  recentSettlements.forEach(settlement => {
    console.log('- ', settlement.providerName, ':', settlement.coinsTransferred, 'coins on', settlement.settlementDate);
  });
  
  await mongoose.connection.close();
}

checkWallets().catch(console.error);