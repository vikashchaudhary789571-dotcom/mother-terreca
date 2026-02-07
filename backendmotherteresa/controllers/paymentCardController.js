const PaymentCard = require('../models/PaymentCard');
const AppUser = require('../models/AppUser');
const Wallet = require('../models/Wallet');
const SubscriptionWallet = require('../models/SubscriptionWallet');
const User = require('../models/User');
const mongoose = require('mongoose');

// Generate unique card ID with user name
const generateCardId = (userName) => {
  // Clean and format user name (remove spaces, take first name, lowercase)
  const cleanName = userName.trim().split(' ')[0].toLowerCase();
  // Generate random 2-digit number
  const randomNum = Math.floor(Math.random() * 90 + 10); // 10-99
  return `${cleanName}${randomNum}`;
};

// @desc    Generate payment card for app user
// @route   POST /api/payment-cards/generate
// @access  Private (App User)
exports.generateCard = async (req, res) => {
  try {
    const { pin } = req.body;

    // Validate PIN
    if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return res.status(400).json({
        success: false,
        message: 'PIN must be exactly 4 digits'
      });
    }

    // Check if card already exists
    const existingCard = await PaymentCard.findOne({ appUser: req.appUser._id });
    if (existingCard) {
      return res.status(400).json({
        success: false,
        message: 'You already have a payment card'
      });
    }

    // Generate unique card ID based on user name
    let cardId;
    let isUnique = false;
    while (!isUnique) {
      cardId = generateCardId(req.appUser.name);
      const existing = await PaymentCard.findOne({ cardId });
      if (!existing) isUnique = true;
    }

    // Create payment card
    const paymentCard = await PaymentCard.create({
      appUser: req.appUser._id,
      cardId,
      pin
    });

    // Populate app user details
    await paymentCard.populate('appUser', 'name phone email');

    res.status(201).json({
      success: true,
      message: 'Payment card generated successfully',
      data: {
        cardId: paymentCard.cardId,
        userName: paymentCard.appUser.name,
        userPhone: paymentCard.appUser.phone,
        isActive: paymentCard.isActive,
        createdAt: paymentCard.createdAt
      }
    });

  } catch (error) {
    console.error('Generate card error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate payment card',
      error: error.message
    });
  }
};

// @desc    Get my payment card details
// @route   GET /api/payment-cards/my-card
// @access  Private (App User)
exports.getMyCard = async (req, res) => {
  try {
    const paymentCard = await PaymentCard.findOne({ appUser: req.appUser._id })
      .populate('appUser', 'name phone email');

    if (!paymentCard) {
      return res.status(404).json({
        success: false,
        message: 'No payment card found. Please generate one first.'
      });
    }

    res.json({
      success: true,
      data: {
        cardId: paymentCard.cardId,
        userName: paymentCard.appUser.name,
        userPhone: paymentCard.appUser.phone,
        userEmail: paymentCard.appUser.email,
        isActive: paymentCard.isActive,
        createdAt: paymentCard.createdAt
      }
    });

  } catch (error) {
    console.error('Get card error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment card',
      error: error.message
    });
  }
};

// @desc    Update card PIN
// @route   PUT /api/payment-cards/update-pin
// @access  Private (App User)
exports.updatePin = async (req, res) => {
  try {
    const { oldPin, newPin } = req.body;

    // Validate new PIN
    if (!newPin || newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      return res.status(400).json({
        success: false,
        message: 'New PIN must be exactly 4 digits'
      });
    }

    const paymentCard = await PaymentCard.findOne({ appUser: req.appUser._id });
    if (!paymentCard) {
      return res.status(404).json({
        success: false,
        message: 'No payment card found'
      });
    }

    // Verify old PIN
    const isValidPin = await paymentCard.verifyPin(oldPin);
    if (!isValidPin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid old PIN'
      });
    }

    // Update PIN
    paymentCard.pin = newPin;
    await paymentCard.save();

    res.json({
      success: true,
      message: 'PIN updated successfully'
    });

  } catch (error) {
    console.error('Update PIN error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update PIN',
      error: error.message
    });
  }
};

