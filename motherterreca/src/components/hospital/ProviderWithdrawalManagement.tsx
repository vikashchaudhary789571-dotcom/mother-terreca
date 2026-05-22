import { useState, useEffect } from 'react';
import { walletAPI } from '../../utils/api';
import toast from 'react-hot-toast';

interface Withdrawal {
  _id: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  paymentMethod: string;
  upiId?: string;
  bankDetails?: {
    accountHolderName?: string;
    accountNumber?: string;
    ifscCode?: string;
    bankName?: string;
  };
  cashDetails?: {
    recipientName?: string;
    recipientAddress?: string;
  };
  remarks?: string;
  adminRemarks?: string;
  transactionId?: string;
  paymentProof?: string;
  requestedAt: string;
  processedAt?: string;
}

interface ProviderWallet {
  totalCoins: number;
  availableCoins: number;
  lockedCoins: number;
  lifetimeEarned: number;
  lifetimeWithdrawn: number;
}

const ProviderWithdrawalManagement = () => {
  const [wallet, setWallet] = useState<ProviderWallet | null>(null);
  const [allWithdrawals, setAllWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  // Form states
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'bank' | 'cash'>('upi');
  const [upiId, setUpiId] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchWallet();
    fetchWithdrawals();
  }, []);

  const fetchWallet = async () => {
    try {
      const response = await walletAPI.getMyProviderWallet();
      if (response.data?.success) {
        const walletData = response.data.data?.wallet;
        if (walletData) {
          setWallet({
            totalCoins: walletData.totalCoins || 0,
            availableCoins: walletData.availableCoins || 0,
            lockedCoins: walletData.lockedCoins || 0,
            lifetimeEarned: walletData.lifetimeEarned || 0,
            lifetimeWithdrawn: walletData.lifetimeWithdrawn || 0
          });
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch wallet');
    }
  };

  const fetchWithdrawals = async () => {
    try {
      setLoading(true);
      const response = await walletAPI.getMyProviderWithdrawals({});
      if (response.data?.success) {
        setAllWithdrawals(response.data.data || []);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch withdrawals');
    } finally {
      setLoading(false);
    }
  };

  // Client-side filtering
  const withdrawals = filterStatus === 'all' 
    ? allWithdrawals 
    : allWithdrawals.filter(w => w.status === filterStatus);

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const withdrawAmount = parseFloat(amount);
    if (!withdrawAmount || withdrawAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!wallet || withdrawAmount > wallet.availableCoins) {
      toast.error('Insufficient available balance');
      return;
    }

    const requestData: any = {
      amount: withdrawAmount,
      paymentMethod: paymentMethod === 'bank' ? 'bank_transfer' : paymentMethod,
    };
    
    if (paymentMethod === 'upi') {
      if (!upiId.trim()) {
        toast.error('Please enter UPI ID');
        return;
      }
      requestData.upiId = upiId.trim();
    } else if (paymentMethod === 'bank') {
      if (!accountHolderName.trim() || !accountNumber.trim() || !ifscCode.trim() || !bankName.trim()) {
        toast.error('Please fill all bank details');
        return;
      }
      requestData.bankDetails = {
        accountHolderName: accountHolderName.trim(),
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        bankName: bankName.trim()
      };
    } else if (paymentMethod === 'cash') {
      if (!recipientName.trim() || !recipientAddress.trim()) {
        toast.error('Please fill recipient details');
        return;
      }
      requestData.cashDetails = {
        recipientName: recipientName.trim(),
        recipientAddress: recipientAddress.trim()
      };
    }

    if (remarks.trim()) {
      requestData.remarks = remarks.trim();
    }

    try {
      setLoading(true);
      const response = await walletAPI.requestProviderWithdrawal(requestData);

      if (response.data?.success) {
        toast.success('Withdrawal request submitted successfully!');
        setShowRequestModal(false);
        resetForm();
        fetchWallet();
        fetchWithdrawals();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit withdrawal request');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setAmount('');
    setPaymentMethod('upi');
    setUpiId('');
    setAccountHolderName('');
    setAccountNumber('');
    setIfscCode('');
    setBankName('');
    setRecipientName('');
    setRecipientAddress('');
    setRemarks('');
  };

  const getStatusStyles = (status: string) => {
    const styles: Record<string, { bg: string; color: string; label: string }> = {
      pending: { bg: '#fef3c7', color: '#92400e', label: 'Pending' },
      approved: { bg: '#dcfce7', color: '#166534', label: 'Approved' },
      rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Rejected' },
      completed: { bg: '#dbeafe', color: '#1e40af', label: 'Completed' }
    };
    return styles[status] || styles.pending;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Stats for summary (always from all withdrawals)
  const pendingCount = allWithdrawals.filter(w => w.status === 'pending').length;
  const approvedCount = allWithdrawals.filter(w => w.status === 'approved').length;
  const completedCount = allWithdrawals.filter(w => w.status === 'completed').length;
  const rejectedCount = allWithdrawals.filter(w => w.status === 'rejected').length;
  const totalWithdrawn = allWithdrawals.filter(w => w.status === 'approved' || w.status === 'completed').reduce((sum, w) => sum + w.amount, 0);

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Professional Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '0.5rem'
      }}>
        <div>
          <h1 style={{ 
            fontSize: '1.75rem', 
            fontWeight: '700', 
            color: '#0f172a', 
            margin: 0, 
            letterSpacing: '-0.025em'
          }}>Withdrawal Management</h1>
          <p style={{ 
            fontSize: '0.9375rem', 
            color: '#64748b', 
            margin: '0.25rem 0 0 0'
          }}>Request and track your rupees withdrawals</p>
        </div>
        <button 
          onClick={() => setShowRequestModal(true)}
          disabled={!wallet || wallet.availableCoins <= 0}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.625rem 1.25rem',
            background: (!wallet || wallet.availableCoins <= 0) ? '#94a3b8' : '#10b981',
            border: 'none',
            borderRadius: '10px',
            color: '#ffffff',
            fontSize: '0.9375rem',
            fontWeight: '600',
            cursor: (!wallet || wallet.availableCoins <= 0) ? 'not-allowed' : 'pointer',
            boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="1" x2="12" y2="23"/>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
          Request Withdrawal
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', 
        gap: '0.5rem', 
        marginBottom: '0.5rem' 
      }}>
        {/* Available Balance */}
        <div style={{ 
          background: '#ffffff', 
          borderRadius: '12px', 
          padding: '1rem', 
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>Available</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#10b981', lineHeight: '1' }}>₹{wallet?.availableCoins?.toLocaleString() || 0}</div>
          </div>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
        </div>

        {/* Lifetime Earned */}
        <div style={{ 
          background: '#ffffff', 
          borderRadius: '12px', 
          padding: '1rem', 
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>Lifetime Earned</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6', lineHeight: '1' }}>₹{wallet?.lifetimeEarned?.toLocaleString() || 0}</div>
          </div>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
              <polyline points="17 6 23 6 23 12"/>
            </svg>
          </div>
        </div>

        {/* Lifetime Withdrawn */}
        <div style={{ 
          background: '#ffffff', 
          borderRadius: '12px', 
          padding: '1rem', 
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>Withdrawn</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#dc2626', lineHeight: '1' }}>₹{wallet?.lifetimeWithdrawn?.toLocaleString() || 0}</div>
          </div>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <line x1="12" y1="1" x2="12" y2="23"/>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '0.5rem',
        background: '#ffffff',
        padding: '0.75rem 1rem',
        borderRadius: '10px',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#475569' }}>Filter by Status:</span>
          <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: 'All', count: allWithdrawals.length, color: '#64748b' },
              { key: 'pending', label: 'Pending', count: pendingCount, color: '#f97316' },
              { key: 'approved', label: 'Approved', count: approvedCount, color: '#10b981' },
              { key: 'completed', label: 'Completed', count: completedCount, color: '#3b82f6' },
              { key: 'rejected', label: 'Rejected', count: rejectedCount, color: '#dc2626' }
            ].map(status => (
              <button
                key={status.key}
                onClick={() => setFilterStatus(status.key)}
                style={{
                  padding: '0.375rem 0.75rem',
                  border: filterStatus === status.key ? `2px solid ${status.color}` : '1px solid #e2e8f0',
                  borderRadius: '6px',
                  background: filterStatus === status.key ? (status.key === 'all' ? '#f1f5f9' : `${status.color}15`) : '#ffffff',
                  color: filterStatus === status.key ? status.color : '#64748b',
                  fontSize: '0.8125rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem'
                }}
              >
                {status.label}
                <span style={{
                  fontSize: '0.6875rem',
                  fontWeight: '600',
                  padding: '0.125rem 0.375rem',
                  borderRadius: '9999px',
                  background: filterStatus === status.key ? status.color : '#e2e8f0',
                  color: filterStatus === status.key ? '#ffffff' : '#64748b'
                }}>
                  {status.count}
                </span>
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => { fetchWallet(); fetchWithdrawals(); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.375rem 0.75rem',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            background: '#ffffff',
            color: '#475569',
            fontSize: '0.8125rem',
            fontWeight: '500',
            cursor: 'pointer'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}>
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          Refresh
        </button>
      </div>

      {/* Withdrawals Table */}
      <div style={{ 
        background: '#ffffff', 
        borderRadius: '12px', 
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', 
        border: '1px solid #e2e8f0',
        overflow: 'hidden'
      }}>
        <div style={{ 
          padding: '1rem 1.25rem', 
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Withdrawal History</h3>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8125rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f97316' }}></span>
              <span style={{ fontWeight: '600', color: '#f97316' }}>{pendingCount}</span> Pending
            </span>
            <span style={{ fontSize: '0.8125rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></span>
              <span style={{ fontWeight: '600', color: '#10b981' }}>{approvedCount}</span> Approved
            </span>
            <span style={{ fontSize: '0.8125rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }}></span>
              <span style={{ fontWeight: '600', color: '#3b82f6' }}>{completedCount}</span> Completed
            </span>
            <span style={{ fontSize: '0.8125rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#dc2626' }}></span>
              <span style={{ fontWeight: '600', color: '#dc2626' }}>{rejectedCount}</span> Rejected
            </span>
            <span style={{ fontSize: '0.8125rem', color: '#64748b', borderLeft: '1px solid #e2e8f0', paddingLeft: '0.75rem' }}>
              Total: <span style={{ fontWeight: '600', color: '#0f172a' }}>₹{totalWithdrawn.toLocaleString()}</span>
            </span>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
            <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
            Loading withdrawals...
          </div>
        ) : withdrawals.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: '0.5' }}>💸</div>
            <h4 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#475569', margin: '0 0 0.5rem 0' }}>No Withdrawals Found</h4>
            <p style={{ fontSize: '0.875rem', margin: 0 }}>Your withdrawal requests will appear here</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>S.No</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Amount</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Method</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Details</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Requested</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map((withdrawal, index) => {
                  const statusStyle = getStatusStyles(withdrawal.status);
                  const hasAdminResponse = withdrawal.adminRemarks || withdrawal.transactionId || withdrawal.paymentProof || withdrawal.processedAt;
                  return (
                    <tr key={withdrawal._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#64748b', borderRight: '1px solid #f1f5f9' }}>{index + 1}</td>
                      <td style={{ padding: '0.875rem 1rem', borderRight: '1px solid #f1f5f9' }}>
                        <span style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a' }}>₹{withdrawal.amount.toLocaleString()}</span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', borderRight: '1px solid #f1f5f9' }}>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          background: '#f1f5f9', 
                          borderRadius: '4px', 
                          fontSize: '0.75rem', 
                          fontWeight: '500', 
                          color: '#475569',
                          textTransform: 'uppercase'
                        }}>
                          {withdrawal.paymentMethod === 'bank_transfer' ? 'Bank' : withdrawal.paymentMethod}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#475569', borderRight: '1px solid #f1f5f9' }}>
                        {withdrawal.paymentMethod === 'upi' && withdrawal.upiId && (
                          <span>{withdrawal.upiId}</span>
                        )}
                        {(withdrawal.paymentMethod === 'bank' || withdrawal.paymentMethod === 'bank_transfer') && withdrawal.bankDetails && (
                          <span>****{withdrawal.bankDetails.accountNumber?.slice(-4)} ({withdrawal.bankDetails.bankName})</span>
                        )}
                        {withdrawal.paymentMethod === 'cash' && withdrawal.cashDetails && (
                          <span>{withdrawal.cashDetails.recipientName}</span>
                        )}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b', borderRight: '1px solid #f1f5f9' }}>
                        {formatDate(withdrawal.requestedAt)}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', borderRight: '1px solid #f1f5f9' }}>
                        <span style={{ 
                          padding: '0.25rem 0.75rem', 
                          borderRadius: '9999px', 
                          fontSize: '0.75rem', 
                          fontWeight: '600',
                          background: statusStyle.bg,
                          color: statusStyle.color
                        }}>
                          {statusStyle.label}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <button
                          onClick={() => { setSelectedWithdrawal(withdrawal); setShowDetailModal(true); }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            padding: '0.375rem 0.75rem',
                            border: '1px solid #e2e8f0',
                            borderRadius: '6px',
                            background: hasAdminResponse ? '#eff6ff' : '#ffffff',
                            color: hasAdminResponse ? '#3b82f6' : '#64748b',
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            cursor: 'pointer'
                          }}
                        >
                           View
                          {hasAdminResponse && (
                            <span style={{ 
                              width: '6px', 
                              height: '6px', 
                              borderRadius: '50%', 
                              background: '#3b82f6' 
                            }}></span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Request Withdrawal Modal */}
      {showRequestModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
          onClick={() => setShowRequestModal(false)}
        >
          <div 
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Request Withdrawal</h2>
                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
                  Available: <span style={{ fontWeight: '600', color: '#10b981' }}>₹{wallet?.availableCoins.toLocaleString()}</span>
                </p>
              </div>
              <button
                onClick={() => setShowRequestModal(false)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleRequestWithdrawal} style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(90vh - 180px)' }}>
              {/* Amount */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Amount (in ₹) *</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  min="1"
                  max={wallet?.availableCoins || 0}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.9375rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Payment Method */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Payment Method *</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {[
                    { id: 'upi', label: 'UPI', icon: '📱' },
                    { id: 'bank', label: 'Bank Transfer', icon: '🏦' },
                    { id: 'cash', label: 'Cash', icon: '💵' }
                  ].map(method => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id as any)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        border: paymentMethod === method.id ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                        borderRadius: '8px',
                        background: paymentMethod === method.id ? '#eff6ff' : '#ffffff',
                        color: paymentMethod === method.id ? '#3b82f6' : '#475569',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      <span style={{ fontSize: '1.25rem' }}>{method.icon}</span>
                      {method.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* UPI Details */}
              {paymentMethod === 'upi' && (
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>UPI ID *</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="example@upi"
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.9375rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              )}

              {/* Bank Details */}
              {paymentMethod === 'bank' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Account Holder Name *</label>
                    <input
                      type="text"
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      placeholder="Enter account holder name"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Account Number *</label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="Account number"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>IFSC Code *</label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      placeholder="IFSC code"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Bank Name *</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="Enter bank name"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Cash Details */}
              {paymentMethod === 'cash' && (
                <>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Recipient Name *</label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Enter recipient name"
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Recipient Address *</label>
                    <textarea
                      value={recipientAddress}
                      onChange={(e) => setRecipientAddress(e.target.value)}
                      placeholder="Enter complete address"
                      rows={3}
                      required
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        outline: 'none',
                        resize: 'vertical',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </>
              )}

              {/* Remarks */}
              <div style={{ marginBottom: '1.5rem', marginTop: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.375rem' }}>Remarks (Optional)</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Add any additional notes"
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.9375rem',
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Modal Footer */}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  style={{
                    padding: '0.75rem 1.5rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.9375rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    padding: '0.75rem 1.5rem',
                    border: 'none',
                    borderRadius: '8px',
                    background: loading ? '#94a3b8' : '#10b981',
                    color: '#ffffff',
                    fontSize: '0.9375rem',
                    fontWeight: '600',
                    cursor: loading ? 'not-allowed' : 'pointer'
                  }}
                >
                  {loading ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Withdrawal Detail Modal with Admin Response */}
      {showDetailModal && selectedWithdrawal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
          onClick={() => { setShowDetailModal(false); setSelectedWithdrawal(null); }}
        >
          <div 
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '600px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              background: getStatusStyles(selectedWithdrawal.status).bg
            }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Withdrawal Details</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.375rem' }}>
                  <span style={{ 
                    padding: '0.25rem 0.75rem', 
                    borderRadius: '9999px', 
                    fontSize: '0.75rem', 
                    fontWeight: '600',
                    background: getStatusStyles(selectedWithdrawal.status).color,
                    color: '#ffffff'
                  }}>
                    {getStatusStyles(selectedWithdrawal.status).label}
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                    ID: {selectedWithdrawal._id.slice(-8).toUpperCase()}
                  </span>
                </div>
              </div>
              <button
                onClick={() => { setShowDetailModal(false); setSelectedWithdrawal(null); }}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(90vh - 100px)' }}>
              {/* Amount Card */}
              <div style={{ 
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)', 
                borderRadius: '12px', 
                padding: '1.25rem', 
                marginBottom: '1rem',
                color: '#ffffff'
              }}>
                <div style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.25rem' }}>Withdrawal Amount</div>
                <div style={{ fontSize: '2rem', fontWeight: '700' }}>₹{selectedWithdrawal.amount.toLocaleString()}</div>
              </div>

              {/* Request Details */}
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 0.75rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                  Request Information
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Payment Method</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', textTransform: 'uppercase' }}>
                      {selectedWithdrawal.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : selectedWithdrawal.paymentMethod}
                    </div>
                  </div>
                  <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Requested On</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a' }}>
                      {formatDate(selectedWithdrawal.requestedAt)}
                    </div>
                  </div>
                </div>

                {/* Payment Details */}
                {selectedWithdrawal.paymentMethod === 'upi' && selectedWithdrawal.upiId && (
                  <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.75rem', marginTop: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>UPI ID</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a' }}>{selectedWithdrawal.upiId}</div>
                  </div>
                )}

                {(selectedWithdrawal.paymentMethod === 'bank' || selectedWithdrawal.paymentMethod === 'bank_transfer') && selectedWithdrawal.bankDetails && (
                  <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.75rem', marginTop: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.5rem' }}>Bank Details</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontSize: '0.6875rem', color: '#94a3b8' }}>Account Holder</div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#0f172a' }}>{selectedWithdrawal.bankDetails.accountHolderName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.6875rem', color: '#94a3b8' }}>Bank Name</div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#0f172a' }}>{selectedWithdrawal.bankDetails.bankName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.6875rem', color: '#94a3b8' }}>Account Number</div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#0f172a' }}>****{selectedWithdrawal.bankDetails.accountNumber?.slice(-4)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.6875rem', color: '#94a3b8' }}>IFSC Code</div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#0f172a' }}>{selectedWithdrawal.bankDetails.ifscCode}</div>
                      </div>
                    </div>
                  </div>
                )}

                {selectedWithdrawal.paymentMethod === 'cash' && selectedWithdrawal.cashDetails && (
                  <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.75rem', marginTop: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Cash Recipient</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a' }}>{selectedWithdrawal.cashDetails.recipientName}</div>
                    <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>{selectedWithdrawal.cashDetails.recipientAddress}</div>
                  </div>
                )}

                {selectedWithdrawal.remarks && (
                  <div style={{ background: '#fef3c7', borderRadius: '8px', padding: '0.75rem', marginTop: '0.75rem', border: '1px solid #fde68a' }}>
                    <div style={{ fontSize: '0.75rem', color: '#92400e', marginBottom: '0.25rem' }}>Your Remarks</div>
                    <div style={{ fontSize: '0.875rem', color: '#78350f' }}>{selectedWithdrawal.remarks}</div>
                  </div>
                )}
              </div>

              {/* Admin Response Section */}
              {(selectedWithdrawal.adminRemarks || selectedWithdrawal.transactionId || selectedWithdrawal.paymentProof || selectedWithdrawal.processedAt) && (
                <div style={{ 
                  background: selectedWithdrawal.status === 'rejected' ? '#fef2f2' : '#f0fdf4', 
                  borderRadius: '12px', 
                  padding: '1rem',
                  border: selectedWithdrawal.status === 'rejected' ? '1px solid #fecaca' : '1px solid #bbf7d0'
                }}>
                  <h4 style={{ 
                    fontSize: '0.9375rem', 
                    fontWeight: '600', 
                    color: selectedWithdrawal.status === 'rejected' ? '#dc2626' : '#166534', 
                    margin: '0 0 0.75rem 0', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.5rem' 
                  }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                    Admin Response
                  </h4>

                  {/* Processed Date */}
                  {selectedWithdrawal.processedAt && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={selectedWithdrawal.status === 'rejected' ? '#dc2626' : '#166534'} strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                      </svg>
                      <span style={{ fontSize: '0.8125rem', color: selectedWithdrawal.status === 'rejected' ? '#991b1b' : '#15803d' }}>
                        Processed on: <strong>{formatDate(selectedWithdrawal.processedAt)}</strong>
                      </span>
                    </div>
                  )}

                  {/* Transaction ID */}
                  {selectedWithdrawal.transactionId && (
                    <div style={{ 
                      background: '#ffffff', 
                      borderRadius: '8px', 
                      padding: '0.75rem', 
                      marginBottom: '0.75rem',
                      border: '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Transaction ID</div>
                      <div style={{ 
                        fontSize: '0.9375rem', 
                        fontWeight: '600', 
                        color: '#0f172a',
                        fontFamily: 'monospace',
                        letterSpacing: '0.05em'
                      }}>
                        {selectedWithdrawal.transactionId}
                      </div>
                    </div>
                  )}

                  {/* Admin Remarks */}
                  {selectedWithdrawal.adminRemarks && (
                    <div style={{ 
                      background: '#ffffff', 
                      borderRadius: '8px', 
                      padding: '0.75rem',
                      border: '1px solid #e2e8f0'
                    }}>
                      <div style={{ 
                        fontSize: '0.75rem', 
                        color: '#64748b', 
                        marginBottom: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem'
                      }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                        Admin Message
                      </div>
                      <div style={{ 
                        fontSize: '0.9375rem', 
                        color: '#0f172a',
                        lineHeight: '1.5',
                        whiteSpace: 'pre-wrap'
                      }}>
                        {selectedWithdrawal.adminRemarks}
                      </div>
                    </div>
                  )}

                  {/* Payment Proof */}
                  {selectedWithdrawal.paymentProof && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <div style={{ 
                        fontSize: '0.75rem', 
                        color: '#64748b', 
                        marginBottom: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem'
                      }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                        Payment Proof
                      </div>
                      <div 
                        style={{ 
                          background: '#ffffff', 
                          borderRadius: '8px', 
                          border: '1px solid #e2e8f0',
                          overflow: 'hidden',
                          cursor: 'pointer'
                        }}
                        onClick={() => window.open(`${(import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api').replace('/api', '')}${selectedWithdrawal.paymentProof}`, '_blank')}
                      >
                        <img 
                          src={`${(import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api').replace('/api', '')}${selectedWithdrawal.paymentProof}`}
                          alt="Payment Proof" 
                          style={{ 
                            width: '100%', 
                            maxHeight: '200px', 
                            objectFit: 'contain',
                            display: 'block'
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <div style={{ 
                          padding: '0.5rem 0.75rem', 
                          background: '#f8fafc', 
                          borderTop: '1px solid #e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.375rem',
                          fontSize: '0.8125rem',
                          color: '#3b82f6',
                          fontWeight: '500'
                        }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                            <polyline points="15 3 21 3 21 9"/>
                            <line x1="10" y1="14" x2="21" y2="3"/>
                          </svg>
                          Click to view full image
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* No Admin Response Yet */}
              {selectedWithdrawal.status === 'pending' && !selectedWithdrawal.adminRemarks && !selectedWithdrawal.processedAt && (
                <div style={{ 
                  background: '#fef3c7', 
                  borderRadius: '12px', 
                  padding: '1.25rem',
                  border: '1px solid #fde68a',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
                  <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#92400e', margin: '0 0 0.25rem 0' }}>Awaiting Admin Review</h4>
                  <p style={{ fontSize: '0.875rem', color: '#a16207', margin: 0 }}>
                    Your withdrawal request is being processed. You'll receive admin response soon.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ 
              padding: '1rem 1.5rem', 
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'flex-end'
            }}>
              <button
                onClick={() => { setShowDetailModal(false); setSelectedWithdrawal(null); }}
                style={{
                  padding: '0.625rem 1.25rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  background: '#ffffff',
                  color: '#475569',
                  fontSize: '0.9375rem',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ProviderWithdrawalManagement;
