import { useEffect, useState } from 'react';
import { walletAPI } from '../../config/api';
import { 
  FiDollarSign, FiArrowUpRight, FiArrowDownRight, FiCreditCard, 
  FiLock, FiTrendingUp, FiUsers, FiSearch, FiFilter, FiEye,
  FiCheckCircle, FiXCircle, FiClock, FiDownload, FiPlus, FiMinus
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Wallet = () => {
  // Stats State
  const [stats, setStats] = useState({
    totalWallets: 0,
    totalcoinsInSystem: 0,
    totalLockedcoins: 0,
    lifetimeEarned: 0,
    lifetimeSpent: 0,
    avgcoinsPerWallet: 0
  });

  // Wallets State
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalWallets, setTotalWallets] = useState(0);

  // Transactions State
  const [showTransactionsModal, setShowTransactionsModal] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);

  // Add/Deduct coins Modal State
  const [showcoinsModal, setShowcoinsModal] = useState(false);
  const [coinsModalType, setcoinsModalType] = useState('add'); // 'add' or 'deduct'
  const [coinsUserId, setcoinsUserId] = useState('');
  const [coinsAmount, setcoinsAmount] = useState('');
  const [coinsDescription, setcoinsDescription] = useState('');

  const walletsPerPage = 20;

  const fetchStats = async () => {
    try {
      const response = await walletAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching wallet stats:', error);
      toast.error('Failed to fetch wallet statistics');
    }
  };

  const fetchWallets = async () => {
    try {
      setLoading(true);
      const response = await walletAPI.getAll({
        search: searchTerm,
        page: currentPage,
        limit: walletsPerPage
      });

      if (response.data.success) {
        setWallets(response.data.data);
        setTotalPages(response.data.pages);
        setTotalWallets(response.data.total);
      }
    } catch (error) {
      console.error('Error fetching wallets:', error);
      toast.error('Failed to fetch wallets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchWallets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (currentPage === 1) {
        fetchWallets();
      } else {
        setCurrentPage(1);
      }
    }, 500);

    return () => clearTimeout(debounceTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  };

  const handleViewTransactions = async (wallet) => {
    setSelectedWallet(wallet);
    setShowTransactionsModal(true);
    setTransactionsLoading(true);

    try {
      // Use wallet's transactions array directly and sort by date (recent first)
      const sortedTransactions = [...(wallet.transactions || [])].sort((a, b) => 
        new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)
      );
      setTransactions(sortedTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to fetch transactions');
    } finally {
      setTransactionsLoading(false);
    }
  };

  const handleOpencoinsModal = (type, userId) => {
    setcoinsModalType(type);
    setcoinsUserId(userId);
    setcoinsAmount('');
    setcoinsDescription('');
    setShowcoinsModal(true);
  };

  const handlecoinsSubmit = async (e) => {
    e.preventDefault();
    
    if (!coinsAmount || parseFloat(coinsAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      const data = {
        userId: coinsUserId,
        coinAmount: parseFloat(coinsAmount),
        description: coinsDescription
      };

      const response = coinsModalType === 'add' 
        ? await walletAPI.addcoins(data)
        : await walletAPI.deductcoins(data);

      if (response.data.success) {
        toast.success(`Rupees ${coinsModalType === 'add' ? 'added' : 'deducted'} successfully`);
        setShowcoinsModal(false);
        fetchWallets();
        fetchStats();
      }
    } catch (error) {
      console.error('Error updating coins:', error);
      toast.error(error.response?.data?.message || 'Failed to update rupees');
    }
  };

  return (
    <div className="container-fluid p-4 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }}>
        <div className="card-body p-4">
          <h1 className="h2 fw-bold mb-2 d-flex align-items-center gap-2">
            <FiCreditCard size={32} />
            Wallet Management
          </h1>
          <p className="mb-0 opacity-75">Manage user wallets, transactions, and rupee operations</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-lg hover-lift rounded-4 h-100" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }}>
            <div className="card-body p-4 text-white">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <p className="mb-1 opacity-75 small">Total Wallets</p>
                  <h3 className="fw-bold mb-0">{stats.totalWallets}</h3>
                </div>
                <div className="p-3 bg-white bg-opacity-25 rounded-3">
                  <FiUsers size={24} />
                </div>
              </div>
              <p className="mb-0 small opacity-75">Active user wallets</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-lg hover-lift rounded-4 h-100" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
            <div className="card-body p-4 text-white">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <p className="mb-1 opacity-75 small">Total Rupees</p>
                  <h3 className="fw-bold mb-0">{stats.totalcoinsInSystem.toLocaleString()}</h3>
                </div>
                <div className="p-3 bg-white bg-opacity-25 rounded-3">
                  <FiDollarSign size={24} />
                </div>
              </div>
              <p className="mb-0 small opacity-75">Rupees in system</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-lg hover-lift rounded-4 h-100" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
            <div className="card-body p-4 text-white">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <p className="mb-1 opacity-75 small">Locked Rupees</p>
                  <h3 className="fw-bold mb-0">{stats.totalLockedcoins.toLocaleString()}</h3>
                </div>
                <div className="p-3 bg-white bg-opacity-25 rounded-3">
                  <FiLock size={24} />
                </div>
              </div>
              <p className="mb-0 small opacity-75">Reserved Rupees</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-lg hover-lift rounded-4 h-100" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' }}>
            <div className="card-body p-4 text-white">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <p className="mb-1 opacity-75 small">Lifetime Earned</p>
                  <h3 className="fw-bold mb-0">{stats.lifetimeEarned.toLocaleString()}</h3>
                </div>
                <div className="p-3 bg-white bg-opacity-25 rounded-3">
                  <FiArrowDownRight size={24} />
                </div>
              </div>
              <p className="mb-0 small opacity-75">Total rupees earned</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-lg hover-lift rounded-4 h-100" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
            <div className="card-body p-4 text-white">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <p className="mb-1 opacity-75 small">Lifetime Spent</p>
                  <h3 className="fw-bold mb-0">{stats.lifetimeSpent.toLocaleString()}</h3>
                </div>
                <div className="p-3 bg-white bg-opacity-25 rounded-3">
                  <FiArrowUpRight size={24} />
                </div>
              </div>
              <p className="mb-0 small opacity-75">Total rupees spent</p>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-lg hover-lift rounded-4 h-100" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
            <div className="card-body p-4 text-white">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <p className="mb-1 opacity-75 small">Avg per Wallet</p>
                  <h3 className="fw-bold mb-0">{stats.avgcoinsPerWallet.toFixed(2)}</h3>
                </div>
                <div className="p-3 bg-white bg-opacity-25 rounded-3">
                  <FiTrendingUp size={24} />
                </div>
              </div>
              <p className="mb-0 small opacity-75">Average rupees</p>
            </div>
          </div>
        </div>
      </div>

      {/* Wallets Table */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
        {/* Header with Search */}
        <div className="card-header bg-white border-bottom py-3 px-4">
          <div className="row align-items-center g-3">
            <div className="col-12 col-lg-6">
              <h5 className="fw-bold mb-0">User Wallets</h5>
              <p className="text-muted small mb-0">Total: {totalWallets} wallets</p>
            </div>
            <div className="col-12 col-lg-6">
              <div className="input-group">
                <span className="input-group-text bg-light border-0">
                  <FiSearch size={18} />
                </span>
                <input
                  type="text"
                  className="form-control border-0 bg-light"
                  placeholder="Search by name, email, phone..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead style={{ backgroundColor: '#f8f9fa' }}>
              <tr>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border text-center" style={{ width: '60px' }}>S.No</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">User</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Total Rupees</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Locked Rupees</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Available</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Earned</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border">Spent</th>
                <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-muted mt-2 mb-0">Loading wallets...</p>
                  </td>
                </tr>
              ) : wallets.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-5 text-muted">
                    <FiCreditCard size={48} className="mb-3 opacity-50" />
                    <p className="mb-0">No wallets found</p>
                  </td>
                </tr>
              ) : (
                wallets.map((wallet, index) => (
                  <tr key={wallet._id}>
                    <td className="px-4 py-3 text-center border">
                      <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                    </td>
                    <td className="px-4 py-3 border">
                      <div className="d-flex align-items-center gap-3">
                        <div className="rounded-circle bg-white d-flex align-items-center justify-content-center"
                             style={{ width: '40px', height: '40px', border: '1px solid #dee2e6' }}>
                          <span className="fw-bold text-primary">
                            {wallet.user?.name?.charAt(0).toUpperCase() || 'U'}
                          </span>
                        </div>
                        <div>
                          <div className="fw-semibold">{wallet.user?.name || 'Unknown'}</div>
                          <div className="small text-muted">{wallet.user?.email || 'N/A'}</div>
                          {wallet.user?.phone && (
                            <div className="small text-muted">{wallet.user.phone}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 border">
                      <span className="fw-bold text-primary">{wallet.totalcoins || 0}</span>
                    </td>
                    <td className="px-4 py-3 border">
                      <span className="badge px-2 py-1" style={{ backgroundColor: '#FFFF00', color: '#000000' }}>
                        {wallet.lockedcoins || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 border">
                      <span className="fw-semibold" style={{ color: '#00FF00' }}>
                        {(wallet.totalcoins || 0) - (wallet.lockedcoins || 0)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-success">+{wallet.lifetimeEarned || 0}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-danger">-{wallet.lifetimeSpent || 0}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="d-flex gap-2 justify-content-center">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleViewTransactions(wallet)}
                          title="View Transactions"
                        >
                          <FiEye size={16} />
                        </button>
                        <button
                          className="btn btn-sm btn-outline-success"
                          onClick={() => handleOpencoinsModal('add', wallet.user._id)}
                          title="Add rupees"
                        >
                          <FiPlus size={16} />
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleOpencoinsModal('deduct', wallet.user._id)}
                          title="Deduct rupees"
                        >
                          <FiMinus size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="card-footer bg-white border-top-0 py-3 px-4">
            <div className="d-flex justify-content-between align-items-center">
              <p className="text-muted small mb-0">
                Page {currentPage} of {totalPages}
              </p>
              <nav>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setCurrentPage(1)}>First</button>
                  </li>
                  <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setCurrentPage(currentPage - 1)}>Previous</button>
                  </li>
                  {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                    const page = Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + idx;
                    if (page > totalPages) return null;
                    return (
                      <li key={page} className={`page-item ${currentPage === page ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => setCurrentPage(page)}>{page}</button>
                      </li>
                    );
                  })}
                  <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setCurrentPage(currentPage + 1)}>Next</button>
                  </li>
                  <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setCurrentPage(totalPages)}>Last</button>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        )}
      </div>
      {/* Transaction History Modal - Professional Design */}
      {showTransactionsModal && selectedWallet && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', zIndex: 9999 }}>
          <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0" style={{ borderRadius: '20px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
              {/* Header */}
              <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '24px 28px' }}>
                <div className="d-flex justify-content-between align-items-start">
                  <div className="d-flex align-items-center gap-3">
                    <div style={{ width: '60px', height: '60px', borderRadius: '16px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid rgba(255,255,255,0.3)' }}>
                      <span style={{ fontSize: '24px', fontWeight: '700', color: '#fff' }}>{selectedWallet.user?.name?.charAt(0).toUpperCase() || 'U'}</span>
                    </div>
                    <div>
                      <h5 style={{ color: '#fff', fontWeight: '700', fontSize: '1.3rem', margin: '0 0 4px 0' }}>Transaction History</h5>
                      <p style={{ color: 'rgba(255,255,255,0.9)', fontWeight: '500', margin: '0 0 2px 0' }}>{selectedWallet.user?.name || 'Unknown'}</p>
                      <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', margin: 0 }}>{selectedWallet.user?.email || 'N/A'}</p>
                    </div>
                  </div>
                  <button onClick={() => setShowTransactionsModal(false)} style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.25)', border: '2px solid rgba(255,255,255,0.4)', color: '#fff', fontSize: '22px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: '1' }}>×</button>
                </div>
                {/* Stats */}
                <div className="d-flex gap-3 mt-4 flex-wrap">
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '12px', padding: '12px 18px', minWidth: '120px' }}>
                    <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', marginBottom: '2px', textTransform: 'uppercase' }}>Balance</p>
                    <p style={{ color: '#fff', fontSize: '1.1rem', fontWeight: '700', margin: 0 }}>{selectedWallet.totalcoins || 0}</p>
                  </div>
                  <div style={{ background: 'rgba(16,185,129,0.3)', borderRadius: '12px', padding: '12px 18px', minWidth: '120px' }}>
                    <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', marginBottom: '2px', textTransform: 'uppercase' }}>Earned</p>
                    <p style={{ color: '#6ee7b7', fontSize: '1.1rem', fontWeight: '700', margin: 0 }}>+{selectedWallet.lifetimeEarned || 0}</p>
                  </div>
                  <div style={{ background: 'rgba(239,68,68,0.3)', borderRadius: '12px', padding: '12px 18px', minWidth: '120px' }}>
                    <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', marginBottom: '2px', textTransform: 'uppercase' }}>Spent</p>
                    <p style={{ color: '#fca5a5', fontSize: '1.1rem', fontWeight: '700', margin: 0 }}>-{selectedWallet.lifetimeSpent || 0}</p>
                  </div>
                </div>
              </div>
              
              {/* Body */}
              <div className="modal-body p-0" style={{ background: '#f8fafc', maxHeight: '450px' }}>
                {transactionsLoading ? (
                  <div className="text-center py-5">
                    <div className="spinner-border" style={{ color: '#764ba2' }} role="status"></div>
                    <p style={{ color: '#64748b', marginTop: '10px' }}>Loading...</p>
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="text-center py-5">
                    <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 15px' }}>
                      <FiCreditCard size={35} style={{ color: '#94a3b8' }} />
                    </div>
                    <p style={{ color: '#64748b', fontWeight: '500' }}>No transactions found</p>
                  </div>
                ) : (
                  <div style={{ padding: '20px' }}>
                    {transactions.map((transaction, idx) => (
                      <div key={transaction._id || idx} style={{ background: '#fff', borderRadius: '14px', padding: '16px 20px', marginBottom: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', transition: 'all 0.2s' }}>
                        <div className="d-flex align-items-center justify-content-between">
                          <div className="d-flex align-items-center gap-3">
                            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: transaction.type === 'credit' ? 'linear-gradient(135deg, #d1fae5, #a7f3d0)' : 'linear-gradient(135deg, #fee2e2, #fecaca)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {transaction.type === 'credit' ? <FiArrowDownRight size={22} style={{ color: '#059669' }} /> : <FiArrowUpRight size={22} style={{ color: '#dc2626' }} />}
                            </div>
                            <div>
                              <div className="d-flex align-items-center gap-2 mb-1">
                                <span style={{ padding: '3px 8px', borderRadius: '5px', fontSize: '0.65rem', fontWeight: '600', textTransform: 'uppercase', background: transaction.type === 'credit' ? '#dcfce7' : '#fee2e2', color: transaction.type === 'credit' ? '#166534' : '#991b1b' }}>{transaction.type}</span>
                                <span style={{ padding: '3px 8px', borderRadius: '5px', fontSize: '0.65rem', fontWeight: '600', background: '#ede9fe', color: '#6d28d9' }}>{transaction.source || 'System'}</span>
                              </div>
                              <p style={{ color: '#475569', fontSize: '0.85rem', margin: 0, maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{transaction.description || 'No description'}</p>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '1.15rem', fontWeight: '700', margin: '0 0 4px 0', color: transaction.type === 'credit' ? '#059669' : '#dc2626' }}>{transaction.type === 'credit' ? '+' : '-'}{transaction.amount}</p>
                            <div className="d-flex align-items-center gap-2 justify-content-end">
                              <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>{transaction.date ? format(new Date(transaction.date), 'MMM dd, yyyy HH:mm') : 'N/A'}</span>
                              <span style={{ padding: '2px 8px', borderRadius: '5px', fontSize: '0.7rem', background: '#f1f5f9', color: '#64748b' }}>Bal: {transaction.balanceAfter ?? 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Footer */}
              <div style={{ background: '#fff', padding: '16px 24px', borderTop: '1px solid #e2e8f0' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{transactions.length} transaction{transactions.length !== 1 ? 's' : ''}</span>
                  <button onClick={() => setShowTransactionsModal(false)} style={{ padding: '10px 24px', borderRadius: '10px', background: 'linear-gradient(135deg, #667eea, #764ba2)', border: 'none', color: '#fff', fontWeight: '600', cursor: 'pointer' }}>Close</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Deduct coins Modal */}
      {showcoinsModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header border-0" 
                   style={{ background: coinsModalType === 'add' 
                     ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                     : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
                <h5 className="modal-title fw-bold text-white">
                  {coinsModalType === 'add' ? 'Add Rupees' : 'Deduct Rupees'}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowcoinsModal(false)}
                ></button>
              </div>
              <form onSubmit={handlecoinsSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Amount</label>
                    <input
                      type="number"
                      className="form-control"
                      placeholder="Enter rupee amount"
                      value={coinsAmount}
                      onChange={(e) => setcoinsAmount(e.target.value)}
                      required
                      min="1"
                      step="1"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Description</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      placeholder="Enter transaction description"
                      value={coinsDescription}
                      onChange={(e) => setcoinsDescription(e.target.value)}
                      required
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer border-0 bg-light">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowcoinsModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`btn ${coinsModalType === 'add' ? 'btn-success' : 'btn-danger'}`}
                  >
                    {coinsModalType === 'add' ? 'Add Rupees' : 'Deduct Rupees'}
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

export default Wallet;
