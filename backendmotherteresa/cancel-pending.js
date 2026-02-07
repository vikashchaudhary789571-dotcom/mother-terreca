const mongoose = require('mongoose');
const PaymentRequest = require('./models/PaymentRequest');

mongoose.connect('mongodb+srv://vikashchaudhary0475_db_user:O5dtZk0ReyIwDged@cluster0.myvhs1j.mongodb.net/mother-teresa');

async function cancelPending() {
  try {
    const result = await PaymentRequest.updateMany(
      { status: 'pending' },
      { 
        status: 'cancelled',
        updatedAt: new Date()
      }
    );
    
    console.log(`Cancelled ${result.modifiedCount} pending payment requests`);
    
    const requests = await PaymentRequest.find({ status: 'cancelled' })
      .sort({ createdAt: -1 })
      .limit(5);
    
    console.log('\nRecent cancelled requests:');
    requests.forEach(req => {
      console.log(`- ${req.requestId}: ${req.amount} (${req.status})`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

cancelPending();
