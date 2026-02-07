const Disease = require('../models/Disease');

// @desc    Create new disease
// @route   POST /api/diseases
// @access  Private/Admin
exports.createDisease = async (req, res) => {
    try {
        const { name } = req.body;

        // Check if disease already exists
        const existingDisease = await Disease.findOne({ 
            name: { $regex: new RegExp(`^${name}$`, 'i') } 
        });

        if (existingDisease) {
            return res.status(400).json({
                success: false,
                message: 'Disease with this name already exists'
            });
        }

        const disease = await Disease.create({
            name,
            addedBy: req.user._id
        });

        res.status(201).json({
            success: true,
            message: 'Disease created successfully',
            data: disease
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error creating disease',
            error: error.message
        });
    }
};

// @desc    Get all diseases
// @route   GET /api/diseases
// @access  Public
exports.getAllDiseases = async (req, res) => {
    try {
        const { 
            search, 
            isActive = true,
            page = 1, 
            limit = 50,
            sortBy = 'name',
            sortOrder = 'asc'
        } = req.query;

        const query = {};

        // Filter by active status
        if (isActive !== undefined) {
            query.isActive = isActive === 'true' || isActive === true;
        }

        // Search by name
        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }

        // Sorting
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Pagination
        const skip = (page - 1) * limit;

        const diseases = await Disease.find(query)
            .sort(sortOptions)
            .limit(parseInt(limit))
            .skip(skip)
            .populate('addedBy', 'name email');

        const total = await Disease.countDocuments(query);

        res.status(200).json({
            success: true,
            count: diseases.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / limit),
            data: diseases
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching diseases',
            error: error.message
        });
    }
};

// @desc    Get active diseases only (for app users during signup)
// @route   GET /api/diseases/active
// @access  Public
exports.getActiveDiseases = async (req, res) => {
    try {
        const { search } = req.query;

        const query = { isActive: true };

        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }

        const diseases = await Disease.find(query)
            .select('name')
            .sort('name');

        res.status(200).json({
            success: true,
            count: diseases.length,
            data: diseases
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching active diseases',
            error: error.message
        });
    }
};

// @desc    Get disease by ID
// @route   GET /api/diseases/:id
// @access  Public
exports.getDiseaseById = async (req, res) => {
    try {
        const disease = await Disease.findById(req.params.id)
            .populate('addedBy', 'name email');

        if (!disease) {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }

        res.status(200).json({
            success: true,
            data: disease
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error fetching disease',
            error: error.message
        });
    }
};

// @desc    Update disease
// @route   PUT /api/diseases/:id
// @access  Private/Admin
exports.updateDisease = async (req, res) => {
    try {
        const { name, isActive } = req.body;

        let disease = await Disease.findById(req.params.id);

        if (!disease) {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }

        // Check if new name already exists (excluding current disease)
        if (name && name !== disease.name) {
            const existingDisease = await Disease.findOne({
                name: { $regex: new RegExp(`^${name}$`, 'i') },
                _id: { $ne: req.params.id }
            });

            if (existingDisease) {
                return res.status(400).json({
                    success: false,
                    message: 'Disease with this name already exists'
                });
            }
        }

        const updateFields = {};
        if (name !== undefined) updateFields.name = name;
        if (isActive !== undefined) updateFields.isActive = isActive;

        disease = await Disease.findByIdAndUpdate(
            req.params.id,
            updateFields,
            { new: true, runValidators: true }
        ).populate('addedBy', 'name email');

        res.status(200).json({
            success: true,
            message: 'Disease updated successfully',
            data: disease
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error updating disease',
            error: error.message
        });
    }
};

// @desc    Delete disease
// @route   DELETE /api/diseases/:id
// @access  Private/Admin
exports.deleteDisease = async (req, res) => {
    try {
        const disease = await Disease.findById(req.params.id);

        if (!disease) {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }

        await Disease.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Disease deleted successfully',
            data: {}
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error deleting disease',
            error: error.message
        });
    }
};

// @desc    Toggle disease active status
// @route   PATCH /api/diseases/:id/toggle-status
// @access  Private/Admin
exports.toggleDiseaseStatus = async (req, res) => {
    try {
        const disease = await Disease.findById(req.params.id);

        if (!disease) {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }

        disease.isActive = !disease.isActive;
        await disease.save();

        res.status(200).json({
            success: true,
            message: `Disease ${disease.isActive ? 'activated' : 'deactivated'} successfully`,
            data: disease
        });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Disease not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error toggling disease status',
            error: error.message
        });
    }
};

// @desc    Get disease categories
// @route   GET /api/diseases/categories/list
// @access  Public
exports.getDiseaseCategories = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            message: 'Categories not applicable - only disease names are stored',
            data: []
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching categories',
            error: error.message
        });
    }
};

// @desc    Get disease statistics
// @route   GET /api/diseases/stats/overview
// @access  Private/Admin
exports.getDiseaseStats = async (req, res) => {
    try {
        const totalDiseases = await Disease.countDocuments();
        const activeDiseases = await Disease.countDocuments({ isActive: true });
        const inactiveDiseases = await Disease.countDocuments({ isActive: false });

        res.status(200).json({
            success: true,
            data: {
                total: totalDiseases,
                active: activeDiseases,
                inactive: inactiveDiseases
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching disease statistics',
            error: error.message
        });
    }
};

// @desc    Bulk create diseases
// @route   POST /api/diseases/bulk
// @access  Private/Admin
exports.bulkCreateDiseases = async (req, res) => {
    try {
        const { diseases } = req.body;

        if (!Array.isArray(diseases) || diseases.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of diseases'
            });
        }

        const diseasesWithAdmin = diseases.map(disease => ({
            ...disease,
            addedBy: req.user._id
        }));

        const createdDiseases = await Disease.insertMany(diseasesWithAdmin, {
            ordered: false // Continue even if some fail
        });

        res.status(201).json({
            success: true,
            message: `${createdDiseases.length} diseases created successfully`,
            data: createdDiseases
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Some diseases already exist',
                error: error.message
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error creating diseases',
            error: error.message
        });
    }
};
