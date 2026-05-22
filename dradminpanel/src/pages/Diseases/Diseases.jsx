import { useEffect, useState } from 'react';
import { diseaseAPI } from '../../config/api';
import { 
  FiEdit, FiTrash2, FiPlus, FiSearch,
  FiCheckCircle, FiXCircle, FiActivity
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import './Diseases.css';

const Diseases = () => {
  const [diseases, setDiseases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDisease, setSelectedDisease] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: ''
  });

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchDiseases();
    fetchStats();
  }, [currentPage, searchTerm]);

  const fetchDiseases = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: itemsPerPage,
        sortBy: 'name',
        sortOrder: 'asc'
      };
      
      if (searchTerm) {
        params.search = searchTerm;
      }

      const response = await diseaseAPI.getAll(params);
      const data = response.data;
      
      setDiseases(data.data);
      setTotalPages(data.pages || 1);
    } catch (error) {
      console.error('Error fetching diseases:', error);
      toast.error('Failed to fetch diseases');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await diseaseAPI.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    
    if (!formData.name || formData.name.trim() === '') {
      toast.error('Disease name is required');
      return;
    }
    
    try {
      setLoading(true);
      const response = await diseaseAPI.create({ name: formData.name.trim() });
      
      toast.success(`${response.data.data.name} created successfully!`);
      
      setShowCreateModal(false);
      resetForm();
      await fetchDiseases();
      await fetchStats();
    } catch (error) {
      console.error('Error creating disease:', error);
      const errorMessage = error.response?.data?.message || 'Failed to create disease';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    if (!formData.name || formData.name.trim() === '') {
      toast.error('Disease name is required');
      return;
    }
    
    try {
      setLoading(true);
      const response = await diseaseAPI.update(selectedDisease._id, { 
        name: formData.name.trim() 
      });
      
      toast.success(`${response.data.data.name} updated successfully!`);
      
      setShowEditModal(false);
      resetForm();
      await fetchDiseases();
    } catch (error) {
      console.error('Error updating disease:', error);
      const errorMessage = error.response?.data?.message || 'Failed to update disease';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      setLoading(true);
      await diseaseAPI.delete(id);
      toast.success('Disease deleted successfully!');
      await fetchDiseases();
      await fetchStats();
    } catch (error) {
      console.error('Error deleting disease:', error);
      toast.error(error.response?.data?.message || 'Failed to delete disease');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id, currentStatus, name) => {
    try {
      setLoading(true);
      await diseaseAPI.toggleStatus(id);
      toast.success(`${name} ${!currentStatus ? 'activated' : 'deactivated'} successfully!`);
      await fetchDiseases();
      await fetchStats();
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error('Failed to toggle status');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (disease) => {
    setSelectedDisease(disease);
    setFormData({
      name: disease.name
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({ name: '' });
    setSelectedDisease(null);
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="disease-page container-fluid">
      {/* Header */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="d-flex justify-content-between align-items-center disease-header">
            <div>
              <h2 className="fw-bold mb-2 gradient-text">Disease Management</h2>
              <p className="text-muted mb-0">Manage diseases for app user selection</p>
            </div>
            <button 
              className="btn btn-gradient d-flex align-items-center gap-2"
              onClick={openCreateModal}
              disabled={loading}
            >
              <FiPlus /> Add Disease
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4 disease-stats">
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
                  <FiActivity size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.total}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Diseases</p>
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
                  <FiXCircle size={20} />
                </div>
              </div>
              <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.inactive}</h3>
              <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Inactive</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row align-items-center">
            <div className="col-md-6">
              <div className="position-relative">
                <FiSearch className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" />
                <input
                  type="text"
                  className="form-control ps-5"
                  placeholder="Search diseases..."
                  value={searchTerm}
                  onChange={handleSearch}
                />
              </div>
            </div>
            <div className="col-md-6 text-md-end mt-2 mt-md-0">
              <span className="text-muted">
                Showing {diseases.length} of {stats.total} diseases
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Diseases Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading && diseases.length === 0 ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : diseases.length === 0 ? (
            <div className="text-center py-5">
              <FiActivity size={48} className="text-muted mb-3" />
              <p className="text-muted">No diseases found</p>
              <button className="btn btn-gradient mt-2" onClick={openCreateModal}>
                <FiPlus className="me-2" /> Add First Disease
              </button>
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Disease Name</th>
                      <th>Status</th>
                      <th>Added Date</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diseases.map((disease, index) => (
                      <tr key={disease._id}>
                        <td className="text-muted">
                          {(currentPage - 1) * itemsPerPage + index + 1}
                        </td>
                        <td>
                          <span className="fw-semibold">{disease.name}</span>
                        </td>
                        <td>
                          <button
                            className={`btn btn-sm ${
                              disease.isActive 
                                ? 'btn-success' 
                                : 'btn-warning'
                            }`}
                            onClick={() => handleToggleStatus(
                              disease._id, 
                              disease.isActive, 
                              disease.name
                            )}
                            disabled={loading}
                            title="Click to toggle status"
                          >
                            {disease.isActive ? (
                              <>
                                <FiCheckCircle className="me-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <FiXCircle className="me-1" />
                                Inactive
                              </>
                            )}
                          </button>
                        </td>
                        <td className="text-muted">
                          {new Date(disease.createdAt).toLocaleDateString('en-IN')}
                        </td>
                        <td>
                          <div className="d-flex gap-2 justify-content-end">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => openEditModal(disease)}
                              disabled={loading}
                              title="Edit"
                            >
                              <FiEdit />
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(disease._id, disease.name)}
                              disabled={loading}
                              title="Delete"
                            >
                              <FiTrash2 />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-4">
                  <nav>
                    <ul className="pagination mb-0">
                      <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                        <button 
                          className="page-link"
                          onClick={() => setCurrentPage(prev => prev - 1)}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </button>
                      </li>
                      
                      {[...Array(totalPages)].map((_, i) => (
                        <li 
                          key={i + 1} 
                          className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}
                        >
                          <button
                            className="page-link"
                            onClick={() => setCurrentPage(i + 1)}
                          >
                            {i + 1}
                          </button>
                        </li>
                      ))}
                      
                      <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                        <button 
                          className="page-link"
                          onClick={() => setCurrentPage(prev => prev + 1)}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </button>
                      </li>
                    </ul>
                  </nav>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Add New Disease</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowCreateModal(false)}
                  disabled={loading}
                />
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Disease Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter disease name"
                      required
                      autoFocus
                    />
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
                  <button 
                    type="submit" 
                    className="btn btn-gradient"
                    disabled={loading}
                  >
                    {loading ? 'Creating...' : 'Create Disease'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedDisease && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Edit Disease</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowEditModal(false)}
                  disabled={loading}
                />
              </div>
              <form onSubmit={handleUpdate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Disease Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter disease name"
                      required
                      autoFocus
                    />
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
                  <button 
                    type="submit" 
                    className="btn btn-gradient"
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Disease'}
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

export default Diseases;
