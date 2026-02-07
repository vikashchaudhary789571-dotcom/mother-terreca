const TermsAndConditions = require('../models/TermsAndConditions');

// ============================================================================
// TERMS & CONDITIONS APIS
// ============================================================================

// @desc    Get terms and conditions for App Users
// @route   GET /api/terms/app-user
// @access  Public
exports.getAppUserTerms = async (req, res) => {
    try {
        const terms = await TermsAndConditions.findOne({
            entityType: 'appUser',
            isActive: true
        }).select('-versionHistory -updatedBy');

        if (!terms) {
            return res.status(404).json({
                success: false,
                message: 'Terms and conditions not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Terms and conditions retrieved successfully',
            data: terms
        });
    } catch (error) {
        console.error('Error fetching app user terms:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching terms and conditions',
            error: error.message
        });
    }
};

// @desc    Get terms and conditions for Hospital/Clinic/Medical
// @route   GET /api/terms/hospital
// @access  Public
exports.getHospitalTerms = async (req, res) => {
    try {
        const { type = 'hospital' } = req.query;
        
        // Validate type
        const validTypes = ['hospital', 'clinic', 'medical'];
        const entityType = validTypes.includes(type) ? type : 'hospital';

        const terms = await TermsAndConditions.findOne({
            entityType: entityType,
            isActive: true
        }).select('-versionHistory -updatedBy');

        if (!terms) {
            return res.status(404).json({
                success: false,
                message: `Terms and conditions for ${entityType} not found`
            });
        }

        res.status(200).json({
            success: true,
            message: 'Terms and conditions retrieved successfully',
            data: terms
        });
    } catch (error) {
        console.error('Error fetching hospital terms:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching terms and conditions',
            error: error.message
        });
    }
};

// @desc    Update terms and conditions (Admin only)
// @route   PUT /api/terms/admin/update/:entityType
// @access  Private/Admin
exports.updateTerms = async (req, res) => {
    try {
        const { entityType } = req.params;
        const { title, content, sections, description, effectiveDate } = req.body;
        const adminId = req.admin?._id;
        const adminName = req.admin?.name || 'Admin';

        console.log('=== TERMS UPDATE DEBUG ===');
        console.log('Entity Type:', entityType);
        console.log('Request Body:', JSON.stringify(req.body, null, 2));
        console.log('Admin ID:', adminId);
        console.log('Admin Name:', adminName);
        console.log('Title:', title);
        console.log('Content:', content);
        console.log('Description:', description);
        console.log('Effective Date:', effectiveDate);
        console.log('Sections:', sections ? sections.length + ' sections' : 'No sections');
        if (sections) {
            sections.forEach((section, index) => {
                console.log(`Section ${index + 1}:`, {
                    heading: section.heading,
                    body: section.body ? section.body.substring(0, 50) + '...' : 'No body',
                    order: section.order
                });
            });
        }
        console.log('========================');

        // Validate entityType
        const validTypes = ['appUser', 'hospital', 'clinic', 'medical'];
        if (!validTypes.includes(entityType)) {
            console.log('Invalid entity type:', entityType);
            return res.status(400).json({
                success: false,
                message: 'Invalid entity type. Must be: appUser, hospital, clinic, or medical'
            });
        }

        // Find existing terms
        let terms = await TermsAndConditions.findOne({ entityType });
        console.log('Existing terms found:', !!terms);

        // Validate required fields - either content or sections must be provided
        const hasContent = content && content.trim().length > 0;
        const hasSections = sections && Array.isArray(sections) && sections.length > 0;
        
        console.log('Has content:', hasContent);
        console.log('Has sections:', hasSections);
        
        if (!terms && !hasContent && !hasSections) {
            console.log('Validation failed: No content or sections provided');
            return res.status(400).json({
                success: false,
                message: 'Either content or sections is required for new terms'
            });
        }

        // Validate sections if provided
        if (hasSections) {
            for (let i = 0; i < sections.length; i++) {
                const section = sections[i];
                console.log(`Validating section ${i + 1}:`, {
                    heading: section.heading ? 'Has heading' : 'No heading',
                    body: section.body ? 'Has body' : 'No body'
                });
                
                if (!section.heading || !section.heading.trim()) {
                    console.log(`Validation failed: Section ${i + 1} missing heading`);
                    return res.status(400).json({
                        success: false,
                        message: `Section ${i + 1} is missing a heading`
                    });
                }
                
                if (!section.body || !section.body.trim()) {
                    console.log(`Validation failed: Section ${i + 1} missing body`);
                    return res.status(400).json({
                        success: false,
                        message: `Section ${i + 1} is missing body content`
                    });
                }
            }
        }

        if (content && content.length > 50000) {
            console.log('Content too long:', content.length);
            return res.status(400).json({
                success: false,
                message: 'Content cannot exceed 50,000 characters'
            });
        }

        if (!terms) {
            // Create new terms if not exist
            const defaultTitles = {
                appUser: 'Terms and Conditions for Users',
                hospital: 'Terms and Conditions for Hospitals',
                clinic: 'Terms and Conditions for Clinics',
                medical: 'Terms and Conditions for Medical Centers'
            };
            
            console.log('Creating new terms document');
            terms = new TermsAndConditions({
                entityType,
                title: title || defaultTitles[entityType] || `Terms and Conditions for ${entityType}`,
                content: content || '', // Make content optional if sections are provided
                sections: sections || [],
                description,
                effectiveDate: effectiveDate || new Date(),
                updatedBy: adminId,
                updatedByName: adminName,
                version: 1
            });
        } else {
            // Save current version to history before updating (check if content or sections changed)
            let contentChanged = false;
            let sectionsChanged = false;
            
            if (content !== undefined) {
                contentChanged = terms.content !== content;
            }
            if (sections !== undefined) {
                sectionsChanged = JSON.stringify(terms.sections) !== JSON.stringify(sections);
            }
            
            console.log('Content changed:', contentChanged);
            console.log('Sections changed:', sectionsChanged);
            
            if (contentChanged || sectionsChanged) {
                console.log('Adding to version history');
                terms.versionHistory.push({
                    version: terms.version,
                    content: terms.content,
                    sections: terms.sections,
                    updatedBy: terms.updatedBy,
                    updatedByName: terms.updatedByName,
                    updatedAt: terms.lastModified
                });

                // Increment version
                terms.version += 1;
            }

            // Update fields - preserve existing values if not provided in update
            console.log('Updating existing terms');
            terms.title = title !== undefined ? title : terms.title;
            terms.content = content !== undefined ? content : (terms.content || '');
            terms.sections = sections !== undefined ? sections : terms.sections;
            terms.description = description !== undefined ? description : terms.description;
            terms.effectiveDate = effectiveDate !== undefined ? effectiveDate : terms.effectiveDate;
            terms.updatedBy = adminId;
            terms.updatedByName = adminName;
            terms.lastModified = new Date();
        }

        console.log('About to save terms document');
        console.log('Final terms object:', {
            entityType: terms.entityType,
            title: terms.title,
            content: terms.content ? 'Has content' : 'No content',
            sections: terms.sections ? terms.sections.length + ' sections' : 'No sections',
            description: terms.description,
            effectiveDate: terms.effectiveDate
        });

        await terms.save();
        console.log('Terms saved successfully');

        res.status(200).json({
            success: true,
            message: 'Terms and conditions updated successfully',
            data: terms
        });
    } catch (error) {
        console.error('=== TERMS UPDATE ERROR ===');
        console.error('Error updating terms:', error);
        console.error('Error message:', error.message);
        console.error('Error name:', error.name);
        console.error('Error code:', error.code);
        console.error('Error stack:', error.stack);
        if (error.errors) {
            console.error('Validation errors:', error.errors);
            Object.keys(error.errors).forEach(key => {
                console.error(`Field ${key}:`, error.errors[key].message);
            });
        }
        console.error('========================');
        
        res.status(500).json({
            success: false,
            message: 'Error updating terms and conditions',
            error: error.message,
            name: error.name,
            code: error.code,
            details: error.errors ? Object.keys(error.errors).map(key => ({
                field: key,
                message: error.errors[key].message,
                kind: error.errors[key].kind
            })) : undefined
        });
    }
};

