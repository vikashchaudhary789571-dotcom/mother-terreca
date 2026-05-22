import { useEffect, useState } from 'react';
import { specializationAPI, BASE_IMAGE_URL } from '../../config/api';
import { 
  FiEdit, FiTrash2, FiPlus, FiSearch, FiEye,
  FiCheckCircle, FiXCircle, FiAward, FiUsers
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const Specializations = () => {
  const [specializations, setSpecializations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpec, setSelectedSpec] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
    image: null,
    banner: null
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0
  });

  useEffect(() => {
    fetchSpecializations();
  }, []);

  const fetchSpecializations = async () => {
    try {
      setLoading(true);
      const response = await specializationAPI.getAll();
      const data = response.data.data;
      
      // Debug: Log image paths
      console.log('📊 Specializations data:', data);
      data.forEach(spec => {
        if (spec.image) {
          const imagePath = spec.image.replace(/\\/g, '/');
          const fullUrl = `${BASE_IMAGE_URL}/${imagePath}`;
          console.log(`🖼️ ${spec.name}: ${fullUrl}`);
        }
      });
      
      setSpecializations(data);

      setStats({
        total: data.length,
        active: data.filter(s => s.isActive).length,
        inactive: data.filter(s => !s.isActive).length
      });
    } catch (error) {
      console.error('Error fetching specializations:', error);
      toast.error('Failed to fetch specializations');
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

  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, banner: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name || formData.name.trim() === '') {
      toast.error('Name is required');
      return;
    }
    
    try {
      setLoading(true);
      const data = new FormData();
      data.append('name', formData.name.trim());
      data.append('description', formData.description.trim());
      data.append('isActive', String(formData.isActive));
      
      if (formData.image && formData.image instanceof File) {
        data.append('image', formData.image);
        console.log('Uploading image:', formData.image.name);
      }
      if (formData.banner && formData.banner instanceof File) {
        data.append('banner', formData.banner);
        console.log('Uploading banner:', formData.banner.name);
      }

      console.log('=== CREATING SPECIALIZATION ===');
      console.log('Name:', formData.name);
      console.log('Description:', formData.description);
      console.log('isActive:', formData.isActive);

      const response = await specializationAPI.create(data);
      
      console.log('✅ Create successful!');
      console.log('Response:', response.data);
      
      const newSpec = response.data.data;
      toast.success(
        `${newSpec.name} created successfully!`, 
        { duration: 3000 }
      );
      
      // Add to local state immediately
      setSpecializations(prev => [...prev, newSpec]);
      
      // Update stats
      setStats(prevStats => ({
        total: prevStats.total + 1,
        active: newSpec.isActive ? prevStats.active + 1 : prevStats.active,
        inactive: newSpec.isActive ? prevStats.inactive : prevStats.inactive + 1
      }));
      
      setShowCreateModal(false);
      resetForm();
      
      // Refresh to sync with backend
      await fetchSpecializations();
    } catch (error) {
      console.error('❌ CREATE ERROR');
      console.error('Error:', error);
      console.error('Response:', error.response);
      console.error('Status:', error.response?.status);
      console.error('Message:', error.response?.data?.message);
      
      const errorMessage = error.response?.data?.message 
        || error.message 
        || 'Failed to create specialization';
      toast.error(errorMessage, { duration: 4000 });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name || formData.name.trim() === '') {
      toast.error('Name is required');
      return;
    }
    
    try {
      setLoading(true);
      const data = new FormData();
      data.append('name', formData.name.trim());
      data.append('description', formData.description.trim());
      data.append('isActive', String(formData.isActive));
      
      // Only append images if new ones are selected
      if (formData.image && formData.image instanceof File) {
        data.append('image', formData.image);
        console.log('Uploading new image:', formData.image.name);
      }
      if (formData.banner && formData.banner instanceof File) {
        data.append('banner', formData.banner);
        console.log('Uploading new banner:', formData.banner.name);
      }

      console.log('=== UPDATING SPECIALIZATION ===');
      console.log('ID:', selectedSpec._id);
      console.log('Name:', formData.name);
      console.log('Description:', formData.description);
      console.log('isActive:', formData.isActive);

      const response = await specializationAPI.update(selectedSpec._id, data);
      
      console.log('✅ Update successful!');
      console.log('Response:', response.data);
      
      // Show detailed success message
      const updatedData = response.data.data;
      toast.success(
        `${updatedData.name} updated successfully!`, 
        { duration: 3000 }
      );
      
      // Update local state immediately with new data
      setSpecializations(prevSpecs => 
        prevSpecs.map(spec => 
          spec._id === updatedData._id ? updatedData : spec
        )
      );
      
      // Update stats
      setStats(prevStats => ({
        ...prevStats,
        active: specializations.filter(s => 
          s._id === updatedData._id ? updatedData.isActive : s.isActive
        ).length,
        inactive: specializations.filter(s => 
          s._id === updatedData._id ? !updatedData.isActive : !s.isActive
        ).length
      }));
      
      setShowEditModal(false);
      resetForm();
      
      // Refresh list to sync with backend
      await fetchSpecializations();
    } catch (error) {
      console.error('❌ UPDATE ERROR');
      console.error('Error:', error);
      console.error('Response:', error.response);
      console.error('Status:', error.response?.status);
      console.error('Message:', error.response?.data?.message);
      
      const errorMessage = error.response?.data?.message 
        || error.message 
        || 'Failed to update specialization';
      toast.error(errorMessage, { duration: 4000 });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this specialization?')) return;

    try {
      setLoading(true);
      console.log('Deleting specialization:', id);
      await specializationAPI.delete(id);
      toast.success('Specialization deleted successfully!');
      await fetchSpecializations();
    } catch (error) {
      console.error('Error deleting specialization:', error);
      console.error('Response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to delete specialization');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (spec) => {
    setSelectedSpec(spec);
    setFormData({
      name: spec.name,
      description: spec.description || '',
      isActive: spec.isActive,
      image: null,
      banner: null
    });
    setImagePreview(null);
    setBannerPreview(null);
    setShowEditModal(true);
  };

  const openDetailModal = (spec) => {
    setSelectedSpec(spec);
    setShowDetailModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true,
      image: null,
      banner: null
    });
    setImagePreview(null);
    setBannerPreview(null);
    setSelectedSpec(null);
  };

  const filteredSpecs = specializations.filter(spec => 
    spec.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    spec.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Specializations Management</h2>
          <p className="text-muted mb-0">Manage medical specializations</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={openCreateModal}
        >
          <FiPlus /> Create Specialization
        </button>
      </div>

      {/* Stats Cards */}
      <div className="row g-0 mb-4">
        <div className="col-md-4">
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
                  <FiAward size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.total}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Specializations</p>
            </div>
          </div>
        </div>

        <div className="col-md-4">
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
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.active}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Active</p>
            </div>
          </div>
        </div>

        <div className="col-md-4">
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
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.inactive}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Inactive</p>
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
                  placeholder="Search by name or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Specializations Grid */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : filteredSpecs.length === 0 ? (
            <div className="text-center py-5">
              <FiAward size={48} className="text-muted mb-3" />
              <p className="text-muted">No specializations found</p>
            </div>
          ) : (
            <div className="row g-0">
              {filteredSpecs.map((spec) => (
                <div key={spec._id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                  <div className="card h-100 border shadow-sm">
                    {spec.image && (
                      <img 
                        src={`${BASE_IMAGE_URL}/${spec.image.replace(/\\/g, '/')}?t=${Date.now()}`} 
                        className="card-img-top" 
                        alt={spec.name}
                        style={{ height: '200px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '15px' }}
                        onError={(e) => { 
                          console.error(`❌ Failed to load: ${BASE_IMAGE_URL}/${spec.image.replace(/\\/g, '/')}`);
                          e.target.src = 'https://via.placeholder.com/400x200?text=No+Image'; 
                        }}
                      />
                    )}
                    <div className="card-body">
                      <h5 className="card-title fw-bold">{spec.name}</h5>
                      <p className="card-text text-muted small">
                        {spec.description ? spec.description.substring(0, 100) + '...' : 'No description'}
                      </p>
                      <div className="mb-2">
                        {spec.isActive ? (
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
                      <div className="d-flex gap-2 mt-3">
                        <button
                          className="btn btn-sm btn-outline-primary flex-fill"
                          onClick={() => openDetailModal(spec)}
                        >
                          <FiEye size={14} className="me-1" /> View
                        </button>
                        <button
                          className="btn btn-sm btn-outline-warning flex-fill"
                          onClick={() => openEditModal(spec)}
                        >
                          <FiEdit size={14} className="me-1" /> Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(spec._id)}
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
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Create New Specialization</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowCreateModal(false)}
                />
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g., Cardiology, Neurology"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      name="description"
                      rows="3"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Enter specialization description"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Icon Image</label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                    {imagePreview && (
                      <div className="mt-2">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '150px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Banner Image</label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={handleBannerChange}
                    />
                    {bannerPreview && (
                      <div className="mt-2">
                        <img 
                          src={bannerPreview} 
                          alt="Banner Preview" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '150px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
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
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Creating...
                      </>
                    ) : (
                      'Create Specialization'
                    )}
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
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Specialization</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowEditModal(false)}
                />
              </div>
              <form onSubmit={handleUpdate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      name="description"
                      rows="3"
                      value={formData.description}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Update Icon Image (Optional)</label>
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
                          style={{ maxHeight: '150px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                        />
                      </div>
                    ) : selectedSpec?.image && (
                      <div className="mt-2">
                        <img 
                          src={`${BASE_IMAGE_URL}/${selectedSpec.image}`} 
                          alt="Current" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '150px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/400x200?text=No+Image'; }}
                        />
                        <small className="text-muted d-block mt-1">Current image</small>
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Update Banner Image (Optional)</label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={handleBannerChange}
                    />
                    {bannerPreview ? (
                      <div className="mt-2">
                        <img 
                          src={bannerPreview} 
                          alt="Banner Preview" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '150px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                        />
                      </div>
                    ) : selectedSpec?.banner && (
                      <div className="mt-2">
                        <img 
                          src={`${BASE_IMAGE_URL}/${selectedSpec.banner}`} 
                          alt="Current Banner" 
                          className="img-fluid rounded"
                          style={{ maxHeight: '150px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/400x200?text=No+Image'; }}
                        />
                        <small className="text-muted d-block mt-1">Current banner</small>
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
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Updating...
                      </>
                    ) : (
                      'Update Specialization'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedSpec && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Specialization Details</h5>
                <button 
                  type="button" 
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    border: '2px solid #e2e8f0',
                    background: '#f1f5f9',
                    color: '#475569',
                    fontSize: '20px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: '1',
                    flexShrink: 0
                  }}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                {selectedSpec.banner && (
                  <div className="text-center mb-4">
                    <img 
                      src={`${BASE_IMAGE_URL}/${selectedSpec.banner}`} 
                      alt={selectedSpec.name}
                      className="img-fluid rounded shadow"
                      style={{ maxHeight: '300px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '15px' }}
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/600x300?text=No+Banner'; }}
                    />
                  </div>
                )}

                <div className="mb-3 text-center">
                  {selectedSpec.image && (
                    <img 
                      src={`${BASE_IMAGE_URL}/${selectedSpec.image}`} 
                      alt={selectedSpec.name}
                      className="rounded-circle shadow"
                      style={{ width: '100px', height: '100px', objectFit: 'contain', backgroundColor: '#f8f9fa', padding: '10px' }}
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/100?text=No+Icon'; }}
                    />
                  )}
                </div>

                <div className="mb-3">
                  <h6 className="text-muted mb-2">Name</h6>
                  <h4 className="fw-bold">{selectedSpec.name}</h4>
                </div>

                <div className="mb-3">
                  <h6 className="text-muted mb-2">Description</h6>
                  <p>{selectedSpec.description || 'No description provided'}</p>
                </div>

                <div className="mb-3">
                  <h6 className="text-muted mb-2">Status</h6>
                  <p>
                    {selectedSpec.isActive ? (
                      <span className="badge bg-success">Active</span>
                    ) : (
                      <span className="badge bg-secondary">Inactive</span>
                    )}
                  </p>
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

export default Specializations;
