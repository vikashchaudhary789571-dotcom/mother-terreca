import { useState, useEffect } from 'react';
import { privacyPolicyAPI } from '../../services/privacyPolicyAPI';
import { toast } from 'react-hot-toast';
import './PrivacyPolicy.css';
import { 
  FiEdit, FiEye, FiToggleLeft, FiToggleRight, FiSave, FiX, 
  FiClock, FiCheckCircle, FiFileText, FiUsers, FiActivity,
  FiPlus, FiTrash2, FiShield
} from 'react-icons/fi';
import { format } from 'date-fns';

const PrivacyPolicy = () => {
  const [allPolicies, setAllPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [history, setHistory] = useState([]);
  
  // Form state
  const [editEntityType, setEditEntityType] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    effectiveDate: '',
    sections: [{ heading: '', body: '' }]
  });

  const entityTypeConfig = {
    appUser: { 
      label: 'App Users', 
      icon: FiUsers, 
      color: '#8b5cf6',
      description: 'Privacy policy for mobile app users'
    },
    hospital: { 
      label: 'Hospitals', 
      icon: FiActivity, 
      color: '#10b981',
      description: 'Privacy policy for hospital providers'
    },
    clinic: { 
      label: 'Clinics', 
      icon: FiActivity, 
      color: '#3b82f6',
      description: 'Privacy policy for clinic providers'
    },
    medical: { 
      label: 'Medical Stores', 
      icon: FiActivity, 
      color: '#f59e0b',
      description: 'Privacy policy for medical store providers'
    }
  };

  useEffect(() => {
    fetchAllPolicies();
  }, []);

  const fetchAllPolicies = async () => {
    try {
      setLoading(true);
      const response = await privacyPolicyAPI.getAllPolicies();
      if (response.data.success) {
        setAllPolicies(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching policies:', error);
      toast.error('Failed to load privacy policies');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (policy) => {
    console.log('Editing policy:', policy);
    console.log('Policy sections:', policy.sections);
    
    setSelectedPolicy(policy);
    setEditEntityType(policy.entityType);
    
    // Load existing sections or create empty one
    let loadedSections = [{ heading: '', body: '' }];
    if (policy.sections && Array.isArray(policy.sections) && policy.sections.length > 0) {
      loadedSections = policy.sections.map(s => ({ 
        heading: s.heading || s.title || '', 
        body: s.body || s.description || s.content || '' 
      }));
    }
    
    console.log('Loaded sections:', loadedSections);
    
    setFormData({
      title: policy.title || '',
      description: policy.description || '',
      effectiveDate: policy.effectiveDate && policy.effectiveDate !== 'Invalid Date' 
        ? format(new Date(policy.effectiveDate), 'yyyy-MM-dd') 
        : '',
      sections: loadedSections
    });
    setShowEditModal(true);
  };

  const handleView = (policy) => {
    setSelectedPolicy(policy);
    setShowViewModal(true);
  };

  const handleViewHistory = async (entityType) => {
    try {
      const response = await privacyPolicyAPI.getPolicyHistory(entityType);
      if (response.data.success) {
        setHistory(response.data.data.history || []);
        setShowHistoryModal(true);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
      toast.error('Failed to load version history');
    }
  };

  const handleToggleStatus = async (entityType) => {
    try {
      const response = await privacyPolicyAPI.togglePolicyStatus(entityType);
      if (response.data.success) {
        toast.success(response.data.message);
        fetchAllPolicies();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error(error.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleSave = async () => {
    try {
      // Check if there's at least one section with content
      const validSections = formData.sections.filter(s => s.heading && s.heading.trim() && s.body && s.body.trim());
      const hasSections = validSections.length > 0;
      
      if (!hasSections) {
        toast.error('Please add at least one section with title and description');
        return;
      }

      // Filter out empty sections and add order
      const cleanedSections = validSections.map((s, index) => ({
        heading: s.heading.trim(),
        body: s.body.trim(),
        order: index + 1
      }));

      const submitData = {
        ...formData,
        sections: cleanedSections
      };

      const response = await privacyPolicyAPI.updatePolicy(editEntityType, submitData);
      if (response.data.success) {
        toast.success('Privacy policy updated successfully');
        setShowEditModal(false);
        fetchAllPolicies();
      }
    } catch (error) {
      console.error('Error updating policy:', error);
      toast.error(error.response?.data?.message || 'Failed to update privacy policy');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSectionChange = (index, field, value) => {
    setFormData(prev => {
      const newSections = [...prev.sections];
      newSections[index] = { ...newSections[index], [field]: value };
      return { ...prev, sections: newSections };
    });
  };

  const addSection = () => {
    setFormData(prev => ({
      ...prev,
      sections: [...prev.sections, { heading: '', body: '' }]
    }));
    toast.success('New section added!');
  };

  const removeSection = (index) => {
    setFormData(prev => {
      const newSections = prev.sections.filter((_, i) => i !== index);
      // If all sections removed, keep at least one empty section
      if (newSections.length === 0) {
        return { ...prev, sections: [{ heading: '', body: '' }] };
      }
      return { ...prev, sections: newSections };
    });
    toast.success('Section removed!');
  };

  return (
    <div className="container-fluid py-4 privacy-page">
      <style>{`
        .privacy-view-modal-title,
        .privacy-view-modal-title *,
        .privacy-view-modal-title span,
        .privacy-view-modal-title svg {
          color: #ffffff !important;
          fill: #ffffff !important;
        }
        .privacy-modal-close-btn {
          background: rgba(255, 255, 255, 0.2) !important;
          border: 2px solid #ffffff !important;
          color: #ffffff !important;
          opacity: 1 !important;
          width: 32px !important;
          height: 32px !important;
          border-radius: 6px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-size: 24px !important;
          font-weight: bold !important;
          cursor: pointer !important;
        }
        .privacy-modal-close-btn:hover {
          background: rgba(255, 255, 255, 0.3) !important;
        }
        .privacy-view-modal-wrapper {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          margin: 0 !important;
          padding: 20px !important;
        }
        .privacy-view-modal-dialog {
          min-width: 1200px !important;
          max-width: 1800px !important;
          width: 95% !important;
          margin: 0 !important;
          position: relative !important;
        }
        .privacy-view-modal-dialog .modal-content {
          width: 100% !important;
        }
      `}</style>
      
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1 d-flex align-items-center gap-2">
            <FiShield className="text-primary" />
            Privacy Policy
          </h4>
          <p className="text-muted mb-0">Manage privacy policies for app users and health providers</p>
        </div>
      </div>

      {/* Policy Cards */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : (
        <div className="row">
          {Object.keys(entityTypeConfig).map(entityType => {
            const policy = allPolicies.find(p => p.entityType === entityType);
            const config = entityTypeConfig[entityType];
            const Icon = config.icon;
            
            return (
              <div key={entityType} className="col-md-6 col-lg-3 mb-4">
                <div className="card border-0 shadow-sm h-100" style={{ borderTop: `4px solid ${config.color}` }}>
                  <div className="card-body">
                    <div className="d-flex align-items-center mb-3">
                      <div 
                        className="d-flex align-items-center justify-content-center rounded-circle me-3"
                        style={{ 
                          width: '50px', 
                          height: '50px', 
                          backgroundColor: `${config.color}15`,
                          color: config.color 
                        }}
                      >
                        <Icon size={24} />
                      </div>
                      <div className="flex-fill">
                        <h5 className="mb-0">{config.label}</h5>
                        <small className="text-muted">{config.description}</small>
                      </div>
                    </div>

                    {policy ? (
                      <>
                        <div className="mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-muted small">Status</span>
                            <span className={`badge ${policy.isActive ? 'bg-success' : 'bg-secondary'}`}>
                              {policy.isActive ? (
                                <>
                                  <FiCheckCircle className="me-1" size={12} />
                                  Active
                                </>
                              ) : (
                                'Inactive'
                              )}
                            </span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-muted small">Version</span>
                            <span className="badge bg-light text-dark">{policy.version}</span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center">
                            <span className="text-muted small">Last Updated</span>
                            <small>
                              {policy.updatedAt 
                                ? format(new Date(policy.updatedAt), 'dd MMM yyyy')
                                : 'N/A'
                              }
                            </small>
                          </div>
                        </div>

                        <div className="d-grid gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleView(policy)}
                          >
                            <FiEye className="me-1" />
                            View Content
                          </button>
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => handleEdit(policy)}
                          >
                            <FiEdit className="me-1" />
                            Edit
                          </button>
                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => handleViewHistory(entityType)}
                          >
                            <FiClock className="me-1" />
                            View History
                          </button>
                          <button
                            className={`btn btn-sm ${policy.isActive ? 'btn-outline-warning' : 'btn-outline-success'}`}
                            onClick={() => handleToggleStatus(entityType)}
                          >
                            {policy.isActive ? (
                              <>
                                <FiToggleRight className="me-1" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <FiToggleLeft className="me-1" />
                                Activate
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-4">
                        <FiFileText size={32} className="text-muted mb-2" />
                        <p className="text-muted mb-3">No policy created yet</p>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            setEditEntityType(entityType);
                            setSelectedPolicy(null);
                            setFormData({
                              title: '',
                              description: '',
                              effectiveDate: '',
                              sections: [{ heading: '', body: '' }]
                            });
                            setShowEditModal(true);
                          }}
                        >
                          Create Policy
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className="modal-header" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)', color: 'white' }}>
                <h5 className="modal-title d-flex align-items-center gap-2">
                  <FiShield />
                  {selectedPolicy ? 'Edit' : 'Create'} Privacy Policy - {entityTypeConfig[editEntityType]?.label}
                </h5>
                <button onClick={() => setShowEditModal(false)} style={{ background: 'rgba(255,255,255,0.2)', border: '2px solid #fff', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1', color: '#fff' }}>×</button>
              </div>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Main Title</label>
                  <input
                    type="text"
                    className="form-control"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter main title..."
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Short Description</label>
                  <input
                    type="text"
                    className="form-control"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Enter brief description..."
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Effective Date</label>
                  <input
                    type="date"
                    className="form-control"
                    name="effectiveDate"
                    value={formData.effectiveDate}
                    onChange={handleInputChange}
                  />
                </div>

                {/* Sections - Multiple Title & Description pairs */}
                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <label className="form-label fw-semibold mb-0">
                      🔒 Sections (Title & Description)
                    </label>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-success d-flex align-items-center gap-1"
                      onClick={addSection}
                    >
                      <FiPlus size={14} />
                      Add Section
                    </button>
                  </div>
                  
                  {formData.sections.map((section, index) => (
                    <div 
                      key={index} 
                      className="card mb-3 border"
                      style={{ 
                        background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
                        borderLeft: '4px solid #8b5cf6'
                      }}
                    >
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="badge bg-primary" style={{ backgroundColor: '#8b5cf6' }}>Section {index + 1}</span>
                          {formData.sections.length > 1 && (
                            <button 
                              type="button" 
                              className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
                              onClick={() => removeSection(index)}
                            >
                              <FiTrash2 size={12} />
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="mb-2">
                          <label className="form-label small fw-semibold text-muted">
                            Section Title <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={section.heading}
                            onChange={(e) => handleSectionChange(index, 'heading', e.target.value)}
                            placeholder="Enter section title..."
                          />
                        </div>
                        <div>
                          <label className="form-label small fw-semibold text-muted">
                            Section Description <span className="text-danger">*</span>
                          </label>
                          <textarea
                            className="form-control"
                            value={section.body}
                            onChange={(e) => handleSectionChange(index, 'body', e.target.value)}
                            rows="4"
                            placeholder="Enter section description/content..."
                            style={{ fontSize: '0.9rem' }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <small className="text-muted d-block mt-2">
                    💡 You can add multiple sections with different titles and descriptions
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  <FiX className="me-1" />
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleSave} style={{ backgroundColor: '#8b5cf6', borderColor: '#8b5cf6' }}>
                  <FiSave className="me-1" />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedPolicy && (
        <div className="modal show d-block privacy-view-modal-wrapper" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999 }} data-version="v2">
          <div className="privacy-view-modal-dialog" style={{ minWidth: '1200px', maxWidth: '1800px', width: '95%', margin: 0 }} data-width="large">
            <div className="modal-content" style={{ width: '100%', minWidth: '1200px', maxWidth: '1800px' }}>
              <div style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)', padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ffffff', fontSize: '1.25rem', fontWeight: '500' }}>
                  <FiShield style={{ color: '#ffffff' }} size={20} />
                  <span style={{ color: '#ffffff' }}>
                    {selectedPolicy.title || `Privacy Policy - ${entityTypeConfig[selectedPolicy.entityType]?.label}`}
                  </span>
                </div>
                <button 
                  type="button"
                  onClick={() => setShowViewModal(false)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: '2px solid #ffffff',
                    color: '#ffffff',
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    padding: 0
                  }}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <div className="row">
                    <div className="col-md-3">
                      <small className="text-muted">Entity Type</small>
                      <p className="fw-semibold">{entityTypeConfig[selectedPolicy.entityType]?.label}</p>
                    </div>
                    <div className="col-md-3">
                      <small className="text-muted">Version</small>
                      <p className="fw-semibold">{selectedPolicy.version}</p>
                    </div>
                    <div className="col-md-3">
                      <small className="text-muted">Status</small>
                      <p>
                        <span className={`badge ${selectedPolicy.isActive ? 'bg-success' : 'bg-secondary'}`}>
                          {selectedPolicy.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </p>
                    </div>
                    <div className="col-md-3">
                      <small className="text-muted">Effective Date</small>
                      <p className="fw-semibold">
                        {selectedPolicy.effectiveDate && !isNaN(new Date(selectedPolicy.effectiveDate).getTime())
                          ? format(new Date(selectedPolicy.effectiveDate), 'dd MMM yyyy')
                          : 'N/A'
                        }
                      </p>
                    </div>
                  </div>
                </div>
                {selectedPolicy.description && (
                  <div className="alert alert-info mb-3">
                    <FiShield className="me-2" />
                    {selectedPolicy.description}
                  </div>
                )}

                {/* Display Sections */}
                {selectedPolicy.sections && selectedPolicy.sections.length > 0 && (
                  <div className="mb-4">
                    <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                      <span className="badge" style={{ backgroundColor: '#8b5cf6' }}>🔒</span>
                      Privacy Policy Sections
                    </h6>
                    {selectedPolicy.sections.map((section, idx) => (
                      <div 
                        key={idx} 
                        className="card mb-3 border-0 shadow-sm"
                        style={{ borderLeft: '4px solid #8b5cf6' }}
                      >
                        <div className="card-body">
                          <h6 className="fw-bold mb-2" style={{ color: '#8b5cf6' }}>
                            {idx + 1}. {section.heading}
                          </h6>
                          <p className="mb-0 text-secondary" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.7' }}>
                            {section.body}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(!selectedPolicy.sections || selectedPolicy.sections.length === 0) && (
                  <div className="border rounded p-4 bg-white text-center">
                    <p className="text-muted mb-0">No sections available</p>
                  </div>
                )}
                <div className="mt-3 text-muted small">
                  <div>
                    Last Updated: {selectedPolicy.updatedAt && !isNaN(new Date(selectedPolicy.updatedAt).getTime())
                      ? format(new Date(selectedPolicy.updatedAt), 'dd MMM yyyy, hh:mm a')
                      : 'N/A'
                    }
                  </div>
                  {selectedPolicy.updatedByName && <div>Updated By: {selectedPolicy.updatedByName}</div>}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowViewModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)', color: 'white' }}>
                <h5 className="modal-title d-flex align-items-center gap-2">
                  <FiClock />
                  Version History
                </h5>
                <button onClick={() => setShowHistoryModal(false)} style={{ background: 'rgba(255,255,255,0.2)', border: '2px solid #fff', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1', color: '#fff' }}>×</button>
              </div>
              <div className="modal-body">
                {history.length === 0 ? (
                  <div className="text-center py-4 text-muted">
                    <FiClock size={48} className="mb-3 opacity-50" />
                    <p>No version history available</p>
                  </div>
                ) : (
                  <div className="list-group">
                    {history.map((version, index) => (
                      <div key={index} className="list-group-item">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <div>
                            <h6 className="mb-1">
                              Version {version.version}
                              {version.isActive && (
                                <span className="badge bg-success ms-2">Current</span>
                              )}
                            </h6>
                            <small className="text-muted">
                              {version.updatedAt && !isNaN(new Date(version.updatedAt).getTime())
                                ? format(new Date(version.updatedAt), 'dd MMM yyyy, hh:mm a')
                                : 'Unknown date'
                              }
                              {version.updatedBy && ` by ${version.updatedBy}`}
                            </small>
                          </div>
                        </div>
                        {version.contentPreview && (
                          <p className="mb-0 small text-muted">{version.contentPreview}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowHistoryModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrivacyPolicy;
