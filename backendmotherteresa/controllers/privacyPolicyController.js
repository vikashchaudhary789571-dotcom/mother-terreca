const PrivacyPolicy = require('../models/PrivacyPolicy');

// ============================================================================
// PRIVACY POLICY APIS
// ============================================================================

// @desc    Get privacy policy for App Users
// @route   GET /api/privacy-policy/app-user
// @access  Public
exports.getAppUserPrivacyPolicy = async (req, res) => {
    try {
        const policy = await PrivacyPolicy.findOne({
            entityType: 'appUser',
            isActive: true
        }).select('-versionHistory -updatedBy');

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Privacy policy not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Privacy policy retrieved successfully',
            data: policy
        });
    } catch (error) {
        console.error('Error fetching app user privacy policy:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching privacy policy',
            error: error.message
        });
    }
};

// @desc    Get privacy policy for Hospital/Clinic/Medical
// @route   GET /api/privacy-policy/hospital
// @access  Public
exports.getHospitalPrivacyPolicy = async (req, res) => {
    try {
        const { type = 'hospital' } = req.query;
        
        // Validate type
        const validTypes = ['hospital', 'clinic', 'medical'];
        const entityType = validTypes.includes(type) ? type : 'hospital';

        const policy = await PrivacyPolicy.findOne({
            entityType: entityType,
            isActive: true
        }).select('-versionHistory -updatedBy');

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: `Privacy policy for ${entityType} not found`
            });
        }

        res.status(200).json({
            success: true,
            message: 'Privacy policy retrieved successfully',
            data: policy
        });
    } catch (error) {
        console.error('Error fetching hospital privacy policy:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching privacy policy',
            error: error.message
        });
    }
};

// @desc    Get all privacy policies (Admin)
// @route   GET /api/privacy-policy/admin/all
// @access  Private/Admin
exports.getAllPrivacyPolicies = async (req, res) => {
    try {
        const policies = await PrivacyPolicy.find()
            .select('entityType title content sections description effectiveDate version isActive updatedAt updatedByName')
            .sort({ entityType: 1 });

        res.status(200).json({
            success: true,
            message: 'All privacy policies retrieved successfully',
            data: policies,
            total: policies.length
        });
    } catch (error) {
        console.error('Error fetching all privacy policies:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching all privacy policies',
            error: error.message
        });
    }
};

// @desc    Get privacy policy by entity type (Public)
// @route   GET /api/privacy-policy/:entityType
// @access  Public
exports.getPrivacyPolicyByEntityType = async (req, res) => {
    try {
        const { entityType } = req.params;

        // Validate entityType
        const validTypes = ['appUser', 'hospital', 'clinic', 'medical'];
        if (!validTypes.includes(entityType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid entity type. Must be: appUser, hospital, clinic, or medical'
            });
        }

        const policy = await PrivacyPolicy.findOne({ 
            entityType,
            isActive: true 
        }).select('-versionHistory -updatedBy');

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Privacy policy not found'
            });
        }

        res.status(200).json({
            success: true,
            data: policy
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching privacy policy',
            error: error.message
        });
    }
};

// @desc    Get privacy policy history (Admin)
// @route   GET /api/privacy-policy/admin/history/:entityType
// @access  Private/Admin
exports.getPrivacyPolicyHistory = async (req, res) => {
    try {
        const { entityType } = req.params;

        // Validate entityType
        const validTypes = ['appUser', 'hospital', 'clinic', 'medical'];
        if (!validTypes.includes(entityType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid entity type'
            });
        }

        const policy = await PrivacyPolicy.findOne({ entityType })
            .select('entityType title version versionHistory lastModified')
            .populate('updatedBy', 'name email');

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Privacy policy not found'
            });
        }

        const history = policy.versionHistory || [];

        res.status(200).json({
            success: true,
            message: 'Privacy policy history retrieved successfully',
            data: {
                entityType: policy.entityType,
                title: policy.title,
                currentVersion: policy.version,
                lastModified: policy.lastModified,
                history: history.map(v => ({
                    version: v.version,
                    updatedBy: v.updatedByName,
                    updatedAt: v.updatedAt,
                    contentPreview: v.content ? v.content.substring(0, 100) + '...' : 'Sections based content'
                }))
            }
        });
    } catch (error) {
        console.error('Error fetching privacy policy history:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching privacy policy history',
            error: error.message
        });
    }
};

