import { useEffect, useState } from 'react';
import { userAPI, specializationAPI } from '../../config/api';
import { 
  FiUsers, FiMapPin, FiPhone, FiMail, FiClock, FiDollarSign,
  FiActivity, FiBriefcase, FiShoppingBag, FiEye, FiSearch,
  FiFilter, FiCalendar, FiStar, FiAward, FiCheckCircle, FiPercent, FiImage, FiX,
  FiShield, FiShieldOff
} from 'react-icons/fi';

// Helper function to get specialization name by ID
const getSpecializationName = (specId, specializationsArray, allSpecializations = []) => {
  if (!specId) return 'N/A';
  
  // Extract the actual ID from the specId
  const actualSpecId = typeof specId === 'object' ? (specId.$oid || specId._id) : specId;
  
  // First check in the provider's specializations array (if it has name)
  if (specializationsArray) {
    const spec = specializationsArray.find(s => {
      const id = typeof s === 'object' ? (s._id || s.$oid) : s;
      return id === actualSpecId;
    });
    
    if (spec && typeof spec === 'object' && (spec.name || spec.title)) {
      return spec.name || spec.title;
    }
  }
  
  // Then check in all specializations fetched from API
  if (allSpecializations.length > 0) {
    const specFromAPI = allSpecializations.find(s => {
      const id = typeof s._id === 'object' ? s._id.$oid : s._id;
      return id === actualSpecId;
    });
    
    if (specFromAPI) {
      return specFromAPI.name || specFromAPI.title || 'Specialization';
    }
  }
  
  return actualSpecId;
};


import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { getImageUrl } from '../../utils/imageHelper';

