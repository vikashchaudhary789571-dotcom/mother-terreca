require('dotenv').config();
const mongoose = require('mongoose');
const AppUser = require('./models/AppUser');
const ReferralWallet = require('./models/ReferralWallet');

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    const user = await AppUser.findOne({ phone: '7270095618' });
    if (!user) {
      console.log('User not found');
      process.exit(1);
    }
    
    let wallet = await ReferralWallet.findOne({ user: user._id });
    if (!wallet) {
      wallet = await ReferralWallet.create({ user: user._id });
    }
    
    await wallet.addEarnings(21000, 'manual_credit', 'Admin credited 21000 rupees', 'admin_credit');
    
    console.log('✅ Successfully added 21000 to wallet');
    console.log('User:', user.name);
    console.log('Phone:', user.phone);
    console.log('New Balance:', wallet.balance);
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