// @desc    Get terms version history (Admin only)
// @route   GET /api/terms/admin/history/:entityType
// @access  Private/Admin
exports.getTermsHistory = async (req, res) => {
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

        const terms = await TermsAndConditions.findOne({ entityType })
            .select('entityType title version versionHistory lastModified')
            .populate('updatedBy', 'name email');

        if (!terms) {
            return res.status(404).json({
                success: false,
                message: 'Terms and conditions not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Terms history retrieved successfully',
            data: {
                entityType: terms.entityType,
                title: terms.title,
                currentVersion: terms.version,
                lastModified: terms.lastModified,
                history: terms.versionHistory.map(v => ({
                    version: v.version,
                    updatedBy: v.updatedByName,
                    updatedAt: v.updatedAt,
                    contentPreview: v.content.substring(0, 100) + '...'
                }))
            }
        });
    } catch (error) {
        console.error('Error fetching terms history:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching terms history',
            error: error.message
        });
    }
};

// @desc    Get all terms (Admin only)
// @route   GET /api/terms/admin/all
// @access  Private/Admin
exports.getAllTerms = async (req, res) => {
    try {
        const terms = await TermsAndConditions.find()
            .select('entityType title content sections description effectiveDate version isActive updatedAt updatedByName')
            .sort({ entityType: 1 });

        res.status(200).json({
            success: true,
            message: 'All terms retrieved successfully',
            data: terms,
            total: terms.length
        });
    } catch (error) {
        console.error('Error fetching all terms:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching all terms',
            error: error.message
        });
    }
};

// @desc    Toggle terms active/inactive status (Admin only)
// @route   PUT /api/terms/admin/toggle/:entityType
// @access  Private/Admin
exports.toggleTermsStatus = async (req, res) => {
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

        const terms = await TermsAndConditions.findOne({ entityType });

        if (!terms) {
            return res.status(404).json({
                success: false,
                message: 'Terms and conditions not found'
            });
        }

        terms.isActive = !terms.isActive;
        await terms.save();

        res.status(200).json({
            success: true,
            message: `Terms and conditions ${terms.isActive ? 'activated' : 'deactivated'} successfully`,
            data: {
                entityType: terms.entityType,
                isActive: terms.isActive
            }
        });
    } catch (error) {
        console.error('Error toggling terms status:', error);
        res.status(500).json({
            success: false,
            message: 'Error toggling terms status',
            error: error.message
        });
    }
};

// @desc    Delete specific version from history (Admin only)
// @route   DELETE /api/terms/admin/history/:entityType/:version
// @access  Private/Admin
exports.deleteTermsVersion = async (req, res) => {
    try {
        const { entityType, version } = req.params;

        const terms = await TermsAndConditions.findOne({ entityType });

        if (!terms) {
            return res.status(404).json({
                success: false,
                message: 'Terms and conditions not found'
            });
        }

        // Cannot delete current version
        if (parseInt(version) === terms.version) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete current version'
            });
        }

        terms.versionHistory = terms.versionHistory.filter(
            v => v.version !== parseInt(version)
        );

        await terms.save();

        res.status(200).json({
            success: true,
            message: 'Version deleted successfully',
            data: terms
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
