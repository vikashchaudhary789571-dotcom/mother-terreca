const BankDetails = require('../models/BankDetails');
const path = require('path');
const fs = require('fs').promises;

// @desc    Get all bank details (Admin)
// @route   GET /api/bank-details/admin/all
// @access  Private (Admin)
exports.getAllBankDetails = async (req, res) => {
  try {
    const bankDetails = await BankDetails.find().sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: bankDetails.length,
      data: bankDetails
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bank details',
      error: error.message
    });
  }
};

// @desc    Get single bank detail by ID (Admin)
// @route   GET /api/bank-details/admin/:id
// @access  Private (Admin)
exports.getBankDetailById = async (req, res) => {
  try {
    const bankDetail = await BankDetails.findById(req.params.id);
    
    if (!bankDetail) {
      return res.status(404).json({
        success: false,
        message: 'Bank detail not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: bankDetail
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bank detail',
      error: error.message
    });
  }
};

// @desc    Create new bank detail (Admin)
// @route   POST /api/bank-details/admin
// @access  Private (Admin)
exports.createBankDetail = async (req, res) => {
  try {
    const bankDetailData = {
      accountHolderName: req.body.accountHolderName,
      bankName: req.body.bankName,
      accountNumber: req.body.accountNumber,
      ifscCode: req.body.ifscCode,
      branch: req.body.branch,
      accountType: req.body.accountType || 'current',
      upiId: req.body.upiId,
      isActive: req.body.isActive !== undefined ? req.body.isActive : true
    };

    // Handle QR code image upload
    if (req.file) {
      bankDetailData.qrCodeImage = req.file.filename;
    }

    const bankDetail = await BankDetails.create(bankDetailData);
    
    res.status(201).json({
      success: true,
      message: 'Bank detail created successfully',
      data: bankDetail
    });
  } catch (error) {
    // Delete uploaded file if bank detail creation fails
    if (req.file) {
      const filePath = path.join(__dirname, '../uploads', req.file.filename);
      await fs.unlink(filePath).catch(err => console.error('Error deleting file:', err));
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating bank detail',
      error: error.message
    });
  }
};

// @desc    Update bank detail (Admin)
// @route   PUT /api/bank-details/admin/:id
// @access  Private (Admin)
exports.updateBankDetail = async (req, res) => {
  try {
    let bankDetail = await BankDetails.findById(req.params.id);
    
    if (!bankDetail) {
      // Delete uploaded file if bank detail not found
      if (req.file) {
        const filePath = path.join(__dirname, '../uploads', req.file.filename);
        await fs.unlink(filePath).catch(err => console.error('Error deleting file:', err));
      }
      
      return res.status(404).json({
        success: false,
        message: 'Bank detail not found'
      });
    }

    const updateData = {
      accountHolderName: req.body.accountHolderName,
      bankName: req.body.bankName,
      accountNumber: req.body.accountNumber,
      ifscCode: req.body.ifscCode,
      branch: req.body.branch,
      accountType: req.body.accountType,
      upiId: req.body.upiId
    };

    // Handle new QR code image upload
    if (req.file) {
      // Delete old QR code image if exists
      if (bankDetail.qrCodeImage) {
        const oldFilePath = path.join(__dirname, '../uploads', bankDetail.qrCodeImage);
        await fs.unlink(oldFilePath).catch(err => console.error('Error deleting old file:', err));
      }
      updateData.qrCodeImage = req.file.filename;
    }

    bankDetail = await BankDetails.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'Bank detail updated successfully',
      data: bankDetail
    });
  } catch (error) {
    // Delete uploaded file if update fails
    if (req.file) {
      const filePath = path.join(__dirname, '../uploads', req.file.filename);
      await fs.unlink(filePath).catch(err => console.error('Error deleting file:', err));
    }
    
    res.status(500).json({
      success: false,
      message: 'Error updating bank detail',
      error: error.message
    });
  }
};

// @desc    Delete bank detail (Admin)
// @route   DELETE /api/bank-details/admin/:id
// @access  Private (Admin)
exports.deleteBankDetail = async (req, res) => {
  try {
    const bankDetail = await BankDetails.findById(req.params.id);
    
    if (!bankDetail) {
      return res.status(404).json({
        success: false,
        message: 'Bank detail not found'
      });
    }

    // Delete QR code image if exists
    if (bankDetail.qrCodeImage) {
      const filePath = path.join(__dirname, '../uploads', bankDetail.qrCodeImage);
      await fs.unlink(filePath).catch(err => console.error('Error deleting file:', err));
    }

    await BankDetails.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'Bank detail deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting bank detail',
      error: error.message
    });
  }
};

// @desc    Toggle bank detail active status (Admin)
// @route   PATCH /api/bank-details/admin/:id/toggle-status
// @access  Private (Admin)
exports.toggleBankDetailStatus = async (req, res) => {
  try {
    const bankDetail = await BankDetails.findById(req.params.id);
    
    if (!bankDetail) {
      return res.status(404).json({
        success: false,
        message: 'Bank detail not found'
      });
    }

    bankDetail.isActive = !bankDetail.isActive;
    await bankDetail.save();
    
    res.status(200).json({
      success: true,
      message: `Bank detail ${bankDetail.isActive ? 'activated' : 'deactivated'} successfully`,
      data: bankDetail
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error toggling bank detail status',
      error: error.message
    });
  }
};

// ==================== PUBLIC ROUTES ====================

// @desc    Get active bank details (For App Users & Providers)
// @route   GET /api/bank-details/active
// @access  Public
exports.getActiveBankDetails = async (req, res) => {
  try {
    const bankDetails = await BankDetails.find({ isActive: true })
      .select('-__v')
      .sort({ displayOrder: 1, createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: bankDetails.length,
      data: bankDetails
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bank details',
      error: error.message
    });
  }
};
