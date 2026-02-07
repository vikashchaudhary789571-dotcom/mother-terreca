const mongoose = require('mongoose');
require('dotenv').config();

const ConversionRate = require('../models/ConversionRate');

const fixConversionRate = async () => {
    try {
        // Connect to MongoDB
        const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
        await mongoose.connect(mongoUri);
        console.log('MongoDB connected...');

        // Delete all existing rates
        const deleteResult = await ConversionRate.deleteMany({});
        console.log(`🗑️  Deleted ${deleteResult.deletedCount} old conversion rates`);

        // Create proper conversion rate using model fields
        const newRate = await ConversionRate.create({
            coinValue: 10,      // 10 coins
            rupeeValue: 1,      // = 1 rupee
            isActive: true,
            notes: 'Default conversion rate - 10 coins = 1 rupee'
        });

        console.log('✅ New conversion rate created successfully!');
        console.log(`   Coin Value: ${newRate.coinValue}`);
        console.log(`   Rupee Value: ${newRate.rupeeValue}`);
        console.log(`   Rate: ${newRate.coinValue} coins = ₹${newRate.rupeeValue}`);
        console.log(`   Active: ${newRate.isActive}`);
        console.log(`   ID: ${newRate._id}`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error fixing conversion rate:', error.message);
        process.exit(1);
    }
};

fixConversionRate();
