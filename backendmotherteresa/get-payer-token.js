require('dotenv').config();
const mongoose = require('mongoose');
const AppUser = require('./models/AppUser');

mongoose.connect('mongodb+srv://vikashchaudhary0475_db_user:O5dtZk0ReyIwDged@cluster0.myvhs1j.mongodb.net/mother-teresa');

async function getToken() {
  try {
    const user = await AppUser.findOne({ phone: '7270095618' });
    if (user) {
      const token = user.getSignedJwtToken();
      console.log('Payer Token:', token);
      console.log('\nPayer:', user.name, '-', user.email);
    } else {
      console.log('Payer not found');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

getToken();
