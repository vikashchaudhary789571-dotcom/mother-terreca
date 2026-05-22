const AppUserSupport = require('../models/AppUserSupport');
const AppUser = require('../models/AppUser');

// ============================================================================
// APP USER SUPPORT APIS (App Users)
// ============================================================================

// @desc    Create a new support message
// @route   POST /api/app-support/create
// @access  Private/AppUser
exports.createSupportMessage = async (req, res) => {
    try {
        const { subject, message, category, priority } = req.body;
        const userId = req.user._id;

        // Validation
        if (!subject || !message) {
            return res.status(400).json({
                success: false,
                message: 'Subject and message are required'
            });
        }

        if (subject.length > 200) {
            return res.status(400).json({
                success: false,
                message: 'Subject cannot exceed 200 characters'
            });
        }

        if (message.length > 2000) {
            return res.status(400).json({
                success: false,
                message: 'Message cannot exceed 2000 characters'
            });
        }

        // Create support message
        const supportMessage = await AppUserSupport.create({
            user: userId,
            subject,
            message,
            category: category || 'other',
            priority: priority || 'medium',
            lastResponseBy: 'user',
            lastResponseAt: new Date()
        });

        await supportMessage.populate('user', 'name email phone');

        res.status(201).json({
            success: true,
            message: 'Support request submitted successfully. Our team will respond soon.',
            data: supportMessage
        });
    } catch (error) {
        console.error('Error creating support message:', error);
        res.status(500).json({
            success: false,
            message: 'Error submitting support request',
            error: error.message
        });
    }
};

// @desc    Get my support messages
// @route   GET /api/app-support/my-messages
// @access  Private/AppUser
exports.getMySupportMessages = async (req, res) => {
    try {
        const userId = req.user._id;
        const { status, category, page = 1, limit = 20 } = req.query;

        // Build filter
        const filter = { user: userId };
        if (status && ['pending', 'in-progress', 'resolved', 'cancelled'].includes(status)) {
            filter.status = status;
        }
        if (category && ['technical', 'billing', 'account', 'feedback', 'complaint', 'other'].includes(category)) {
            filter.category = category;
        }

        // Pagination
        const skip = (page - 1) * limit;

        const messages = await AppUserSupport.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .populate('responses.respondedBy', 'name email');

        const total = await AppUserSupport.countDocuments(filter);

        // Calculate stats
        const stats = {
            total,
            pending: await AppUserSupport.countDocuments({ user: userId, status: 'pending' }),
            inProgress: await AppUserSupport.countDocuments({ user: userId, status: 'in-progress' }),
            resolved: await AppUserSupport.countDocuments({ user: userId, status: 'resolved' }),
            cancelled: await AppUserSupport.countDocuments({ user: userId, status: 'cancelled' })
        };

        res.status(200).json({
            success: true,
            count: messages.length,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            stats,
            data: messages
        });
    } catch (error) {
        console.error('Error fetching support messages:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching support messages',
            error: error.message
        });
    }
};

// @desc    Get single support message with full conversation
// @route   GET /api/app-support/message/:id
// @access  Private/AppUser
exports.getSupportMessageById = async (req, res) => {
    try {
        const userId = req.user._id;
        const messageId = req.params.id;

        const message = await AppUserSupport.findById(messageId)
            .populate('user', 'name email phone')
            .populate('responses.respondedBy', 'name email')
            .populate('resolvedBy', 'name email')
            .populate('cancelledBy', 'name email');

        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Support message not found'
            });
        }

        // Check if user owns this message
        if (message.user._id.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this support message'
            });
        }

        res.status(200).json({
            success: true,
            data: message
        });
    } catch (error) {
        console.error('Error fetching support message:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching support message',
            error: error.message
        });
    }
};

