import { useState, useEffect } from 'react';
import { agreementAPI, BASE_IMAGE_URL } from '../../config/api';
import toast from 'react-hot-toast';
import './Agreements.css';
import { format } from 'date-fns';

const Agreements = () => {
  const [agreements, setAgreements] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedAgreement, setSelectedAgreement] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAgreements();
    fetchStats();
  }, [statusFilter, roleFilter, currentPage, searchTerm]);

  const fetchAgreements = async () => {
    try {
      setLoading(true);
      const params = {
        status: statusFilter,
        role: roleFilter,
        page: currentPage,
        limit: 20,
        search: searchTerm || undefined
      };
      const response = await agreementAPI.getAll(params);
      if (response.data.success) {
        setAgreements(response.data.data);
        setTotalPages(response.data.totalPages);
      }
    } catch (error) {
      console.error('Error fetching agreements:', error);
      toast.error('Failed to fetch agreements');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await agreementAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleApprove = (agreement) => {
    setSelectedAgreement(agreement);
    setModalAction('approve');
    setRemarks('');
    setShowModal(true);
  };

  const handleReject = (agreement) => {
    setSelectedAgreement(agreement);
    setModalAction('reject');
    setRejectionReason('');
    setRemarks('');
    setShowModal(true);
  };

  const confirmAction = async () => {
    if (!selectedAgreement) return;

    try {
      if (modalAction === 'approve') {
        await agreementAPI.approve(selectedAgreement._id, { remarks });
        toast.success('Agreement approved successfully');
      } else if (modalAction === 'reject') {
        if (!rejectionReason.trim()) {
          toast.error('Please provide rejection reason');
          return;
        }
        await agreementAPI.reject(selectedAgreement._id, { rejectionReason, remarks });
        toast.success('Agreement rejected successfully');
      }

      setShowModal(false);
      setSelectedAgreement(null);
      fetchAgreements();
      fetchStats();
    } catch (error) {
      console.error('Action error:', error);
      toast.error(error.response?.data?.message || 'Action failed');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: { bg: '#FEF3C7', color: '#92400E', icon: '⏳' },
      approved: { bg: '#D1FAE5', color: '#065F46', icon: '✅' },
      rejected: { bg: '#FEE2E2', color: '#991B1B', icon: '❌' }
    };
    const style = styles[status];
    return (
      <span style={{
        background: style.bg,
        color: style.color,
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '13px',
        fontWeight: '600',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        {style.icon} {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const colors = {
      hospital: '#3B82F6',
      clinic: '#10B981',
      medical: '#F59E0B'
    };
    return (
      <span style={{
        background: colors[role] + '20',
        color: colors[role],
        padding: '4px 10px',
        borderRadius: '8px',
        fontSize: '12px',
        fontWeight: '600'
      }}>
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </span>
    );
  };

  return (
    <div className="agreements-page">
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#1F2937', marginBottom: '8px' }}>
          📄 Provider Agreements
        </h1>
        <p style={{ color: '#6B7280', fontSize: '14px' }}>
          Manage and review agreement documents from hospitals, clinics, and medical stores
        </p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="agreements-stats">
          <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '12px', padding: '20px', color: 'white' }}>
            <div style={{ fontSize: '14px', opacity: '0.9', marginBottom: '8px' }}>Total Agreements</div>
            <div style={{ fontSize: '32px', fontWeight: '700' }}>{stats.total}</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', borderRadius: '12px', padding: '20px', color: 'white' }}>
            <div style={{ fontSize: '14px', opacity: '0.9', marginBottom: '8px' }}>Pending Review</div>
            <div style={{ fontSize: '32px', fontWeight: '700' }}>{stats.pending}</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', borderRadius: '12px', padding: '20px', color: 'white' }}>
            <div style={{ fontSize: '14px', opacity: '0.9', marginBottom: '8px' }}>Approved</div>
            <div style={{ fontSize: '32px', fontWeight: '700' }}>{stats.approved}</div>
          </div>
          <div style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', borderRadius: '12px', padding: '20px', color: 'white' }}>
            <div style={{ fontSize: '14px', opacity: '0.9', marginBottom: '8px' }}>Rejected</div>
            <div style={{ fontSize: '32px', fontWeight: '700' }}>{stats.rejected}</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '16px', marginBottom: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }} className="agreements-filters">
          <div style={{ position: 'relative', flex: '1', minWidth: '250px' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '16px' }}>🔍</span>
            <input
              type="text"
              placeholder="Search by provider name or phone number..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '14px' }}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '14px' }}
          >
            <option value="all">All Roles</option>
            <option value="hospital">Hospital</option>
            <option value="clinic">Clinic</option>
            <option value="medical">Medical</option>
          </select>
        </div>
      </div>

      {/* Agreements Table */}
      <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: '#9CA3AF' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <div>Loading agreements...</div>
          </div>
        ) : agreements.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: '#9CA3AF' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📄</div>
            <div>No agreements found</div>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }} className="agreements-table-wrap">
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#F9FAFB' }}>
                  <tr>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>S.No</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>Provider</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>Document</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>Role</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>Status</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>Submitted</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#6B7280' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agreements.map((agreement, index) => (
                    <tr key={agreement._id} style={{ borderTop: '1px solid #E5E7EB' }}>
                      <td style={{ padding: '16px', borderRight: '1px solid #E5E7EB', fontWeight: '600', color: '#6B7280', fontSize: '13px' }}>
                        {(currentPage - 1) * 20 + index + 1}
                      </td>
                      <td style={{ padding: '16px', borderRight: '1px solid #E5E7EB' }}>
                        <div style={{ fontWeight: '600', color: '#1F2937', marginBottom: '4px' }}>{agreement.providerName}</div>
                        <div style={{ fontSize: '13px', color: '#6B7280' }}>{agreement.provider?.phone}</div>
                        <div style={{ fontSize: '12px', color: '#9CA3AF' }}>{agreement.provider?.email}</div>
                      </td>
                      <td style={{ padding: '16px', borderRight: '1px solid #E5E7EB' }}>
                        <div style={{ fontWeight: '500', color: '#1F2937', marginBottom: '4px' }}>{agreement.documentName}</div>
                        <div style={{ fontSize: '12px', color: '#9CA3AF' }}>{formatFileSize(agreement.fileSize)}</div>
                      </td>
                      <td style={{ padding: '16px', borderRight: '1px solid #E5E7EB' }}>
                        {getRoleBadge(agreement.providerRole)}
                      </td>
                      <td style={{ padding: '16px', borderRight: '1px solid #E5E7EB' }}>
                        {getStatusBadge(agreement.status)}
                      </td>
                      <td style={{ padding: '16px', fontSize: '13px', color: '#6B7280', borderRight: '1px solid #E5E7EB' }}>
                        {format(new Date(agreement.submittedAt), 'dd MMM yyyy, HH:mm')}
                      </td>
                      <td style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <a
                            href={`${BASE_IMAGE_URL}/${agreement.documentUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              padding: '6px 12px',
                              background: '#3B82F6',
                              color: 'white',
                              borderRadius: '6px',
                              fontSize: '13px',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            View
                          </a>
                          {agreement.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(agreement)}
                                style={{
                                  padding: '6px 12px',
                                  background: '#10B981',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  fontSize: '13px',
                                  cursor: 'pointer'
                                }}
                              >
                                ✅ Approve
                              </button>
                              <button
                                onClick={() => handleReject(agreement)}
                                style={{
                                  padding: '6px 12px',
                                  background: '#EF4444',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  fontSize: '13px',
                                  cursor: 'pointer'
                                }}
                              >
                                ❌ Reject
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
              <div style={{ padding: '16px', borderTop: '1px solid #F3F4F6', display: 'flex', justifyContent: 'center', gap: '8px' }}>
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  style={{
                    padding: '8px 16px',
                    background: currentPage === 1 ? '#F3F4F6' : '#3B82F6',
                    color: currentPage === 1 ? '#9CA3AF' : 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                  }}
                >
                  Previous
                </button>
                <span style={{ padding: '8px 16px', color: '#6B7280' }}>
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  style={{
                    padding: '8px 16px',
                    background: currentPage === totalPages ? '#F3F4F6' : '#3B82F6',
                    color: currentPage === totalPages ? '#9CA3AF' : 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Action Modal */}
      {showModal && selectedAgreement && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '500px',
            width: '90%'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '600', margin: 0 }}>
                {modalAction === 'approve' ? '✅ Approve Agreement' : '❌ Reject Agreement'}
              </h3>
              <button onClick={() => setShowModal(false)} style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}>×</button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <strong>Provider:</strong> {selectedAgreement.providerName}
            </div>

            {modalAction === 'reject' && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                  Rejection Reason *
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this agreement is being rejected..."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E5E7EB',
                    minHeight: '80px',
                    fontSize: '14px'
                  }}
                />
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Remarks (Optional)
              </label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Add any additional notes..."
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                  minHeight: '60px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  padding: '10px 20px',
                  background: '#F3F4F6',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                style={{
                  padding: '10px 20px',
                  background: modalAction === 'approve' ? '#10B981' : '#EF4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Confirm {modalAction === 'approve' ? 'Approval' : 'Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Agreements;
