import { useState, useEffect, useCallback } from 'react';
import { getAllWithdrawals, approveWithdrawal, rejectWithdrawal } from '../../services/withdrawalAPI';
import { toast } from 'react-hot-toast';
import './WithdrawalRequests.css';
import { format } from 'date-fns';
import { 
  FiDollarSign, 
  FiSearch, 
  FiFilter, 
  FiCheck, 
  FiX, 
  FiEye, 
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiUser,
  FiPhone,
  FiMail,
  FiCreditCard,
  FiGift,
  FiCalendar
} from 'react-icons/fi';

const WithdrawalRequests = () => {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: { count: 0, amount: 0 },
    completed: { count: 0, amount: 0 },
    rejected: { count: 0, amount: 0 }
  });
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  
  // Modals
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  
  // Form data
  const [transactionId, setTransactionId] = useState('');
  const [remarks, setRemarks] = useState('');

  const fetchWithdrawals = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAllWithdrawals(statusFilter, currentPage, 20, startDate, endDate);
      
      if (data.success) {
        console.log('Withdrawal data:', data.data); // Debug log
        setWithdrawals(data.data || []);
        setTotalPages(data.pages || 1);
        setTotalCount(data.total || 0);
        
        // Calculate stats
        const statsData = {
          pending: { count: 0, amount: 0 },
          completed: { count: 0, amount: 0 },
          rejected: { count: 0, amount: 0 }
        };
        
        (data.data || []).forEach(w => {
          if (statsData[w.status]) {
            statsData[w.status].count++;
            statsData[w.status].amount += w.amount;
          }
        });
        
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching withdrawals:', error);
      toast.error('Failed to load withdrawal requests');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, currentPage, startDate, endDate]);

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  const handleApprove = async () => {
    if (!selectedWithdrawal) return;
    
    if (!transactionId.trim()) {
      toast.error('Transaction ID is required');
      return;
    }

    try {
      const data = await approveWithdrawal(
        selectedWithdrawal._id,
        { transactionId, remarks }
      );
      
      if (data.success) {
        toast.success(data.message);
        setShowApproveModal(false);
        setTransactionId('');
        setRemarks('');
        setSelectedWithdrawal(null);
        fetchWithdrawals();
      }
    } catch (error) {
      console.error('Error approving withdrawal:', error);
      toast.error(error.response?.data?.message || 'Failed to approve withdrawal');
    }
  };

  const handleReject = async () => {
    if (!selectedWithdrawal) return;
    
    if (!remarks.trim()) {
      toast.error('Rejection reason is required');
      return;
    }

    try {
      const data = await rejectWithdrawal(
        selectedWithdrawal._id,
        remarks
      );
      
      if (data.success) {
        toast.success(data.message);
        setShowRejectModal(false);
        setRemarks('');
        setSelectedWithdrawal(null);
        fetchWithdrawals();
      }
    } catch (error) {
      console.error('Error rejecting withdrawal:', error);
      toast.error(error.response?.data?.message || 'Failed to reject withdrawal');
    }
  };

  const filteredWithdrawals = withdrawals.filter(w => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      w.user?.name?.toLowerCase().includes(search) ||
      w.user?.email?.toLowerCase().includes(search) ||
      w.user?.phone?.includes(search) ||
      w.accountNumber?.includes(search) ||
      w.upiId?.toLowerCase().includes(search)
    );
  });

  const getStatusBadge = (status) => {
    const styles = {
      pending: { bg: '#FFFF00', color: '#000000', icon: FiClock },
      completed: { bg: '#00FF00', color: '#000000', icon: FiCheckCircle },
      rejected: { bg: '#fee2e2', color: '#991b1b', icon: FiXCircle }
    };
    
    const style = styles[status] || styles.pending;
    const Icon = style.icon;
    
    return (
      <span 
        className="badge d-inline-flex align-items-center gap-1" 
        style={{ background: style.bg, color: style.color, fontSize: '0.75rem', padding: '0.4rem 0.8rem', fontWeight: '500' }}
      >
        <Icon size={12} />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getPaymentMethodBadge = (method) => {
    const styles = {
      upi: { bg: '#FFFF00', color: '#000000' },
      bank: { bg: '#00FF00', color: '#000000' },
      other: { bg: '#f3e8ff', color: '#6b21a6' }
    };
    
    const style = styles[method] || styles.other;
    
    return (
      <span 
        className="badge" 
        style={{ background: style.bg, color: style.color, fontSize: '0.7rem', padding: '0.35rem 0.65rem' }}
      >
        {method === 'upi' ? 'UPI' : method === 'bank' ? 'Bank Transfer' : method}
      </span>
    );
  };

  if (loading && withdrawals.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4 withdraw-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1 d-flex align-items-center gap-2">
            <FiDollarSign className="text-primary" />
            App User Withdrawal Requests
          </h2>
          <p className="text-muted mb-0">Manage app user withdrawal requests</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-0 mb-4 withdraw-stats">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#f59e0b' }}>
            <div className="card-body p-3 text-white">
              <div className="d-flex align-items-center gap-3">
                <div style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <FiClock size={26} />
                </div>
                <div className="flex-grow-1">
                  <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '2rem' }}>{stats.pending.count}</h3>
                  <p className="mb-1 text-white" style={{ opacity: 0.9, fontSize: '1rem' }}>Pending Requests</p>
                  <div className="text-white" style={{ opacity: 0.85, fontSize: '0.95rem' }}>
                    Total: <strong>₹{stats.pending.amount.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#10b981' }}>
            <div className="card-body p-3 text-white">
              <div className="d-flex align-items-center gap-3">
                <div style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <FiCheckCircle size={26} />
                </div>
                <div className="flex-grow-1">
                  <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '2rem' }}>{stats.completed.count}</h3>
                  <p className="mb-1 text-white" style={{ opacity: 0.9, fontSize: '1rem' }}>Completed</p>
                  <div className="text-white" style={{ opacity: 0.85, fontSize: '0.95rem' }}>
                    Total: <strong>₹{stats.completed.amount.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#ef4444' }}>
            <div className="card-body p-3 text-white">
              <div className="d-flex align-items-center gap-3">
                <div style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <FiXCircle size={26} />
                </div>
                <div className="flex-grow-1">
                  <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '2rem' }}>{stats.rejected.count}</h3>
                  <p className="mb-1 text-white" style={{ opacity: 0.9, fontSize: '1rem' }}>Rejected</p>
                  <div className="text-white" style={{ opacity: 0.85, fontSize: '0.95rem' }}>
                    Total: <strong>₹{stats.rejected.amount.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '12px' }}>
        <div className="card-body p-3">
          <div className="row g-2">
            <div className="col-12 col-md-3">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiSearch size={18} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by name, email, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="col-12 col-md-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiFilter size={18} className="text-muted" />
                </span>
                <select
                  className="form-select border-start-0"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
            <div className="col-12 col-md-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiCalendar size={18} className="text-muted" />
                </span>
                <input
                  type="date"
                  className="form-control border-start-0"
                  placeholder="Start Date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>
            <div className="col-12 col-md-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiCalendar size={18} className="text-muted" />
                </span>
                <input
                  type="date"
                  className="form-control border-start-0"
                  placeholder="End Date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>
            <div className="col-12 col-md-3 d-flex align-items-center justify-content-md-end">
              <span className="text-muted small">
                Showing {filteredWithdrawals.length} of {totalCount} requests
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Withdrawals Table */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: '12px' }}>
        <div className="card-body p-0">
          <div className="table-responsive withdraw-table-wrap">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ background: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)', borderBottom: '2px solid #e5e7eb' }}>
                <tr>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', width: '60px' }}>S.No</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>User Details</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Phone</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Amount</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Payment Method</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Account Info</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Requested At</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Status</th>
                  <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredWithdrawals.length > 0 ? (
                  filteredWithdrawals.map((withdrawal, index) => (
                    <tr key={withdrawal._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ fontSize: '0.85rem', padding: '1rem', fontWeight: '600', color: '#6b7280' }}>
                        {(currentPage - 1) * 20 + index + 1}
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        <div className="d-flex align-items-center gap-2">
                          <div className="rounded-circle bg-white d-flex align-items-center justify-content-center"
                               style={{ width: '36px', height: '36px', border: '1px solid #dee2e6' }}>
                            <FiUser size={18} className="text-primary" />
                          </div>
                          <div>
                            <div className="fw-semibold text-dark">{withdrawal.user?.name || 'Unknown'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        <div className="d-flex align-items-center gap-1">
                          <FiPhone size={14} className="text-muted" />
                          <span className="text-dark">{withdrawal.user?.phone || 'N/A'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        <span className="fw-bold text-dark">₹{withdrawal.amount.toLocaleString()}</span>
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        {getPaymentMethodBadge(withdrawal.paymentMethod)}
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        <div className="small">
                          {withdrawal.paymentMethod === 'upi' && withdrawal.upiId && (
                            <div className="d-flex align-items-center gap-1">
                              <FiCreditCard size={14} className="text-muted" />
                              <span className="text-dark">{withdrawal.upiId}</span>
                            </div>
                          )}
                          {withdrawal.paymentMethod === 'bank' && (
                            <>
                              <div className="text-muted">A/C: {withdrawal.accountNumber}</div>
                              <div className="text-muted">IFSC: {withdrawal.ifscCode}</div>
                            </>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem', color: '#6b7280' }}>
                        {withdrawal.requestedAt && format(new Date(withdrawal.requestedAt), 'dd MMM yyyy, hh:mm a')}
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        {getStatusBadge(withdrawal.status)}
                      </td>
                      <td style={{ fontSize: '0.85rem', padding: '1rem' }}>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-pill px-3"
                            onClick={() => {
                              setSelectedWithdrawal(withdrawal);
                              setShowDetailsModal(true);
                            }}
                          >
                            <FiEye size={14} />
                          </button>
                          {withdrawal.status === 'pending' && (
                            <>
                              <button
                                className="btn btn-sm btn-success rounded-pill px-3"
                                onClick={() => {
                                  setSelectedWithdrawal(withdrawal);
                                  setShowApproveModal(true);
                                }}
                              >
                                <FiCheck size={14} />
                              </button>
                              <button
                                className="btn btn-sm btn-danger rounded-pill px-3"
                                onClick={() => {
                                  setSelectedWithdrawal(withdrawal);
                                  setShowRejectModal(true);
                                }}
                              >
                                <FiX size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" className="text-center py-5">
                      <div className="text-muted">
                        <FiDollarSign size={48} className="mb-3 opacity-50" />
                        <p className="mb-0">No withdrawal requests found</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center p-3 border-top">
              <div className="text-muted small">
                Page {currentPage} of {totalPages}
              </div>
              <div className="btn-group">
                <button
                  className="btn btn-sm btn-outline-primary"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-outline-primary"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      {showApproveModal && selectedWithdrawal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">Approve Withdrawal Request</h5>
                <button type="button" onClick={() => {
                  setShowApproveModal(false);
                  setTransactionId('');
                  setRemarks('');
                }} style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}>×</button>
              </div>
              <div className="modal-body">
                <div className="alert alert-info d-flex align-items-start gap-2">
                  <FiCheckCircle size={20} className="mt-1" />
                  <div>
                    <strong>User:</strong> {selectedWithdrawal.user?.name || 'Unknown'}<br />
                    <strong>Amount:</strong> ₹{selectedWithdrawal.amount.toLocaleString()}<br />
                    <strong>Method:</strong> {selectedWithdrawal.paymentMethod}
                  </div>
                </div>
                
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Transaction ID <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter payment transaction ID"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                  />
                  <div className="form-text">Enter the transaction ID after completing the payment</div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Remarks (Optional)</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    placeholder="Add any remarks..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4"
                  onClick={() => {
                    setShowApproveModal(false);
                    setTransactionId('');
                    setRemarks('');
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-success rounded-pill px-4"
                  onClick={handleApprove}
                >
                  <FiCheck className="me-2" />
                  Approve & Process
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedWithdrawal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">Reject Withdrawal Request</h5>
                <button type="button" onClick={() => {
                  setShowRejectModal(false);
                  setRemarks('');
                }} style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}>×</button>
              </div>
              <div className="modal-body">
                <div className="alert alert-warning d-flex align-items-start gap-2">
                  <FiXCircle size={20} className="mt-1" />
                  <div>
                    <strong>User:</strong> {selectedWithdrawal.user?.name || 'Unknown'}<br />
                    <strong>Amount:</strong> ₹{selectedWithdrawal.amount.toLocaleString()}
                  </div>
                </div>
                
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Rejection Reason <span className="text-danger">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows="4"
                    placeholder="Explain why this withdrawal is being rejected..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4"
                  onClick={() => {
                    setShowRejectModal(false);
                    setRemarks('');
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger rounded-pill px-4"
                  onClick={handleReject}
                >
                  <FiX className="me-2" />
                  Reject Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedWithdrawal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">Withdrawal Request Details</h5>
                <button type="button" onClick={() => setShowDetailsModal(false)} style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}>×</button>
              </div>
              <div className="modal-body">
                <div className="row g-0">
                  <div className="col-12">
                    <div className="card bg-light border-0">
                      <div className="card-body">
                        <h6 className="fw-bold mb-3">User Information</h6>
                        <div className="row">
                          <div className="col-6">
                            <p className="mb-2"><strong>Name:</strong> {selectedWithdrawal.user?.name || 'Unknown'}</p>
                            <p className="mb-2"><strong>Email:</strong> {selectedWithdrawal.user?.email || 'N/A'}</p>
                          </div>
                          <div className="col-6">
                            <p className="mb-2">
                              <strong>Referral Code:</strong>{' '}
                              {selectedWithdrawal.user?.referralCode ? (
                                <span className="badge" style={{ background: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)', color: '#065f46', fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}>
                                  {selectedWithdrawal.user.referralCode}
                                </span>
                              ) : 'N/A'}
                            </p>
                            <p className="mb-2"><strong>Phone:</strong> {selectedWithdrawal.user?.phone || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="row">
                          <div className="col-12">
                            <p className="mb-0"><strong>Status:</strong> {getStatusBadge(selectedWithdrawal.status)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12">
                    <div className="card bg-light border-0">
                      <div className="card-body">
                        <h6 className="fw-bold mb-3">Payment Information</h6>
                        <div className="row">
                          <div className="col-6">
                            <p className="mb-2"><strong>Amount:</strong> ₹{selectedWithdrawal.amount.toLocaleString()}</p>
                            <p className="mb-2"><strong>Method:</strong> {getPaymentMethodBadge(selectedWithdrawal.paymentMethod)}</p>
                          </div>
                          <div className="col-6">
                            {selectedWithdrawal.paymentMethod === 'upi' && (
                              <p className="mb-2"><strong>UPI ID:</strong> {selectedWithdrawal.upiId || 'N/A'}</p>
                            )}
                            {selectedWithdrawal.paymentMethod === 'bank' && (
                              <>
                                <p className="mb-2"><strong>Account:</strong> {selectedWithdrawal.accountNumber}</p>
                                <p className="mb-2"><strong>IFSC:</strong> {selectedWithdrawal.ifscCode}</p>
                                <p className="mb-2"><strong>Bank:</strong> {selectedWithdrawal.bankName}</p>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12">
                    <div className="card bg-light border-0">
                      <div className="card-body">
                        <h6 className="fw-bold mb-3">Timeline</h6>
                        <p className="mb-2">
                          <strong>Requested At:</strong>{' '}
                          {selectedWithdrawal.requestedAt && format(new Date(selectedWithdrawal.requestedAt), 'dd MMM yyyy, hh:mm a')}
                        </p>
                        {selectedWithdrawal.processedAt && (
                          <p className="mb-2">
                            <strong>Processed At:</strong>{' '}
                            {format(new Date(selectedWithdrawal.processedAt), 'dd MMM yyyy, hh:mm a')}
                          </p>
                        )}
                        {selectedWithdrawal.transactionId && (
                          <p className="mb-2"><strong>Transaction ID:</strong> {selectedWithdrawal.transactionId}</p>
                        )}
                        {selectedWithdrawal.remarks && (
                          <p className="mb-0"><strong>Remarks:</strong> {selectedWithdrawal.remarks}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4"
                  onClick={() => setShowDetailsModal(false)}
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

export default WithdrawalRequests;
