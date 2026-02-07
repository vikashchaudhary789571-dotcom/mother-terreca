require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const testUsers = [
  {
    name: 'City Hospital',
    email: 'hospital@motherterecca.com',
    password: 'admin123',
    phone: '9876543210',
    role: 'hospital',
    isActive: true,
    isVerified: true,
    address: {
      street: '123 Main Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      country: 'India'
    },
    hospitalDetails: {
      registrationNumber: 'HOSP001',
      establishedYear: 2020,
      totalBeds: 100,
      icuBeds: 20,
      specializations: ['General Medicine', 'Cardiology', 'Orthopedics'],
      emergencyServices: true,
      ambulanceService: true
    }
  },
  {
    name: 'Dr. Smith Clinic',
    email: 'doctor@motherterecca.com',
    password: 'admin123',
    phone: '9876543211',
    role: 'clinic',
    isActive: true,
    isVerified: true,
    address: {
      street: '456 Park Avenue',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      country: 'India'
    },
    clinicDetails: {
      registrationNumber: 'CLI001',
      clinicType: 'General Practice',
      totalBeds: 10,
      emergencyServices: false,
      doctors: [{
        name: 'Dr. John Smith',
        designation: 'MBBS, MD',
        specialization: 'General Medicine',
        experience: 10
      }]
    }
  },
  {
    name: 'Health Pharmacy',
    email: 'pharmacy@motherterecca.com',
    password: 'admin123',
    phone: '9876543212',
    role: 'medical',
    isActive: true,
    isVerified: true,
    address: {
      street: '789 Medical Lane',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560001',
      country: 'India'
    }
  },
  {
    name: 'Medical Store',
    email: 'medical@motherterecca.com',
    password: 'admin123',
    phone: '9876543213',
    role: 'medical',
    isActive: true,
    isVerified: true,
    address: {
      street: '321 Health Road',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600001',
      country: 'India'
    }
  }
];

async function seedTestUsers() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing test users
    await User.deleteMany({ 
      email: { 
        $in: testUsers.map(u => u.email) 
      } 
    });
    console.log('🗑️  Cleared existing test users');

    // Create new test users
    for (const userData of testUsers) {
      const user = new User(userData);
      await user.save();
      console.log(`✅ Created user: ${userData.email} (${userData.role})`);
    }

    console.log('\n✅ Test users created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('==========================================');
    testUsers.forEach(user => {
      console.log(`\n${user.role.toUpperCase()}:`);
      console.log(`Email: ${user.email}`);
      console.log(`Password: ${user.password}`);
    });
    console.log('\n==========================================');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding test users:', error);
    process.exit(1);
  }
}

seedTestUsers();
