const AppAdvertisement = require('../models/AppAdvertisement');

// Create app advertisement (Admin only)
exports.createAppAd = async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image is required' });
    }

    const ad = await AppAdvertisement.create({
      text,
      image: 'uploads/advertisements/' + req.file.filename,
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, data: ad });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// Get all app advertisements (Admin)
exports.getAllAppAds = async (req, res) => {
  try {
    const ads = await AppAdvertisement.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: ads.length, data: ads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get active app advertisements (Public/App Users)
exports.getActiveAppAds = async (req, res) => {
  try {
    const ads = await AppAdvertisement.find({ isActive: true }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: ads.length, data: ads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get single app advertisement by ID
exports.getAppAdById = async (req, res) => {
  try {
    const ad = await AppAdvertisement.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Advertisement not found' });
    }
    res.status(200).json({ success: true, data: ad });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update app advertisement (Admin only)
exports.updateAppAd = async (req, res) => {
  try {
    const updateData = { ...req.body };
    
    if (req.file) {
      updateData.image = 'uploads/advertisements/' + req.file.filename;
    }

    const ad = await AppAdvertisement.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Advertisement not found' });
    }
    
    res.status(200).json({ success: true, data: ad });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// Delete app advertisement (Admin only)
exports.deleteAppAd = async (req, res) => {
  try {
    const ad = await AppAdvertisement.findByIdAndDelete(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Advertisement not found' });
    }
    
    res.status(200).json({ success: true, message: 'Advertisement deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
