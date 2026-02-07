require('dotenv').config();
const mongoose = require('mongoose');
const UserSubscription = require('./models/UserSubscription');
const SubscriptionPlan = require('./models/SubscriptionPlan');

mongoose.connect('mongodb+srv://vikashchaudhary0475_db_user:O5dtZk0ReyIwDged@cluster0.myvhs1j.mongodb.net/mother-teresa');

async function check() {
  try {
    const sub = await UserSubscription.findOne({ 
      user: '694bb2bf7987cc343c089fed',
      status: 'active'
    }).populate('plan');
    
    if (sub) {
      console.log('Active subscription found:');
      console.log('- Plan:', sub.plan.name);
      console.log('- Expires:', sub.endDate);
      console.log('- Payment:', sub.paymentMethod);
      
      // Cancel it
      sub.status = 'expired';
      await sub.save();
      console.log('\nSubscription cancelled!');
    } else {
      console.log('No active subscription');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

check();
