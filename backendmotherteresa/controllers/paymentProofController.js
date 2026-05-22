const PaymentProof = require('../models/PaymentProof');
const AppUser = require('../models/AppUser');
const Wallet = require('../models/Wallet');
const Admin = require('../models/Admin');
const fs = require('fs').promises;
const path = require('path');

// App User submits payment proof
exports.submitPaymentProof = async (req, res) => {
  try {
    const { amount, transactionId, paymentMethod, notes } = req.body;
    const appUserId = req.user.id; // from auth middleware

    // Validate required fields
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid amount is required'
      });
    }

    // Check if file was uploaded
    if (!req.file && !transactionId) {
      return res.status(400).json({
        success: false,
        message: 'Either payment screenshot or transaction ID is required'
      });
    }

    // Create payment proof
    const paymentProof = await PaymentProof.create({
      appUser: appUserId,
      amount: parseFloat(amount),
      transactionId: transactionId || '',
      paymentMethod: paymentMethod || 'upi',
      paymentScreenshot: req.file ? req.file.filename : null,
      notes: notes || '',
      status: 'pending'
    });

    await paymentProof.populate('appUser', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Payment proof submitted successfully. Admin will review it soon.',
      data: paymentProof
    });
  } catch (error) {
    console.error('Error submitting payment proof:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit payment proof',
      error: error.message
    });
  }
};

// Admin gets all payment proofs with filters
exports.getAllPaymentProofs = async (req, res) => {
  try {
    const { status, page = 1, limit = 20, search, startDate, endDate } = req.query;
    
    const query = {};
    
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    // Date filtering
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        query.createdAt.$lte = endDateTime;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    let proofs = await PaymentProof.find(query)
      .populate('appUser', 'name email phone referralCode')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Apply search filter after population
    if (search) {
      const searchLower = search.toLowerCase();
      proofs = proofs.filter(proof => 
        proof.appUser?.name?.toLowerCase().includes(searchLower) ||
        proof.appUser?.email?.toLowerCase().includes(searchLower) ||
        proof.transactionId?.toLowerCase().includes(searchLower)
      );
    }

    const total = await PaymentProof.countDocuments(query);

    // Get stats
    const stats = await PaymentProof.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    const statsMap = {
      pending: { count: 0, totalAmount: 0 },
      approved: { count: 0, totalAmount: 0 },
      rejected: { count: 0, totalAmount: 0 }
    };

    stats.forEach(stat => {
      if (statsMap[stat._id]) {
        statsMap[stat._id] = {
          count: stat.count,
          totalAmount: stat.totalAmount
        };
      }
    });

    res.status(200).json({
      success: true,
      data: proofs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      },
      stats: statsMap
    });
  } catch (error) {
    console.error('Error fetching payment proofs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment proofs',
      error: error.message
    });
  }
};

// Admin approves payment proof and adds coins to wallet
exports.approvePaymentProof = async (req, res) => {
  try {
    const { id } = req.params;
    const { coinsToAdd, adminNotes } = req.body;
    const adminId = req.admin.id;

    const paymentProof = await PaymentProof.findById(id);
    
    if (!paymentProof) {
      return res.status(404).json({
        success: false,
        message: 'Payment proof not found'
      });
    }

    if (paymentProof.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Payment proof already ${paymentProof.status}`
      });
    }

    const coinsAmount = parseInt(coinsToAdd) || parseInt(paymentProof.amount);

    // Update payment proof status
    paymentProof.status = 'approved';
    paymentProof.adminNotes = adminNotes || '';
    paymentProof.reviewedBy = adminId;
    paymentProof.reviewedAt = new Date();
    paymentProof.coinsAdded = coinsAmount;
    await paymentProof.save();

    // Add coins to app user wallet - first check if wallet exists (with or without userModel)
    let wallet = await Wallet.findOne({ user: paymentProof.appUser });
    
    if (!wallet) {
      // Create new wallet with userModel
      wallet = await Wallet.create({
        user: paymentProof.appUser,
        userModel: 'AppUser',
        totalCoins: coinsAmount,
        lifetimeEarned: coinsAmount,
        transactions: [{
          type: 'credit',
          amount: coinsAmount,
          currency: 'coins',
          source: 'purchase',
          description: `Payment proof approved - ${coinsAmount} coins added`,
          balanceAfter: coinsAmount,
          date: new Date()
        }]
      });
    } else {
      // Update existing wallet - also add userModel if missing
      if (!wallet.userModel) {
        wallet.userModel = 'AppUser';
      }
      wallet.totalCoins = (wallet.totalCoins || 0) + coinsAmount;
      wallet.lifetimeEarned = (wallet.lifetimeEarned || 0) + coinsAmount;
      wallet.transactions.push({
        type: 'credit',
        amount: coinsAmount,
        currency: 'coins',
        source: 'purchase',
        description: `Payment proof approved - ${coinsAmount} coins added`,
        balanceAfter: wallet.totalCoins,
        date: new Date()
      });
      await wallet.save();
    }

    await paymentProof.populate([
      { path: 'appUser', select: 'name email phone' },
      { path: 'reviewedBy', select: 'name email' }
    ]);

    res.status(200).json({
      success: true,
      message: `Payment approved! ${coinsAmount} coins added to user wallet.`,
      data: {
        paymentProof,
        wallet: {
          totalCoins: wallet.totalCoins
        }
      }
    });
  } catch (error) {
    console.error('Error approving payment proof:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve payment proof',
      error: error.message
    });
  }
};

// Admin rejects payment proof
exports.rejectPaymentProof = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNotes } = req.body;
    const adminId = req.admin.id;

    const paymentProof = await PaymentProof.findById(id);
    
    if (!paymentProof) {
      return res.status(404).json({
        success: false,
        message: 'Payment proof not found'
      });
    }

    if (paymentProof.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Payment proof already ${paymentProof.status}`
      });
    }

    paymentProof.status = 'rejected';
    paymentProof.adminNotes = adminNotes || 'Payment proof rejected';
    paymentProof.reviewedBy = adminId;
    paymentProof.reviewedAt = new Date();
    await paymentProof.save();

    await paymentProof.populate([
      { path: 'appUser', select: 'name email phone' },
      { path: 'reviewedBy', select: 'name email' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Payment proof rejected',
      data: paymentProof
    });
  } catch (error) {
    console.error('Error rejecting payment proof:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject payment proof',
      error: error.message
    });
  }
};

// Delete payment proof (admin only)
exports.deletePaymentProof = async (req, res) => {
  try {
    const { id } = req.params;

    const paymentProof = await PaymentProof.findById(id);
    
    if (!paymentProof) {
      return res.status(404).json({
        success: false,
        message: 'Payment proof not found'
      });
    }

    // Delete associated screenshot file
    if (paymentProof.paymentScreenshot) {
      const filePath = path.join(__dirname, '../uploads', paymentProof.paymentScreenshot);
      await fs.unlink(filePath).catch(err => console.error('Error deleting file:', err));
    }

    await PaymentProof.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Payment proof deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting payment proof:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete payment proof',
      error: error.message
    });
  }
};

// App user gets their own payment proofs
exports.getMyPaymentProofs = async (req, res) => {
  try {
    const appUserId = req.user.id;
    const { status, page = 1, limit = 10 } = req.query;

    const query = { appUser: appUserId };
    
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const proofs = await PaymentProof.find(query)
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await PaymentProof.countDocuments(query);

    res.status(200).json({
      success: true,
      data: proofs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching my payment proofs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment proofs',
      error: error.message
    });
  }
};
