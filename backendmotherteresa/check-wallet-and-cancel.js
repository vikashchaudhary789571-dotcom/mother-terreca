require('dotenv').config();
const mongoose = require('mongoose');
const ReferralWallet = require('./models/ReferralWallet');
const PaymentRequest = require('./models/PaymentRequest');

mongoose.connect('mongodb+srv://vikashchaudhary0475_db_user:O5dtZk0ReyIwDged@cluster0.myvhs1j.mongodb.net/mother-teresa');

async function checkAndCancel() {
  try {
    const wallet = await ReferralWallet.findOne({ user: '6958ebcc96d6deadee17e71c' });
    console.log('Wallet balance:', wallet ? wallet.balance : 'Not found');
    
    const result = await PaymentRequest.updateMany(
      { status: 'pending', payer: '6958ebcc96d6deadee17e71c' },
      { status: 'cancelled' }
    );
    
    console.log(`Cancelled ${result.modifiedCount} pending requests`);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkAndCancel();
