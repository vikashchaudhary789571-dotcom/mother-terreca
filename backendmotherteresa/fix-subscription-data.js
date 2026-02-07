const mongoose = require('mongoose');
const UserSubscription = require('./models/UserSubscription');
const SubscriptionPlan = require('./models/SubscriptionPlan');
const AppUser = require('./models/AppUser');

// MongoDB connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/your-database-name';

async function fixSubscriptionData() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Get all subscriptions
        const subscriptions = await UserSubscription.find({});
        console.log(`📊 Found ${subscriptions.length} total subscriptions`);

        let fixed = 0;
        let deleted = 0;

        for (const sub of subscriptions) {
            let needsUpdate = false;
            let shouldDelete = false;

            // Check if appUser exists
            if (sub.appUser) {
                const userExists = await AppUser.findById(sub.appUser);
                if (!userExists) {
                    console.log(`❌ Subscription ${sub._id}: appUser not found, will delete`);
                    shouldDelete = true;
                }
            } else {
                console.log(`❌ Subscription ${sub._id}: no appUser, will delete`);
                shouldDelete = true;
            }

            // Check if subscriptionPlan exists and populate planSnapshot if missing
            if (sub.subscriptionPlan && !shouldDelete) {
                const plan = await SubscriptionPlan.findById(sub.subscriptionPlan);
                
                if (plan) {
                    // If planSnapshot is missing, create it from the plan
                    if (!sub.planSnapshot || !sub.planSnapshot.planName) {
                        sub.planSnapshot = {
                            planName: plan.planName,
                            duration: plan.duration,
                            price: plan.price,
                            monthlyCoins: plan.monthlyCoins,
                            referralBonus: plan.referralBonus
                        };
                        needsUpdate = true;
                        console.log(`✅ Subscription ${sub._id}: Added planSnapshot from plan ${plan.planName}`);
                    }
                } else {
                    // Plan doesn't exist anymore
                    if (!sub.planSnapshot || !sub.planSnapshot.planName) {
                        console.log(`❌ Subscription ${sub._id}: plan deleted and no planSnapshot, will delete`);
                        shouldDelete = true;
                    }
                }
            }

            if (shouldDelete) {
                await UserSubscription.deleteOne({ _id: sub._id });
                deleted++;
                console.log(`🗑️  Deleted subscription ${sub._id}`);
            } else if (needsUpdate) {
                await sub.save();
                fixed++;
                console.log(`🔧 Fixed subscription ${sub._id}`);
            }
        }

        console.log('\n📈 Summary:');
        console.log(`✅ Fixed: ${fixed} subscriptions`);
        console.log(`🗑️  Deleted: ${deleted} corrupt subscriptions`);
        console.log(`✨ Remaining: ${subscriptions.length - deleted} valid subscriptions`);

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('👋 Disconnected from MongoDB');
    }
}

// Run the script
fixSubscriptionData();
