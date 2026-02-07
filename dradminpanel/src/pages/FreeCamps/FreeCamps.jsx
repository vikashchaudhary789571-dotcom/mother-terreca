import { useEffect, useState } from 'react';
import { freeCampAPI, BASE_IMAGE_URL } from '../../config/api';
import { 
  FiCalendar, FiMapPin, FiUsers, FiEdit, FiTrash2, FiPlus,
  FiSearch, FiEye, FiClock, FiCheckCircle, FiXCircle, FiDownload
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const FreeCamps = () => {
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCamp, setSelectedCamp] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  
  // Image Carousel States
  const [showImageCarousel, setShowImageCarousel] = useState(false);
  const [carouselImages, setCarouselImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    date: '',
    location: {
      address: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India'
    },
    isActive: true,
    images: []
  });

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    upcoming: 0,
    totalRegistrations: 0
  });

  useEffect(() => {
    fetchCamps();
  }, []);

  const fetchCamps = async () => {
    try {
      setLoading(true);
      const response = await freeCampAPI.getAll();
      const campsData = response.data.data;
      setCamps(campsData);

      // Calculate stats
      const now = new Date();
      now.setHours(0, 0, 0, 0); // Reset time to start of day for accurate date comparison
      
      // Active camps: isActive = true AND date is today or in the future
      const active = campsData.filter(c => {
        const campDate = new Date(c.date);
        campDate.setHours(0, 0, 0, 0);
        return c.isActive && campDate >= now;
      }).length;
      
      const upcoming = campsData.filter(c => new Date(c.date) > now).length;
      const totalRegs = campsData.reduce((sum, c) => sum + (c.registrations?.length || 0), 0);

      setStats({
        total: campsData.length,
        active,
        upcoming,
        totalRegistrations: totalRegs
      });
    } catch (error) {
      console.error('Error fetching camps:', error);
      toast.error('Failed to fetch camps');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('location.')) {
      const locationField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        location: {
          ...prev.location,
          [locationField]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setFormData(prev => ({
      ...prev,
      images: files
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('description', formData.description);
      data.append('date', formData.date);
      data.append('location', JSON.stringify(formData.location));
      data.append('isActive', formData.isActive);
      
      formData.images.forEach(image => {
        data.append('images', image);
      });

      await freeCampAPI.create(data);
      toast.success('Camp created successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchCamps();
    } catch (error) {
      console.error('Error creating camp:', error);
      toast.error(error.response?.data?.message || 'Failed to create camp');
    }
  };



  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this camp?')) return;

    try {
      await freeCampAPI.delete(id);
      toast.success('Camp deleted successfully!');
      fetchCamps();
    } catch (error) {
      console.error('Error deleting camp:', error);
      toast.error(error.response?.data?.message || 'Failed to delete camp');
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };



  const openDetailModal = (camp) => {
    setSelectedCamp(camp);
    setShowDetailModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      date: '',
      location: {
        address: '',
        district: '',
        state: '',
        pincode: '',
        country: 'India'
      },
      isActive: true,
      images: []
    });
    setSelectedCamp(null);
  };

  const filteredCamps = camps.filter(camp => {
    // Search filter
    const locationStr = camp.location 
      ? `${camp.location.address || ''} ${camp.location.district || ''} ${camp.location.state || ''}`.toLowerCase()
      : '';
    const searchMatch = camp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      locationStr.includes(searchTerm.toLowerCase());
    
    // Status filter
    if (statusFilter === 'all') return searchMatch;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const campDate = new Date(camp.date);
    campDate.setHours(0, 0, 0, 0);
    
    let statusMatch = false;
    
    if (statusFilter === 'upcoming') {
      statusMatch = camp.isActive && campDate > today;
    } else if (statusFilter === 'today') {
      statusMatch = camp.isActive && campDate.getTime() === today.getTime();
    } else if (statusFilter === 'completed') {
      statusMatch = camp.isActive && campDate < today;
    } else if (statusFilter === 'inactive') {
      statusMatch = !camp.isActive;
    }
    
    return searchMatch && statusMatch;
  });

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatLocation = (location) => {
    if (!location) return 'N/A';
    const parts = [
      location.address,
      location.district,
      location.state
    ].filter(Boolean);
    return parts.join(', ') || 'N/A';
  };

  return (
    <div className="container-fluid">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Free Health Camps</h2>
          <p className="text-muted mb-0">Manage free health camps and registrations</p>
        </div>
        {/* <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={openCreateModal}
        >
          <FiPlus /> Create Camp
        </button> */}
      </div>

      {/* Stats Cards */}
      <div className="row g-0 mb-4">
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
                  <FiCalendar size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.total}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Camps</p>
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
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.active}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Todays Camps</p>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#f59e0b' }}>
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
                  <FiClock size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.upcoming}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Upcoming Camps</p>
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
                  <FiUsers size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.totalRegistrations}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Registrations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiSearch className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by name or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="col-12">
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <span className="text-muted small fw-semibold me-2">Filter by Status:</span>
                <button
                  className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setStatusFilter('all')}
                  style={{ transition: 'all 0.3s' }}
                >
                  All Camps
                </button>
                <button
                  className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'upcoming' ? 'btn-info text-white' : 'btn-outline-info'}`}
                  onClick={() => setStatusFilter('upcoming')}
                  style={{ transition: 'all 0.3s' }}
                >
                  <FiClock size={14} className="me-1" />
                  Upcoming
                </button>
                <button
                  className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'today' ? 'btn-success' : 'btn-outline-success'}`}
                  onClick={() => setStatusFilter('today')}
                  style={{ transition: 'all 0.3s' }}
                >
                  <FiCheckCircle size={14} className="me-1" />
                  Today Camp
                </button>
                <button
                  className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'completed' ? 'btn-warning text-dark' : 'btn-outline-warning'}`}
                  onClick={() => setStatusFilter('completed')}
                  style={{ transition: 'all 0.3s' }}
                >
                  <FiCheckCircle size={14} className="me-1" />
                  Completed
                </button>
                <button
                  className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'inactive' ? 'btn-secondary' : 'btn-outline-secondary'}`}
                  onClick={() => setStatusFilter('inactive')}
                  style={{ transition: 'all 0.3s' }}
                >
                  <FiXCircle size={14} className="me-1" />
                  Inactive
                </button>
                {statusFilter !== 'all' && (
                  <button
                    className="btn btn-sm btn-link text-danger text-decoration-none"
                    onClick={() => setStatusFilter('all')}
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Camps Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : filteredCamps.length === 0 ? (
            <div className="text-center py-5">
              <FiCalendar size={48} className="text-muted mb-3" />
              <p className="text-muted">No camps found</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th className="border text-center" style={{ width: '60px' }}>S.No</th>
                    <th className="border">Camp Name</th>
                    <th className="border">Hospital/Clinic</th>
                    <th className="border">Specializations</th>
                    <th className="border">Date</th>
                    <th className="border">Location</th>
                    <th className="border">Registrations</th>
                    <th className="border">Status</th>
                    <th className="border text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCamps.map((camp, index) => (
                    <tr key={camp._id}>
                      <td className="text-center border">
                        <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                      </td>
                      <td className="border">
                        <div>
                          <div className="fw-semibold">{camp.name}</div>
                          <small className="text-muted">
                            {camp.description?.substring(0, 50)}...
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="fw-semibold">{camp.hospitalId?.name || 'N/A'}</div>
                      </td>
                      <td>
                        {camp.specializations && camp.specializations.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1">
                            {camp.specializations.slice(0, 2).map((spec, idx) => (
                              <span key={idx} className="badge bg-purple bg-opacity-10 text-dark">
                                {spec.name || spec.title || spec.label || 'Specialization'}
                              </span>
                            ))}
                            {camp.specializations.length > 2 && (
                              <span className="badge bg-secondary">
                                +{camp.specializations.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted">None</span>
                        )}
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <FiCalendar className="text-muted" size={16} />
                          <span>{formatDate(camp.date)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <FiMapPin className="text-muted" size={16} />
                          <span>{formatLocation(camp.location)}</span>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-info">
                          {camp.registrations?.length || 0} registered
                        </span>
                      </td>
                      <td>
                        {(() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const campDate = new Date(camp.date);
                          campDate.setHours(0, 0, 0, 0);
                          
                          if (!camp.isActive) {
                            return (
                              <span className="badge bg-secondary">
                                <FiXCircle size={12} className="me-1" />
                                Inactive
                              </span>
                            );
                          }
                          
                          if (campDate > today) {
                            return (
                              <span className="badge bg-info">
                                <FiClock size={12} className="me-1" />
                                Upcoming
                              </span>
                            );
                          } else if (campDate.getTime() === today.getTime()) {
                            return (
                              <span className="badge bg-success">
                                <FiCheckCircle size={12} className="me-1" />
                                Active Today
                              </span>
                            );
                          } else {
                            return (
                              <span className="badge bg-warning text-dark">
                                <FiCheckCircle size={12} className="me-1" />
                                Completed
                              </span>
                            );
                          }
                        })()}
                      </td>
                      <td>
                        <div className="d-flex gap-2 justify-content-end">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => openDetailModal(camp)}
                            title="View Details"
                          >
                            <FiEye size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
                <h5 className="modal-title">Create New Camp</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowCreateModal(false)}
                />
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Camp Name *</label>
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
                    <label className="form-label">Description *</label>
                    <textarea
                      className="form-control"
                      name="description"
                      rows="3"
                      value={formData.description}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Address *</label>
                    <input
                      type="text"
                      className="form-control"
                      name="location.address"
                      value={formData.location.address}
                      onChange={handleInputChange}
                      placeholder="Street address"
                      required
                    />
                  </div>

                  <div className="row">
                    <div className="col-md-4 mb-3">
                      <label className="form-label">District *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="location.district"
                        value={formData.location.district}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">State *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="location.state"
                        value={formData.location.state}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">Pincode</label>
                      <input
                        type="text"
                        className="form-control"
                        name="location.pincode"
                        value={formData.location.pincode}
                        onChange={handleInputChange}
                        placeholder="000000"
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Images (Max 5)</label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      multiple
                      onChange={handleImageChange}
                    />
                    <small className="text-muted">You can select up to 5 images</small>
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
                    Create Camp
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}



      {/* Detail Modal */}
      {showDetailModal && selectedCamp && (
        <div 
          className="modal show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1050
          }}
          onClick={() => {
            setShowDetailModal(false);
            setPatientSearchQuery('');
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()} 
            style={{ 
              width: '90%',
              maxWidth: '1400px',
              margin: '0 auto'
            }}
          >
            <div className="bg-white border-0 shadow-lg rounded-4" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-0 py-3 rounded-top-4" style={{ flexShrink: 0, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                <h5 className="fw-bold d-flex align-items-center gap-2" style={{ color: '#ffc107 !important', textShadow: '0 2px 4px rgba(0,0,0,0.3)', margin: 0, fontSize: '1.4rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>🏕️</span>
                  <span style={{ color: '#ffc107', fontSize: '1.4rem' }}>Camp Details</span>
                </h5>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowDetailModal(false);
                    setPatientSearchQuery('');
                  }}
                  style={{
                    background: '#ffc107',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    color: '#000',
                    lineHeight: 1
                  }}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="modal-body p-0" style={{ overflowY: 'auto', flex: 1 }}>
                
                {/* Camp Information Section */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 p-3 border-start border-primary border-4">
                    <h6 className="fw-bold text-dark mb-0">🏕️ Camp Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Camp Name:</td>
                        <td className="fw-semibold">{selectedCamp.name}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Status:</td>
                        <td>
                          {(() => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            const campDate = new Date(selectedCamp.date);
                            campDate.setHours(0, 0, 0, 0);
                            
                            if (!selectedCamp.isActive) {
                              return <span className="badge" style={{ backgroundColor: '#6c757d', color: '#ffffff' }}>✕ Inactive</span>;
                            }
                            
                            if (campDate > today) {
                              return <span className="badge" style={{ backgroundColor: '#FFFF00', color: '#000000' }}><FiClock size={12} className="me-1" />Upcoming</span>;
                            } else if (campDate.getTime() === today.getTime()) {
                              return <span className="badge" style={{ backgroundColor: '#00FF00', color: '#000000' }}><FiCheckCircle size={12} className="me-1" />Today Camp</span>;
                            } else {
                              return <span className="badge" style={{ backgroundColor: '#00FF00', color: '#000000' }}><FiCheckCircle size={12} className="me-1" />Completed</span>;
                            }
                          })()}
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Date:</td>
                        <td className="fw-semibold">{formatDate(selectedCamp.date)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Hospital/Clinic:</td>
                        <td className="fw-semibold">{selectedCamp.hospitalId?.name || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Description:</td>
                        <td>{selectedCamp.description}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Location Section */}
                <div className="mb-0">
                  <div className="bg-success bg-opacity-10 p-3 border-start border-success border-4">
                    <h6 className="fw-bold text-dark mb-0">📍 Location Details</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Full Address:</td>
                        <td className="fw-semibold">{formatLocation(selectedCamp.location)}</td>
                      </tr>
                      {selectedCamp.location?.pincode && (
                        <tr>
                          <td className="text-muted fw-semibold">Pincode:</td>
                          <td className="fw-semibold">{selectedCamp.location.pincode}</td>
                        </tr>
                      )}
                      {selectedCamp.location?.district && (
                        <tr>
                          <td className="text-muted fw-semibold">District:</td>
                          <td className="fw-semibold">{selectedCamp.location.district}</td>
                        </tr>
                      )}
                      {selectedCamp.location?.state && (
                        <tr>
                          <td className="text-muted fw-semibold">State:</td>
                          <td className="fw-semibold">{selectedCamp.location.state}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Specializations Section */}
                <div className="mb-0">
                  <div className="bg-info bg-opacity-10 p-3 border-start border-info border-4">
                    <h6 className="fw-bold text-dark mb-0">🩺 Specializations</h6>
                  </div>
                  <div className="p-3">
                    {selectedCamp.specializations && selectedCamp.specializations.length > 0 ? (
                      <div className="d-flex flex-wrap gap-2">
                        {selectedCamp.specializations.map((spec, idx) => (
                          <span key={idx} className="badge bg-purple bg-opacity-10 text-dark px-3 py-2" style={{ fontSize: '0.9rem' }}>
                            {spec.name || spec.title || spec.label || 'Specialization'}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="alert alert-info small mb-0">
                        No specializations added
                      </div>
                    )}
                  </div>
                </div>

                {/* Images Section */}
                {selectedCamp.images && selectedCamp.images.length > 0 && (
                  <div className="mb-0">
                    <div className="bg-warning bg-opacity-10 p-3 border-start border-warning border-4">
                      <h6 className="fw-bold text-dark mb-0">
                        📸 Camp Images
                        <span className="badge bg-warning ms-2">{selectedCamp.images.length}</span>
                      </h6>
                    </div>
                    <div className="p-3">
                      <div className="row g-2">
                        {selectedCamp.images.map((img, idx) => (
                          <div key={idx} className="col-4 col-md-3">
                            <div className="position-relative">
                              <img 
                                src={`${BASE_IMAGE_URL}/${img}`} 
                                alt={`Camp ${idx + 1}`}
                                className="img-fluid rounded-2 shadow-sm"
                                style={{ 
                                  height: '120px', 
                                  objectFit: 'cover', 
                                  width: '100%',
                                  cursor: 'pointer',
                                  border: '3px solid #e0e7ff'
                                }}
                                onClick={() => {
                                  setCarouselImages(selectedCamp.images || []);
                                  setCurrentImageIndex(idx);
                                  setShowImageCarousel(true);
                                }}
                              />
                              <span className="position-absolute bottom-0 end-0 badge bg-primary m-1">
                                {idx + 1}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Registrations Section */}
                <div className="mb-0">
                  <div className="bg-danger bg-opacity-10 p-3 border-start border-danger border-4">
                    <div className="d-flex justify-content-between align-items-center">
                      <h6 className="fw-bold text-dark mb-0">
                        👥 Patient Registrations 
                        <span className="badge bg-danger ms-2">{selectedCamp.registrations?.length || 0}</span>
                      </h6>
                      {selectedCamp.registrations && selectedCamp.registrations.length > 0 && (
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => {
                            // Prepare CSV data
                            const headers = ['S.No', 'Patient Name', 'Mobile Number', 'Age', 'Gender', 'Disease', 'City', 'Pincode', 'Referral Code'];
                            const rows = selectedCamp.registrations.map((reg, idx) => {
                              const referralCode = reg.user?.referralCode || (reg.user?._id ? reg.user._id.toString().slice(-8).toUpperCase() : 'N/A');
                              return [
                                idx + 1,
                                reg.name || 'N/A',
                                reg.number || 'N/A',
                                reg.age || 'N/A',
                                reg.gender || 'N/A',
                                reg.disease || 'N/A',
                                reg.city || 'N/A',
                                reg.pincode || 'N/A',
                                referralCode
                              ];
                            });

                            // Create CSV content
                            const csvContent = [
                              headers.join(','),
                              ...rows.map(row => 
                                row.map(cell => {
                                  const cellStr = String(cell);
                                  if (cellStr.includes(',') || cellStr.includes('\n') || cellStr.includes('"')) {
                                    return `"${cellStr.replace(/"/g, '""')}"`;
                                  }
                                  return cellStr;
                                }).join(',')
                              )
                            ].join('\n');

                            // Add BOM for proper Excel UTF-8 encoding
                            const BOM = '\uFEFF';
                            const csvWithBOM = BOM + csvContent;

                            // Create blob and download
                            const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
                            const link = document.createElement('a');
                            const url = URL.createObjectURL(blob);
                            const fileName = `${selectedCamp.name.replace(/[^a-zA-Z0-9]/g, '_')}_patients_${new Date().getTime()}.csv`;

                            link.setAttribute('href', url);
                            link.setAttribute('download', fileName);
                            link.style.visibility = 'hidden';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            URL.revokeObjectURL(url);

                            toast.success('Patient list downloaded successfully!');
                          }}
                        >
                          <FiDownload className="me-1" size={14} />
                          Download Excel
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="p-3">
                    {selectedCamp.registrations && selectedCamp.registrations.length > 0 ? (
                      <>
                        {/* Search Bar */}
                        <div className="mb-3">
                          <div className="input-group">
                            <span className="input-group-text bg-white border-end-0">
                              <FiSearch className="text-muted" />
                            </span>
                            <input
                              type="text"
                              className="form-control border-start-0"
                              placeholder="Search by name, number, age, city, pincode..."
                              value={patientSearchQuery}
                              onChange={(e) => setPatientSearchQuery(e.target.value)}
                            />
                            {patientSearchQuery && (
                              <button
                                className="btn btn-outline-secondary"
                                onClick={() => setPatientSearchQuery('')}
                              >
                                <FiXCircle size={16} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Patients Table */}
                        {(() => {
                          const filteredPatients = selectedCamp.registrations.filter((reg) => {
                            if (!patientSearchQuery.trim()) return true;
                            const query = patientSearchQuery.toLowerCase().trim();
                            const name = (reg.name || '').toLowerCase();
                            const phone = (reg.number || '').toString().toLowerCase();
                            const age = (reg.age || '').toString();
                            const city = (reg.city || '').toLowerCase();
                            const pincode = (reg.pincode || '').toString();
                            return name.includes(query) || phone.includes(query) || age.includes(query) || city.includes(query) || pincode.includes(query);
                          });

                          return filteredPatients.length > 0 ? (
                            <div className="table-responsive">
                              <table className="table table-sm table-bordered table-hover">
                                <thead className="table-light">
                                  <tr>
                                    <th>S.No</th>
                                    <th>Patient Name</th>
                                    <th>Mobile Number</th>
                                    <th>Age</th>
                                    <th>Gender</th>
                                    <th>Disease</th>
                                    <th>City</th>
                                    <th>Pincode</th>
                                    <th>Referral Code</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {filteredPatients.map((reg, idx) => {
                                    const referralCode = reg.user?.referralCode || (reg.user?._id ? reg.user._id.toString().slice(-8).toUpperCase() : 'N/A');
                                    return (
                                      <tr key={idx}>
                                        <td>{idx + 1}</td>
                                        <td className="fw-semibold">{reg.name || 'N/A'}</td>
                                        <td>
                                          <a href={`tel:${reg.number}`} className="text-primary text-decoration-none">
                                            {reg.number || 'N/A'}
                                          </a>
                                        </td>
                                        <td>{reg.age ? `${reg.age} yrs` : 'N/A'}</td>
                                        <td>
                                          <span className={`badge ${reg.gender === 'male' ? 'bg-info' : reg.gender === 'female' ? 'bg-danger' : 'bg-secondary'}`}>
                                            {reg.gender === 'male' ? '♂ Male' : reg.gender === 'female' ? '♀ Female' : reg.gender || 'N/A'}
                                          </span>
                                        </td>
                                        <td>
                                          <span className="badge bg-warning text-dark">
                                            {reg.disease || 'N/A'}
                                          </span>
                                        </td>
                                        <td>{reg.city || 'N/A'}</td>
                                        <td>{reg.pincode || 'N/A'}</td>
                                        <td>
                                          <span className="badge bg-success" style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                                            {referralCode}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div className="text-center py-4">
                              <FiSearch size={32} className="text-muted mb-2" />
                              <p className="text-muted mb-0">No patients found matching "{patientSearchQuery}"</p>
                            </div>
                          );
                        })()}
                      </>
                    ) : (
                      <div className="alert alert-info small mb-0">
                        No registrations yet
                      </div>
                    )}
                  </div>
                </div>
              </div>  {/* End modal-body */}
              
              <div className="modal-footer border-0 bg-light rounded-bottom-4" style={{ flexShrink: 0 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3" 
                  onClick={() => {
                    setShowDetailModal(false);
                    setPatientSearchQuery('');
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Carousel Modal */}
      {showImageCarousel && carouselImages.length > 0 && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '2rem'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowImageCarousel(false);
            }
          }}
        >
          {/* Close Button */}
          <button
            onClick={() => setShowImageCarousel(false)}
            className="btn btn-light"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              fontSize: '1.5rem',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10001,
              opacity: 0.8
            }}
          >
            ✕
          </button>

          {/* Previous Button */}
          {carouselImages.length > 1 && (
            <button
              onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? carouselImages.length - 1 : prev - 1))}
              className="btn btn-light"
              style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                fontSize: '2rem',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10001,
                opacity: 0.8
              }}
            >
              ‹
            </button>
          )}

          {/* Next Button */}
          {carouselImages.length > 1 && (
            <button
              onClick={() => setCurrentImageIndex((prev) => (prev === carouselImages.length - 1 ? 0 : prev + 1))}
              className="btn btn-light"
              style={{
                position: 'absolute',
                right: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                fontSize: '2rem',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10001,
                opacity: 0.8
              }}
            >
              ›
            </button>
          )}

          {/* Main Image Container */}
          <div style={{
            maxWidth: '90vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <img
              src={`${BASE_IMAGE_URL}/${carouselImages[currentImageIndex]}`}
              alt={`Camp Image ${currentImageIndex + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '12px',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
              }}
              onError={(e) => {
                e.currentTarget.src = 'https://via.placeholder.com/800x600?text=Image+Not+Available';
              }}
            />
            
            {/* Image Counter */}
            <div 
              className="badge bg-light text-dark"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: '600'
              }}
            >
              {currentImageIndex + 1} / {carouselImages.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FreeCamps;
