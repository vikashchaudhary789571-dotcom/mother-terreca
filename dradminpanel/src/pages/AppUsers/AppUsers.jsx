import { useEffect, useState } from 'react';
import { appUserAPI, subscriptionAPI, BASE_IMAGE_URL } from '../../config/api';
import { FiSearch, FiEye, FiDownload, FiUsers, FiUserCheck, FiUserX, FiShield, FiShieldOff, FiEdit, FiCalendar } from 'react-icons/fi';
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
    husbandOrWifeName: '',
    dateOfBirth: '',
    phone: '',
    age: '',
    gender: '',
    aadharNumber: '',
    diseases: [],
    bloodGroup: '',
    address: {
      street: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India',
      fullAddress: '',
    },
    whatsappNumber: '',
    medicalHistory: '',
    email: '',
    profileImage: '',
    isActive: true,
    isVerified: false,
    children: [],
    subscriptionStatus: '',
    plainPassword: '',
  });
  const [showUnblockModal, setShowUnblockModal] = useState(false);
  const [userToUnblock, setUserToUnblock] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [userSubscription, setUserSubscription] = useState(null);
  const [subLoading, setSubLoading] = useState(false);
  const [subscriptionMap, setSubscriptionMap] = useState({});
  const [planFilter, setPlanFilter] = useState('all');
  
  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');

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

  // Fetch users on page change, search, or filter change
  useEffect(() => {
    // Small delay to prevent too many API calls while typing
    const delayDebounceFn = setTimeout(() => {
      fetchUsers();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, statusFilter, searchTerm, startDate, endDate, selectedMonth, selectedYear]);

  // Apply plan filter client-side
  useEffect(() => {
    if (planFilter === 'all') {
      setUsers(allUsers);
    } else if (planFilter === 'no-plan') {
      setUsers(allUsers.filter(u => !subscriptionMap[u._id]));
    } else if (planFilter === 'has-plan') {
      setUsers(allUsers.filter(u => !!subscriptionMap[u._id]));
    }
  }, [planFilter, allUsers, subscriptionMap]);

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
        limit: 20,
        status: statusFilter,
        search: searchTerm.trim()
      };
      
      // Add date filters if present
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedMonth) params.month = selectedMonth;
      if (selectedYear) params.year = selectedYear;
      
      console.log('📅 Fetching users with filters:', params);
      
      const response = await appUserAPI.getAll(params);
      if (response.data.success) {
        const fetchedUsers = response.data.data || [];
        console.log('✅ Fetched users:', fetchedUsers.length, 'Total:', response.data.total);
        setAllUsers(fetchedUsers);
        setUsers(fetchedUsers); // Use server results directly
        setTotalPages(response.data.pages || 1);
        setTotalUsers(response.data.total || 0);

        // Fetch subscriptions for these users
        try {
          const subRes = await subscriptionAPI.getAllSubscriptions({ status: 'active' });
          if (subRes.data.success && subRes.data.data) {
            const map = {};
            subRes.data.data.forEach(sub => {
              const uid = sub.appUser?._id || sub.appUser;
              if (uid && !map[uid]) {
                map[uid] = sub.planSnapshot?.planName || sub.subscriptionPlan?.planName || null;
              }
            });
            setSubscriptionMap(map);
          }
        } catch (subErr) {
          console.error('Subscription map fetch error:', subErr);
        }
      } else {
        toast.error('Failed to fetch users');
        setAllUsers([]);
        setUsers([]);
      }
    } catch {
      toast.error('Failed to fetch users');
      setAllUsers([]);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  /*
  Old handleDelete function (fully commented out to avoid parser errors)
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
  */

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
          husbandOrWifeName: user.husbandOrWifeName || '',
          dateOfBirth: user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '',
          phone: user.phone || '',
          age: user.age || '',
          gender: user.gender || '',
          aadharNumber: user.aadharNumber || '',
          diseases: user.diseases || [],
          bloodGroup: user.bloodGroup || '',
          address: {
            street: user.address?.street || '',
            city: user.address?.city || '',
            district: user.address?.district || '',
            state: user.address?.state || '',
            pincode: user.address?.pincode || '',
            country: user.address?.country || 'India',
            fullAddress: user.address?.fullAddress || '',
          },
          whatsappNumber: user.whatsappNumber || '',
          medicalHistory: user.medicalHistory || '',
          email: user.email || '',
          profileImage: user.profileImage || '',
          isActive: user.isActive ?? true,
          isVerified: user.isVerified ?? false,
          children: user.children || [],
          subscriptionStatus: user.subscriptionStatus || '',
          plainPassword: '', // blank for security
        });
        setShowEditModal(true);
      }
    } catch {
      toast.error('Failed to fetch user details');
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    // Clean up children: remove empty children
    const cleanedChildren = (editFormData.children || []).filter(child => child && child.name);
    const payload = {
      ...editFormData,
      children: cleanedChildren,
      diseases: Array.isArray(editFormData.diseases) ? editFormData.diseases : (editFormData.diseases ? editFormData.diseases.split(',').map(d => d.trim()).filter(Boolean) : []),
      address: {
        ...editFormData.address,
      },
    };
    try {
      const response = await appUserAPI.update(selectedUser._id, payload);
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
        // Fetch subscription data
        setSubLoading(true);
        setUserSubscription(null);
        try {
          const subRes = await subscriptionAPI.getAllSubscriptions({ userId: id });
          if (subRes.data.success && subRes.data.data && subRes.data.data.length > 0) {
            setUserSubscription(subRes.data.data[0]);
          }
        } catch (subErr) {
          console.error('Subscription fetch error:', subErr);
        } finally {
          setSubLoading(false);
        }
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
                {(startDate || endDate || selectedMonth || selectedYear) && (
                  <span className="ms-2 badge bg-white bg-opacity-25 text-white">
                    <FiCalendar className="me-1" size={12} />
                    Filtered by Date
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-3 mb-md-4">
        <div className="d-flex flex-column flex-sm-row gap-2">
          <div className="position-relative grow">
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
              className="btn btn-success px-3 px-sm-4 rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
              onClick={handleExportToExcel}
              disabled={loading || users.length === 0}
              style={{ whiteSpace: 'nowrap' }}
              title="Export to Excel"
            >
              <FiDownload size={18} />
              <span>Download</span>
            </button>
          </div>

          <div className="d-flex flex-column flex-md-row gap-2 mt-2">
            <div className="d-flex align-items-center gap-2 bg-white px-3 py-2 rounded-3 shadow-sm border-2 flex-grow-1 flex-md-grow-0">
              <span className="text-muted small fw-bold text-nowrap">Status:</span>
              <div className="btn-group btn-group-sm flex-grow-1 flex-md-grow-0" role="group">
                <button 
                  type="button" 
                  className={`btn ${statusFilter === 'all' ? 'btn-success' : 'btn-outline-success'}`}
                  onClick={() => {
                    setStatusFilter('all');
                    setCurrentPage(1);
                  }}
                >
                  All
                </button>
                <button 
                  type="button" 
                  className={`btn ${statusFilter === 'active' ? 'btn-success' : 'btn-outline-success'}`}
                  onClick={() => {
                    setStatusFilter('active');
                    setCurrentPage(1);
                  }}
                >
                  Active
                </button>
                <button 
                  type="button" 
                  className={`btn ${statusFilter === 'blocked' ? 'btn-success' : 'btn-outline-success'}`}
                  onClick={() => {
                    setStatusFilter('blocked');
                    setCurrentPage(1);
                  }}
                >
                  Blocked
                </button>
              </div>
            </div>
            <div className="d-flex align-items-center gap-2 bg-white px-3 py-2 rounded-3 shadow-sm border-2 flex-grow-1 flex-md-grow-0">
              <span className="text-muted small fw-bold text-nowrap">Plan:</span>
              <div className="btn-group btn-group-sm flex-grow-1 flex-md-grow-0" role="group">
                <button 
                  type="button" 
                  className={`btn ${planFilter === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setPlanFilter('all')}
                >
                  All
                </button>
                <button 
                  type="button" 
                  className={`btn ${planFilter === 'has-plan' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setPlanFilter('has-plan')}
                >
                  Has Plan
                </button>
                <button 
                  type="button" 
                  className={`btn ${planFilter === 'no-plan' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setPlanFilter('no-plan')}
                >
                  No Plan
                </button>
              </div>
            </div>
          </div>

          {/* Date Filters */}
          <div className="d-flex flex-column flex-md-row gap-2 mt-2">
            {/* Date Range Filter */}
            <div className="d-flex align-items-center gap-2 bg-white px-3 py-2 rounded-3 shadow-sm border-2 flex-grow-1" style={{ border: (startDate || endDate) ? '2px solid #10b981' : '1px solid #dee2e6' }}>
              <FiCalendar className={startDate || endDate ? 'text-success' : 'text-muted'} size={16} />
              <span className="text-muted small fw-bold text-nowrap">Date Range:</span>
              <div className="d-flex gap-2 flex-grow-1">
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setSelectedMonth('');
                    setSelectedYear('');
                    setCurrentPage(1);
                  }}
                  placeholder="Start Date"
                  title="Registration Start Date"
                />
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setSelectedMonth('');
                    setSelectedYear('');
                    setCurrentPage(1);
                  }}
                  placeholder="End Date"
                  title="Registration End Date"
                />
              </div>
            </div>

            {/* Month and Year Filters */}
            <div className="d-flex align-items-center gap-2 bg-white px-3 py-2 rounded-3 shadow-sm border-2 flex-grow-1" style={{ border: (selectedMonth || selectedYear) ? '2px solid #10b981' : '1px solid #dee2e6' }}>
              <FiCalendar className={selectedMonth || selectedYear ? 'text-success' : 'text-muted'} size={16} />
              <span className="text-muted small fw-bold text-nowrap">Month/Year:</span>
              <div className="d-flex gap-2 flex-grow-1">
                <select
                  className="form-select form-select-sm"
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setStartDate('');
                    setEndDate('');
                    setCurrentPage(1);
                  }}
                  title="Filter by Registration Month"
                >
                  <option value="">All Months</option>
                  <option value="01">January</option>
                  <option value="02">February</option>
                  <option value="03">March</option>
                  <option value="04">April</option>
                  <option value="05">May</option>
                  <option value="06">June</option>
                  <option value="07">July</option>
                  <option value="08">August</option>
                  <option value="09">September</option>
                  <option value="10">October</option>
                  <option value="11">November</option>
                  <option value="12">December</option>
                </select>
                <select
                  className="form-select form-select-sm"
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setStartDate('');
                    setEndDate('');
                    setCurrentPage(1);
                  }}
                  title="Filter by Registration Year"
                >
                  <option value="">All Years</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2023">2023</option>
                  <option value="2022">2022</option>
                  <option value="2021">2021</option>
                  <option value="2020">2020</option>
                </select>
              </div>
            </div>

            {/* Clear Date Filters Button */}
            {(startDate || endDate || selectedMonth || selectedYear) && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm rounded-3 shadow-sm px-3"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setSelectedMonth('');
                  setSelectedYear('');
                  setCurrentPage(1);
                }}
                style={{ whiteSpace: 'nowrap' }}
              >
                ✕ Clear Dates
              </button>
            )}
          </div>

          {/* Active Filters Summary */}
          {(startDate || endDate || selectedMonth || selectedYear) && (
            <div className="alert alert-info border-0 shadow-sm mt-2 mb-0 py-2 px-3 d-flex align-items-center gap-2" style={{ backgroundColor: '#e0f2fe' }}>
              <FiCalendar className="text-primary" size={16} />
              <span className="small fw-semibold text-primary mb-0">
                Active Filter: 
                {startDate && endDate && (
                  <span className="ms-1">From {format(new Date(startDate), 'dd MMM yyyy')} to {format(new Date(endDate), 'dd MMM yyyy')}</span>
                )}
                {startDate && !endDate && (
                  <span className="ms-1">From {format(new Date(startDate), 'dd MMM yyyy')} onwards</span>
                )}
                {!startDate && endDate && (
                  <span className="ms-1">Until {format(new Date(endDate), 'dd MMM yyyy')}</span>
                )}
                {selectedMonth && selectedYear && (
                  <span className="ms-1">
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][parseInt(selectedMonth) - 1]} {selectedYear}
                  </span>
                )}
                {selectedYear && !selectedMonth && (
                  <span className="ms-1">Year {selectedYear}</span>
                )}
                {selectedMonth && !selectedYear && (
                  <span className="ms-1">
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][parseInt(selectedMonth) - 1]} (All Years)
                  </span>
                )}
              </span>
            </div>
          )}
        </div>

      {/* Users Table Card */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden hover-lift">
        <div className="card-header bg-white border-bottom py-3 px-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2">
            <h6 className="fw-bold mb-0 order-1 order-md-1">App Users List</h6>
            <div className="d-flex align-items-center gap-2 order-2 order-md-2 flex-wrap">
              <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25" style={{ fontSize: '0.75rem' }}>
                On Page: {users.length}
              </span>
              <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25" style={{ fontSize: '0.75rem' }}>
                Filter Total: {totalUsers}
              </span>
              {stats && (
                <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25" style={{ fontSize: '0.75rem' }}>
                  Total Users: {stats.totalUsers}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="table-responsive" style={{ 
          opacity: loading ? 0.6 : 1,
          transition: 'opacity 0.3s ease',
          pointerEvents: loading ? 'none' : 'auto',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch'
        }}>
          <table className="table table-hover table-bordered align-middle mb-0" style={{ borderCollapse: 'separate', borderSpacing: 0, minWidth: '1000px', tableLayout: 'auto' }}>
            <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ minWidth: '50px', borderColor: '#dee2e6' }}>No</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '150px' }}>User</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '120px' }}>Phone</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '120px' }}>WhatsApp</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '130px' }}>Aadhar</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '150px' }}>Diseases</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px' }}>Password</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', minWidth: '80px' }}>Children</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '120px' }}>Registered</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '120px' }}>Status</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', minWidth: '130px' }}>Actions</th>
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
                          className="d-flex align-items-center justify-content-center rounded-circle fw-bold shadow shrink-0"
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
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <span className="small">{user.phone || <span className="text-muted">N/A</span>}</span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <span className="small text-success">
                        {user.whatsappNumber || <span className="text-muted">N/A</span>}
                      </span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <span className="text-muted small font-monospace">{user.aadharNumber || 'N/A'}</span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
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
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <span className="badge bg-warning bg-opacity-10 text-warning font-monospace px-2 py-1" style={{ fontSize: '0.7rem' }}>
                        {user.plainPassword || 'N/A'}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center border" style={{ borderColor: '#dee2e6' }}>
                      <span className="badge bg-success bg-opacity-10 text-success px-2 py-1 fw-bold" style={{ fontSize: '0.7rem' }}>
                        {user.children?.length || 0}/2
                      </span>
                    </td>
                    <td className="px-2 py-2 text-muted border" style={{ borderColor: '#dee2e6', fontSize: '0.75rem' }}>
                      {user.createdAt ? format(new Date(user.createdAt), 'MMM dd, yyyy') : 'N/A'}
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      {subscriptionMap[user._id] ? (
                        <span className="badge bg-primary bg-opacity-10 text-primary px-2 py-1 rounded-pill d-block mb-1" style={{ fontSize: '0.65rem' }}>
                          {subscriptionMap[user._id]}
                        </span>
                      ) : (
                        <span className="badge bg-secondary bg-opacity-10 text-secondary px-2 py-1 rounded-pill d-block mb-1" style={{ fontSize: '0.65rem' }}>
                          No Plan
                        </span>
                      )}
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
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Unique ID</label>
                          <p className="fw-semibold mb-0 text-success font-monospace" style={{ fontSize: '0.8rem' }}>{selectedUser.uniqueID || 'N/A'}</p>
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
                      <div className="col-12 col-md-6">
                        <div className="p-2 border rounded-2 bg-light">
                          <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Aadhar Number</label>
                          <p className="fw-semibold mb-0 text-dark font-monospace" style={{ fontSize: '0.8rem' }}>{selectedUser.aadharNumber || 'N/A'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subscription Plan */}
                <div className="card mb-2 border-0 shadow-sm" style={{ borderRadius: '8px' }}>
                  <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center" style={{ padding: '8px 12px' }}>
                    <h6 className="mb-0 fw-bold text-dark d-flex align-items-center" style={{ fontSize: '0.85rem' }}>
                      <span className="badge bg-warning rounded-circle me-2" style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>💎</span>
                      Subscription Plan
                    </h6>
                    <span className={`badge ${selectedUser.subscriptionStatus === 'active' ? 'bg-success' : selectedUser.subscriptionStatus === 'expired' ? 'bg-danger' : 'bg-warning text-dark'}`} style={{ fontSize: '0.7rem' }}>
                      {selectedUser.subscriptionStatus || 'pending'}
                    </span>
                  </div>
                  <div className="card-body bg-white" style={{ padding: '12px' }}>
                    {subLoading ? (
                      <div className="text-center py-3">
                        <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
                        <p className="text-muted mt-2 mb-0" style={{ fontSize: '0.75rem' }}>Loading subscription...</p>
                      </div>
                    ) : userSubscription ? (
                      <div className="row g-2">
                        <div className="col-6 col-md-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Plan Name</label>
                            <p className="fw-semibold mb-0 text-primary" style={{ fontSize: '0.8rem' }}>{userSubscription.planSnapshot?.planName || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Duration</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.8rem' }}>{userSubscription.planSnapshot?.duration || 0} months</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Price</label>
                            <p className="fw-semibold mb-0 text-success" style={{ fontSize: '0.8rem' }}>₹{userSubscription.planSnapshot?.price || 0}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Status</label>
                            <p className="mb-0">
                              <span className={`badge ${userSubscription.status === 'active' ? 'bg-success' : userSubscription.status === 'expired' ? 'bg-danger' : 'bg-secondary'}`} style={{ fontSize: '0.7rem' }}>
                                {userSubscription.status}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Payment</label>
                            <p className="mb-0">
                              <span className={`badge ${userSubscription.paymentStatus === 'completed' ? 'bg-success' : 'bg-warning text-dark'}`} style={{ fontSize: '0.7rem' }}>
                                {userSubscription.paymentStatus}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Start Date</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.75rem' }}>
                              {userSubscription.startDate ? format(new Date(userSubscription.startDate), 'MMM dd, yyyy') : 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="col-6 col-md-3">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>End Date</label>
                            <p className="fw-semibold mb-0 text-dark" style={{ fontSize: '0.75rem' }}>
                              {userSubscription.endDate ? format(new Date(userSubscription.endDate), 'MMM dd, yyyy') : 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Total Coins</label>
                            <p className="fw-semibold mb-0 text-primary" style={{ fontSize: '0.8rem' }}>{userSubscription.totalCoinsAllocated || 0}</p>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Used</label>
                            <p className="fw-semibold mb-0 text-danger" style={{ fontSize: '0.8rem' }}>{userSubscription.coinsUsed || 0}</p>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Remaining</label>
                            <p className="fw-semibold mb-0 text-success" style={{ fontSize: '0.8rem' }}>{userSubscription.coinsRemaining || 0}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-6">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Payment Method</label>
                            <p className="fw-semibold mb-0 text-dark text-capitalize" style={{ fontSize: '0.8rem' }}>{userSubscription.paymentMethod || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="col-6 col-md-6">
                          <div className="p-2 border rounded-2 bg-light">
                            <label className="small text-muted mb-0" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>Monthly Coins</label>
                            <p className="fw-semibold mb-0 text-info" style={{ fontSize: '0.8rem' }}>{userSubscription.planSnapshot?.monthlyCoins || 0}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-3">
                        <div style={{ fontSize: '28px', marginBottom: '6px' }}>📭</div>
                        <p className="text-muted mb-0 fw-semibold" style={{ fontSize: '0.8rem' }}>No Subscription Plan</p>
                        <p className="text-muted mb-0" style={{ fontSize: '0.7rem' }}>This user has not purchased any subscription yet</p>
                      </div>
                    )}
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
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px', margin: 'auto' }}>
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              {/* Header with gradient purple background and yellow close button */}
              <div className="modal-header border-0" style={{ 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '12px 12px 0 0',
                padding: '2rem 1.5rem',
                minHeight: '60px',
                position: 'sticky',
                top: 0,
                zIndex: 1040
              }}>
                <div style={{ color: '#f59e0b', fontWeight: 'bold', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FiEdit size={20} />
                  Edit User
                </div>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowEditModal(false)}
                  style={{
                    width: '40px',
                    height: '40px',
                    backgroundColor: '#f59e0b',
                    borderRadius: '8px',
                    opacity: 1,
                    backgroundImage: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 'bold',
                    color: '#ffffff',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleUpdateUser}>
                <div className="modal-body p-4" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                  
                  {/* Personal Information Section */}
                  <div className="mb-3">
                    <div className="mb-2 p-2 rounded" style={{ backgroundColor: '#4f46e5' }}>
                      <h6 className="mb-0 fw-bold text-white" style={{ fontSize: '14px' }}>Personal Information</h6>
                    </div>
                    <div className="row g-2">
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Name</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.name} onChange={e => setEditFormData({ ...editFormData, name: e.target.value })} required />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Husband/Wife Name</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.husbandOrWifeName} onChange={e => setEditFormData({ ...editFormData, husbandOrWifeName: e.target.value })} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Date of Birth</label>
                        <input type="date" className="form-control form-control-sm" value={editFormData.dateOfBirth} onChange={e => setEditFormData({ ...editFormData, dateOfBirth: e.target.value })} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Age</label>
                        <input type="number" className="form-control form-control-sm" value={editFormData.age} onChange={e => setEditFormData({ ...editFormData, age: e.target.value })} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Gender</label>
                        <select className="form-select form-select-sm" value={editFormData.gender} onChange={e => setEditFormData({ ...editFormData, gender: e.target.value })}>
                          <option value="">Select</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Subscription Status</label>
                        <select className="form-select form-select-sm" value={editFormData.subscriptionStatus} onChange={e => setEditFormData({ ...editFormData, subscriptionStatus: e.target.value })}>
                          <option value="">Select</option>
                          <option value="active">Active</option>
                          <option value="expired">Expired</option>
                          <option value="pending">Pending</option>
                        </select>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Is Active</label>
                        <select className="form-select form-select-sm" value={editFormData.isActive ? 'true' : 'false'} onChange={e => setEditFormData({ ...editFormData, isActive: e.target.value === 'true' })}>
                          <option value="true">Active</option>
                          <option value="false">Blocked</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Contact Information Section */}
                  <div className="mb-3">
                    <div className="mb-2 p-2 rounded" style={{ backgroundColor: '#10b981' }}>
                      <h6 className="mb-0 fw-bold text-white" style={{ fontSize: '14px' }}>Contact Information</h6>
                    </div>
                    <div className="row g-2">
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Phone</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.phone} onChange={e => setEditFormData({ ...editFormData, phone: e.target.value })} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>WhatsApp Number</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.whatsappNumber} onChange={e => setEditFormData({ ...editFormData, whatsappNumber: e.target.value })} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Email</label>
                        <input type="email" className="form-control form-control-sm" value={editFormData.email} onChange={e => setEditFormData({ ...editFormData, email: e.target.value })} />
                      </div>
                    </div>
                  </div>

                  {/* Medical Information Section */}
                  <div className="mb-3">
                    <div className="mb-2 p-2 rounded" style={{ backgroundColor: '#f59e0b' }}>
                      <h6 className="mb-0 fw-bold text-white" style={{ fontSize: '14px' }}>Medical Information</h6>
                    </div>
                    <div className="row g-2">
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Aadhar Number</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.aadharNumber} onChange={e => setEditFormData({ ...editFormData, aadharNumber: e.target.value })} />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Diseases (comma separated)</label>
                        <input type="text" className="form-control form-control-sm" value={Array.isArray(editFormData.diseases) ? editFormData.diseases.join(', ') : editFormData.diseases} onChange={e => setEditFormData({ ...editFormData, diseases: e.target.value })} />
                      </div>
                    </div>
                  </div>

                  {/* Address Information Section */}
                  <div className="mb-3">
                    <div className="mb-2 p-2 rounded" style={{ backgroundColor: '#3b82f6' }}>
                      <h6 className="mb-0 fw-bold text-white" style={{ fontSize: '14px' }}>Address Information</h6>
                    </div>
                    <div className="row g-2">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Street</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.address.street} onChange={e => setEditFormData({ ...editFormData, address: { ...editFormData.address, street: e.target.value } })} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>City</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.address.city} onChange={e => setEditFormData({ ...editFormData, address: { ...editFormData.address, city: e.target.value } })} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>District</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.address.district} onChange={e => setEditFormData({ ...editFormData, address: { ...editFormData.address, district: e.target.value } })} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Pincode</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.address.pincode} onChange={e => setEditFormData({ ...editFormData, address: { ...editFormData.address, pincode: e.target.value } })} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>State</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.address.state} onChange={e => setEditFormData({ ...editFormData, address: { ...editFormData.address, state: e.target.value } })} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Country</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.address.country} onChange={e => setEditFormData({ ...editFormData, address: { ...editFormData.address, country: e.target.value } })} />
                      </div>
                    </div>
                  </div>

                  {/* Other Information Section */}
                  <div className="mb-3">
                    <div className="mb-2 p-2 rounded" style={{ backgroundColor: '#8b5cf6' }}>
                      <h6 className="mb-0 fw-bold text-white" style={{ fontSize: '14px' }}>Other Information</h6>
                    </div>
                    <div className="row g-2">
                      <div className="col-md-8">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Profile Image URL</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.profileImage} onChange={e => setEditFormData({ ...editFormData, profileImage: e.target.value })} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label fw-semibold mb-1" style={{ fontSize: '13px' }}>Password</label>
                        <input type="text" className="form-control form-control-sm" value={editFormData.plainPassword} onChange={e => setEditFormData({ ...editFormData, plainPassword: e.target.value })} placeholder="Leave blank to keep current" />
                      </div>
                    </div>
                  </div>

                  {/* Children Information Section */}
                  <div className="mb-3">
                    <div className="mb-2 p-2 rounded d-flex justify-content-between align-items-center" style={{ backgroundColor: '#ec4899' }}>
                      <h6 className="mb-0 fw-bold text-white" style={{ fontSize: '14px' }}>Children Information (max 2)</h6>
                      {editFormData.children && editFormData.children.length < 2 && (
                        <button type="button" className="btn btn-light btn-sm" style={{ fontSize: '12px', padding: '2px 10px' }} onClick={() => setEditFormData({ ...editFormData, children: [...(editFormData.children || []), { name: '', fatherName: '', gender: '', dateOfBirth: '', age: '', aadharNumber: '', diseases: [] }] })}>
                          + Add Child
                        </button>
                      )}
                    </div>
                    {editFormData.children && editFormData.children.map((child, idx) => (
                      <div key={idx} className="border rounded p-2 mb-2" style={{ backgroundColor: '#fef3f2' }}>
                        <div className="row g-2">
                          <div className="col-md-3">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Name</label>
                            <input type="text" className="form-control form-control-sm" value={child.name || ''} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].name = e.target.value;
                              setEditFormData({ ...editFormData, children: updated });
                            }} />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Father Name</label>
                            <input type="text" className="form-control form-control-sm" value={child.fatherName || ''} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].fatherName = e.target.value;
                              setEditFormData({ ...editFormData, children: updated });
                            }} />
                          </div>
                          <div className="col-md-2">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Gender</label>
                            <select className="form-select form-select-sm" value={child.gender || ''} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].gender = e.target.value;
                              setEditFormData({ ...editFormData, children: updated });
                            }}>
                              <option value="">Select</option>
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                          <div className="col-md-2">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Date of Birth</label>
                            <input type="date" className="form-control form-control-sm" value={child.dateOfBirth ? child.dateOfBirth.slice(0,10) : ''} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].dateOfBirth = e.target.value;
                              setEditFormData({ ...editFormData, children: updated });
                            }} />
                          </div>
                          <div className="col-md-2">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Age</label>
                            <input type="number" className="form-control form-control-sm" value={child.age || ''} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].age = e.target.value;
                              setEditFormData({ ...editFormData, children: updated });
                            }} />
                          </div>
                          <div className="col-md-4">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Aadhar Number</label>
                            <input type="text" className="form-control form-control-sm" value={child.aadharNumber || ''} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].aadharNumber = e.target.value;
                              setEditFormData({ ...editFormData, children: updated });
                            }} />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label fw-semibold mb-1" style={{ fontSize: '12px' }}>Diseases (comma separated)</label>
                            <input type="text" className="form-control form-control-sm" value={Array.isArray(child.diseases) ? child.diseases.join(', ') : (child.diseases || '')} onChange={e => {
                              const updated = [...editFormData.children];
                              updated[idx].diseases = e.target.value.split(',').map(d => d.trim()).filter(Boolean);
                              setEditFormData({ ...editFormData, children: updated });
                            }} />
                          </div>
                          <div className="col-md-2 d-flex align-items-end">
                            <button type="button" className="btn btn-danger btn-sm w-100" style={{ fontSize: '12px' }} onClick={() => {
                              const updated = [...editFormData.children];
                              updated.splice(idx, 1);
                              setEditFormData({ ...editFormData, children: updated });
                            }}>Remove</button>
                          </div>
                        </div>
                      </div>
                    ))}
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
