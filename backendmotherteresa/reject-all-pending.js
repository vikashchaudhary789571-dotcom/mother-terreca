require('dotenv').config();
const mongoose = require('mongoose');
const PaymentRequest = require('./models/PaymentRequest');

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Finding all pending payment requests...');
    
    const pendingRequests = await PaymentRequest.find({ 
      status: 'pending',
      requestType: 'referral_wallet_subscription'
    });
    
    console.log(`Found ${pendingRequests.length} pending requests`);
    
    for (const request of pendingRequests) {
      request.status = 'rejected';
      request.rejectedAt = new Date();
      request.rejectionReason = 'Bulk rejection by admin';
      await request.save();
      console.log(`✅ Rejected request ${request.requestId}`);
    }
    
    console.log('\n✅ All pending requests rejected successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
