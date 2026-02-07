const mongoose = require('mongoose');
const AdminWallet = require('./models/AdminWallet');
require('dotenv').config();

async function checkAdminWallet() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  console.log('Checking Admin Wallet...');
  
  try {
    const adminWallet = await AdminWallet.getMainWallet();
    
    console.log('Admin Wallet Status:');
    console.log('- Total Coins:', adminWallet.totalCoins);
    console.log('- Available Coins:', adminWallet.availableCoins);
    console.log('- Lifetime Coins Received:', adminWallet.lifetimeCoinsReceived);
    console.log('- Last Settlement Date:', adminWallet.lastSettlementDate);
    
    // Show recent transactions
    console.log('\nRecent Transactions:');
    const recentTransactions = adminWallet.transactions
      .slice(-5)
      .reverse();
    
    recentTransactions.forEach(tx => {
      console.log(`- ${tx.date} | ${tx.type} | ${tx.amount} ${tx.currency} | ${tx.description}`);
    });
    
    // Show daily summaries
    console.log('\nRecent Daily Summaries:');
    const recentSummaries = adminWallet.dailySummaries
      .slice(-3)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    recentSummaries.forEach(summary => {
      console.log(`- ${summary.date.toDateString()}: ${summary.totalCoinsReceived} coins from ${summary.totalProvidersSettled} providers`);
    });
    
  } catch (error) {
    console.error('Error checking admin wallet:', error);
  }
  
  await mongoose.connection.close();
}

checkAdminWallet().catch(console.error);