// @desc    Toggle card active status
// @route   PUT /api/payment-cards/toggle-status
// @access  Private (App User)
exports.toggleCardStatus = async (req, res) => {
  try {
    const paymentCard = await PaymentCard.findOne({ appUser: req.appUser._id });
    if (!paymentCard) {
      return res.status(404).json({
        success: false,
        message: 'No payment card found'
      });
    }

    paymentCard.isActive = !paymentCard.isActive;
    await paymentCard.save();

    res.json({
      success: true,
      message: `Card ${paymentCard.isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        isActive: paymentCard.isActive
      }
    });

  } catch (error) {
    console.error('Toggle status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle card status',
      error: error.message
    });
  }
};

// @desc    Transfer coins using payment card (Hospital/Clinic/Medical)
// @route   POST /api/payment-cards/transfer
// @access  Private (Hospital/Clinic/Medical)
exports.transferCoins = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { cardId, pin, amount } = req.body;

    // Validate inputs
    if (!cardId || !pin || !amount) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Card ID, PIN, and amount are required'
      });
    }

    if (!/^\d{4}$/.test(pin)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'PIN must be exactly 4 digits'
      });
    }

    const transferAmount = parseFloat(amount);
    if (isNaN(transferAmount) || transferAmount <= 0) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }

    // Find payment card
    const paymentCard = await PaymentCard.findOne({ cardId }).populate('appUser', 'name phone');
    if (!paymentCard) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Invalid card ID'
      });
    }

    // Check if card is active
    if (!paymentCard.isActive) {
      await session.abortTransaction();
      return res.status(403).json({
        success: false,
        message: 'This card is currently inactive'
      });
    }

    // Verify PIN
    const isValidPin = await paymentCard.verifyPin(pin);
    if (!isValidPin) {
      await session.abortTransaction();
      return res.status(401).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Get app user subscription wallet
    const appUserWallet = await SubscriptionWallet.findOne({ user: paymentCard.appUser._id }).session(session);
    if (!appUserWallet) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'App user subscription wallet not found'
      });
    }

    // Check sufficient balance
    if (appUserWallet.balance < transferAmount) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance in subscription wallet',
        available: appUserWallet.balance,
        required: transferAmount
      });
    }

    // Get or create provider wallet (hospital/clinic/medical) - Using Wallet collection
    let providerWallet = await Wallet.findOne({ user: req.user._id }).session(session);
    if (!providerWallet) {
      // Create new wallet if not exists
      providerWallet = await Wallet.create([{
        user: req.user._id,
        userModel: 'User', // Important: Required for settlement to find provider wallets
        totalCoins: 0,
        lockedCoins: 0,
        lifetimeEarned: 0,
        lifetimeSpent: 0,
        rupeeBalance: 0,
        lifetimeRupeesEarned: 0,
        lifetimeRupeesWithdrawn: 0,
        transactions: []
      }], { session });
      providerWallet = providerWallet[0];
    }

    // Deduct from app user subscription wallet
    appUserWallet.balance -= transferAmount;
    appUserWallet.lifetimeSpent += transferAmount;
    appUserWallet.transactions.push({
      type: 'debit',
      amount: transferAmount,
      source: 'service_used',
      description: `Card payment to ${req.user.name}`,
      balanceAfter: appUserWallet.balance
    });
    await appUserWallet.save({ session });

    // Credit to provider wallet (Hospital/Clinic/Medical)
    providerWallet.totalCoins = (providerWallet.totalCoins || 0) + transferAmount;
    providerWallet.lifetimeEarned = (providerWallet.lifetimeEarned || 0) + transferAmount;
    providerWallet.transactions.push({
      type: 'credit',
      amount: transferAmount,
      source: 'purchase',
      description: `Card payment from ${paymentCard.appUser.name}`,
      balanceAfter: providerWallet.totalCoins
    });
    await providerWallet.save({ session });

    await session.commitTransaction();
    
    console.log('✅ Payment successful:', {
      from: paymentCard.appUser.name,
      to: req.user.name,
      amount: transferAmount,
      providerNewBalance: providerWallet.totalCoins
    });

    res.json({
      success: true,
      message: 'Coins transferred successfully',
      data: {
        amount: transferAmount,
        from: {
          name: paymentCard.appUser.name,
          phone: paymentCard.appUser.phone,
          newBalance: appUserWallet.balance
        },
        to: {
          name: req.user.name,
          type: req.user.userType,
          newBalance: providerWallet.totalCoins
        },
        timestamp: new Date()
      }
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Transfer coins error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to transfer coins',
      error: error.message
    });
  } finally {
    session.endSession();
  }
};