// @desc    Update support message (user can only update if status is pending)
// @route   PUT /api/app-support/message/:id
// @access  Private/AppUser
exports.updateSupportMessage = async (req, res) => {
    try {
        const userId = req.user._id;
        const messageId = req.params.id;
        const { subject, message, category, priority } = req.body;

        const supportMessage = await AppUserSupport.findById(messageId);

        if (!supportMessage) {
            return res.status(404).json({
                success: false,
                message: 'Support message not found'
            });
        }

        // Check ownership
        if (supportMessage.user.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this message'
            });
        }

        // Only allow update if status is pending
        if (supportMessage.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Cannot update message once admin has responded'
            });
        }

        // Update fields
        if (subject) supportMessage.subject = subject;
        if (message) supportMessage.message = message;
        if (category) supportMessage.category = category;
        if (priority) supportMessage.priority = priority;

        await supportMessage.save();

        res.status(200).json({
            success: true,
            message: 'Support message updated successfully',
            data: supportMessage
        });
    } catch (error) {
        console.error('Error updating support message:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating support message',
            error: error.message
        });
    }
};

// @desc    Delete support message
// @route   DELETE /api/app-support/message/:id
// @access  Private/AppUser
exports.deleteSupportMessage = async (req, res) => {
    try {
        const userId = req.user._id;
        const messageId = req.params.id;

        const supportMessage = await AppUserSupport.findById(messageId);

        if (!supportMessage) {
            return res.status(404).json({
                success: false,
                message: 'Support message not found'
            });
        }

        // Check ownership
        if (supportMessage.user.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this message'
            });
        }

        // Only allow deletion if status is pending or cancelled
        if (supportMessage.status === 'in-progress') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete message while admin is working on it'
            });
        }

        await supportMessage.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Support message deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting support message:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting support message',
            error: error.message
        });
    }
};

// ============================================================================
// ADMIN SUPPORT APIS
// ============================================================================

// @desc    Get all app user support messages (Admin)
// @route   GET /api/app-support/admin/all
// @access  Private/Admin
exports.getAllAppUserSupport = async (req, res) => {
    try {
        const { status, category, priority, page = 1, limit = 20, search } = req.query;

        // Build filter
        const filter = {};
        if (status && ['pending', 'in-progress', 'resolved', 'cancelled'].includes(status)) {
            filter.status = status;
        }
        if (category && ['technical', 'billing', 'account', 'feedback', 'complaint', 'other'].includes(category)) {
            filter.category = category;
        }
        if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
            filter.priority = priority;
        }

        // Search by subject or message
        if (search) {
            filter.$or = [
                { subject: { $regex: search, $options: 'i' } },
                { message: { $regex: search, $options: 'i' } }
            ];
        }

        // Pagination
        const skip = (page - 1) * limit;

        const messages = await AppUserSupport.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .populate('user', 'name email phone')
            .populate('responses.respondedBy', 'name email')
            .populate('resolvedBy', 'name email')
            .populate('cancelledBy', 'name email');

        const total = await AppUserSupport.countDocuments(filter);

        // Calculate overall stats
        const stats = {
            total: await AppUserSupport.countDocuments(),
            pending: await AppUserSupport.countDocuments({ status: 'pending' }),
            inProgress: await AppUserSupport.countDocuments({ status: 'in-progress' }),
            resolved: await AppUserSupport.countDocuments({ status: 'resolved' }),
            cancelled: await AppUserSupport.countDocuments({ status: 'cancelled' }),
            urgent: await AppUserSupport.countDocuments({ priority: 'urgent', status: { $in: ['pending', 'in-progress'] } })
        };

        res.status(200).json({
            success: true,
            count: messages.length,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            stats,
            data: messages
        });
    } catch (error) {
        console.error('Error fetching all support messages:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching support messages',
            error: error.message
        });
    }
};

