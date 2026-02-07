const SocialMedia = require('../models/SocialMedia');

// @desc    Get all social media links
// @route   GET /api/admin/social-media
// @access  Private (Admin)
exports.getAllSocialMedia = async (req, res) => {
    try {
        const socialMedia = await SocialMedia.find()
            .sort({ displayOrder: 1, createdAt: -1 });

        res.status(200).json({
            success: true,
            count: socialMedia.length,
            data: socialMedia
        });
    } catch (error) {
        console.error('Get all social media error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching social media links',
            error: error.message
        });
    }
};

// @desc    Get active social media links (Public)
// @route   GET /api/social-media
// @access  Public
exports.getActiveSocialMedia = async (req, res) => {
    try {
        const socialMedia = await SocialMedia.find({ isActive: true })
            .sort({ displayOrder: 1, createdAt: -1 });

        res.status(200).json({
            success: true,
            count: socialMedia.length,
            data: socialMedia
        });
    } catch (error) {
        console.error('Get active social media error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching social media links',
            error: error.message
        });
    }
};

// @desc    Get single social media link
// @route   GET /api/admin/social-media/:id
// @access  Private (Admin)
exports.getSocialMediaById = async (req, res) => {
    try {
        const socialMedia = await SocialMedia.findById(req.params.id);

        if (!socialMedia) {
            return res.status(404).json({
                success: false,
                message: 'Social media link not found'
            });
        }

        res.status(200).json({
            success: true,
            data: socialMedia
        });
    } catch (error) {
        console.error('Get social media by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching social media link',
            error: error.message
        });
    }
};

// @desc    Create social media link
// @route   POST /api/admin/social-media
// @access  Private (Admin)
exports.createSocialMedia = async (req, res) => {
    try {
        const { platform, name, url, displayOrder, isActive } = req.body;

        const socialMedia = await SocialMedia.create({
            platform,
            name,
            url,
            displayOrder,
            isActive
        });

        res.status(201).json({
            success: true,
            message: 'Social media link created successfully',
            data: socialMedia
        });
    } catch (error) {
        console.error('Create social media error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating social media link',
            error: error.message
        });
    }
};

// @desc    Update social media link
// @route   PUT /api/admin/social-media/:id
// @access  Private (Admin)
exports.updateSocialMedia = async (req, res) => {
    try {
        const { platform, name, url, displayOrder, isActive } = req.body;

        let socialMedia = await SocialMedia.findById(req.params.id);

        if (!socialMedia) {
            return res.status(404).json({
                success: false,
                message: 'Social media link not found'
            });
        }

        socialMedia = await SocialMedia.findByIdAndUpdate(
            req.params.id,
            { platform, name, url, displayOrder, isActive },
            { new: true, runValidators: true }
        );

        res.status(200).json({
            success: true,
            message: 'Social media link updated successfully',
            data: socialMedia
        });
    } catch (error) {
        console.error('Update social media error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating social media link',
            error: error.message
        });
    }
};

// @desc    Delete social media link
// @route   DELETE /api/admin/social-media/:id
// @access  Private (Admin)
exports.deleteSocialMedia = async (req, res) => {
    try {
        const socialMedia = await SocialMedia.findById(req.params.id);

        if (!socialMedia) {
            return res.status(404).json({
                success: false,
                message: 'Social media link not found'
            });
        }

        await socialMedia.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Social media link deleted successfully'
        });
    } catch (error) {
        console.error('Delete social media error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting social media link',
            error: error.message
        });
    }
};
