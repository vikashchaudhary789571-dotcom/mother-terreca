const ProviderAgreement = require('../models/ProviderAgreement');
const User = require('../models/User');
const path = require('path');
const fs = require('fs').promises;

// @desc    Upload agreement document
// @route   POST /api/agreements/upload
// @access  Private (Hospital/Clinic/Medical)
exports.uploadAgreement = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Check if user is hospital, clinic or medical
        if (!['hospital', 'clinic', 'medical'].includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals, clinics, and medical stores can upload agreements'
            });
        }

        // Check if file is uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a document'
            });
        }

        // Validate file type (only PDF)
        if (req.file.mimetype !== 'application/pdf') {
            // Delete uploaded file
            await fs.unlink(req.file.path);
            return res.status(400).json({
                success: false,
                message: 'Only PDF documents are allowed'
            });
        }

        // Get provider details
        const provider = await User.findById(userId).select('name role');
        if (!provider) {
            // Delete uploaded file
            await fs.unlink(req.file.path);
            return res.status(404).json({
                success: false,
                message: 'Provider not found'
            });
        }

        // Check if there's already a pending agreement
        const existingPending = await ProviderAgreement.findOne({
            provider: userId,
            status: 'pending'
        });

        if (existingPending) {
            // Delete uploaded file
            await fs.unlink(req.file.path);
            return res.status(400).json({
                success: false,
                message: 'You already have a pending agreement under review'
            });
        }

        // Create agreement record
        const agreement = await ProviderAgreement.create({
            provider: userId,
            providerRole: userRole,
            providerName: provider.name,
            documentUrl: req.file.path.replace(/\\/g, '/'), // Normalize path
            documentName: req.file.originalname,
            fileSize: req.file.size,
            mimeType: req.file.mimetype
        });

        res.status(201).json({
            success: true,
            message: 'Agreement uploaded successfully and is under review',
            data: agreement
        });

    } catch (error) {
        console.error('Upload agreement error:', error);
        // Try to delete file if exists
        if (req.file) {
            try {
                await fs.unlink(req.file.path);
            } catch (unlinkError) {
                console.error('Error deleting file:', unlinkError);
            }
        }
        res.status(500).json({
            success: false,
            message: 'Failed to upload agreement',
            error: error.message
        });
    }
};

// @desc    Get my agreements
// @route   GET /api/agreements/my-agreements
// @access  Private (Hospital/Clinic/Medical)
exports.getMyAgreements = async (req, res) => {
    try {
        const userId = req.user.id;

        const agreements = await ProviderAgreement.find({ provider: userId })
            .sort({ submittedAt: -1 })
            .populate('reviewedBy', 'name email');

        res.status(200).json({
            success: true,
            count: agreements.length,
            data: agreements
        });

    } catch (error) {
        console.error('Get my agreements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch agreements',
            error: error.message
        });
    }
};

// @desc    Get my latest agreement status
// @route   GET /api/agreements/latest-status
// @access  Private (Hospital/Clinic/Medical)
exports.getLatestAgreementStatus = async (req, res) => {
    try {
        const userId = req.user.id;

        const latestAgreement = await ProviderAgreement.findOne({ provider: userId })
            .sort({ submittedAt: -1 })
            .populate('reviewedBy', 'name');

        res.status(200).json({
            success: true,
            data: latestAgreement
        });

    } catch (error) {
        console.error('Get latest agreement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch latest agreement',
            error: error.message
        });
    }
};

// @desc    Get all agreements (Admin)
// @route   GET /api/agreements
// @access  Private (Admin)
exports.getAllAgreements = async (req, res) => {
    try {
        const { status, role, search, page = 1, limit = 20 } = req.query;

        // Build query
        const query = {};
        if (status && status !== 'all') {
            query.status = status;
        }
        if (role && role !== 'all') {
            query.providerRole = role;
        }

        // Search by provider name or phone
        if (search && search.trim()) {
            const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            // First find matching user IDs by phone
            const User = require('../models/User');
            const matchingUsers = await User.find({ phone: searchRegex }).select('_id');
            const matchingUserIds = matchingUsers.map(u => u._id);

            query.$or = [
                { providerName: searchRegex },
                { provider: { $in: matchingUserIds } }
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const agreements = await ProviderAgreement.find(query)
            .sort({ submittedAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .populate('provider', 'name email phone role')
            .populate('reviewedBy', 'name email');

        const total = await ProviderAgreement.countDocuments(query);

        res.status(200).json({
            success: true,
            count: agreements.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            data: agreements
        });

    } catch (error) {
        console.error('Get all agreements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch agreements',
            error: error.message
        });
    }
};

// @desc    Get agreement by ID
// @route   GET /api/agreements/:id
// @access  Private (Admin or Owner)
exports.getAgreementById = async (req, res) => {
    try {
        const agreement = await ProviderAgreement.findById(req.params.id)
            .populate('provider', 'name email phone role')
            .populate('reviewedBy', 'name email');

        if (!agreement) {
            return res.status(404).json({
                success: false,
                message: 'Agreement not found'
            });
        }

        // Check if user is admin or the provider who uploaded
        if (req.user.role !== 'admin' && agreement.provider._id.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this agreement'
            });
        }

        res.status(200).json({
            success: true,
            data: agreement
        });

    } catch (error) {
        console.error('Get agreement by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch agreement',
            error: error.message
        });
    }
};

