const SupportQuery = require('../models/SupportQuery');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Create a new support query
// @route   POST /api/support/queries
// @access  Private (User)
exports.createQuery = async (req, res) => {
  try {
    const { subject, message, queryType } = req.body;

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Subject and message are required'
      });
    }

    const query = await SupportQuery.create({
      user: req.user.id,
      subject,
      message,
      queryType: queryType || 'normal'
    });

    await query.populate('user', 'name email role');

    // Create notification for admins (you can implement admin notification logic here)
    console.log(`📩 New support query from ${req.user.name}: ${subject}`);

    res.status(201).json({
      success: true,
      message: 'Query submitted successfully',
      data: query
    });
  } catch (error) {
    console.error('Error creating query:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting query',
      error: error.message
    });
  }
};

// @desc    Get user's queries (history)
// @route   GET /api/support/queries
// @access  Private (User)
exports.getMyQueries = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const queries = await SupportQuery.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('respondedBy', 'name email');

    const total = await SupportQuery.countDocuments({ user: req.user.id });

    res.json({
      success: true,
      data: queries,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit
      }
    });
  } catch (error) {
    console.error('Error fetching queries:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching queries',
      error: error.message
    });
  }
};

// @desc    Get single query details
// @route   GET /api/support/queries/:id
// @access  Private (User - own queries only)
exports.getQueryById = async (req, res) => {
  try {
    const query = await SupportQuery.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('respondedBy', 'name email');

    if (!query) {
      return res.status(404).json({
        success: false,
        message: 'Query not found'
      });
    }

    // Check if user owns this query
    if (query.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this query'
      });
    }

    res.json({
      success: true,
      data: query
    });
  } catch (error) {
    console.error('Error fetching query:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching query',
      error: error.message
    });
  }
};

// @desc    Get all queries (Admin only)
// @route   GET /api/support/queries/admin/all
// @access  Private (Admin)
exports.getAllQueries = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;
    const priority = req.query.priority;
    const queryType = req.query.queryType;

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (queryType) filter.queryType = queryType;

    const queries = await SupportQuery.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email role')
      .populate('respondedBy', 'name email');

    const total = await SupportQuery.countDocuments(filter);

    res.json({
      success: true,
      data: queries,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit
      }
    });
  } catch (error) {
    console.error('Error fetching all queries:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching queries',
      error: error.message
    });
  }
};

// @desc    Update query (Admin response)
// @route   PUT /api/support/queries/:id
// @access  Private (Admin)
exports.updateQuery = async (req, res) => {
  try {
    const { status, adminResponse, priority } = req.body;

    const query = await SupportQuery.findById(req.params.id);

    if (!query) {
      return res.status(404).json({
        success: false,
        message: 'Query not found'
      });
    }

    // Get admin ID (support both req.user and req.admin)
    const adminId = req.admin?._id || req.user?._id || req.admin?.id || req.user?.id;

    // Update priority if provided
    if (priority) query.priority = priority;
    
    // Handle admin response
    if (adminResponse) {
      query.adminResponse = adminResponse;
      query.respondedBy = adminId;
      query.respondedAt = new Date();
      
      // Auto-update status based on action
      // If admin provides response and no explicit status, set to 'resolved'
      if (status) {
        query.status = status;
      } else if (query.status === 'pending') {
        // First response - mark as resolved by default
        query.status = 'resolved';
      }
    } else if (status) {
      // Only status update without response
      query.status = status;
    }

    await query.save();
    await query.populate('user', 'name email role');
    
    // Only populate respondedBy if it exists
    if (query.respondedBy) {
      await query.populate('respondedBy', 'name email');
    }

    // Note: Notifications are for AppUsers, not Hospital/Clinic users
    // For Hospital/Clinic users, they can check status in their dashboard
    // Log for tracking purposes
    if (adminResponse) {
      console.log(`📩 Admin responded to support query from ${query.user?.name}: "${query.subject}" - Status: ${query.status}`);
    } else if (status) {
      console.log(`📋 Support query status updated for ${query.user?.name}: "${query.subject}" - New Status: ${status}`);
    }

    res.json({
      success: true,
      message: 'Query updated successfully',
      data: query
    });
  } catch (error) {
    console.error('Error updating query:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating query',
      error: error.message
    });
  }
};

// @desc    Delete query
// @route   DELETE /api/support/queries/:id
// @access  Private (User - own queries, Admin - all)
exports.deleteQuery = async (req, res) => {
  try {
    const query = await SupportQuery.findById(req.params.id);

    if (!query) {
      return res.status(404).json({
        success: false,
        message: 'Query not found'
      });
    }

    // Check authorization
    if (query.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this query'
      });
    }

    await query.deleteOne();

    res.json({
      success: true,
      message: 'Query deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting query:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting query',
      error: error.message
    });
  }
};
