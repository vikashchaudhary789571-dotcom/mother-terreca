const mongoose = require('mongoose');
require('dotenv').config();
const Wallet = require('../models/Wallet');
const ReferralWallet = require('../models/ReferralWallet');
const SubscriptionWallet = require('../models/SubscriptionWallet');

// Database connection
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB Connected...');
    } catch (err) {
        console.error('Error connecting to MongoDB:', err.message);
        process.exit(1);
    }
};

const migrateWallets = async () => {
    try {
        console.log('Starting wallet migration...\n');

        // Get all old wallets
        const oldWallets = await Wallet.find({});
        console.log(`Found ${oldWallets.length} wallets to migrate\n`);

        let successCount = 0;
        let errorCount = 0;

        for (const oldWallet of oldWallets) {
            try {
                console.log(`Migrating wallet for user: ${oldWallet.user}`);

                // Separate transactions by type
                const subscriptionTransactions = [];
                const referralTransactions = [];

                oldWallet.transactions.forEach(txn => {
                    if (txn.currency === 'coins' || txn.source === 'subscription' || txn.source === 'service_used' || txn.source === 'bonus') {
                        // Subscription wallet transactions
                        subscriptionTransactions.push({
                            type: txn.type,
                            amount: txn.amount,
                            source: txn.source === 'subscription' ? 'subscription_benefit' : 
                                   txn.source === 'service_used' ? 'service_used' :
                                   txn.source === 'bonus' ? 'admin_bonus' : 'admin_adjustment',
                            description: txn.description,
                            referenceId: txn.referenceId,
                            balanceAfter: txn.balanceAfter,
                            date: txn.date
                        });
                    } else if (txn.currency === 'rupees' && (txn.source === 'referral' || txn.source === 'withdrawal')) {
                        // Referral wallet transactions
                        referralTransactions.push({
                            type: txn.type,
                            amount: txn.amount,
                            source: txn.source === 'referral' ? 'referral_commission' : 'withdrawal',
                            description: txn.description,
                            referenceId: txn.referenceId,
                            balanceAfter: txn.balanceAfter,
                            date: txn.date
                        });
                    }
                });

                // Create/Update Subscription Wallet
                let subscriptionWallet = await SubscriptionWallet.findOne({ user: oldWallet.user });
                if (!subscriptionWallet) {
                    subscriptionWallet = new SubscriptionWallet({
                        user: oldWallet.user,
                        balance: oldWallet.totalCoins || 0,
                        lifetimeEarned: oldWallet.lifetimeEarned || 0,
                        lifetimeSpent: oldWallet.lifetimeSpent || 0,
                        lockedBalance: oldWallet.lockedCoins || 0,
                        transactions: subscriptionTransactions
                    });
                    await subscriptionWallet.save();
                    console.log(`  ✓ Created Subscription Wallet - Balance: ${subscriptionWallet.balance}`);
                }

                // Create/Update Referral Wallet
                let referralWallet = await ReferralWallet.findOne({ user: oldWallet.user });
                if (!referralWallet) {
                    referralWallet = new ReferralWallet({
                        user: oldWallet.user,
                        balance: oldWallet.rupeeBalance || 0,
                        lifetimeEarned: oldWallet.lifetimeRupeesEarned || 0,
                        lifetimeWithdrawn: oldWallet.lifetimeRupeesWithdrawn || 0,
                        transactions: referralTransactions,
                        withdrawalRequests: oldWallet.withdrawals || []
                    });
                    await referralWallet.save();
                    console.log(`  ✓ Created Referral Wallet - Balance: ${referralWallet.balance}`);
                }

                successCount++;
                console.log(`  ✓ Migration successful\n`);

            } catch (error) {
                errorCount++;
                console.error(`  ✗ Error migrating wallet for user ${oldWallet.user}:`, error.message);
                console.log('');
            }
        }

        console.log('\n===========================================');
        console.log('Migration Summary:');
        console.log(`Total Wallets: ${oldWallets.length}`);
        console.log(`Successfully Migrated: ${successCount}`);
        console.log(`Errors: ${errorCount}`);
        console.log('===========================================\n');

    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await mongoose.connection.close();
        console.log('Database connection closed');
    }
};

// Run migration
connectDB().then(() => {
    migrateWallets();
});
