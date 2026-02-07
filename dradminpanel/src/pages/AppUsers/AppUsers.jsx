import { useEffect, useState } from 'react';
import { appUserAPI, BASE_IMAGE_URL } from '../../config/api';
import { FiSearch, FiEye, FiDownload, FiUsers, FiUserCheck, FiUserX, FiShield, FiShieldOff, FiEdit } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const AppUsers = () => {
  const [allUsers, setAllUsers] = useState([]); // Store all fetched users
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [userToBlock, setUserToBlock] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    phone: '',
    whatsappNumber: '',
    aadharNumber: '',
    plainPassword: ''
  });
  const [showUnblockModal, setShowUnblockModal] = useState(false);
  const [userToUnblock, setUserToUnblock] = useState(null);

  // Add responsive styles for modal
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @media (max-width: 767px) {
        .modal .p-3 {
          padding: 0.5rem !important;
        }
        .modal .card-body {
          padding: 0.75rem !important;
        }
        .modal .card-header {
          padding: 0.5rem 0.75rem !important;
        }
        .modal .badge {
          font-size: 0.7rem !important;
          padding: 0.2rem 0.4rem !important;
        }
        .modal .fw-bold {
          font-size: 0.8rem !important;
        }
        .modal h6 {
          font-size: 0.9rem !important;
        }
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  // Fetch users on page change
  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // Apply client-side search filter
  useEffect(() => {
    const filtered = filterUsers(allUsers, searchTerm);
    setUsers(filtered);
    setTotalUsers(filtered.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, allUsers]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await appUserAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Silently fail - stats are optional
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      // Smooth scroll to top when changing pages
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      const params = {
        page: currentPage,
        limit: 20
      };
      const response = await appUserAPI.getAll(params);
      if (response.data.success) {
        const fetchedUsers = response.data.data || [];
        setAllUsers(fetchedUsers);
        
        // Apply client-side filtering
        const filtered = filterUsers(fetchedUsers, searchTerm);
        setUsers(filtered);
        setTotalPages(response.data.pages || 1);
        setTotalUsers(filtered.length);
      } else {
        toast.error('Failed to fetch users');
        setAllUsers([]);
        setUsers([]);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch users';
      toast.error(errorMessage);
      console.error('Error fetching users:', error);
      setAllUsers([]);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Client-side filter function
  const filterUsers = (userList, term) => {
    if (!term.trim()) return userList;
    
    const searchLower = term.toLowerCase().trim();
    
    return userList.filter(user => {
      // Search in multiple fields
      const matchName = user.name?.toLowerCase().includes(searchLower);
      const matchEmail = user.email?.toLowerCase().includes(searchLower);
      const matchPhone = user.phone?.toLowerCase().includes(searchLower);
      const matchReferral = user.referralCode?.toLowerCase().includes(searchLower);
      const matchPincode = user.address?.pincode?.toLowerCase().includes(searchLower);
      const matchCity = user.address?.city?.toLowerCase().includes(searchLower);
      const matchState = user.address?.state?.toLowerCase().includes(searchLower);
      const matchDisease = user.diseases?.some(disease => 
        disease.toLowerCase().includes(searchLower)
      );
      
      return matchName || matchEmail || matchPhone || matchReferral || 
             matchPincode || matchCity || matchState || matchDisease;
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    
    try {
      const response = await appUserAPI.delete(id);
      if (response.data.success) {
        toast.success('User deleted successfully');
        fetchUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete user');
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
      const response = await appUserAPI.unblockUser(userToUnblock._id);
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
      const response = await appUserAPI.blockUser(userToBlock._id, { reason: blockReason });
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

  const handleEdit = async (id) => {
    try {
      const response = await appUserAPI.getById(id);
      if (response.data.success) {
        const user = response.data.data;
        setSelectedUser(user);
        setEditFormData({
          name: user.name || '',
          phone: user.phone || '',
          whatsappNumber: user.whatsappNumber || '',
          aadharNumber: user.aadharNumber || '',
          plainPassword: user.plainPassword || ''
        });
        setShowEditModal(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch user details');
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    try {
      const response = await appUserAPI.update(selectedUser._id, editFormData);
      if (response.data.success) {
        toast.success('User updated successfully');
        setShowEditModal(false);
        setSelectedUser(null);
        fetchUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user');
    }
  };

  const handleView = async (id) => {
    try {
      const response = await appUserAPI.getById(id);
      if (response.data.success) {
        setSelectedUser(response.data.data);
        setShowViewModal(true);
      }
    } catch (error) {
      toast.error('Failed to fetch user details');
    }
  };

  const handleExportToExcel = async () => {
    try {
      // Dynamically import xlsx
      const XLSX = await import('xlsx');
      
      if (users.length === 0) {
        toast.error('No users to export');
        return;
      }

      toast.loading('Generating Excel file...');

      // Format data for Excel with comprehensive information
      const excelData = users.map((user, index) => ({
        'S.No': (currentPage - 1) * 20 + index + 1,
        'Name': user.name || 'N/A',
        'Father/Husband Name': user.fatherOrHusbandName || 'N/A',
        'Email': user.email || 'N/A',
        'Phone': user.phone || 'N/A',
        'Password': user.plainPassword || 'N/A',
        'Gender': user.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : 'N/A',
        'Age': user.age || 'N/A',
        'Date of Birth': user.dateOfBirth ? format(new Date(user.dateOfBirth), 'dd-MMM-yyyy') : 'N/A',
        'Blood Group': user.bloodGroup || 'N/A',
        'Aadhar Number': user.aadharNumber || 'N/A',
        'Referral Code': user.referralCode || 'N/A',
        'Status': user.isActive ? 'Active' : 'Inactive',
        'Verified': user.isVerified ? 'Yes' : 'No',
        'City': user.address?.city || 'N/A',
        'State': user.address?.state || 'N/A',
        'Pincode': user.address?.pincode || 'N/A',
        'Full Address': user.address?.fullAddress || 'N/A',
        'Emergency Contact Name': user.emergencyContact?.name || 'N/A',
        'Emergency Contact Phone': user.emergencyContact?.phone || 'N/A',
        'Emergency Contact Relation': user.emergencyContact?.relation || 'N/A',
        'Diseases': user.diseases?.join(', ') || 'None',
        'Medical History': user.medicalHistory || 'N/A',
        'Children Count': user.children?.length || 0,
        'Wallet coins': user.wallet?.totalcoins || 0,
        'Locked coins': user.wallet?.lockedcoins || 0,
        'Lifetime Earned': user.wallet?.lifetimeEarned || 0,
        'Lifetime Spent': user.wallet?.lifetimeSpent || 0,
        'Registered On': user.createdAt ? format(new Date(user.createdAt), 'dd-MMM-yyyy hh:mm a') : 'N/A',
        'Last Updated': user.updatedAt ? format(new Date(user.updatedAt), 'dd-MMM-yyyy hh:mm a') : 'N/A'
      }));

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(excelData);

      // Set column widths for better readability
      worksheet['!cols'] = [
        { wch: 6 },   // S.No
        { wch: 20 },  // Name
        { wch: 20 },  // Father/Husband Name
        { wch: 28 },  // Email
        { wch: 15 },  // Phone
        { wch: 12 },  // Password
        { wch: 10 },  // Gender
        { wch: 6 },   // Age
        { wch: 15 },  // Date of Birth
        { wch: 12 },  // Blood Group
        { wch: 15 },  // Aadhar
        { wch: 12 },  // Referral Code
        { wch: 10 },  // Status
        { wch: 10 },  // Verified
        { wch: 15 },  // City
        { wch: 15 },  // State
        { wch: 10 },  // Pincode
        { wch: 35 },  // Full Address
        { wch: 22 },  // Emergency Contact Name
        { wch: 17 },  // Emergency Contact Phone
        { wch: 18 },  // Emergency Contact Relation
        { wch: 28 },  // Diseases
        { wch: 32 },  // Medical History
        { wch: 13 },  // Children Count
        { wch: 12 },  // Wallet coins
        { wch: 12 },  // Locked coins
        { wch: 15 },  // Lifetime Earned
        { wch: 15 },  // Lifetime Spent
        { wch: 22 },  // Registered On
        { wch: 22 }   // Last Updated
      ];

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'App Users');

      // Generate filename with date and search term
      const date = format(new Date(), 'yyyy-MM-dd');
      const searchText = searchTerm ? `_${searchTerm.replace(/[^a-zA-Z0-9]/g, '_')}` : '';
      const filename = `app_users${searchText}_page${currentPage}_${date}.xlsx`;

      // Write and download file
      XLSX.writeFile(workbook, filename);

      toast.dismiss();
      toast.success(`Excel file downloaded successfully! (${users.length} users)`);

    } catch (error) {
      toast.dismiss();
      toast.error('Failed to generate Excel file');
      console.error('Export error:', error);
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  return (
    <div className="container-fluid p-2 p-md-4 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-3 mb-md-4 text-white" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
        <div className="card-body p-3 p-md-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
            <div>
              <h2 className="mb-2 fw-bold fs-4 fs-md-3">
                <FiUsers className="me-2" />
                App Users Management
              </h2>
              <p className="mb-0 opacity-90 small">
                Total {totalUsers} users registered
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-3 mb-md-4">
        <div className="d-flex flex-column flex-sm-row gap-2">
          <div className="position-relative flex-grow-1">
            <FiSearch className="position-absolute top-50 translate-middle-y ms-3 text-muted" size={20} />
            <input
              type="text"
              className="form-control ps-5 border-2 rounded-3 shadow-sm"
              placeholder="🔍 Search by name, email, phone, referral code, city, pincode, disease..."
              value={searchTerm}
              onChange={handleSearchChange}
              autoComplete="off"
              style={{ fontSize: '1rem', padding: '0.75rem 1rem 0.75rem 2.75rem' }}
            />
            {loading && searchTerm && (
              <div className="position-absolute top-50 end-0 translate-middle-y me-3">
                <div className="spinner-border spinner-border-sm text-success" role="status">
                  <span className="visually-hidden">Searching...</span>
                </div>
              </div>
            )}
          </div>
          {searchTerm && (
            <button 
              type="button" 
              className="btn btn-outline-secondary px-4 rounded-3 shadow-sm"
              onClick={handleClearSearch}
              style={{ whiteSpace: 'nowrap' }}
            >
              ✕ Clear
            </button>
          )}
          <button 
            type="button" 
            className="btn btn-success px-4 rounded-3 shadow-sm d-flex align-items-center gap-2"
            onClick={handleExportToExcel}
            disabled={loading || users.length === 0}
            style={{ whiteSpace: 'nowrap' }}
            title="Export to Excel"
          >
            <FiDownload size={18} />
            <span className="d-none d-sm-inline">Export Excel</span>
          </button>
        </div>
        {searchTerm && (
          <div className="mt-2 text-muted small">
            {totalUsers > 0 ? (
              <span>Found <strong>{totalUsers}</strong> user{totalUsers !== 1 ? 's' : ''} matching "<strong>{searchTerm}</strong>"</span>
            ) : (
              <span>No results found for "<strong>{searchTerm}</strong>"</span>
            )}
          </div>
        )}
      </div>

      {/* Users Table Card */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden hover-lift">
        <div className="table-responsive" style={{ 
          opacity: loading ? 0.6 : 1,
          transition: 'opacity 0.3s ease',
          pointerEvents: loading ? 'none' : 'auto'
        }}>
          <table className="table table-hover table-bordered align-middle mb-0" style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', tableLayout: 'fixed' }}>
            <thead style={{ backgroundColor: '#f8f9fa' }}>
              <tr>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ width: '50px', borderColor: '#dee2e6' }}>No</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', width: '16%' }}>User</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border d-none d-lg-table-cell" style={{ borderColor: '#dee2e6', width: '9%' }}>Phone</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6', width: '9%' }}>WhatsApp</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6', width: '11%' }}>Aadhar</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6', width: '12%' }}>Diseases</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6', width: '9%' }}>Password</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center d-none d-lg-table-cell" style={{ borderColor: '#dee2e6', width: '7%' }}>Children</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border d-none d-lg-table-cell" style={{ borderColor: '#dee2e6', width: '9%' }}>Registered</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', width: '10%' }}>Status</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', width: '10%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="11" className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-muted mt-2 mb-0">Loading users...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="11" className="text-center py-5 text-muted">
                    <FiUsers size={48} className="mb-3 opacity-50" />
                    <p className="mb-0">No users found</p>
                  </td>
                </tr>
              ) : (
                users.map((user, index) => (
                  <tr key={user._id} style={{ transition: 'all 0.2s' }}>
                    <td className="px-2 py-2 text-center border" style={{ borderColor: '#dee2e6' }}>
                      <span className="badge bg-light text-dark border fw-bold small">
                        {(currentPage - 1) * 20 + index + 1}
                      </span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <div className="d-flex align-items-center gap-2">
                        <div 
                          className="d-flex align-items-center justify-content-center rounded-circle fw-bold shadow flex-shrink-0"
                          style={{ 
                            width: '32px', 
                            height: '32px',
                            background: 'white',
                            border: '2px solid #dee2e6',
                            color: '#10b981',
                            fontSize: '12px'
                          }}
                        >
                          {user.name?.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="fw-semibold text-truncate small">{user.name}</div>
                          <div className="text-primary font-monospace" style={{ fontSize: '0.7rem' }}>{user.referralCode || 'N/A'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2 border d-none d-lg-table-cell" style={{ borderColor: '#dee2e6' }}>
                      <span className="small">{user.phone || <span className="text-muted">N/A</span>}</span>
                    </td>
                    <td className="px-2 py-2 border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6' }}>
                      <span className="small text-success">
                        {user.whatsappNumber || <span className="text-muted">N/A</span>}
                      </span>
                    </td>
                    <td className="px-2 py-2 border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6' }}>
                      <span className="text-muted small font-monospace">{user.aadharNumber || 'N/A'}</span>
                    </td>
                    <td className="px-2 py-2 border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6' }}>
                      <div style={{ maxWidth: '150px' }}>
                        {user.diseases && user.diseases.length > 0 ? (
                          user.diseases.map((disease, idx) => (
                            <span key={idx} className="badge bg-warning bg-opacity-10 text-warning me-1 mb-1" style={{ fontSize: '0.65rem' }}>
                              {disease}
                            </span>
                          ))
                        ) : (
                          <span className="text-muted small">None</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2 border d-none d-xl-table-cell" style={{ borderColor: '#dee2e6' }}>
                      <span className="badge bg-warning bg-opacity-10 text-warning font-monospace px-2 py-1" style={{ fontSize: '0.7rem' }}>
                        {user.plainPassword || 'N/A'}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center border d-none d-lg-table-cell" style={{ borderColor: '#dee2e6' }}>
                      <span className="badge bg-success bg-opacity-10 text-success px-2 py-1 fw-bold" style={{ fontSize: '0.7rem' }}>
                        {user.children?.length || 0}/2
                      </span>
                    </td>
                    <td className="px-2 py-2 text-muted border d-none d-lg-table-cell" style={{ borderColor: '#dee2e6', fontSize: '0.75rem' }}>
                      {user.createdAt ? format(new Date(user.createdAt), 'MMM dd, yyyy') : 'N/A'}
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <span className="badge px-2 py-1 rounded-pill" style={{ 
                        backgroundColor: user.subscriptionStatus === 'active' ? '#00FF00' : 
                        user.subscriptionStatus === 'expired' ? '#fee2e2' : '#FFFF00',
                        color: user.subscriptionStatus === 'expired' ? '#991b1b' : '#000000',
                        fontSize: '0.7rem' 
                      }}>
                        {user.subscriptionStatus || 'pending'}
                      </span>
                      <div className="mt-1">
                        <span className="badge px-2 py-1 rounded-pill" style={{ 
                          backgroundColor: user.isActive ? '#00FF00' : '#FFFF00',
                          color: '#000000',
                          fontSize: '0.65rem' 
                        }}>
                          {user.isActive ? '✓ Active' : '✗ Blocked'}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2 text-center border" style={{ borderColor: '#dee2e6' }}>
                      <div className="d-flex justify-content-center gap-1">
                        <button
                          onClick={() => handleView(user._id)}
                          className="btn btn-sm btn-outline-primary rounded-3 d-flex align-items-center gap-1 px-2"
                          style={{ fontSize: '0.75rem' }}
                          title="View Details"
                        >
                          <FiEye size={12} />
                        </button>
                        <button
                          onClick={() => handleEdit(user._id)}
                          className="btn btn-sm btn-outline-info rounded-3 d-flex align-items-center gap-1 px-2"
                          style={{ fontSize: '0.75rem' }}
                          title="Edit User"
                        >
                          <FiEdit size={12} />
                        </button>
                        {user.isActive ? (
                          <button
                            onClick={() => handleBlockUser(user)}
                            className="btn btn-sm btn-outline-warning rounded-3 d-flex align-items-center gap-1 px-2"
                            style={{ fontSize: '0.75rem' }}
                            title="Block User"
                          >
                            <FiShieldOff size={12} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUnblockUser(user)}
                            className="btn btn-sm btn-outline-success rounded-3 d-flex align-items-center gap-1 px-2"
                            style={{ fontSize: '0.75rem' }}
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="card-footer bg-light border-top" style={{ padding: '10px 16px' }}>
            <div className="d-flex justify-content-between align-items-center">
              {/* Previous Button */}
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1 || loading}
                className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                style={{ 
                  padding: '4px 12px',
                  fontSize: '0.813rem',
                  fontWeight: '500',
                  borderRadius: '6px',
                  transition: 'all 0.2s ease',
                  opacity: currentPage === 1 ? 0.5 : 1
                }}
              >
                <i className="bi bi-chevron-left" style={{ fontSize: '0.75rem' }}></i>
                <span className="d-none d-sm-inline">Prev</span>
              </button>
              
              {/* Page Numbers */}
              <div className="d-flex align-items-center gap-1">
                {[...Array(totalPages)].map((_, index) => {
                  const pageNum = index + 1;
                  const isMobileView = window.innerWidth < 576;
                  const showPage = pageNum === 1 ||
                    pageNum === totalPages ||
                    (pageNum >= currentPage - (isMobileView ? 0 : 1) && pageNum <= currentPage + (isMobileView ? 0 : 1));
                  
                  if (showPage) {
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        disabled={loading}
                        className={`btn btn-sm ${currentPage === pageNum ? 'btn-primary' : 'btn-outline-secondary'}`}
                        style={{ 
                          width: '32px',
                          height: '32px',
                          padding: '0',
                          fontSize: '0.813rem',
                          fontWeight: '600',
                          borderRadius: '6px',
                          transition: 'all 0.2s ease',
                          boxShadow: currentPage === pageNum ? '0 2px 4px rgba(13, 110, 253, 0.3)' : 'none'
                        }}
                      >
                        {pageNum}
                      </button>
                    );
                  } else if (pageNum === currentPage - (isMobileView ? 1 : 2) || pageNum === currentPage + (isMobileView ? 1 : 2)) {
                    return <span key={pageNum} className="text-muted" style={{ fontSize: '0.75rem', padding: '0 4px' }}>•••</span>;
                  }
                  return null;
                })}
              </div>
              
              {/* Next Button */}
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages || loading}
                className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                style={{ 
                  padding: '4px 12px',
                  fontSize: '0.813rem',
                  fontWeight: '500',
                  borderRadius: '6px',
                  transition: 'all 0.2s ease',
                  opacity: currentPage === totalPages ? 0.5 : 1
                }}
              >
                <span className="d-none d-sm-inline">Next</span>
                <i className="bi bi-chevron-right" style={{ fontSize: '0.75rem' }}></i>
              </button>
            </div>
            
            {/* Page Info */}
            <div className="text-center mt-2">
              <small className="text-muted" style={{ fontSize: '0.75rem', fontWeight: '500' }}>
                {((currentPage - 1) * 20) + 1}-{Math.min(currentPage * 20, totalUsers)} of {totalUsers}
              </small>
            </div>
          </div>
        )}
      </div>

      {/* View Modal */}
      {showViewModal && selectedUser && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(3px)' }} onClick={() => setShowViewModal(false)}>
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '750px', margin: 'auto' }}>
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              {/* Compact Header */}
              <div className="position-relative" style={{ 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '12px 12px 0 0',
                padding: '12px 16px'
              }}>
                <div className="d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <div style={{ 
                      width: '40px', 
                      height: '40px', 
                      borderRadius: '8px', 
                      background: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px',
                      boxShadow: '0 4px 8px rgba(0,0,0,0.15)'
                    }}>
                      {selectedUser.gender === 'male' ? '👨' : selectedUser.gender === 'female' ? '👩' : '👤'}
                    </div>
                    <div className="text-white">
                      <h6 className="mb-0 fw-bold" style={{ fontSize: '0.95rem' }}>{selectedUser.name}</h6>
                      <p className="mb-0 opacity-90" style={{ fontSize: '0.7rem' }}>{selectedUser.email}</p>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge" style={{ backgroundColor: selectedUser.isActive ? '#00FF00' : '#FFFF00', color: '#000000', fontSize: '0.7rem' }}>
                      {selectedUser.isActive ? '✓ Active' : '✗ Inactive'}
                    </span>
                    <button type="button" className="btn-close btn-close-white" onClick={() => setShowViewModal(false)} style={{ fontSize: '0.7rem' }}></button>
                  </div>
                </div>
              </div>

              <div className="modal-body p-2" style={{ maxHeight: '70vh', overflowY: 'auto', background: '#f8f9fa' }}>
                
                {/* Profile Image Section */}
                {selectedUser.profileImage && (
                  <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                    <div className="card-header bg-white border-bottom" style={{ padding: '8px 12px' }}>
                      <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                        <span className="badge bg-success rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>📷</span>
                        Profile Image
                      </h6>
                    </div>
                    <div className="card-body bg-white text-center" style={{ padding: '12px' }}>
                      <img 
                        src={selectedUser.profileImage.startsWith('http') 
                          ? selectedUser.profileImage 
                          : `${BASE_IMAGE_URL}/${selectedUser.profileImage}`}
                        alt={selectedUser.name}
                        className="img-fluid rounded-3 shadow"
                        style={{ 
                          maxWidth: '200px', 
                          maxHeight: '200px', 
                          objectFit: 'cover',
                          border: '3px solid #e0e7ff',
                          cursor: 'pointer'
                        }}
                        onClick={() => window.open(
                          selectedUser.profileImage.startsWith('http') 
                            ? selectedUser.profileImage 
                            : `${BASE_IMAGE_URL}/${selectedUser.profileImage}`,
                          '_blank'
                        )}
                        onError={(e) => {
                          console.error('Image load error:', e.target.src);
                          e.currentTarget.src = 'https://via.placeholder.com/200?text=No+Image';
                        }}
                      />
                      <p className="text-muted small mt-2 mb-0">Click to view full size</p>
                    </div>
                  </div>
                )}
                
                {/* Basic Information */}
                <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                  <div className="card-header bg-white border-bottom" style={{ padding: '8px 12px' }}>
                    <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                      <span className="badge bg-primary rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>📋</span>
                      Basic Information
                    </h6>
                  </div>
                  <div className="card-body bg-white" style={{ padding: '12px' }}>
                    <div className="row g-2">
                      <div className="col-6 col-md-4">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Name</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.name}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-4">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Husband/Wife Name</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.husbandOrWifeName || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-4">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Email</label>
                          <p className="fw-semibold mb-0 text-dark text-break" style={{ fontSize: '0.75rem' }}>{selectedUser.email}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Phone</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.phone || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Password</label>
                          <p className="fw-semibold mb-0 text-warning font-monospace" style={{ fontSize: '0.8rem' }}>{selectedUser.plainPassword || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Referral</label>
                          <p className="fw-semibold mb-0 text-primary font-monospace" style={{ fontSize: '0.8rem' }}>{selectedUser.referralCode || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>DOB</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>
                            {selectedUser.dateOfBirth ? format(new Date(selectedUser.dateOfBirth), 'MMM dd, yyyy') : 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="col-4 col-md-2">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Age</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.age || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-4 col-md-2">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Gender</label>
                          <p className="fw-semibold mb-0 text-dark text-capitalize" style={{ fontSize: '0.8rem' }}>{selectedUser.gender || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-4 col-md-2">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Blood</label>
                          <p className="mb-0">
                            <span className="badge bg-danger" style={{ fontSize: '0.7rem' }}>{selectedUser.bloodGroup || 'N/A'}</span>
                          </p>
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Aadhar Number</label>
                          <p className="fw-semibold mb-0 text-dark font-monospace" style={{ fontSize: '0.8rem' }}>{selectedUser.aadharNumber || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Verified</label>
                          <p className="mb-0">
                            <span className={`badge ${selectedUser.isVerified ? 'bg-success' : 'bg-secondary'}`} style={{ fontSize: '0.7rem' }}>
                              {selectedUser.isVerified ? '✓ Yes' : '✗ No'}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Address */}
                {selectedUser.address && (
                  <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                    <div className="card-header bg-white border-bottom" style={{ padding: '8px 12px' }}>
                      <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                        <span className="badge bg-info rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>📍</span>
                        Address
                      </h6>
                    </div>
                    <div className="card-body bg-white" style={{ padding: '12px' }}>
                      <div className="row g-2">
                        <div className="col-12">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Street</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.address.street || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>City</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.address.city || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>District</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.address.district || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>State</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.address.state || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Pincode</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.address.pincode || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-12 col-md-12">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Country</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.address.country || 'India'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Medical Information */}
                <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                  <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center" style={{ padding: '8px 12px' }}>
                    <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                      <span className="badge bg-danger rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>🏥</span>
                      Medical Info
                    </h6>
                  </div>
                  <div className="card-body bg-white" style={{ padding: '12px' }}>
                    <div className="row g-2">
                      <div className="col-12">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-1" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Diseases</label>
                          <div>
                            {selectedUser.diseases && selectedUser.diseases.length > 0 ? (
                              selectedUser.diseases.map((disease, idx) => (
                                <span key={idx} className="badge bg-warning text-dark me-1 mb-1" style={{ fontSize: '0.7rem' }}>{disease}</span>
                              ))
                            ) : (
                              <span className="text-muted" style={{ fontSize: '0.75rem' }}>None</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {selectedUser.medicalHistory && (
                        <>
                          <div className="col-6 col-md-3">
                            <div className="p-2 border rounded-2 bg-light">
                              <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Diabetic</label>
                              <p className="mb-0">
                                <span className={`badge ${selectedUser.medicalHistory.diabetic ? 'bg-danger' : 'bg-success'}`} style={{ fontSize: '0.7rem' }}>
                                  {selectedUser.medicalHistory.diabetic ? 'Yes' : 'No'}
                                </span>
                              </p>
                            </div>
                          </div>
                          {selectedUser.medicalHistory.allergies && selectedUser.medicalHistory.allergies.length > 0 && (
                            <div className="col-12 col-md-9">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-1" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Allergies</label>
                                <div>
                                  {selectedUser.medicalHistory.allergies.map((allergy, idx) => (
                                    <span key={idx} className="badge bg-danger bg-opacity-25 text-danger me-1 mb-1" style={{ fontSize: '0.7rem' }}>{allergy}</span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                          {selectedUser.medicalHistory.chronicDiseases && selectedUser.medicalHistory.chronicDiseases.length > 0 && (
                            <div className="col-12">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-1" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Chronic Diseases</label>
                                <div>
                                  {selectedUser.medicalHistory.chronicDiseases.map((disease, idx) => (
                                    <span key={idx} className="badge bg-warning text-dark me-1 mb-1" style={{ fontSize: '0.7rem' }}>{disease}</span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                          {selectedUser.medicalHistory.medications && selectedUser.medicalHistory.medications.length > 0 && (
                            <div className="col-12">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-1" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Medications</label>
                                <div>
                                  {selectedUser.medicalHistory.medications.map((med, idx) => (
                                    <span key={idx} className="badge bg-info text-dark me-1 mb-1" style={{ fontSize: '0.7rem' }}>{med}</span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Emergency Contact - Compact */}
                {selectedUser.emergencyContact && (
                  <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                    <div className="card-header bg-white border-bottom" style={{ padding: '8px 12px' }}>
                      <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                        <span className="badge bg-warning rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>🚨</span>
                        Emergency
                      </h6>
                    </div>
                    <div className="card-body bg-white" style={{ padding: '12px' }}>
                      <div className="row g-2">
                        <div className="col-6 col-md-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Name</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.emergencyContact.name || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Phone</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{selectedUser.emergencyContact.phone || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-12 col-md-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Relation</label>
                            <p className="fw-semibold mb-0 text-dark text-capitalize" style={{ fontSize: '0.8rem' }}>{selectedUser.emergencyContact.relation || 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Children - Compact */}
                {selectedUser.children && selectedUser.children.length > 0 && (
                  <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                    <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center" style={{ padding: '8px 12px' }}>
                      <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                        <span className="badge bg-success rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>👶</span>
                        Children
                      </h6>
                      <span className="badge bg-success" style={{ fontSize: '0.7rem' }}>{selectedUser.children.length}/2</span>
                    </div>
                    <div className="card-body bg-white" style={{ padding: '12px' }}>
                      {selectedUser.children.map((child, idx) => (
                        <div key={idx} className={`${idx > 0 ? 'border-top pt-2 mt-2' : ''}`}>
                          <div className="small fw-bold text-primary mb-2" style={{ fontSize: '0.75rem' }}>Child {idx + 1}</div>
                          <div className="row g-2">
                            <div className="col-6 col-md-4">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-0" style={{ fontSize: '0.65rem' }}>Name</label>
                                <p className="fw-semibold mb-0" style={{ fontSize: '0.75rem' }}>{child.name}</p>
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-0" style={{ fontSize: '0.65rem' }}>Father Name</label>
                                <p className="fw-semibold mb-0" style={{ fontSize: '0.75rem' }}>{child.fatherName || 'N/A'}</p>
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-0" style={{ fontSize: '0.65rem' }}>Gender</label>
                                <p className="fw-semibold mb-0 text-capitalize" style={{ fontSize: '0.75rem' }}>{child.gender || 'N/A'}</p>
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-0" style={{ fontSize: '0.65rem' }}>Date of Birth</label>
                                <p className="fw-semibold mb-0" style={{ fontSize: '0.75rem' }}>
                                  {child.dateOfBirth ? format(new Date(child.dateOfBirth), 'MMM dd, yyyy') : 'N/A'}
                                </p>
                              </div>
                            </div>
                            <div className="col-6 col-md-4">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-0" style={{ fontSize: '0.65rem' }}>Aadhar Number</label>
                                <p className="fw-semibold mb-0 font-monospace" style={{ fontSize: '0.7rem' }}>{child.aadharNumber || 'N/A'}</p>
                              </div>
                            </div>
                            <div className="col-12 col-md-4">
                              <div className="p-2 border rounded-2 bg-light">
                                <label className="small text-muted mb-1" style={{ fontSize: '0.65rem' }}>Diseases</label>
                                <div>
                                  {child.diseases && child.diseases.length > 0 ? (
                                    child.diseases.map((disease, dIdx) => (
                                      <span key={dIdx} className="badge bg-warning text-dark me-1 mb-1" style={{ fontSize: '0.65rem' }}>{disease}</span>
                                    ))
                                  ) : (
                                    <span className="text-muted" style={{ fontSize: '0.7rem' }}>None</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timestamps - Compact */}
                <div className="card border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                  <div className="card-header bg-white border-bottom" style={{ padding: '8px 12px' }}>
                    <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                      <span className="badge bg-secondary rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>⏰</span>
                      Activity
                    </h6>
                  </div>
                  <div className="card-body bg-white" style={{ padding: '12px' }}>
                    <div className="row g-2">
                      <div className="col-6">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Created</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.75rem' }}>
                            {selectedUser.createdAt ? format(new Date(selectedUser.createdAt), 'MMM dd, yyyy') : 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Updated</label>
                          <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.75rem' }}>
                            {selectedUser.updatedAt ? format(new Date(selectedUser.updatedAt), 'MMM dd, yyyy') : 'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
              <div className="modal-footer border-0 bg-white d-flex justify-content-center" style={{ padding: '12px', borderRadius: '0 0 12px 12px' }}>
                <button onClick={() => setShowViewModal(false)} className="btn btn-primary px-4 rounded-3 fw-semibold" style={{ padding: '8px 20px', fontSize: '0.85rem' }}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Block User Modal */}
      {showBlockModal && userToBlock && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(3px)' }} onClick={() => setShowBlockModal(false)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-0" style={{ 
                background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
                borderRadius: '12px 12px 0 0',
                padding: '16px 20px'
              }}>
                <h5 className="modal-title text-white fw-bold d-flex align-items-center gap-2">
                  <FiShieldOff size={20} />
                  Block User
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowBlockModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="text-center mb-4">
                  <div className="d-flex align-items-center justify-content-center mb-3">
                    <div 
                      className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold shadow"
                      style={{ 
                        width: '60px', 
                        height: '60px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        fontSize: '24px'
                      }}
                    >
                      {userToBlock.name?.charAt(0).toUpperCase()}
                    </div>
                  </div>
                  <h6 className="fw-bold text-dark mb-1">{userToBlock.name}</h6>
                  <p className="text-muted small mb-0">{userToBlock.email}</p>
                  <p className="text-muted small">{userToBlock.phone}</p>
                </div>
                
                <div className="alert alert-warning d-flex align-items-start gap-2" style={{ borderRadius: '8px' }}>
                  <FiShieldOff className="text-warning mt-1" size={16} />
                  <div>
                    <strong>Warning:</strong> Blocking this user will prevent them from logging into the app and accessing services.
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="blockReason" className="form-label fw-semibold">
                    Reason for blocking (Optional)
                  </label>
                  <textarea
                    id="blockReason"
                    className="form-control"
                    rows="3"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Enter reason for blocking this user..."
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
                >
                  <FiShieldOff size={16} />
                  Block User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(3px)' }} onClick={() => setShowEditModal(false)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-0" style={{ 
                background: 'linear-gradient(135deg, #2196F3 0%, #1976D2 100%)',
                borderRadius: '12px 12px 0 0',
                padding: '16px 20px'
              }}>
                <h5 className="modal-title text-white fw-bold d-flex align-items-center gap-2">
                  <FiEdit size={20} />
                  Edit User
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleUpdateUser}>
                <div className="modal-body p-4">
                  <div className="text-center mb-4">
                    <div className="d-flex align-items-center justify-content-center mb-3">
                      <div 
                        className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold shadow"
                        style={{ 
                          width: '60px', 
                          height: '60px',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          fontSize: '24px'
                        }}
                      >
                        {selectedUser.name?.charAt(0).toUpperCase()}
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="editName" className="form-label fw-semibold">Name</label>
                    <input
                      type="text"
                      id="editName"
                      className="form-control"
                      value={editFormData.name}
                      onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                      required
                      style={{ borderRadius: '8px' }}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="editPhone" className="form-label fw-semibold">Phone</label>
                    <input
                      type="text"
                      id="editPhone"
                      className="form-control"
                      value={editFormData.phone}
                      onChange={(e) => setEditFormData({...editFormData, phone: e.target.value})}
                      style={{ borderRadius: '8px' }}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="editWhatsapp" className="form-label fw-semibold">WhatsApp Number</label>
                    <input
                      type="text"
                      id="editWhatsapp"
                      className="form-control"
                      value={editFormData.whatsappNumber}
                      onChange={(e) => setEditFormData({...editFormData, whatsappNumber: e.target.value})}
                      style={{ borderRadius: '8px' }}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="editAadhar" className="form-label fw-semibold">Aadhar Number</label>
                    <input
                      type="text"
                      id="editAadhar"
                      className="form-control"
                      value={editFormData.aadharNumber}
                      onChange={(e) => setEditFormData({...editFormData, aadharNumber: e.target.value})}
                      style={{ borderRadius: '8px' }}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="editPassword" className="form-label fw-semibold">Password</label>
                    <input
                      type="text"
                      id="editPassword"
                      className="form-control"
                      value={editFormData.plainPassword}
                      onChange={(e) => setEditFormData({...editFormData, plainPassword: e.target.value})}
                      placeholder="Leave blank to keep current password"
                      style={{ borderRadius: '8px' }}
                    />
                    <div className="form-text">Leave blank if you don't want to change the password</div>
                  </div>
                </div>
                <div className="modal-footer border-0 d-flex gap-2 p-4">
                  <button 
                    type="button" 
                    className="btn btn-secondary px-4 rounded-3"
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary px-4 rounded-3 d-flex align-items-center gap-2"
                  >
                    <FiEdit size={16} />
                    Update User
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Unblock User Modal */}
      {showUnblockModal && userToUnblock && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(3px)' }} onClick={() => setShowUnblockModal(false)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-0" style={{ 
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                borderRadius: '12px 12px 0 0',
                padding: '16px 20px'
              }}>
                <h5 className="modal-title text-white fw-bold d-flex align-items-center gap-2">
                  <FiShield size={20} />
                  Unblock User
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowUnblockModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="text-center mb-4">
                  <div className="d-flex align-items-center justify-content-center mb-3">
                    <div 
                      className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold shadow"
                      style={{ 
                        width: '60px', 
                        height: '60px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        fontSize: '24px'
                      }}
                    >
                      {userToUnblock.name?.charAt(0).toUpperCase()}
                    </div>
                  </div>
                  <h6 className="fw-bold text-dark mb-1">{userToUnblock.name}</h6>
                  <p className="text-muted small mb-0">{userToUnblock.email}</p>
                  <p className="text-muted small">{userToUnblock.phone}</p>
                </div>
                
                <div className="alert alert-success d-flex align-items-start gap-2" style={{ borderRadius: '8px' }}>
                  <FiShield className="text-success mt-1" size={16} />
                  <div>
                    <strong>Confirm Unblock:</strong> This user will be able to login to the app and access all services again.
                  </div>
                </div>

                <p className="text-center text-muted mb-0">
                  Are you sure you want to unblock <strong>{userToUnblock.name}</strong>?
                </p>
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
                  Unblock User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppUsers;