const Users = () => {
  // State
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [specializations, setSpecializations] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [userToBlock, setUserToBlock] = useState(null);
  const [showUnblockModal, setShowUnblockModal] = useState(false);
  const [userToUnblock, setUserToUnblock] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  // Stats
  const [stats, setStats] = useState({
    totalHospitals: 0,
    totalClinics: 0,
    totalMedicals: 0,
    total: 0
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      let allUsers = [];

      if (roleFilter === 'all') {
        const [hospitals, clinics, medicals] = await Promise.all([
          userAPI.getAllHospitals(),
          userAPI.getAllClinics(),
          userAPI.getAllMedicals()
        ]);
        allUsers = [
          ...hospitals.data.data,
          ...clinics.data.data,
          ...medicals.data.data
        ];
        setStats({
          totalHospitals: hospitals.data.count,
          totalClinics: clinics.data.count,
          totalMedicals: medicals.data.count,
          total: hospitals.data.count + clinics.data.count + medicals.data.count
        });
      } else {
        const response = await userAPI.getByRole(roleFilter);
        allUsers = response.data.data;
      }

      setUsers(allUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  // Define filtered users based on Search and Status Filter
  // Define filtered users based on Search and Status Filter
  const filteredUsers = users.filter(user => {
    // Search filter
    const searchLower = searchTerm.toLowerCase().trim();
    const matchesSearch = 
      !searchLower ||
      user.name?.toLowerCase().includes(searchLower) ||
      user.uniqueID?.toLowerCase().includes(searchLower) ||
      user.phone?.toLowerCase().includes(searchLower) ||
      user.address?.city?.toLowerCase().includes(searchLower);

    // Status filter - treat undefined as true (Active)
    if (statusFilter === 'active') {
      return matchesSearch && user.isActive !== false;
    } else if (statusFilter === 'blocked') {
      return matchesSearch && user.isActive === false;
    }

    return matchesSearch;
  });

  const fetchSpecializations = async () => {
    try {
      const response = await specializationAPI.getAll();
      setSpecializations(response.data.data || []);
    } catch (error) {
      console.error('Error fetching specializations:', error);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchSpecializations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, statusFilter]);

  const handleViewDetails = async (user) => {
    try {
      // Fetch complete user details including gallery images
      const response = await userAPI.getById(user._id);
      if (response.data.success) {
        setSelectedUser(response.data.data);
        setShowDetailModal(true);
      } else {
        // Fallback to using the user object from list
        setSelectedUser(user);
        setShowDetailModal(true);
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      // Fallback to using the user object from list
      setSelectedUser(user);
      setShowDetailModal(true);
    }
  };

  const handleBlockUser = (user) => {
    setUserToBlock(user);
    setBlockReason('');
    setShowBlockModal(true);
  };

  const handleUnblockUser = (user) => {
    setUserToUnblock(user);
    setShowUnblockModal(true);
  };

  const confirmUnblockUser = async () => {
    if (!userToUnblock) return;
    
    try {
      const response = await userAPI.unblockUser(userToUnblock._id);
      if (response.data.success) {
        toast.success(`${userToUnblock.name} has been unblocked successfully`);
        setShowUnblockModal(false);
        setUserToUnblock(null);
        fetchUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to unblock user');
    }
  };

  const confirmBlockUser = async () => {
    if (!userToBlock) return;
    
    try {
      const response = await userAPI.blockUser(userToBlock._id, { reason: blockReason });
      if (response.data.success) {
        toast.success(`${userToBlock.name} has been blocked successfully`);
        setShowBlockModal(false);
        setUserToBlock(null);
        setBlockReason('');
        fetchUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to block user');
    }
  };



  const getRoleIcon = (role) => {
    switch (role) {
      case 'hospital':
        return <FiActivity size={20} className="text-primary" />;
      case 'clinic':
        return <FiBriefcase size={20} className="text-success" />;
      case 'medical':
        return <FiShoppingBag size={20} className="text-warning" />;
      default:
        return <FiUsers size={20} />;
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'hospital':
        return 'bg-primary';
      case 'clinic':
        return 'bg-success';
      case 'medical':
        return 'bg-warning';
      default:
        return 'bg-secondary';
    }
  };

  return (
    <div style={{ padding: '0.5rem', paddingTop: '0.5rem' }}>
      {/* Page Header */}
      <div className="card border-0 rounded-3 shadow-lg mb-3 text-white" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
        <div className="card-body p-2 p-md-3">
          <h2 className="fw-bold mb-1 d-flex align-items-center gap-2" style={{ fontSize: 'clamp(1.1rem, 4vw, 1.5rem)' }}>
            <FiUsers size={24} className="d-none d-sm-inline" />
            <FiUsers size={20} className="d-inline d-sm-none" />
            Healthcare Providers
          </h2>
          <p className="mb-0 opacity-75" style={{ fontSize: 'clamp(0.7rem, 2vw, 0.85rem)' }}>Hospitals, Clinics, and Medical Stores</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-0 mb-3">
        <div className="col-12 col-sm-6 col-md-3 col-lg-3 col-xl-3">
          <div className="card border-0 shadow-lg hover-lift rounded-3 h-100" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
            <div className="card-body p-0 text-white">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <p className="mb-1 opacity-75" style={{ fontSize: '0.8rem' }}>Total Providers</p>
                  <h5 className="fw-bold mb-0" style={{ fontSize: '1.75rem' }}>{stats.total}</h5>
                </div>
                <div className=" bg-white bg-opacity-25 rounded-3">
                  <FiUsers size={22} />
                </div>
              </div>
              <p className="mb-0 opacity-75" style={{ fontSize: '0.75rem' }}>All healthcare providers</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-3 col-lg-3 col-xl-3">
          <div className="card border-0 shadow-lg hover-lift rounded-3 h-100" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' }}>
            <div className="card-body p-0 text-white">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <p className="mb-1 opacity-75" style={{ fontSize: '0.8rem' }}>Hospitals</p>
                  <h5 className="fw-bold mb-0" style={{ fontSize: '1.75rem' }}>{stats.totalHospitals}</h5>
                </div>
                <div className="p-2 bg-white bg-opacity-25 rounded-3">
                  <FiActivity size={22} />
                </div>
              </div>
              <p className="mb-0 opacity-75" style={{ fontSize: '0.75rem' }}>Registered hospitals</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-3 col-lg-3 col-xl-3">
          <div className="card border-0 shadow-lg hover-lift rounded-3 h-100" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
            <div className="card-body p-0 text-white">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <p className="mb-1 opacity-75" style={{ fontSize: '0.8rem' }}>Clinics</p>
                  <h5 className="fw-bold mb-0" style={{ fontSize: '1.75rem' }}>{stats.totalClinics}</h5>
                </div>
                <div className="p-2 bg-white bg-opacity-25 rounded-3">
                  <FiBriefcase size={22} />
                </div>
              </div>
              <p className="mb-0 opacity-75" style={{ fontSize: '0.75rem' }}>Registered clinics</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-3 col-lg-3 col-xl-3">
          <div className="card border-0 shadow-lg hover-lift rounded-3 h-100" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
            <div className="card-body p-0 text-white">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <p className="mb-1 opacity-75" style={{ fontSize: '0.8rem' }}>Medical Stores</p>
                  <h5 className="fw-bold mb-0" style={{ fontSize: '1.75rem' }}>{stats.totalMedicals}</h5>
                </div>
                <div className="p-2 bg-white bg-opacity-25 rounded-3">
                  <FiShoppingBag size={22} />
                </div>
              </div>
              <p className="mb-0 opacity-75" style={{ fontSize: '0.75rem' }}>Registered stores</p>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card border-0 shadow-lg rounded-3 overflow-hidden">
        {/* Header with Search and Filter */}
        <div className="card-header bg-white border-bottom py-3 px-3">
          <div className="row align-items-center g-3">
            <div className="col-12 col-lg-3">
              <h6 className="fw-bold mb-0" style={{ fontSize: '1rem' }}>All Providers</h6>
              <div className="d-flex align-items-center gap-2 mt-1">
                <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25" style={{ fontSize: '0.75rem' }}>
                  Showing: {filteredUsers.length}
                </span>
                <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25" style={{ fontSize: '0.75rem' }}>
                  Total: {users.length}
                </span>
              </div>
            </div>
            <div className="col-12 col-md-4 col-lg-3">
              <div className="input-group">
                <span className="input-group-text bg-light border-0">
                  <FiSearch size={16} />
                </span>
                <input
                  type="text"
                  className="form-control border-0 bg-light"
                  placeholder="Search providers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ fontSize: '0.85rem' }}
                />
              </div>
            </div>
            <div className="col-12 col-md-4 col-lg-3">
              <select
                className="form-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{ fontSize: '0.85rem' }}
              >
                <option value="all">All Types</option>
                <option value="hospital">Hospitals</option>
                <option value="clinic">Clinics</option>
                <option value="medical">Medical Stores</option>
              </select>
            </div>
            <div className="col-12 col-lg-6">
              <div className="d-flex align-items-center gap-3">
                <div className="btn-group btn-group-sm bg-light p-1 rounded-3 shadow-sm border" role="group">
                  <button 
                    type="button" 
                    className={`btn px-3 rounded-2 ${statusFilter === 'all' ? 'btn-primary' : 'btn-outline-primary border-0'}`}
                    onClick={() => setStatusFilter('all')}
                    style={{ fontSize: '0.8rem', fontWeight: '600' }}
                  >
                    All Accounts
                  </button>
                  <button 
                    type="button" 
                    className={`btn px-3 rounded-2 ${statusFilter === 'active' ? 'btn-primary' : 'btn-outline-primary border-0'}`}
                    onClick={() => setStatusFilter('active')}
                    style={{ fontSize: '0.8rem', fontWeight: '600' }}
                  >
                    Active Only
                  </button>
                  <button 
                    type="button" 
                    className={`btn px-3 rounded-2 ${statusFilter === 'blocked' ? 'btn-primary' : 'btn-outline-primary border-0'}`}
                    onClick={() => setStatusFilter('blocked')}
                    style={{ fontSize: '0.8rem', fontWeight: '600' }}
                  >
                    Blocked Only
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.85rem', borderCollapse: 'collapse', border: '1px solid #dee2e6', minWidth: '1000px' }}>
            <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>S.No</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', minWidth: '200px' }}>Provider</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>Unique ID</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>Type</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', minWidth: '130px' }}>Phone</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', minWidth: '130px' }}>WhatsApp</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', minWidth: '150px' }}>Location</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>Doctors</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0 text-center" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>Status</th>
                <th className="py-3 px-3 fw-semibold text-uppercase text-muted border-0 text-center" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" className="text-center py-3">
                    <div className="spinner-border spinner-border-sm text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-muted mt-2 mb-0" style={{ fontSize: '0.7rem' }}>Loading providers...</p>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center py-3 text-muted">
                    <FiUsers size={32} className="mb-2 opacity-50" />
                    <p className="mb-0" style={{ fontSize: '0.75rem' }}>No providers found</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user._id}>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6', whiteSpace: 'nowrap' }}>
                      <span className="badge bg-primary text-white fw-medium" style={{ fontSize: '0.8rem', minWidth: '30px' }}>
                        {filteredUsers.indexOf(user) + 1}
                      </span>
                    </td>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6' }}>
                      <div className="d-flex align-items-center gap-2">
                        <div className="rounded-circle bg-white d-flex align-items-center justify-content-center"
                             style={{ width: '32px', height: '32px', minWidth: '32px', border: '1px solid #dee2e6' }}>
                          {user.images?.logo ? (
                            <img
                              src={getImageUrl(user.images.logo)}
                              alt={user.name}
                              className="rounded-circle"
                              style={{ width: '32px', height: '32px', objectFit: 'cover' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <span className="fw-bold text-primary" style={{ fontSize: '0.9rem', display: user.images?.logo ? 'none' : 'block' }}>
                            {user.name?.charAt(0).toUpperCase() || 'U'}
                          </span>
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="fw-semibold" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>{user.name || 'Unknown'}</div>
                          <div className="text-muted text-truncate" style={{ fontSize: '0.65rem', maxWidth: '150px' }}>{user.email || 'N/A'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6', whiteSpace: 'nowrap' }}>
                      <span className="badge bg-light text-dark border" style={{ fontSize: '0.65rem', fontWeight: '500', fontFamily: 'monospace' }}>
                        {user.uniqueID || 'N/A'}
                      </span>
                    </td>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6', whiteSpace: 'nowrap' }}>
                      <span className={`badge ${getRoleBadgeColor(user.role)} px-2 py-1 d-inline-flex align-items-center gap-1`} style={{ fontSize: '0.65rem' }}>
                        {getRoleIcon(user.role)}
                        {user.role?.charAt(0).toUpperCase() + user.role?.slice(1)}
                      </span>
                    </td>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6' }}>
                      <div style={{ fontSize: '0.7rem' }}>
                        <div className="d-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
                          <FiPhone size={12} />
                          <span>{user.phone || 'N/A'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6' }}>
                      <div style={{ fontSize: '0.7rem' }}>
                        <div className="d-flex align-items-center gap-1 text-success" style={{ whiteSpace: 'nowrap' }}>
                          <FiPhone size={12} />
                          <span>{user.whatsappNumber || 'N/A'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6' }}>
                      <div style={{ fontSize: '0.7rem' }}>
                        <div className="d-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
                          <FiMapPin size={12} />
                          <span>{user.address?.city || 'N/A'}, {user.address?.state || 'N/A'}</span>
                        </div>
                        {user.address?.pincode && (
                          <div className="text-muted" style={{ fontSize: '0.65rem' }}>{user.address.pincode}</div>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6', whiteSpace: 'nowrap' }}>
                      <div className="d-flex align-items-center gap-1 justify-content-center">
                        <FiUsers size={14} className="text-primary" />
                        <span className="fw-semibold text-primary" style={{ fontSize: '0.75rem' }}>
                          {user.role === 'hospital' 
                            ? (user.hospitalDetails?.doctors?.length || 0)
                            : user.role === 'clinic'
                            ? (user.clinicDetails?.doctors?.length || 0)
                            : 'N/A'
                          }
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center" style={{ verticalAlign: 'middle', borderRight: '1px solid #dee2e6', whiteSpace: 'nowrap' }}>
                      {user.isActive ? (
                        <span className="badge" style={{ backgroundColor: '#00FF00', color: '#000000', fontSize: '0.7rem', padding: '4px 8px' }}>
                          <FiCheckCircle size={10} className="me-1" />
                          Active
                        </span>
                      ) : (
                        <span className="badge" style={{ backgroundColor: '#FFFF00', color: '#000000', fontSize: '0.7rem', padding: '4px 8px' }}>
                          <FiShieldOff size={10} className="me-1" />
                          Blocked
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center" style={{ verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                      <div className="d-flex justify-content-center gap-1">
                        <button
                          className="btn btn-sm btn-outline-primary px-2 py-1"
                          onClick={() => handleViewDetails(user)}
                          style={{ fontSize: '0.7rem' }}
                          title="View Details"
                        >
                          <FiEye size={12} />
                        </button>
                        {user.isActive ? (
                          <button
                            onClick={() => handleBlockUser(user)}
                            className="btn btn-sm btn-outline-warning px-2 py-1"
                            style={{ fontSize: '0.7rem' }}
                            title="Block User"
                          >
                            <FiShieldOff size={12} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUnblockUser(user)}
                            className="btn btn-sm btn-outline-success px-2 py-1"
                            style={{ fontSize: '0.7rem' }}
                            title="Unblock User"
                          >
                            <FiShield size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provider Details Modal */}
      {showDetailModal && selectedUser && (
        <div 
          className="modal fade show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.5)',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: '30px 0',
            overflowY: 'auto',
            zIndex: 1050
          }} 
          onClick={() => setShowDetailModal(false)}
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
              <div className="modal-header border-0 py-3 rounded-top-4" style={{ flexShrink: 0, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                <h5 className="fw-bold d-flex align-items-center gap-2" style={{ color: '#ffc107 !important', textShadow: '0 2px 4px rgba(0,0,0,0.3)', margin: 0, fontSize: '1.4rem' }}>
                  <FiUsers size={24} style={{ color: '#ffc107' }} />
                  <span style={{ color: '#ffc107', fontSize: '1.4rem' }}>Healthcare Provider Details</span>
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    background: '#ffc107',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#ffb300'}
                  onMouseLeave={(e) => e.target.style.background = '#ffc107'}
                  aria-label="Close"
                >
                  <FiX size={24} style={{ color: '#000' }} />
                </button>
              </div>

              <div className="modal-body p-0" style={{ overflowY: 'auto', flex: 1 }}>
                
                {/* Provider Basic Information */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 px-4 py-3 border-bottom">
                    <h6 className="mb-0 fw-bold d-flex align-items-center gap-2" style={{ color: '#0d47a1' }}>
                      <FiBriefcase size={18} />
                      Provider Information
                    </h6>
                  </div>
                  <table className="table table-bordered mb-0">
                    <tbody>
                      <tr>
                        <td className="bg-light fw-semibold" style={{ width: '25%' }}>Provider Name</td>
                        <td className="fw-semibold">{selectedUser.name || 'N/A'}</td>
                        <td className="bg-light fw-semibold" style={{ width: '25%' }}>Provider Type</td>
                        <td>
                          <span className={`badge ${getRoleBadgeColor(selectedUser.role)}`}>
                            {selectedUser.role?.charAt(0).toUpperCase() + selectedUser.role?.slice(1)}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Email</td>
                        <td>{selectedUser.email || 'N/A'}</td>
                        <td className="bg-light fw-semibold">Phone</td>
                        <td>{selectedUser.phone || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">WhatsApp Number</td>
                        <td colSpan="3">
                          {selectedUser.whatsappNumber ? (
                            <span className="text-success">{selectedUser.whatsappNumber}</span>
                          ) : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Website</td>
                        <td colSpan="3">
                          {selectedUser.website ? (
                            <a href={selectedUser.website} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-none">
                              {selectedUser.website}
                            </a>
                          ) : 'N/A'}
                        </td>
                      </tr>
                      {selectedUser.description && (
                        <tr>
                          <td className="bg-light fw-semibold">Description</td>
                          <td colSpan="3">{selectedUser.description}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Address Information */}
                <div className="mb-0">
                  <div className="bg-success bg-opacity-10 px-4 py-3 border-bottom border-top">
                    <h6 className="mb-0 fw-bold text-success d-flex align-items-center gap-2">
                      <FiMapPin size={18} />
                      Address & Location
                    </h6>
                  </div>
                  <table className="table table-bordered mb-0">
                    <tbody>
                      <tr>
                        <td className="bg-light fw-semibold" style={{ width: '25%' }}>Street Address</td>
                        <td colSpan="3">
                          {selectedUser.address?.street || 'N/A'}
                          {selectedUser.address?.landmark && ` (${selectedUser.address.landmark})`}
                        </td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">City</td>
                        <td>{selectedUser.address?.city || 'N/A'}</td>
                        <td className="bg-light fw-semibold" style={{ width: '25%' }}>State</td>
                        <td>{selectedUser.address?.state || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Pincode</td>
                        <td colSpan="3">{selectedUser.address?.pincode || 'N/A'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Hospital Details */}
                {selectedUser.role === 'hospital' && (
                  <div className="mb-0">
                    <div className="bg-info bg-opacity-10 px-4 py-3 border-bottom border-top">
                      <h6 className="mb-0 fw-bold text-info d-flex align-items-center gap-2">
                        <FiActivity size={18} />
                        Hospital Details
                      </h6>
                    </div>
                    <table className="table table-bordered mb-0">
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '25%' }}>Total Beds</td>
                          <td>{selectedUser.hospitalDetails?.totalBeds || '0'}</td>
                          <td className="bg-light fw-semibold" style={{ width: '25%' }}>ICU Beds</td>
                          <td>{selectedUser.hospitalDetails?.icuBeds || '0'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Established Year</td>
                          <td>{selectedUser.hospitalDetails?.establishedYear || 'N/A'}</td>
                          <td className="bg-light fw-semibold">Registration Number</td>
                          <td>{selectedUser.hospitalDetails?.registrationNumber || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Services</td>
                          <td colSpan="3">
                            <div className="d-flex gap-2">
                              {selectedUser.hospitalDetails?.emergencyServices && (
                                <span className="badge bg-success">Emergency Services</span>
                              )}
                              {selectedUser.hospitalDetails?.ambulanceService && (
                                <span className="badge bg-info">Ambulance Service</span>
                              )}
                              {!selectedUser.hospitalDetails?.emergencyServices && !selectedUser.hospitalDetails?.ambulanceService && 'N/A'}
                            </div>
                          </td>
                        </tr>
                        {selectedUser.hospitalDetails?.specializations?.length > 0 && (
                          <tr>
                            <td className="bg-light fw-semibold">Specializations</td>
                            <td colSpan="3">
                              <div className="d-flex flex-wrap gap-2">
                                {selectedUser.hospitalDetails.specializations.map((spec, idx) => {
                                  const specId = typeof spec === 'object' ? (spec.$oid || spec._id) : spec;
                                  const specName = specializations.find(s => {
                                    const sId = typeof s._id === 'object' ? s._id.$oid : s._id;
                                    return sId === specId;
                                  })?.name || (typeof spec === 'object' ? (spec.name || spec.title) : spec);
                                  
                                  return (
                                    <span key={idx} className="badge bg-primary">
                                      {specName}
                                    </span>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                        {selectedUser.hospitalDetails?.facilities?.length > 0 && (
                          <tr>
                            <td className="bg-light fw-semibold">Facilities</td>
                            <td colSpan="3">
                              <div className="d-flex flex-wrap gap-2">
                                {selectedUser.hospitalDetails.facilities.map((facility, idx) => (
                                  <span key={idx} className="badge bg-success">
                                    <FiCheckCircle className="me-1" size={12} />
                                    {facility.name || facility}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Clinic Details */}
                {selectedUser.role === 'clinic' && (
                  <div className="mb-0">
                    <div className="bg-info bg-opacity-10 px-4 py-3 border-bottom border-top">
                      <h6 className="mb-0 fw-bold text-info d-flex align-items-center gap-2">
                        <FiActivity size={18} />
                        Clinic Details
                      </h6>
                    </div>
                    <table className="table table-bordered mb-0">
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '25%' }}>Clinic Type</td>
                          <td>{selectedUser.clinicDetails?.clinicType || 'N/A'}</td>
                          <td className="bg-light fw-semibold" style={{ width: '25%' }}>Established Year</td>
                          <td>{selectedUser.clinicDetails?.establishedYear || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Registration Number</td>
                          <td colSpan="3">{selectedUser.clinicDetails?.registrationNumber || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Home Visit</td>
                          <td>
                            {selectedUser.clinicDetails?.homeVisitAvailable ? (
                              <span className="badge bg-success">Available - ?{selectedUser.clinicDetails.homeVisitCharges}</span>
                            ) : (
                              <span className="badge bg-secondary">Not Available</span>
                            )}
                          </td>
                          <td className="bg-light fw-semibold">Online Consultation</td>
                          <td>
                            {selectedUser.clinicDetails?.onlineConsultation ? (
                              <span className="badge bg-success">Available - ?{selectedUser.clinicDetails.onlineConsultationFee}</span>
                            ) : (
                              <span className="badge bg-secondary">Not Available</span>
                            )}
                          </td>
                        </tr>
                        {selectedUser.clinicDetails?.specialities?.length > 0 && (
                          <tr>
                            <td className="bg-light fw-semibold">Specialities</td>
                            <td colSpan="3">
                              <div className="d-flex flex-wrap gap-2">
                                {selectedUser.clinicDetails.specialities.map((spec, idx) => {
                                  const specId = typeof spec === 'object' ? (spec.$oid || spec._id) : spec;
                                  const specName = specializations.find(s => {
                                    const sId = typeof s._id === 'object' ? s._id.$oid : s._id;
                                    return sId === specId;
                                  })?.name || (typeof spec === 'object' ? (spec.name || spec.title) : spec);
                                  
                                  return (
                                    <span key={idx} className="badge bg-primary">
                                      {specName}
                                    </span>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Medical Store Details */}
                {selectedUser.role === 'medical' && (
                  <div className="mb-0">
                    <div className="bg-info bg-opacity-10 px-4 py-3 border-bottom border-top">
                      <h6 className="mb-0 fw-bold text-info d-flex align-items-center gap-2">
                        <FiShoppingBag size={18} />
                        Medical Store Details
                      </h6>
                    </div>
                    <table className="table table-bordered mb-0">
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '25%' }}>License Number</td>
                          <td>{selectedUser.medicalDetails?.licenseNumber || 'N/A'}</td>
                          <td className="bg-light fw-semibold" style={{ width: '25%' }}>Drug License</td>
                          <td>{selectedUser.medicalDetails?.drugLicenseNumber || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">GST Number</td>
                          <td colSpan="3">{selectedUser.medicalDetails?.gstNumber || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Delivery Available</td>
                          <td>
                            {selectedUser.medicalDetails?.deliveryAvailable ? (
                              <span className="badge bg-success">Within {selectedUser.medicalDetails.deliveryRadius} km - ?{selectedUser.medicalDetails?.deliveryCharges || 0}</span>
                            ) : (
                              <span className="badge bg-secondary">Not Available</span>
                            )}
                          </td>
                          <td className="bg-light fw-semibold">Generic Medicines</td>
                          <td>
                            {selectedUser.medicalDetails?.genericMedicinesAvailable ? (
                              <span className="badge bg-success">Available</span>
                            ) : (
                              <span className="badge bg-secondary">Not Available</span>
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Discount</td>
                          <td>
                            <span className="badge bg-success">{selectedUser.medicalDetails?.discountPercentage || 0}%</span>
                          </td>
                          <td className="bg-light fw-semibold">Delivery Charges</td>
                          <td>?{selectedUser.medicalDetails?.deliveryCharges || 0}</td>
                        </tr>
                        {selectedUser.medicalDetails?.pharmacist && (
                          <>
                            <tr>
                              <td className="bg-light fw-semibold">Pharmacist Name</td>
                              <td>{selectedUser.medicalDetails.pharmacist.name || 'N/A'}</td>
                              <td className="bg-light fw-semibold">Registration Number</td>
                              <td>{selectedUser.medicalDetails.pharmacist.registrationNumber || 'N/A'}</td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Doctors List */}
                {(selectedUser.role === 'hospital' || selectedUser.role === 'clinic') && 
                 ((selectedUser.role === 'hospital' && selectedUser.hospitalDetails?.doctors?.length > 0) ||
                  (selectedUser.role === 'clinic' && selectedUser.clinicDetails?.doctors?.length > 0)) && (
                  <div className="mb-0">
                    <div className="bg-warning bg-opacity-10 px-4 py-3 border-bottom border-top">
                      <h6 className="mb-0 fw-bold d-flex align-items-center gap-2" style={{ color: '#856404' }}>
                        <FiActivity size={18} />
                        Doctors ({(selectedUser.role === 'hospital' ? selectedUser.hospitalDetails.doctors : selectedUser.clinicDetails.doctors).length})
                      </h6>
                    </div>
                    <div className="p-4">
                      <div className="row g-3">
                        {(selectedUser.role === 'hospital' 
                          ? selectedUser.hospitalDetails.doctors 
                          : selectedUser.clinicDetails.doctors
                        ).map((doctor, idx) => (
                          <div key={idx} className="col-md-6 col-lg-4">
                            <div className="card border shadow-sm h-100">
                              <div className="card-body">
                                <div className="d-flex align-items-center gap-2 mb-3">
                                  {doctor.photo ? (
                                    <img 
                                      src={getImageUrl(doctor.photo)} 
                                      alt={doctor.name}
                                      className="rounded-circle"
                                      style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                                      onError={(e) => {
                                        e.target.style.display = 'none';
                                        e.target.nextElementSibling.style.display = 'flex';
                                      }}
                                    />
                                  ) : null}
                                  <div 
                                    style={{ 
                                      display: doctor.photo ? 'none' : 'flex',
                                      width: '50px', 
                                      height: '50px',
                                      borderRadius: '50%',
                                      background: '#f0f0f0',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '1.2rem',
                                      fontWeight: 'bold',
                                      color: '#667eea'
                                    }}
                                  >
                                    {doctor.name?.charAt(0)?.toUpperCase() || 'D'}
                                  </div>
                                  <div className="flex-grow-1">
                                    <h6 className="mb-0 fw-bold">{doctor.name}</h6>
                                    <small className="text-muted">
                                      {getSpecializationName(
                                        doctor.specialization,
                                        selectedUser.role === 'hospital' 
                                          ? selectedUser.hospitalDetails?.specializations 
                                          : selectedUser.clinicDetails?.specialities,
                                        specializations
                                      )}
                                    </small>
                                  </div>
                                </div>
                                <div className="small">
                                  <div className="d-flex justify-content-between mb-1">
                                    <span className="text-muted">Degrees:</span>
                                    <span className="fw-semibold">{doctor.degrees?.join(', ') || 'N/A'}</span>
                                  </div>
                                  <div className="d-flex justify-content-between mb-1">
                                    <span className="text-muted">Experience:</span>
                                    <span className="fw-semibold">{doctor.experience || 0} years</span>
                                  </div>
                                  <div className="d-flex justify-content-between mb-1">
                                    <span className="text-muted">Fee:</span>
                                    <span className="fw-semibold text-success">?{doctor.consultationFee || 0}</span>
                                  </div>
                                  <div className="d-flex justify-content-between">
                                    <span className="text-muted">Status:</span>
                                    <span className={`badge ${doctor.isActive !== false ? 'bg-success' : 'bg-secondary'}`}>
                                      {doctor.isActive !== false ? 'Active' : 'Inactive'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Service Discounts */}
                {selectedUser.serviceDiscounts && selectedUser.serviceDiscounts.length > 0 && (
                  <div className="mb-0">
                    <div className="bg-danger bg-opacity-10 px-4 py-3 border-bottom border-top">
                      <h6 className="mb-0 fw-bold text-danger d-flex align-items-center gap-2">
                        <FiPercent size={18} />
                        Service Discounts ({selectedUser.serviceDiscounts.length})
                      </h6>
                    </div>
                    <div className="p-4">
                      <div className="row g-3">
                        {selectedUser.serviceDiscounts.map((discount, idx) => (
                          <div key={idx} className="col-md-6 col-lg-4">
                            <div className="card border shadow-sm h-100">
                              <div className="card-body">
                                <div className="d-flex justify-content-between align-items-start mb-2">
                                  <h6 className="fw-bold mb-0">{discount.serviceName || 'Service'}</h6>
                                  <span className={`badge ${discount.isActive ? 'bg-success' : 'bg-secondary'}`}>
                                    {discount.isActive ? 'Active' : 'Inactive'}
                                  </span>
                                </div>
                                <div className="text-center py-2 mb-2 bg-light rounded">
                                  <div className="h4 fw-bold text-success mb-0">{discount.discountPercentage || 0}%</div>
                                  <small className="text-muted">Discount</small>
                                </div>
                                <p className="small text-muted mb-0">{discount.description || 'No description'}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Images & Media */}
                <div className="mb-0">
                  <div className="bg-secondary bg-opacity-10 px-4 py-3 border-bottom border-top">
                    <h6 className="mb-0 fw-bold text-secondary d-flex align-items-center gap-2">
                      <FiImage size={18} />
                      Images & Media
                    </h6>
                  </div>
                  <div className="p-4">
                    <div className="row g-3">
                      {/* Logo */}
                      <div className="col-md-4">
                        <div className="card border h-100">
                          <div className="card-body text-center">
                            <h6 className="fw-bold mb-3">Logo</h6>
                            {selectedUser.images?.logo ? (
                              <img 
                                src={getImageUrl(selectedUser.images.logo)} 
                                alt="Logo" 
                                className="img-fluid rounded"
                                style={{ maxHeight: '120px', objectFit: 'contain', cursor: 'pointer' }}
                                onClick={() => window.open(getImageUrl(selectedUser.images.logo), '_blank')}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextElementSibling.style.display = 'block';
                                }}
                              />
                            ) : null}
                            <div style={{ display: selectedUser.images?.logo ? 'none' : 'block' }} className="text-muted">
                              <FiImage size={48} className="opacity-50 mb-2" />
                              <p className="small mb-0">No logo</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Banner */}
                      <div className="col-md-8">
                        <div className="card border h-100">
                          <div className="card-body">
                            <h6 className="fw-bold mb-3">Banner</h6>
                            {selectedUser.images?.banner ? (
                              <img 
                                src={getImageUrl(selectedUser.images.banner)} 
                                alt="Banner" 
                                className="img-fluid rounded"
                                style={{ maxHeight: '120px', width: '100%', objectFit: 'cover', cursor: 'pointer' }}
                                onClick={() => window.open(getImageUrl(selectedUser.images.banner), '_blank')}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextElementSibling.style.display = 'block';
                                }}
                              />
                            ) : null}
                            <div style={{ display: selectedUser.images?.banner ? 'none' : 'block' }} className="text-muted text-center">
                              <FiImage size={48} className="opacity-50 mb-2" />
                              <p className="small mb-0">No banner</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Gallery */}
                      {selectedUser.images?.gallery?.length > 0 && (
                        <div className="col-12">
                          <div className="card border">
                            <div className="card-body">
                              <h6 className="fw-bold mb-3">Gallery ({selectedUser.images.gallery.length} images)</h6>
                              <div className="row g-2">
                                {selectedUser.images.gallery.map((img, idx) => {
                                  // Fix backslashes to forward slashes
                                  const fixedUrl = img.url ? img.url.replace(/\\/g, '/') : '';
                                  const imageUrl = getImageUrl(fixedUrl);
                                  console.log(`Gallery ${idx}:`, 'DB:', img.url, 'Fixed:', fixedUrl, 'Final:', imageUrl);
                                  return (
                                    <div key={idx} className="col-md-2">
                                      <div className="position-relative" style={{ height: '80px', cursor: 'pointer' }} onClick={() => setSelectedImage({...img, url: fixedUrl})}>
                                        <img 
                                          src={imageUrl} 
                                          alt={img.caption || `Gallery ${idx + 1}`} 
                                          className="img-fluid rounded"
                                          style={{ height: '100%', width: '100%', objectFit: 'cover' }}
                                        />
                                        {img.caption && (
                                          <div className="position-absolute bottom-0 start-0 end-0 bg-dark bg-opacity-50 text-white text-center" style={{ fontSize: '0.65rem', padding: '2px' }}>
                                            <div className="text-truncate">{img.caption}</div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      {/* Certificates */}
                      {selectedUser.images?.certificates?.length > 0 && (
                        <div className="col-12">
                          <div className="card border">
                            <div className="card-body">
                              <h6 className="fw-bold mb-3">
                                <FiAward className="me-2" />
                                Certificates ({selectedUser.images.certificates.length})
                              </h6>
                              <div className="d-flex flex-wrap gap-2">
                                {selectedUser.images.certificates.map((cert, idx) => (
                                  <button
                                    key={idx}
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() => window.open(getImageUrl(cert.url), '_blank')}
                                  >
                                    <FiEye className="me-1" />
                                    {cert.name || `Certificate ${idx + 1}`}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

              </div>

              <div className="modal-footer border-0 bg-light rounded-bottom-4" style={{ flexShrink: 0 }}>
                <button 
                  className="btn btn-secondary px-4" 
                  onClick={() => setShowDetailModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {selectedImage && (
        <div 
          className="modal fade show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.85)',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1060
          }} 
          onClick={() => setSelectedImage(null)}
        >
          <div 
            className="position-relative d-flex flex-column align-items-center"
            style={{ maxWidth: '800px', maxHeight: '85vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn-close btn-close-white mb-3"
              style={{ 
                alignSelf: 'flex-end',
                fontSize: '1.2rem',
                opacity: 1,
                filter: 'brightness(0) invert(1)'
              }}
              onClick={() => setSelectedImage(null)}
            ></button>
            <img 
              src={getImageUrl(selectedImage.url)} 
              alt={selectedImage.caption || 'Gallery Image'}
              className="rounded shadow-lg"
              style={{ 
                maxHeight: '70vh', 
                maxWidth: '100%', 
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block'
              }}
            />
            {selectedImage.caption && (
              <div className="text-center mt-3 text-white">
                <h5>{selectedImage.caption}</h5>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Block User Modal */}
      {showBlockModal && userToBlock && (
        <div 
          className="modal fade show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.7)', 
            zIndex: 1060 
          }}
          onClick={() => setShowBlockModal(false)}
        >
          <div 
            className="modal-dialog modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 shadow-lg border-0 overflow-hidden">
              <div className="modal-header bg-danger text-white border-0">
                <div>
                  <h5 className="modal-title fw-bold mb-1">
                    <FiShieldOff size={24} className="me-2" />
                    Block Healthcare Provider
                  </h5>
                  <p className="mb-0 small opacity-90">This action will restrict access for this user</p>
                </div>
                <button 
                  type="button" 
                  className="btn-close btn-close-white"
                  onClick={() => setShowBlockModal(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="alert alert-warning border-0 d-flex align-items-start gap-3 mb-4">
                  <FiShieldOff size={24} className="flex-shrink-0 mt-1" />
                  <div>
                    <h6 className="fw-bold mb-2">You are about to block: {userToBlock.name}</h6>
                    <p className="mb-0 small">
                      This user will no longer be able to access the platform. This action can be reversed later.
                    </p>
                  </div>
                </div>
                <div className="mb-0">
                  <label className="form-label fw-semibold">
                    Reason for blocking <span className="text-danger">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Enter reason for blocking this provider..."
                    style={{ borderRadius: '8px' }}
                  />
                  <div className="form-text">This reason will be logged for administrative purposes.</div>
                </div>
              </div>
              <div className="modal-footer border-0 d-flex gap-2 p-4">
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3"
                  onClick={() => setShowBlockModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-danger px-4 rounded-3 d-flex align-items-center gap-2"
                  onClick={confirmBlockUser}
                  disabled={!blockReason.trim()}
                >
                  <FiShieldOff size={16} />
                  Block Provider
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unblock User Modal */}
      {showUnblockModal && userToUnblock && (
        <div 
          className="modal fade show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.7)', 
            zIndex: 1060 
          }}
          onClick={() => setShowUnblockModal(false)}
        >
          <div 
            className="modal-dialog modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 shadow-lg border-0 overflow-hidden">
              <div className="modal-header bg-success text-white border-0">
                <div>
                  <h5 className="modal-title fw-bold mb-1">
                    <FiShield size={24} className="me-2" />
                    Unblock Healthcare Provider
                  </h5>
                  <p className="mb-0 small opacity-90">Restore access for this user</p>
                </div>
                <button 
                  type="button" 
                  className="btn-close btn-close-white"
                  onClick={() => setShowUnblockModal(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="alert alert-success border-0 d-flex align-items-start gap-3 mb-0">
                  <FiShield size={24} className="flex-shrink-0 mt-1" />
                  <div>
                    <h6 className="fw-bold mb-2">You are about to unblock: {userToUnblock.name}</h6>
                    <p className="mb-0 small">
                      This user will regain full access to the platform and can use all features.
                    </p>
                  </div>
                </div>
              </div>
              <div className="modal-footer border-0 d-flex gap-2 p-4">
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3"
                  onClick={() => setShowUnblockModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-success px-4 rounded-3 d-flex align-items-center gap-2"
                  onClick={confirmUnblockUser}
                >
                  <FiShield size={16} />
                  Unblock Provider
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;