// @desc    Approve agreement
// @route   PUT /api/agreements/:id/approve
// @access  Private (Admin)
exports.approveAgreement = async (req, res) => {
    try {
        const { remarks } = req.body;
        const adminId = req.user.id;

        const agreement = await ProviderAgreement.findById(req.params.id);

        if (!agreement) {
            return res.status(404).json({
                success: false,
                message: 'Agreement not found'
            });
        }

        if (agreement.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Agreement is already ${agreement.status}`
            });
        }

        // Update agreement status
        agreement.status = 'approved';
        agreement.reviewedAt = Date.now();
        agreement.reviewedBy = adminId;
        if (remarks) {
            agreement.remarks = remarks;
        }

        await agreement.save();

        // Populate for response
        await agreement.populate('reviewedBy', 'name email');
        await agreement.populate('provider', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Agreement approved successfully',
            data: agreement
        });

    } catch (error) {
        console.error('Approve agreement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve agreement',
            error: error.message
        });
    }
};

// @desc    Reject agreement
// @route   PUT /api/agreements/:id/reject
// @access  Private (Admin)
exports.rejectAgreement = async (req, res) => {
    try {
        const { rejectionReason, remarks } = req.body;
        const adminId = req.user.id;

        if (!rejectionReason) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        const agreement = await ProviderAgreement.findById(req.params.id);

        if (!agreement) {
            return res.status(404).json({
                success: false,
                message: 'Agreement not found'
            });
        }

        if (agreement.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Agreement is already ${agreement.status}`
            });
        }

        // Update agreement status
        agreement.status = 'rejected';
        agreement.reviewedAt = Date.now();
        agreement.reviewedBy = adminId;
        agreement.rejectionReason = rejectionReason;
        if (remarks) {
            agreement.remarks = remarks;
        }

        await agreement.save();

        // Populate for response
        await agreement.populate('reviewedBy', 'name email');
        await agreement.populate('provider', 'name email phone');

        res.status(200).json({
            success: true,
            message: 'Agreement rejected successfully',
            data: agreement
        });

    } catch (error) {
        console.error('Reject agreement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject agreement',
            error: error.message
        });
    }
};

// @desc    Delete agreement
// @route   DELETE /api/agreements/:id
// @access  Private (Admin or Provider Owner)
exports.deleteAgreement = async (req, res) => {
    try {
        const agreement = await ProviderAgreement.findById(req.params.id);

        if (!agreement) {
            return res.status(404).json({
                success: false,
                message: 'Agreement not found'
            });
        }

        // Check authorization
        if (req.user.role !== 'admin' && agreement.provider.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this agreement'
            });
        }

        // Delete the file
        try {
            await fs.unlink(agreement.documentUrl);
        } catch (fileError) {
            console.error('Error deleting file:', fileError);
            // Continue even if file deletion fails
        }

        // Delete agreement record
        await agreement.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Agreement deleted successfully'
        });

    } catch (error) {
        console.error('Delete agreement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete agreement',
            error: error.message
        });
    }
};

// @desc    Get agreement statistics
// @route   GET /api/agreements/stats
// @access  Private (Admin)
exports.getAgreementStats = async (req, res) => {
    try {
        const stats = await ProviderAgreement.aggregate([
            {
                $facet: {
                    statusCounts: [
                        {
                            $group: {
                                _id: '$status',
                                count: { $sum: 1 }
                            }
                        }
                    ],
                    roleCounts: [
                        {
                            $group: {
                                _id: '$providerRole',
                                count: { $sum: 1 }
                            }
                        }
                    ],
                    total: [
                        {
                            $count: 'count'
                        }
                    ]
                }
            }
        ]);

        const result = {
            total: stats[0].total[0]?.count || 0,
            pending: stats[0].statusCounts.find(s => s._id === 'pending')?.count || 0,
            approved: stats[0].statusCounts.find(s => s._id === 'approved')?.count || 0,
            rejected: stats[0].statusCounts.find(s => s._id === 'rejected')?.count || 0,
            byRole: {
                hospital: stats[0].roleCounts.find(r => r._id === 'hospital')?.count || 0,
                clinic: stats[0].roleCounts.find(r => r._id === 'clinic')?.count || 0,
                medical: stats[0].roleCounts.find(r => r._id === 'medical')?.count || 0
            }
        };

        res.status(200).json({
            success: true,
            data: result
        });

    } catch (error) {
        console.error('Get agreement stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch agreement statistics',
            error: error.message
        });
    }
};
