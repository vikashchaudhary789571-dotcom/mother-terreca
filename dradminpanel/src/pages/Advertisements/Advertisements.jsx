import { useEffect, useState } from 'react';
import { advertisementAPI, BASE_IMAGE_URL } from '../../config/api';
import './Advertisements.css';
import { 
  FiImage, FiEdit, FiTrash2, FiPlus, FiSearch, FiEye,
  FiCheckCircle, FiXCircle, FiMonitor, FiSmartphone
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const Advertisements = () => {
  const [activeTab, setActiveTab] = useState('app'); // 'app' or 'hospital'
  const [appAds, setAppAds] = useState([]);
  const [hospitalAds, setHospitalAds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAd, setSelectedAd] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    text: '',
    isActive: true,
    image: null
  });
  const [imagePreview, setImagePreview] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    totalApp: 0,
    activeApp: 0,
    totalHospital: 0,
    activeHospital: 0
  });

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      setLoading(true);
      const [appResponse, hospitalResponse] = await Promise.all([
        advertisementAPI.getAllAppAds(),
        advertisementAPI.getAllHospitalAds()
      ]);

      setAppAds(appResponse.data.data);
      setHospitalAds(hospitalResponse.data.data);

      setStats({
        totalApp: appResponse.data.count,
        activeApp: appResponse.data.data.filter(ad => ad.isActive).length,
        totalHospital: hospitalResponse.data.count,
        activeHospital: hospitalResponse.data.data.filter(ad => ad.isActive).length
      });
    } catch (error) {
      console.error('Error fetching ads:', error);
      toast.error('Failed to fetch advertisements');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('text', formData.text);
      data.append('isActive', formData.isActive);
      if (formData.image) {
        data.append('image', formData.image);
      }

      if (activeTab === 'app') {
        await advertisementAPI.createAppAd(data);
      } else {
        await advertisementAPI.createHospitalAd(data);
      }

      toast.success('Advertisement created successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchAds();
    } catch (error) {
      console.error('Error creating ad:', error);
      toast.error(error.response?.data?.message || 'Failed to create advertisement');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('text', formData.text);
      data.append('isActive', formData.isActive);
      if (formData.image) {
        data.append('image', formData.image);
      }

      if (activeTab === 'app') {
        await advertisementAPI.updateAppAd(selectedAd._id, data);
      } else {
        await advertisementAPI.updateHospitalAd(selectedAd._id, data);
      }

      toast.success('Advertisement updated successfully!');
      setShowEditModal(false);
      resetForm();
      fetchAds();
    } catch (error) {
      console.error('Error updating ad:', error);
      toast.error(error.response?.data?.message || 'Failed to update advertisement');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this advertisement?')) return;

    try {
      if (activeTab === 'app') {
        await advertisementAPI.deleteAppAd(id);
      } else {
        await advertisementAPI.deleteHospitalAd(id);
      }
      toast.success('Advertisement deleted successfully!');
      fetchAds();
    } catch (error) {
      console.error('Error deleting ad:', error);
      toast.error(error.response?.data?.message || 'Failed to delete advertisement');
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (ad) => {
    setSelectedAd(ad);
    setFormData({
      text: ad.text,
      isActive: ad.isActive,
      image: null
    });
    setImagePreview(null);
    setShowEditModal(true);
  };

  const openDetailModal = (ad) => {
    setSelectedAd(ad);
    setShowDetailModal(true);
  };

  const resetForm = () => {
    setFormData({
      text: '',
      isActive: true,
      image: null
    });
    setImagePreview(null);
    setSelectedAd(null);
  };

  const currentAds = activeTab === 'app' ? appAds : hospitalAds;
  const filteredAds = currentAds.filter(ad => 
    ad.text?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="container-fluid p-0 ads-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Advertisements Management</h2>
          <p className="text-muted mb-0">Manage app and hospital advertisements</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={openCreateModal}
        >
          <FiPlus /> Create Advertisement
        </button>
      </div>

      {/* Tabs */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <ul className="nav nav-tabs border-0">
            <li className="nav-item">
              <button
                className={`nav-link ${activeTab === 'app' ? 'active' : ''}`}
                onClick={() => setActiveTab('app')}
                style={{
                  border: 'none',
                  borderBottom: activeTab === 'app' ? '2px solid #0d6efd' : 'none',
                  color: activeTab === 'app' ? '#0d6efd' : '#6c757d'
                }}
              >
                <FiSmartphone className="me-2" />
                App Advertisements
              </button>
            </li>
            <li className="nav-item">
              <button
                className={`nav-link ${activeTab === 'hospital' ? 'active' : ''}`}
                onClick={() => setActiveTab('hospital')}
                style={{
                  border: 'none',
                  borderBottom: activeTab === 'hospital' ? '2px solid #0d6efd' : 'none',
                  color: activeTab === 'hospital' ? '#0d6efd' : '#6c757d'
                }}
              >
                <FiMonitor className="me-2" />
                Hospital Advertisements
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-0 mb-4 ads-stats">
        <div className="col-md-3">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#8b5cf6' }}>
            <div className="card-body p-2 text-white">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FiImage size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>
                {activeTab === 'app' ? stats.totalApp : stats.totalHospital}
              </h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>
                {activeTab === 'app' ? 'Total App Ads' : 'Total Hospital Ads'}
              </p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#10b981' }}>
            <div className="card-body p-2 text-white">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FiCheckCircle size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>
                {activeTab === 'app' ? stats.activeApp : stats.activeHospital}
              </h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Active Ads</p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#6c757d' }}>
            <div className="card-body p-2 text-white">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FiXCircle size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>
                {activeTab === 'app' 
                  ? stats.totalApp - stats.activeApp 
                  : stats.totalHospital - stats.activeHospital}
              </h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Inactive Ads</p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#06b6d4' }}>
            <div className="card-body p-2 text-white">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FiImage size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>
                {stats.totalApp + stats.totalHospital}
              </h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Ads</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-0">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiSearch className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by text..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ads Grid */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : filteredAds.length === 0 ? (
            <div className="text-center py-5">
              <FiImage size={48} className="text-muted mb-3" />
              <p className="text-muted">No advertisements found</p>
            </div>
          ) : (
            <div className="row g-0">
              {filteredAds.map((ad) => (
                <div key={ad._id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                  <div className="card h-100 border shadow-sm">
                    <img 
                      src={`${BASE_IMAGE_URL}/${ad.image}`} 
                      className="card-img-top" 
                      alt={ad.text}
                      style={{ height: '300px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/400x200?text=Image+Not+Found'; }}
                    />
                    <div className="card-body">
                      <p className="card-text">{ad.text}</p>
                      <div className="mb-2">
                        {ad.isActive ? (
                          <span className="badge bg-success">
                            <FiCheckCircle size={12} className="me-1" />
                            Active
                          </span>
                        ) : (
                          <span className="badge bg-secondary">
                            <FiXCircle size={12} className="me-1" />
                            Inactive
                          </span>
                        )}
                      </div>
                      <small className="text-muted d-block mb-3">
                        Created: {formatDate(ad.createdAt)}
                      </small>
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-sm btn-outline-primary flex-fill"
                          onClick={() => openDetailModal(ad)}
                        >
                          <FiEye size={14} className="me-1" /> View
                        </button>
                        <button
                          className="btn btn-sm btn-outline-warning flex-fill"
                          onClick={() => openEditModal(ad)}
                        >
                          <FiEdit size={14} className="me-1" /> Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(ad._id)}
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  Create {activeTab === 'app' ? 'App' : 'Hospital'} Advertisement
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}
                >×</button>
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Text *</label>
                    <textarea
                      className="form-control"
                      name="text"
                      rows="3"
                      value={formData.text}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter advertisement text"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Image *</label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={handleImageChange}
                      required
                    />
                    {imagePreview && (
                      <div className="mt-2">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '250px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="isActive"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleInputChange}
                    />
                    <label className="form-check-label" htmlFor="isActive">
                      Active
                    </label>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Advertisement
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Advertisement</h5>
                <button 
                  type="button" 
                  onClick={() => setShowEditModal(false)}
                  style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}
                >×</button>
              </div>
              <form onSubmit={handleUpdate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Text *</label>
                    <textarea
                      className="form-control"
                      name="text"
                      rows="3"
                      value={formData.text}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Update Image (Optional)</label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                    {imagePreview ? (
                      <div className="mt-2">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '200px' }}
                        />
                      </div>
                    ) : selectedAd?.image && (
                      <div className="mt-2">
                        <img 
                          src={`${BASE_IMAGE_URL}/${selectedAd.image}`} 
                          alt="Current" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '250px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/400x200?text=Image+Not+Found'; }}
                        />
                        <small className="text-muted d-block mt-1">Current image</small>
                      </div>
                    )}
                  </div>

                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="isActiveEdit"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleInputChange}
                    />
                    <label className="form-check-label" htmlFor="isActiveEdit">
                      Active
                    </label>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Advertisement
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedAd && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Advertisement Details</h5>
                <button 
                  type="button" 
                  onClick={() => setShowDetailModal(false)}
                  style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}
                >×</button>
              </div>
              <div className="modal-body">
                <div className="text-center mb-4">
                  <img 
                    src={`${BASE_IMAGE_URL}/${selectedAd.image}`} 
                    alt={selectedAd.text}
                    className="img-fluid rounded shadow"
                    style={{ maxHeight: '500px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '15px' }}
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Found'; }}
                  />
                </div>

                <div className="mb-3">
                  <h6 className="text-muted mb-2">Text</h6>
                  <p>{selectedAd.text}</p>
                </div>

                <div className="mb-3">
                  <h6 className="text-muted mb-2">Status</h6>
                  <p>
                    {selectedAd.isActive ? (
                      <span className="badge bg-success">Active</span>
                    ) : (
                      <span className="badge bg-secondary">Inactive</span>
                    )}
                  </p>
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <h6 className="text-muted mb-2">Created At</h6>
                    <p>{formatDate(selectedAd.createdAt)}</p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <h6 className="text-muted mb-2">Last Updated</h6>
                    <p>{formatDate(selectedAd.updatedAt)}</p>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowDetailModal(false)}
                >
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

export default Advertisements;