// @desc    Respond to support message (Admin)
// @route   POST /api/app-support/admin/respond/:id
// @access  Private/Admin
exports.respondToSupport = async (req, res) => {
    try {
        const messageId = req.params.id;
        const { response } = req.body;
        const adminId = req.admin?._id || req.admin?.id;
        const adminName = req.admin?.name || 'Admin';

        if (!response || response.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Response message is required'
            });
        }

        const supportMessage = await AppUserSupport.findById(messageId)
            .populate('user', 'name email phone');

        if (!supportMessage) {
            return res.status(404).json({
                success: false,
                message: 'Support message not found'
            });
        }

        // Add response to conversation
        supportMessage.responses.push({
            message: response,
            respondedBy: adminId,
            respondedByName: adminName,
            respondedAt: new Date(),
            isAdminResponse: true
        });

        // Update last response tracking
        supportMessage.lastResponseBy = 'admin';
        supportMessage.lastResponseAt = new Date();

        // Auto-update status to in-progress if pending
        if (supportMessage.status === 'pending') {
            supportMessage.status = 'in-progress';
        }

        await supportMessage.save();
        await supportMessage.populate('responses.respondedBy', 'name email');

        res.status(200).json({
            success: true,
            message: 'Response sent successfully',
            data: supportMessage
        });
    } catch (error) {
        console.error('Error responding to support:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending response',
            error: error.message
        });
    }
};

// @desc    Update support status (Admin)
// @route   PUT /api/app-support/admin/status/:id
// @access  Private/Admin
exports.updateSupportStatus = async (req, res) => {
    try {
        const messageId = req.params.id;
        const { status, priority, adminNotes } = req.body;
        const adminId = req.admin?._id || req.admin?.id;

        const supportMessage = await AppUserSupport.findById(messageId);

        if (!supportMessage) {
            return res.status(404).json({
                success: false,
                message: 'Support message not found'
            });
        }

        // Update status
        if (status && ['pending', 'in-progress', 'resolved', 'cancelled'].includes(status)) {
            supportMessage.status = status;

            if (status === 'resolved') {
                supportMessage.resolvedAt = new Date();
                supportMessage.resolvedBy = adminId;
            } else if (status === 'cancelled') {
                supportMessage.cancelledAt = new Date();
                supportMessage.cancelledBy = adminId;
            }
        }

        // Update priority
        if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
            supportMessage.priority = priority;
        }

        // Update admin notes
        if (adminNotes !== undefined) {
            supportMessage.adminNotes = adminNotes;
        }

        await supportMessage.save();
        await supportMessage.populate('user', 'name email phone');
        await supportMessage.populate('resolvedBy', 'name email');
        await supportMessage.populate('cancelledBy', 'name email');

        res.status(200).json({
            success: true,
            message: 'Support message updated successfully',
            data: supportMessage
        });
    } catch (error) {
        console.error('Error updating support status:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating support message',
            error: error.message
        });
    }
};

// @desc    Delete support message (Admin)
// @route   DELETE /api/app-support/admin/message/:id
// @access  Private/Admin
exports.deleteSupport = async (req, res) => {
    try {
        const messageId = req.params.id;

        const supportMessage = await AppUserSupport.findById(messageId);

        if (!supportMessage) {
            return res.status(404).json({
                success: false,
                message: 'Support message not found'
            });
        }

        await supportMessage.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Support message deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting support message:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting support message',
            error: error.message
        });
    }
};

// @desc    Get support statistics (Admin)
// @route   GET /api/app-support/admin/stats
// @access  Private/Admin
exports.getSupportStats = async (req, res) => {
    try {
        const totalMessages = await AppUserSupport.countDocuments();
        const pending = await AppUserSupport.countDocuments({ status: 'pending' });
        const inProgress = await AppUserSupport.countDocuments({ status: 'in-progress' });
        const resolved = await AppUserSupport.countDocuments({ status: 'resolved' });
        const cancelled = await AppUserSupport.countDocuments({ status: 'cancelled' });
        
        const urgent = await AppUserSupport.countDocuments({ 
            priority: 'urgent', 
            status: { $in: ['pending', 'in-progress'] } 
        });

        // Category breakdown
        const categoryStats = await AppUserSupport.aggregate([
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Recent messages
        const recentMessages = await AppUserSupport.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('user', 'name email')
            .select('subject status priority createdAt');

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    total: totalMessages,
                    pending,
                    inProgress,
                    resolved,
                    cancelled,
                    urgent
                },
                categoryBreakdown: categoryStats,
                recentMessages
            }
        });
    } catch (error) {
        console.error('Error fetching support stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};
