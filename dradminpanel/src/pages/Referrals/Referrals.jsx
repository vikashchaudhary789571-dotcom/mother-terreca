import { useEffect, useState } from 'react';
import { referralAPI } from '../../config/api';
import { FiUsers, FiDollarSign, FiTrendingUp, FiSearch, FiFilter, FiCheckCircle, FiXCircle, FiClock, FiEye, FiTrash2, FiRefreshCw, FiEdit } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Referrals = () => {
  const [referrals, setReferrals] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReferrals, setTotalReferrals] = useState(0);
  const [selectedReferral, setSelectedReferral] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Auto-filter effect with debounce
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchReferrals();
    }, 500);
    return () => clearTimeout(delayDebounce);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, currentPage, filterStatus]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await referralAPI.getSystemStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchReferrals = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 20,
        ...(filterStatus && { status: filterStatus })
      };
      
      const response = await referralAPI.getAll(params);
      if (response.data.success) {
        setReferrals(response.data.data || []);
        setTotalPages(response.data.pages || 1);
        setTotalReferrals(response.data.total || 0);
      } else {
        toast.error('Failed to fetch referrals');
        setReferrals([]);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch referrals';
      toast.error(errorMessage);
      console.error('Error fetching referrals:', error);
      setReferrals([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredReferrals = searchTerm 
    ? referrals.filter(referral =>
        referral.referrer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        referral.referrer?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        referral.referred?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        referral.referred?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        referral.referralCode?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : referrals;

  const handleView = async (id) => {
    try {
      const response = await referralAPI.getById(id);
      if (response.data.success) {
        setSelectedReferral(response.data.data);
        setShowModal(true);
      }
    } catch {
      toast.error('Failed to fetch referral details');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this referral?')) return;
    
    try {
      const response = await referralAPI.delete(id);
      if (response.data.success) {
        toast.success('Referral deleted successfully');
        fetchReferrals();
        fetchStats();
        setShowModal(false);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete referral');
    }
  };

  const handleCreditCommission = async (id) => {
    if (!window.confirm('Confirm manual credit of commission?')) return;
    
    try {
      const response = await referralAPI.creditCommission(id);
      if (response.data.success) {
        toast.success('Commission credited successfully');
        fetchReferrals();
        fetchStats();
        if (showModal) {
          handleView(id);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to credit commission');
    }
  };

  const handleReverseCommission = async (id) => {
    if (!window.confirm('Confirm reversal of commission?')) return;
    
    try {
      const response = await referralAPI.reverseCommission(id);
      if (response.data.success) {
        toast.success('Commission reversed successfully');
        fetchReferrals();
        fetchStats();
        if (showModal) {
          handleView(id);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reverse commission');
    }
  };





  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: '#FFFF00', color: '#000000', icon: FiClock, text: 'Pending' },
      confirmed: { bg: '#00FF00', color: '#000000', icon: FiCheckCircle, text: 'Confirmed' },
      credited: { bg: '#00FF00', color: '#000000', icon: FiCheckCircle, text: 'Credited' },
      reversed: { bg: '#fee2e2', color: '#991b1b', icon: FiXCircle, text: 'Reversed' },
      expired: { bg: '#6c757d', color: '#ffffff', icon: FiXCircle, text: 'Expired' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <span className="badge d-inline-flex align-items-center gap-1" style={{ backgroundColor: config.bg, color: config.color }}>
        <Icon size={14} />
        {config.text}
      </span>
    );
  };

  return (
    <div className="container-fluid p-4 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="mb-2 fw-bold">
                <FiUsers className="me-2" />
                Referral System Management
              </h2>
              <p className="mb-0 opacity-90">
                Total {totalReferrals} referrals tracked
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="row g-2 mb-4">
          <div className="col-12 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#f59e0b' }}>
              <div className="card-body" style={{ padding: 'clamp(0.5rem, 2vw, 0.75rem)' }}>
                <div className="d-flex align-items-center" style={{ gap: 'clamp(0.4rem, 1.5vw, 0.5rem)' }}>
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 'clamp(32px, 8vw, 40px)', height: 'clamp(32px, 8vw, 40px)', background: 'rgba(255,255,255,0.25)' }}>
                    <FiUsers className="text-white" size={20} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: 'clamp(1rem, 4vw, 1.5rem)', lineHeight: 1.2 }}>{stats.totalReferrals || 0}</h3>
                    <p className="mb-0 text-white" style={{ opacity: 0.9, fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)', lineHeight: 1.3 }}>Total Referrals</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#10b981' }}>
              <div className="card-body" style={{ padding: 'clamp(0.5rem, 2vw, 0.75rem)' }}>
                <div className="d-flex align-items-center" style={{ gap: 'clamp(0.4rem, 1.5vw, 0.5rem)' }}>
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 'clamp(32px, 8vw, 40px)', height: 'clamp(32px, 8vw, 40px)', background: 'rgba(255,255,255,0.25)' }}>
                    <FiDollarSign className="text-white" size={20} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: 'clamp(1rem, 4vw, 1.5rem)', lineHeight: 1.2 }}>₹{stats.totalCommissionPaid || 0}</h3>
                    <p className="mb-0 text-white" style={{ opacity: 0.9, fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)', lineHeight: 1.3 }}>Total Commission</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#8b5cf6' }}>
              <div className="card-body" style={{ padding: 'clamp(0.5rem, 2vw, 0.75rem)' }}>
                <div className="d-flex align-items-center" style={{ gap: 'clamp(0.4rem, 1.5vw, 0.5rem)' }}>
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 'clamp(32px, 8vw, 40px)', height: 'clamp(32px, 8vw, 40px)', background: 'rgba(255,255,255,0.25)' }}>
                    <FiClock className="text-white" size={20} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: 'clamp(1rem, 4vw, 1.5rem)', lineHeight: 1.2 }}>{stats.pendingReferrals || 0}</h3>
                    <p className="mb-0 text-white" style={{ opacity: 0.9, fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)', lineHeight: 1.3 }}>Pending</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#06b6d4' }}>
              <div className="card-body" style={{ padding: 'clamp(0.5rem, 2vw, 0.75rem)' }}>
                <div className="d-flex align-items-center" style={{ gap: 'clamp(0.4rem, 1.5vw, 0.5rem)' }}>
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 'clamp(32px, 8vw, 40px)', height: 'clamp(32px, 8vw, 40px)', background: 'rgba(255,255,255,0.25)' }}>
                    <FiTrendingUp className="text-white" size={20} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: 'clamp(1rem, 4vw, 1.5rem)', lineHeight: 1.2 }}>{stats.activeReferrers || 0}</h3>
                    <p className="mb-0 text-white" style={{ opacity: 0.9, fontSize: 'clamp(0.65rem, 2.5vw, 0.875rem)', lineHeight: 1.3 }}>Active Referrers</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card border-0 shadow-lg rounded-4 mb-4 hover-lift">
        <div className="card-body p-4">
          <div className="row g-3">
            {/* Search */}
            <div className="col-12 col-lg-8">
              <div className="d-flex gap-2">
                <div className="position-relative flex-grow-1">
                  <FiSearch className="position-absolute top-50 translate-middle-y ms-3 text-muted" size={20} />
                  <input
                    type="text"
                    className="form-control form-control-lg ps-5 border-2 rounded-3"
                    placeholder="🔍 Search by referrer, referred user, or referral code..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    autoComplete="off"
                  />
                  {loading && searchTerm && (
                    <div className="position-absolute top-50 end-0 translate-middle-y me-3">
                      <div className="spinner-border spinner-border-sm text-orange" role="status">
                        <span className="visually-hidden">Searching...</span>
                      </div>
                    </div>
                  )}
                </div>
                {searchTerm && (
                  <button 
                    type="button" 
                    className="btn btn-outline-secondary btn-lg px-4 rounded-3"
                    onClick={handleClearSearch}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    ✕ Clear
                  </button>
                )}
              </div>
            </div>

            {/* Status Filter */}
            <div className="col-12 col-lg-4">
              <div className="d-flex align-items-center gap-2 h-100">
                <FiFilter className="text-muted flex-shrink-0" size={20} />
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select form-select-lg border-2 rounded-3"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="credited">Credited</option>
                  <option value="reversed">Reversed</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Results Info */}
      {searchTerm && (
        <div className="alert alert-info rounded-4 d-flex align-items-center gap-2 mb-3">
          <FiSearch size={18} />
          <span>
            Showing results for: <strong>"{searchTerm}"</strong> 
            {filteredReferrals.length > 0 ? ` - Found ${filteredReferrals.length} referral${filteredReferrals.length !== 1 ? 's' : ''}` : ' - No results found'}
          </span>
        </div>
      )}

      {/* Referrals Table */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden hover-lift">
        <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="table table-hover align-middle mb-0" style={{ minWidth: '1100px' }}>
            <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border text-center" style={{ minWidth: '70px', whiteSpace: 'nowrap' }}>S.No</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border" style={{ minWidth: '200px', whiteSpace: 'nowrap' }}>Referrer</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border" style={{ minWidth: '200px', whiteSpace: 'nowrap' }}>Referred User</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border" style={{ minWidth: '130px', whiteSpace: 'nowrap' }}>Commission</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border" style={{ minWidth: '120px', whiteSpace: 'nowrap' }}>Status</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border" style={{ minWidth: '130px', whiteSpace: 'nowrap' }}>Date</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border text-end" style={{ minWidth: '150px', whiteSpace: 'nowrap' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-muted mt-2 mb-0">Loading referrals...</p>
                  </td>
                </tr>
              ) : filteredReferrals.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-muted">
                    <FiUsers size={48} className="mb-3 opacity-50" />
                    <p className="mb-0">No referrals found</p>
                  </td>
                </tr>
              ) : (
                filteredReferrals.map((referral, index) => (
                  <tr key={referral._id} style={{ transition: 'all 0.2s' }}>
                    <td className="px-4 py-3 text-center border">
                      <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                    </td>
                    <td className="px-4 py-3 border">
                      <div className="d-flex align-items-center gap-2" style={{ minWidth: '180px' }}>
                        <div 
                          className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold"
                          style={{ 
                            minWidth: '36px',
                            width: '36px', 
                            height: '36px',
                            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                            fontSize: '14px',
                            flexShrink: 0
                          }}
                        >
                          {referral.referrer?.name?.charAt(0).toUpperCase() || 'R'}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="fw-semibold" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{referral.referrer?.name || 'N/A'}</div>
                          <div className="small" style={{ color: '#0066cc', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{referral.referrer?.referralCode || ''}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 border">
                      <div style={{ minWidth: '180px' }}>
                        <div className="fw-semibold" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{referral.referred?.name || 'N/A'}</div>
                        <div className="small" style={{ color: '#0066cc', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{referral.referred?.referralCode || ''}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 border">
                      <div className="fw-semibold text-success" style={{ whiteSpace: 'nowrap' }}>
                        ₹{referral.commission?.amount || 0}
                      </div>
                      <div className="small text-muted" style={{ whiteSpace: 'nowrap' }}>
                        From Plan Bonus
                      </div>
                    </td>
                    <td className="px-4 py-3 border">
                      {getStatusBadge(referral.status)}
                    </td>
                    <td className="px-4 py-3 border">
                      <div className="small" style={{ whiteSpace: 'nowrap' }}>
                        {referral.createdAt ? format(new Date(referral.createdAt), 'MMM dd, yyyy') : 'N/A'}
                      </div>
                      <div className="small text-muted" style={{ whiteSpace: 'nowrap' }}>
                        {referral.createdAt ? format(new Date(referral.createdAt), 'HH:mm') : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-end border">
                      <div className="d-flex gap-2 justify-content-end" style={{ whiteSpace: 'nowrap' }}>
                        <button
                          className="btn btn-sm btn-outline-primary rounded-3"
                          onClick={() => handleView(referral._id)}
                          title="View Details"
                        >
                          <FiEye size={14} />
                        </button>

                        {referral.status === 'confirmed' && (
                          <button
                            className="btn btn-sm btn-success rounded-3"
                            onClick={() => handleCreditCommission(referral._id)}
                            title="Credit Commission"
                          >
                            <FiCheckCircle size={14} />
                          </button>
                        )}
                        {referral.status === 'credited' && (
                          <button
                            className="btn btn-sm btn-warning rounded-3"
                            onClick={() => handleReverseCommission(referral._id)}
                            title="Reverse Commission"
                          >
                            <FiRefreshCw size={14} />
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="d-flex justify-content-center align-items-center gap-2 mt-4">
          <button
            className="btn btn-outline-primary"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span className="mx-3">
            Page {currentPage} of {totalPages}
          </span>
          <button
            className="btn btn-outline-primary"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* Referral Details Modal */}
      {showModal && selectedReferral && (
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
          onClick={() => setShowModal(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()} 
            style={{ 
              width: '90%',
              maxWidth: '1000px',
              margin: '0 auto'
            }}
          >
            <div className="bg-white border-0 shadow-lg rounded-4" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-0 py-3 rounded-top-4" style={{ flexShrink: 0, background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                <h5 className="fw-bold d-flex align-items-center gap-2" style={{ color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.3)', margin: 0, fontSize: '1.4rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>🔗</span>
                  <span style={{ color: '#fff', fontSize: '1.4rem' }}>Referral Details</span>
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  style={{
                    background: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    color: '#d97706',
                    lineHeight: 1
                  }}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="modal-body p-0" style={{ overflowY: 'auto', flex: 1 }}>
                
                {/* Referrer Information Section */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 p-3 border-start border-primary border-4">
                    <h6 className="fw-bold text-dark mb-0">👤 Referrer Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Name:</td>
                        <td className="fw-semibold">{selectedReferral.referrer?.name || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Email:</td>
                        <td className="fw-semibold">{selectedReferral.referrer?.email || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Phone:</td>
                        <td className="fw-semibold">
                          <a href={`tel:${selectedReferral.referrer?.phone}`} className="text-decoration-none">
                            {selectedReferral.referrer?.phone || 'N/A'}
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Referral Code:</td>
                        <td>
                          <code className="badge bg-warning text-dark px-3 py-2 fs-6">
                            {selectedReferral.referrer?.referralCode || 'N/A'}
                          </code>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Referred User Section */}
                <div className="mb-0">
                  <div className="bg-success bg-opacity-10 p-3 border-start border-success border-4">
                    <h6 className="fw-bold text-dark mb-0">👥 Referred User</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Name:</td>
                        <td className="fw-semibold">{selectedReferral.referred?.name || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Email:</td>
                        <td className="fw-semibold">{selectedReferral.referred?.email || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Phone:</td>
                        <td className="fw-semibold">
                          <a href={`tel:${selectedReferral.referred?.phone}`} className="text-decoration-none">
                            {selectedReferral.referred?.phone || 'N/A'}
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Joined Date:</td>
                        <td className="fw-semibold">
                          {selectedReferral.createdAt ? format(new Date(selectedReferral.createdAt), 'MMM dd, yyyy') : 'N/A'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Commission & Status Section */}
                <div className="mb-0">
                  <div className="bg-info bg-opacity-10 p-3 border-start border-info border-4">
                    <h6 className="fw-bold text-dark mb-0">💰 Commission & Status</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Status:</td>
                        <td>{getStatusBadge(selectedReferral.status)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Commission Amount:</td>
                        <td className="fw-bold text-success fs-5">₹{selectedReferral.commission?.amount || 0}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Percentage:</td>
                        <td className="fw-semibold">{selectedReferral.commission?.percentage || 0}%</td>
                      </tr>
                      {selectedReferral.subscription && (
                        <>
                          <tr>
                            <td className="text-muted fw-semibold">Subscription Plan:</td>
                            <td>
                              <span className="badge bg-purple bg-opacity-10 text-dark px-3 py-2">
                                {selectedReferral.subscription.planId?.name || 'N/A'}
                              </span>
                            </td>
                          </tr>
                          <tr>
                            <td className="text-muted fw-semibold">Plan Price:</td>
                            <td className="fw-semibold">₹{selectedReferral.subscription.planPrice || 0}</td>
                          </tr>
                        </>
                      )}
                      {selectedReferral.commission?.creditedAt && (
                        <tr>
                          <td className="text-muted fw-semibold">Credited At:</td>
                          <td className="fw-semibold text-success">
                            {format(new Date(selectedReferral.commission.creditedAt), 'MMM dd, yyyy - HH:mm')}
                          </td>
                        </tr>
                      )}
                      {selectedReferral.commission?.reversedAt && (
                        <tr>
                          <td className="text-muted fw-semibold">Reversed At:</td>
                          <td className="fw-semibold text-danger">
                            {format(new Date(selectedReferral.commission.reversedAt), 'MMM dd, yyyy - HH:mm')}
                          </td>
                        </tr>
                      )}
                      {selectedReferral.expiresAt && (
                        <tr>
                          <td className="text-muted fw-semibold">Expires At:</td>
                          <td className="fw-semibold">
                            {format(new Date(selectedReferral.expiresAt), 'MMM dd, yyyy')}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Actions Section */}
                <div className="mb-0">
                  <div className="bg-danger bg-opacity-10 p-3 border-start border-danger border-4">
                    <h6 className="fw-bold text-dark mb-0">⚡ Actions</h6>
                  </div>
                  <div className="p-3">
                    <div className="d-flex gap-2 flex-wrap">
                      {selectedReferral.status === 'confirmed' && (
                        <button
                          className="btn btn-success px-4"
                          onClick={() => handleCreditCommission(selectedReferral._id)}
                        >
                          <FiCheckCircle className="me-2" />
                          Credit Commission
                        </button>
                      )}
                      {selectedReferral.status === 'credited' && (
                        <button
                          className="btn btn-warning px-4"
                          onClick={() => handleReverseCommission(selectedReferral._id)}
                        >
                          <FiRefreshCw className="me-2" />
                          Reverse Commission
                        </button>
                      )}
                      <button
                        className="btn btn-danger px-4"
                        onClick={() => handleDelete(selectedReferral._id)}
                      >
                        <FiTrash2 className="me-2" />
                        Delete Referral
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer border-0 bg-light rounded-bottom-4" style={{ flexShrink: 0 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3" 
                  onClick={() => setShowModal(false)}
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

export default Referrals;
