require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect(process.env.MONGODB_URI);

async function getToken() {
  try {
    let user = await User.findOne({ role: 'hospital' });
    
    if (!user) {
      console.log('No hospital found, creating test hospital...');
      user = await User.create({
        name: 'Test Hospital',
        email: 'testhospital@example.com',
        password: 'test123',
        phone: '9999999999',
        role: 'hospital',
        address: {
          street: 'Test Street',
          city: 'Delhi',
          state: 'Delhi',
          pincode: '110001'
        }
      });
      console.log('Hospital created!');
    }
    
    const token = user.getSignedJwtToken();
    console.log('\nHospital Token:', token);
    console.log('\nHospital:', user.name, '-', user.email);
    console.log('Hospital ID:', user._id);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

getToken();
