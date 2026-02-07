const ConversionRate = require('../models/ConversionRate');

// @desc    Get current active conversion rate
// @route   GET /api/conversion-rate/current
// @access  Public
exports.getCurrentRate = async (req, res) => {
    try {
        const rate = await ConversionRate.getCurrentRate();
        
        res.status(200).json({
            success: true,
            data: rate
        });
    } catch (error) {
        console.error('Error getting current rate:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching conversion rate',
            error: error.message
        });
    }
};

// @desc    Get all conversion rates
// @route   GET /api/conversion-rate/all
// @access  Private/Admin
exports.getAllRates = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        
        const skip = (page - 1) * limit;
        const total = await ConversionRate.countDocuments();
        
        const rates = await ConversionRate.find()
            .populate('updatedBy', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: rates.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: rates
        });
    } catch (error) {
        console.error('Error getting all rates:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching conversion rates',
            error: error.message
        });
    }
};

// @desc    Create new conversion rate
// @route   POST /api/conversion-rate
// @access  Private/Admin
exports.createRate = async (req, res) => {
    try {
        const { coinValue, rupeeValue, notes } = req.body;

        if (!coinValue || !rupeeValue) {
            return res.status(400).json({
                success: false,
                message: 'Coin value and rupee value are required'
            });
        }

        // Deactivate all previous rates
        await ConversionRate.updateMany({}, { isActive: false });

        // Create new active rate
        const rate = await ConversionRate.create({
            coinValue,
            rupeeValue,
            isActive: true,
            updatedBy: req.admin._id || req.admin.id,
            notes
        });

        const populatedRate = await ConversionRate.findById(rate._id)
            .populate('updatedBy', 'name email');

        res.status(201).json({
            success: true,
            message: 'Conversion rate created successfully',
            data: populatedRate
        });
    } catch (error) {
        console.error('Error creating rate:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating conversion rate',
            error: error.message
        });
    }
};

// @desc    Update conversion rate
// @route   PUT /api/conversion-rate/:id
// @access  Private/Admin
exports.updateRate = async (req, res) => {
    try {
        const { coinValue, rupeeValue, notes, isActive } = req.body;

        let rate = await ConversionRate.findById(req.params.id);

        if (!rate) {
            return res.status(404).json({
                success: false,
                message: 'Conversion rate not found'
            });
        }

        // If making this rate active, deactivate others
        if (isActive === true) {
            await ConversionRate.updateMany(
                { _id: { $ne: req.params.id } },
                { isActive: false }
            );
        }

        rate.coinValue = coinValue || rate.coinValue;
        rate.rupeeValue = rupeeValue || rate.rupeeValue;
        rate.notes = notes || rate.notes;
        rate.isActive = isActive !== undefined ? isActive : rate.isActive;
        rate.updatedBy = req.admin._id || req.admin.id;

        await rate.save();

        const populatedRate = await ConversionRate.findById(rate._id)
            .populate('updatedBy', 'name email');

        res.status(200).json({
            success: true,
            message: 'Conversion rate updated successfully',
            data: populatedRate
        });
    } catch (error) {
        console.error('Error updating rate:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating conversion rate',
            error: error.message
        });
    }
};

// @desc    Delete conversion rate
// @route   DELETE /api/conversion-rate/:id
// @access  Private/Admin
exports.deleteRate = async (req, res) => {
    try {
        const rate = await ConversionRate.findById(req.params.id);

        if (!rate) {
            return res.status(404).json({
                success: false,
                message: 'Conversion rate not found'
            });
        }

        // Don't allow deleting active rate
        if (rate.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete active conversion rate. Set another rate as active first.'
            });
        }

        await rate.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Conversion rate deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting rate:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting conversion rate',
            error: error.message
        });
    }
};

// @desc    Activate conversion rate
// @route   PATCH /api/conversion-rate/:id/activate
// @access  Private/Admin
exports.activateRate = async (req, res) => {
    try {
        const rate = await ConversionRate.findById(req.params.id);

        if (!rate) {
            return res.status(404).json({
                success: false,
                message: 'Conversion rate not found'
            });
        }

        // Deactivate all other rates
        await ConversionRate.updateMany({}, { isActive: false });

        // Activate this rate
        rate.isActive = true;
        rate.updatedBy = req.admin._id || req.admin.id;
        await rate.save();

        const populatedRate = await ConversionRate.findById(rate._id)
            .populate('updatedBy', 'name email');

        res.status(200).json({
            success: true,
            message: 'Conversion rate activated successfully',
            data: populatedRate
        });
    } catch (error) {
        console.error('Error activating rate:', error);
        res.status(500).json({
            success: false,
            message: 'Error activating conversion rate',
            error: error.message
        });
    }
};
