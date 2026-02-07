const HospitalAdvertisement = require('../models/HospitalAdvertisement');

// Create hospital advertisement (Admin only)
exports.createHospitalAd = async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image is required' });
    }

    const ad = await HospitalAdvertisement.create({
      text,
      image: 'uploads/advertisements/' + req.file.filename,
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, data: ad });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// Get all hospital advertisements (Admin)
exports.getAllHospitalAds = async (req, res) => {
  try {
    const ads = await HospitalAdvertisement.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: ads.length, data: ads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get active hospital advertisements (Public/App Users)
exports.getActiveHospitalAds = async (req, res) => {
  try {
    const ads = await HospitalAdvertisement.find({ isActive: true }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: ads.length, data: ads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get single hospital advertisement by ID
exports.getHospitalAdById = async (req, res) => {
  try {
    const ad = await HospitalAdvertisement.findById(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Advertisement not found' });
    }
    
    res.status(200).json({ success: true, data: ad });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update hospital advertisement (Admin only)
exports.updateHospitalAd = async (req, res) => {
  try {
    const updateData = { ...req.body };
    
    if (req.file) {
      updateData.image = 'uploads/advertisements/' + req.file.filename;
    }

    const ad = await HospitalAdvertisement.findByIdAndUpdate(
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

// Delete hospital advertisement (Admin only)
exports.deleteHospitalAd = async (req, res) => {
  try {
    const ad = await HospitalAdvertisement.findByIdAndDelete(req.params.id);
    
    if (!ad) {
      return res.status(404).json({ success: false, message: 'Advertisement not found' });
    }
    
    res.status(200).json({ success: true, message: 'Advertisement deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