// @desc    Create or update privacy policy (Admin)
// @route   POST /api/privacy-policy/admin/update/:entityType
// @access  Private/Admin
exports.updatePrivacyPolicy = async (req, res) => {
    try {
        const { entityType } = req.params;
        const { title, content, sections, description, effectiveDate } = req.body;
        const adminId = req.admin?._id;
        const adminName = req.admin?.name || 'Admin';

        // Validate entityType
        const validTypes = ['appUser', 'hospital', 'clinic', 'medical'];
        if (!validTypes.includes(entityType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid entity type. Must be: appUser, hospital, clinic, or medical'
            });
        }

        // Validate required fields - either content or sections must be provided
        if ((!content || content.trim().length === 0) && (!sections || sections.length === 0)) {
            return res.status(400).json({
                success: false,
                message: 'Either content or sections is required'
            });
        }

        if (content && content.length > 50000) {
            return res.status(400).json({
                success: false,
                message: 'Content cannot exceed 50,000 characters'
            });
        }

        // Find existing policy
        let policy = await PrivacyPolicy.findOne({ entityType });

        if (!policy) {
            // Create new policy if not exist
            policy = new PrivacyPolicy({
                entityType,
                title,
                content: content || '',
                sections: sections || [],
                description,
                effectiveDate: effectiveDate || new Date(),
                updatedBy: adminId,
                updatedByName: adminName,
                version: 1
            });
        } else {
            // Save current version to history before updating (check if content or sections changed)
            const contentChanged = content !== undefined && policy.content !== content;
            const sectionsChanged = sections && JSON.stringify(policy.sections) !== JSON.stringify(sections);
            
            if (contentChanged || sectionsChanged) {
                // Initialize versionHistory if it doesn't exist
                if (!policy.versionHistory) {
                    policy.versionHistory = [];
                }
                
                policy.versionHistory.push({
                    version: policy.version,
                    content: policy.content,
                    sections: policy.sections,
                    updatedBy: policy.updatedBy,
                    updatedByName: policy.updatedByName,
                    updatedAt: policy.lastModified || policy.updatedAt
                });

                // Increment version
                policy.version += 1;
            }

            // Update fields
            policy.title = title || policy.title;
            if (content !== undefined) policy.content = content;
            policy.sections = sections || policy.sections;
            policy.description = description || policy.description;
            policy.effectiveDate = effectiveDate || policy.effectiveDate;
            policy.updatedBy = adminId;
            policy.updatedByName = adminName;
            policy.lastModified = new Date();
        }

        await policy.save();

        res.status(200).json({
            success: true,
            message: 'Privacy policy updated successfully',
            data: policy
        });
    } catch (error) {
        console.error('Error updating privacy policy:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating privacy policy',
            error: error.message
        });
    }
};

// @desc    Toggle privacy policy status (Admin)
// @route   PUT /api/privacy-policy/admin/toggle/:entityType
// @access  Private/Admin
exports.togglePrivacyPolicyStatus = async (req, res) => {
    try {
        const { entityType } = req.params;

        // Validate entityType
        const validTypes = ['appUser', 'hospital', 'clinic', 'medical'];
        if (!validTypes.includes(entityType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid entity type'
            });
        }

        const policy = await PrivacyPolicy.findOne({ entityType });

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Privacy policy not found'
            });
        }

        policy.isActive = !policy.isActive;
        await policy.save();

        res.status(200).json({
            success: true,
            message: `Privacy policy ${policy.isActive ? 'activated' : 'deactivated'} successfully`,
            data: {
                entityType: policy.entityType,
                isActive: policy.isActive
            }
        });
    } catch (error) {
        console.error('Error toggling privacy policy status:', error);
        res.status(500).json({
            success: false,
            message: 'Error toggling privacy policy status',
            error: error.message
        });
    }
};

// @desc    Delete privacy policy version from history (Admin)
// @route   DELETE /api/privacy-policy/admin/history/:entityType/:version
// @access  Private/Admin
exports.deletePrivacyPolicyVersion = async (req, res) => {
    try {
        const { entityType, version } = req.params;

        const policy = await PrivacyPolicy.findOne({ entityType });

        if (!policy) {
            return res.status(404).json({
                success: false,
                message: 'Privacy policy not found'
            });
        }

        // Cannot delete current version
        if (parseInt(version) === policy.version) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete current version'
            });
        }

        // Remove from versionHistory
        if (policy.versionHistory) {
            policy.versionHistory = policy.versionHistory.filter(
                v => v.version !== parseInt(version)
            );
        }

        await policy.save();

        res.status(200).json({
            success: true,
            message: 'Version deleted successfully',
            data: policy
        });
    } catch (error) {
        console.error('Error deleting version:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting version',
            error: error.message
        });
    }
};
