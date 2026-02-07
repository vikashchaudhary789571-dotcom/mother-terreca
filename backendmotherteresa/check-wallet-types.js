const mongoose = require('mongoose');
const Wallet = require('./models/Wallet');
const User = require('./models/User');
require('dotenv').config();

async function checkWalletTypes() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  console.log('Checking wallet data...');
  
  // Get sample wallets
  const wallets = await Wallet.find({}).limit(10);
  
  console.log('Sample wallets:');
  for (const wallet of wallets) {
    console.log('- Wallet ID:', wallet._id);
    console.log('  User ID:', wallet.user);
    
    // Try to find the user
    const user = await User.findById(wallet.user);
    if (user) {
      console.log('  User Name:', user.name);
      console.log('  User Role:', user.role);
      console.log('  User Type: User model');
    } else {
      // Try AppUser
      const AppUser = require('./models/AppUser');
      const appUser = await AppUser.findById(wallet.user);
      if (appUser) {
        console.log('  User Name:', appUser.name);
        console.log('  User Role: app-user (patient)');
        console.log('  User Type: AppUser model');
      } else {
        console.log('  User not found in either User or AppUser model');
      }
    }
    console.log('  Total Coins:', wallet.totalCoins);
    console.log('---');
  }
  
  // Count wallets by type
  const userWallets = await Wallet.find({
    user: { $in: await User.find({}).distinct('_id') }
  });
  
  const appUserWallets = await Wallet.find({
    user: { $in: await require('./models/AppUser').find({}).distinct('_id') }
  });
  
  console.log(`\nSummary:`);
  console.log(`Wallets referencing User model (providers): ${userWallets.length}`);
  console.log(`Wallets referencing AppUser model (patients): ${appUserWallets.length}`);
  
  await mongoose.connection.close();
}

checkWalletTypes().catch(console.error);