import { useState, useEffect, useCallback } from 'react';
import { paymentProofAPI } from '../../services/paymentProofAPI';
import { toast } from 'react-hot-toast';
import './PaymentProofs.css';
import { 
  FiSearch, FiEye, FiCheck, FiX, FiDownload, FiFilter,
  FiClock, FiCheckCircle, FiXCircle, FiDollarSign, FiCalendar, FiUser
} from 'react-icons/fi';
import { format } from 'date-fns';
import { getImageUrl } from '../../utils/imageHelper';

const PaymentProofs = () => {
  const [proofs, setProofs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: { count: 0, totalAmount: 0 },
    approved: { count: 0, totalAmount: 0 },
    rejected: { count: 0, totalAmount: 0 }
  });
  const [selectedProof, setSelectedProof] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Form data
  const [coinsToAdd, setcoinsToAdd] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const fetchPaymentProofs = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 20
      };
      
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await paymentProofAPI.getAllPaymentProofs(params);
      
      if (response.data.success) {
        setProofs(response.data.data);
        setStats(response.data.stats);
        setTotalPages(response.data.pagination.totalPages);
      }
    } catch (error) {
      console.error('Error fetching payment proofs:', error);
      toast.error('Failed to load payment proofs');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, startDate, endDate, currentPage]);

  useEffect(() => {
    fetchPaymentProofs();
  }, [fetchPaymentProofs]);

  const handleViewDetails = (proof) => {
    setSelectedProof(proof);
    setShowViewModal(true);
  };

  const handleApproveClick = (proof) => {
    setSelectedProof(proof);
    setcoinsToAdd(proof.amount.toString());
    setAdminNotes('');
    setShowApproveModal(true);
  };

  const handleRejectClick = (proof) => {
    setSelectedProof(proof);
    setAdminNotes('');
    setShowRejectModal(true);
  };

  const handleApprove = async () => {
    try {
      const response = await paymentProofAPI.approvePaymentProof(selectedProof._id, {
        coinsToAdd: parseInt(coinsToAdd),
        adminNotes
      });

      if (response.data.success) {
        toast.success(response.data.message);
        setShowApproveModal(false);
        fetchPaymentProofs();
      }
    } catch (error) {
      console.error('Error approving payment:', error);
      toast.error(error.response?.data?.message || 'Failed to approve payment');
    }
  };

  const handleReject = async () => {
    try {
      if (!adminNotes.trim()) {
        toast.error('Please provide a reason for rejection');
        return;
      }

      const response = await paymentProofAPI.rejectPaymentProof(selectedProof._id, {
        adminNotes
      });

      if (response.data.success) {
        toast.success('Payment proof rejected');
        setShowRejectModal(false);
        fetchPaymentProofs();
      }
    } catch (error) {
      console.error('Error rejecting payment:', error);
      toast.error(error.response?.data?.message || 'Failed to reject payment');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this payment proof?')) return;

    try {
      const response = await paymentProofAPI.deletePaymentProof(id);
      if (response.data.success) {
        toast.success('Payment proof deleted');
        fetchPaymentProofs();
      }
    } catch (error) {
      console.error('Error deleting payment proof:', error);
      toast.error('Failed to delete payment proof');
    }
  };

  const viewImage = (imagePath) => {
    setSelectedImage(imagePath);
    setShowImageModal(true);
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { icon: FiClock, style: { backgroundColor: '#FFFF00', color: '#000000' }, text: 'Pending' },
      approved: { icon: FiCheckCircle, style: { backgroundColor: '#00FF00', color: '#000000' }, text: 'Approved' },
      rejected: { icon: FiXCircle, style: { backgroundColor: '#fee2e2', color: '#991b1b' }, text: 'Rejected' }
    };
    
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    
    return (
      <span className="badge d-flex align-items-center gap-1" style={{ ...badge.style, fontSize: '0.85rem' }}>
        <Icon size={14} />
        {badge.text}
      </span>
    );
  };

  return (
    <div className="container-fluid py-4 payment-page">
      {/* Stats Cards */}
      <div className="row mb-4 payment-stats">
        <div className="col-md-4 mb-3">
          <div className="card border-0 shadow-sm h-100" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <div className="card-body text-white">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-1 opacity-75">Pending</h6>
                  <h3 className="mb-0 fw-bold">{stats.pending.count}</h3>
                  <small className="opacity-75">₹{stats.pending.totalAmount.toLocaleString()}</small>
                </div>
                <FiClock size={40} className="opacity-50" />
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-3">
          <div className="card border-0 shadow-sm h-100" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }}>
            <div className="card-body text-white">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-1 opacity-75">Approved</h6>
                  <h3 className="mb-0 fw-bold">{stats.approved.count}</h3>
                  <small className="opacity-75">₹{stats.approved.totalAmount.toLocaleString()}</small>
                </div>
                <FiCheckCircle size={40} className="opacity-50" />
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-3">
          <div className="card border-0 shadow-sm h-100" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
            <div className="card-body text-white">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-1 opacity-75">Rejected</h6>
                  <h3 className="mb-0 fw-bold">{stats.rejected.count}</h3>
                  <small className="opacity-75">₹{stats.rejected.totalAmount.toLocaleString()}</small>
                </div>
                <FiXCircle size={40} className="opacity-50" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h4 className="mb-0">Payment Proofs</h4>
          </div>

          {/* Filters */}
          <div className="row mb-3">
            <div className="col-md-4 mb-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiSearch />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by user name, email or transaction ID..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>
            <div className="col-md-2 mb-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiFilter />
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
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
            <div className="col-md-3 mb-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiCalendar />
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
            <div className="col-md-3 mb-2">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiCalendar />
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
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : proofs.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <FiDollarSign size={48} className="mb-3 opacity-50" />
              <p>No payment proofs found</p>
            </div>
          ) : (
            <>
              <div className="table-responsive payment-table-wrap">
                <table className="table table-hover align-middle">
                  <thead className="bg-light">
                    <tr>
                      <th className="border text-center" style={{ width: '60px' }}>S.No</th>
                      <th className="border">User</th>
                      <th className="border">Amount</th>
                      <th className="border">Transaction ID</th>
                      <th className="border">Method</th>
                      <th className="border">Screenshot</th>
                      <th className="border">Status</th>
                      <th className="border">Date</th>
                      <th className="border">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proofs.map((proof, index) => (
                      <tr key={proof._id}>
                        <td className="text-center border">
                          <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                        </td>
                        <td className="border">
                          <div>
                            <div className="fw-semibold">{proof.appUser?.name || 'N/A'}</div>
                            <small className="text-muted">{proof.appUser?.email}</small>
                          </div>
                        </td>
                        <td>
                          <span className="fw-bold text-success">₹{proof.amount.toLocaleString()}</span>
                        </td>
                        <td>
                          <code className="text-primary">{proof.transactionId || 'N/A'}</code>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark text-uppercase">
                            {proof.paymentMethod}
                          </span>
                        </td>
                        <td>
                          {proof.paymentScreenshot ? (
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => viewImage(proof.paymentScreenshot)}
                            >
                              <FiEye className="me-1" />
                              View
                            </button>
                          ) : (
                            <span className="text-muted">No image</span>
                          )}
                        </td>
                        <td>{getStatusBadge(proof.status)}</td>
                        <td>
                          <small>{format(new Date(proof.createdAt), 'dd MMM yyyy, hh:mm a')}</small>
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-sm btn-outline-info"
                              onClick={() => handleViewDetails(proof)}
                              title="View Details"
                            >
                              <FiEye />
                            </button>
                            {proof.status === 'pending' && (
                              <>
                                <button
                                  className="btn btn-sm btn-outline-success"
                                  onClick={() => handleApproveClick(proof)}
                                  title="Approve"
                                >
                                  <FiCheck />
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => handleRejectClick(proof)}
                                  title="Reject"
                                >
                                  <FiX />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <nav>
                  <ul className="pagination justify-content-center mb-0">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => setCurrentPage(currentPage - 1)}>
                        Previous
                      </button>
                    </li>
                    {[...Array(totalPages)].map((_, i) => (
                      <li key={i} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => setCurrentPage(i + 1)}>
                          {i + 1}
                        </button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => setCurrentPage(currentPage + 1)}>
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* View Details Modal */}
      {showViewModal && selectedProof && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Payment Proof Details</h5>
                <button onClick={() => setShowViewModal(false)} style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}>×</button>
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">User</label>
                    <div className="p-2 bg-light rounded">
                      <div className="fw-bold">{selectedProof.appUser?.name}</div>
                      <small className="text-muted">{selectedProof.appUser?.email}</small>
                      <br />
                      <small className="text-muted">{selectedProof.appUser?.phone}</small>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Amount</label>
                    <div className="p-2 bg-light rounded">
                      <h4 className="mb-0 text-success">₹{selectedProof.amount.toLocaleString()}</h4>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Transaction ID</label>
                    <div className="p-2 bg-light rounded">
                      <code>{selectedProof.transactionId || 'N/A'}</code>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Payment Method</label>
                    <div className="p-2 bg-light rounded text-uppercase">
                      {selectedProof.paymentMethod}
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Status</label>
                    <div className="p-2 bg-light rounded">
                      {getStatusBadge(selectedProof.status)}
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-semibold">Submitted On</label>
                    <div className="p-2 bg-light rounded">
                      {format(new Date(selectedProof.createdAt), 'dd MMM yyyy, hh:mm a')}
                    </div>
                  </div>
                  {selectedProof.notes && (
                    <div className="col-12 mb-3">
                      <label className="form-label fw-semibold">User Notes</label>
                      <div className="p-2 bg-light rounded">
                        {selectedProof.notes}
                      </div>
                    </div>
                  )}
                  {selectedProof.paymentScreenshot && (
                    <div className="col-12 mb-3">
                      <label className="form-label fw-semibold">Payment Screenshot</label>
                      <div className="text-center">
                        <img
                          src={getImageUrl(selectedProof.paymentScreenshot)}
                          alt="Payment Screenshot"
                          className="img-fluid rounded border"
                          style={{ maxHeight: '300px', cursor: 'pointer' }}
                          onClick={() => viewImage(selectedProof.paymentScreenshot)}
                          onError={(e) => { e.target.onerror = null; e.target.src = '/placeholder.png'; }}
                        />
                      </div>
                    </div>
                  )}
                  {selectedProof.status !== 'pending' && (
                    <>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">Reviewed By</label>
                        <div className="p-2 bg-light rounded">
                          {selectedProof.reviewedBy?.name || 'N/A'}
                        </div>
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">Reviewed On</label>
                        <div className="p-2 bg-light rounded">
                          {selectedProof.reviewedAt
                            ? format(new Date(selectedProof.reviewedAt), 'dd MMM yyyy, hh:mm a')
                            : 'N/A'}
                        </div>
                      </div>
                      {selectedProof.adminNotes && (
                        <div className="col-12 mb-3">
                          <label className="form-label fw-semibold">Admin Notes</label>
                          <div className="p-2 bg-light rounded">
                            {selectedProof.adminNotes}
                          </div>
                        </div>
                      )}
                      {selectedProof.coinsAdded > 0 && (
                        <div className="col-12 mb-3">
                          <label className="form-label fw-semibold">coins Added</label>
                          <div className="p-2 bg-success text-white rounded">
                            <h5 className="mb-0">{selectedProof.coinsAdded} coins</h5>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowViewModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {showApproveModal && selectedProof && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title">Approve Payment Proof</h5>
                <button onClick={() => setShowApproveModal(false)} style={{ background: 'rgba(255,255,255,0.2)', border: '2px solid #fff', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1', color: '#fff' }}>×</button>
              </div>
              <div className="modal-body">
                <div className="alert alert-info">
                  <FiUser className="me-2" />
                  <strong>{selectedProof.appUser?.name}</strong>
                  <br />
                  <small>Amount: ₹{selectedProof.amount.toLocaleString()}</small>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">coins to Add</label>
                  <input
                    type="number"
                    className="form-control"
                    value={coinsToAdd}
                    onChange={(e) => setcoinsToAdd(e.target.value)}
                    min="1"
                  />
                  <small className="text-muted">Default: Same as payment amount</small>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Admin Notes (Optional)</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Add any notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                  Cancel
                </button>
                <button className="btn btn-success" onClick={handleApprove}>
                  <FiCheck className="me-2" />
                  Approve & Add coins
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedProof && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">Reject Payment Proof</h5>
                <button onClick={() => setShowRejectModal(false)} style={{ background: 'rgba(255,255,255,0.2)', border: '2px solid #fff', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1', color: '#fff' }}>×</button>
              </div>
              <div className="modal-body">
                <div className="alert alert-warning">
                  <FiUser className="me-2" />
                  <strong>{selectedProof.appUser?.name}</strong>
                  <br />
                  <small>Amount: ₹{selectedProof.amount.toLocaleString()}</small>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Rejection Reason <span className="text-danger">*</span></label>
                  <textarea
                    className="form-control"
                    rows="4"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Please provide a clear reason for rejection..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button className="btn btn-danger" onClick={handleReject}>
                  <FiX className="me-2" />
                  Reject Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Modal */}
      {showImageModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }} onClick={() => setShowImageModal(false)}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content bg-transparent border-0">
              <div className="modal-body p-0 text-center">
                <img
                  src={getImageUrl(selectedImage)}
                  alt="Payment Screenshot"
                  className="img-fluid rounded"
                  style={{ maxHeight: '90vh' }}
                  onError={(e) => { e.target.onerror = null; e.target.src = '/placeholder.png'; }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentProofs;
