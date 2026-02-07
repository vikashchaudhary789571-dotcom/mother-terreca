const mongoose = require('mongoose');
const { processDailySettlement } = require('./controllers/dailySettlementController');
require('dotenv').config();

async function triggerSettlement() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  console.log('Manually triggering daily settlement...');
  
  try {
    const result = await processDailySettlement();
    console.log('Settlement result:', result);
  } catch (error) {
    console.error('Settlement error:', error);
  }
  
  await mongoose.connection.close();
}

triggerSettlement().catch(console.error);