import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import './SocialMedia.css';
import { 
  FiFacebook, 
  FiInstagram, 
  FiYoutube, 
  FiTwitter, 
  FiLinkedin,
  FiMessageCircle,
  FiPlus,
  FiEdit,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiLink
} from 'react-icons/fi';
import { FaWhatsapp, FaTelegram } from 'react-icons/fa';

const SocialMedia = () => {
  const [socialMediaLinks, setSocialMediaLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentLink, setCurrentLink] = useState({
    platform: 'facebook',
    name: '',
    url: '',
    displayOrder: 0,
    isActive: true
  });

  const platformIcons = {
    facebook: { icon: FiFacebook, color: '#1877F2', label: 'Facebook' },
    instagram: { icon: FiInstagram, color: '#E4405F', label: 'Instagram' },
    youtube: { icon: FiYoutube, color: '#FF0000', label: 'YouTube' },
    twitter: { icon: FiTwitter, color: '#1DA1F2', label: 'Twitter' },
    linkedin: { icon: FiLinkedin, color: '#0A66C2', label: 'LinkedIn' },
    whatsapp: { icon: FaWhatsapp, color: '#25D366', label: 'WhatsApp' },
    telegram: { icon: FaTelegram, color: '#0088cc', label: 'Telegram' },
    other: { icon: FiLink, color: '#6c757d', label: 'Other' }
  };

  useEffect(() => {
    fetchSocialMediaLinks();
  }, []);

  const fetchSocialMediaLinks = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/social-media`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      
      if (data.success) {
        setSocialMediaLinks(data.data);
      }
    } catch (error) {
      console.error('Error fetching social media links:', error);
      toast.error('Failed to fetch social media links');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('adminToken');
      const url = isEditing 
        ? `${import.meta.env.VITE_API_URL}/admin/social-media/${currentLink._id}`
        : `${import.meta.env.VITE_API_URL}/admin/social-media`;
      
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(currentLink)
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success(isEditing ? 'Social media link updated!' : 'Social media link added!');
        setShowModal(false);
        fetchSocialMediaLinks();
        resetForm();
      } else {
        toast.error(data.message || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving social media link:', error);
      toast.error('Failed to save social media link');
    }
  };

  const handleEdit = (link) => {
    setCurrentLink(link);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this social media link?')) {
      return;
    }
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/social-media/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Social media link deleted!');
        fetchSocialMediaLinks();
      } else {
        toast.error(data.message || 'Delete failed');
      }
    } catch (error) {
      console.error('Error deleting social media link:', error);
      toast.error('Failed to delete social media link');
    }
  };

  const toggleStatus = async (link) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/social-media/${link._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...link, isActive: !link.isActive })
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success(`Social media link ${!link.isActive ? 'activated' : 'deactivated'}!`);
        fetchSocialMediaLinks();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error('Failed to update status');
    }
  };

  const resetForm = () => {
    setCurrentLink({
      platform: 'facebook',
      name: '',
      url: '',
      displayOrder: 0,
      isActive: true
    });
    setIsEditing(false);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const getPlatformIcon = (platform) => {
    const platformData = platformIcons[platform] || platformIcons.other;
    const IconComponent = platformData.icon;
    return <IconComponent size={24} style={{ color: platformData.color }} />;
  };

  return (
    <div className="container-fluid p-4 social-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-1">Social Media Links</h2>
          <p className="text-muted mb-0">Manage social media links for app users and providers</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <FiPlus size={18} className="me-2" />
          Add Social Media Link
        </button>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : (
        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-0">
            <div className="table-responsive social-table-wrap">
              <table className="table table-hover align-middle mb-0">
                <thead style={{ backgroundColor: '#f8f9fa' }}>
                  <tr>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border text-center" style={{ width: '60px' }}>S.No</th>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Platform</th>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Name</th>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">URL</th>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Order</th>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Status</th>
                    <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {socialMediaLinks.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-5 text-muted">
                        <FiLink size={48} className="mb-3 opacity-50" />
                        <p className="mb-0">No social media links found</p>
                        <p className="small mb-0">Click "Add Social Media Link" to get started</p>
                      </td>
                    </tr>
                  ) : (
                    socialMediaLinks.map((link, index) => (
                      <tr key={link._id}>
                        <td className="px-4 py-3 text-center border">
                          <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                        </td>
                        <td className="px-4 py-3 border">
                          <div className="d-flex align-items-center gap-2">
                            {getPlatformIcon(link.platform)}
                            <span className="fw-semibold text-capitalize">{link.platform}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">{link.name}</td>
                        <td className="px-4 py-3">
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                            {link.url.substring(0, 50)}{link.url.length > 50 ? '...' : ''}
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <span className="badge bg-secondary">{link.displayOrder}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`badge ${link.isActive ? 'bg-success' : 'bg-secondary'}`}>
                            {link.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="d-flex gap-2 justify-content-end">
                            <button
                              className={`btn btn-sm ${link.isActive ? 'btn-outline-warning' : 'btn-outline-success'}`}
                              onClick={() => toggleStatus(link)}
                              title={link.isActive ? 'Deactivate' : 'Activate'}
                            >
                              {link.isActive ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                            </button>
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleEdit(link)}
                              title="Edit"
                            >
                              <FiEdit size={16} />
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(link._id)}
                              title="Delete"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow rounded-4">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title">{isEditing ? 'Edit Social Media Link' : 'Add Social Media Link'}</h5>
                <button type="button" onClick={() => setShowModal(false)} style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Platform *</label>
                    <select
                      className="form-select"
                      value={currentLink.platform}
                      onChange={(e) => setCurrentLink({ ...currentLink, platform: e.target.value })}
                      required
                    >
                      {Object.entries(platformIcons).map(([key, value]) => (
                        <option key={key} value={key}>{value.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Display Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={currentLink.name}
                      onChange={(e) => setCurrentLink({ ...currentLink, name: e.target.value })}
                      placeholder="e.g., Follow us on Facebook"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">URL *</label>
                    <input
                      type="url"
                      className="form-control"
                      value={currentLink.url}
                      onChange={(e) => setCurrentLink({ ...currentLink, url: e.target.value })}
                      placeholder="https://facebook.com/yourpage"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Display Order</label>
                    <input
                      type="number"
                      className="form-control"
                      value={currentLink.displayOrder}
                      onChange={(e) => setCurrentLink({ ...currentLink, displayOrder: parseInt(e.target.value) })}
                      min="0"
                    />
                    <small className="text-muted">Lower numbers appear first</small>
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="isActive"
                      checked={currentLink.isActive}
                      onChange={(e) => setCurrentLink({ ...currentLink, isActive: e.target.checked })}
                    />
                    <label className="form-check-label" htmlFor="isActive">
                      Active (visible to users)
                    </label>
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {isEditing ? 'Update' : 'Add'} Link
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SocialMedia;
