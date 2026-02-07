const mongoose = require('mongoose');
require('dotenv').config();

// Define schema inline (to avoid model import issues)
const conversionRateSchema = new mongoose.Schema({
    coinsPerRupee: {
        type: Number,
        required: true,
        min: [0.01, 'Conversion rate must be positive']
    },
    isActive: {
        type: Boolean,
        default: false
    },
    notes: String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    }
}, {
    timestamps: true
});

const ConversionRate = mongoose.model('ConversionRate', conversionRateSchema);

const seedConversionRate = async () => {
    try {
        // Connect to MongoDB
        const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
        await mongoose.connect(mongoUri);
        console.log('MongoDB connected...');

        // Check if active rate already exists
        const existingRate = await ConversionRate.findOne({ isActive: true });
        
        if (existingRate) {
            // Check if it has valid coinsPerRupee
            if (existingRate.coinsPerRupee && existingRate.coinsPerRupee > 0) {
                console.log('Active conversion rate already exists:');
                console.log(`Rate: ${existingRate.coinsPerRupee} coins = ₹1`);
                console.log(`Notes: ${existingRate.notes || 'N/A'}`);
                process.exit(0);
            } else {
                // Invalid rate, delete and create new
                console.log('⚠️  Found invalid conversion rate, deleting...');
                await ConversionRate.deleteOne({ _id: existingRate._id });
            }
        }

        // Create default conversion rate
        const defaultRate = await ConversionRate.create({
            coinsPerRupee: 10,
            isActive: true,
            notes: 'Default conversion rate - 10 coins = 1 rupee'
        });

        console.log('✅ Default conversion rate created successfully!');
        console.log(`Rate: ${defaultRate.coinsPerRupee} coins = ₹1`);
        console.log(`ID: ${defaultRate._id}`);
        console.log(`Active: ${defaultRate.isActive}`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding conversion rate:', error.message);
        process.exit(1);
    }
};

seedConversionRate();
