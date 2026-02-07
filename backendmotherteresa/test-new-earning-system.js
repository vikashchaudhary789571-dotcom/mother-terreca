const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const Wallet = require('./models/Wallet');
const User = require('./models/User');

async function testNewEarningSystem() {
    try {
        console.log('🧪 Testing New Earning Tracking System...\n');
        
        // Connect to database
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/motherteresa');
        console.log('✅ Connected to database\n');
        
        // Create test provider
        console.log('👨‍⚕️ Creating test provider...');
        let testProvider = await User.findOne({ email: 'test@hospital.com' });
        
        if (!testProvider) {
            testProvider = await User.create({
                name: 'Test Hospital',
                email: 'test@hospital.com',
                password: 'password123',
                role: 'hospital',
                phone: '9876543210',
                isActive: true
            });
            console.log('✅ Created test provider:', testProvider.name);
        } else {
            console.log('✅ Using existing provider:', testProvider.name);
        }
        
        // Get or create wallet
        let wallet = await Wallet.findOne({ user: testProvider._id });
        if (!wallet) {
            wallet = await Wallet.create({
                user: testProvider._id,
                userModel: 'User',
                totalCoins: 1000,
                todayEarnings: 500,
                monthlyEarnings: 1500,
                lifetimeEarnings: 5000
            });
            console.log('✅ Created test wallet with initial values');
        } else {
            // Update existing wallet with test values
            wallet.totalCoins = 1000;
            wallet.todayEarnings = 500;
            wallet.monthlyEarnings = 1500;
            wallet.lifetimeEarnings = 5000;
            await wallet.save();
            console.log('✅ Updated existing wallet with test values');
        }
        
        console.log('\n📊 Wallet Status:');
        console.log(`   Total Coins: ${wallet.totalCoins}`);
        console.log(`   Today Earnings: ${wallet.todayEarnings}`);
        console.log(`   Monthly Earnings: ${wallet.monthlyEarnings}`);
        console.log(`   Lifetime Earnings: ${wallet.lifetimeEarnings}`);
        console.log(`   Last Daily Reset: ${wallet.lastDailyReset}`);
        console.log(`   Last Monthly Reset: ${wallet.lastMonthlyReset}`);
        
        // Test earnings summary method
        console.log('\n📈 Testing getEarningsSummary() method:');
        const summary = wallet.getEarningsSummary();
        console.log('   Summary:', summary);
        
        // Test API simulation
        console.log('\n🌐 Simulating API Response:');
        const apiResponse = {
            success: true,
            data: {
                todayRupees: summary.today,
                monthlyRupees: summary.monthly,
                totalRupees: summary.lifetime,
                walletBalance: summary.walletBalance
            }
        };
        console.log('   API Response:', JSON.stringify(apiResponse, null, 2));
        
        // Test daily reset (without actually resetting)
        console.log('\n🌅 Testing Daily Reset Logic:');
        const now = new Date();
        const shouldReset = !wallet.lastDailyReset || wallet.lastDailyReset < new Date(now.setHours(0,0,0,0));
        console.log(`   Should reset today earnings: ${shouldReset}`);
        console.log(`   Current time: ${new Date()}`);
        console.log(`   Last reset: ${wallet.lastDailyReset}`);
        
        console.log('\n✅ Test completed successfully!');
        console.log('\n📋 Expected Dashboard Display:');
        console.log(`   Today Rupees: ₹${summary.today}`);
        console.log(`   Monthly Rupees: ₹${summary.monthly}`);
        console.log(`   Total Rupees: ₹${summary.lifetime}`);
        console.log(`   Wallet Balance: ₹${summary.walletBalance}`);
        
        await mongoose.connection.close();
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.close();
        }
    }
}

testNewEarningSystem();