import { useEffect, useState } from 'react';
import { subscriptionAPI, referralAPI } from '../../config/api';
import { 
  FiDollarSign, FiArrowUpRight, FiArrowDownRight, FiCreditCard, 
  FiLock, FiTrendingUp, FiUsers, FiSearch, FiEye,
  FiPlus, FiMinus, FiGift, FiAward
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import './WalletNew.css';

const WalletNew = () => {
  const [activeTab, setActiveTab] = useState('subscription'); // 'subscription', 'referral'
  
  // Subscription Wallet State
  const [subStats, setSubStats] = useState({});
  const [subWallets, setSubWallets] = useState([]);
  const [subLoading, setSubLoading] = useState(false);
  const [subSearchTerm, setSubSearchTerm] = useState('');
  const [subPage, setSubPage] = useState(1);
  const [subTotalPages, setSubTotalPages] = useState(1);

  // Referral Wallet State
  const [refStats, setRefStats] = useState({});
  const [refWallets, setRefWallets] = useState([]);
  const [refLoading, setRefLoading] = useState(false);
  const [refSearchTerm, setRefSearchTerm] = useState('');
  const [refPage, setRefPage] = useState(1);
  const [refTotalPages, setRefTotalPages] = useState(1);



  // Transactions Modal State
  const [showTransactionsModal, setShowTransactionsModal] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  
  // Transaction Filters State
  const [filterType, setFilterType] = useState('all'); // 'all', 'credit', 'debit'
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterSource, setFilterSource] = useState('all'); // 'all', 'admin_adjustment', etc.

  // coins Modal State
  const [showcoinsModal, setShowcoinsModal] = useState(false);
  const [coinsModalType, setcoinsModalType] = useState('add');
  const [coinsUserId, setcoinsUserId] = useState('');
  const [coinsAmount, setcoinsAmount] = useState('');
  const [coinsDescription, setcoinsDescription] = useState('');
  const [selectedUserForCoins, setSelectedUserForCoins] = useState(null);

  const walletsPerPage = 20;

  // Fetch Subscription Wallet Stats
  const fetchSubStats = async () => {
    try {
      const response = await subscriptionAPI.getWalletStats();
      if (response.data.success) {
        setSubStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching subscription wallet stats:', error);
    }
  };

  // Fetch Subscription Wallets
  const fetchSubWallets = async () => {
    try {
      setSubLoading(true);
      const response = await subscriptionAPI.getAllWallets({
        search: subSearchTerm,
        page: subPage,
        limit: walletsPerPage
      });
      
      if (response.data.success) {
        // Process the data to ensure proper structure and handle edge cases
        const processedData = response.data.data.map(wallet => {
          // Handle different possible response structures
          let walletData = wallet;
          
          // If wallet has a nested wallet property, use that
          if (wallet.wallet) {
            walletData = { ...wallet, ...wallet.wallet };
          }
          
          // If wallet has a nested data property, use that
          if (wallet.data) {
            walletData = { ...wallet, ...wallet.data };
          }
          
          // Ensure user data is properly accessible
          let userData = wallet.user || wallet.userData || {};
          
          // If user data doesn't have referralCode but wallet does, merge it
          if (wallet.referralCode && !userData.referralCode) {
            userData = { ...userData, referralCode: wallet.referralCode };
          }
          
          // Extract wallet fields from the backend API response (using correct field names)
          const totalcoins = walletData.balance || wallet.balance || walletData.totalcoins || wallet.totalcoins || walletData.coins || wallet.coins || 0;
          const lockedcoins = walletData.lockedBalance || wallet.lockedBalance || walletData.lockedcoins || wallet.lockedcoins || walletData.locked_coins || wallet.locked_coins || 0;
          const lifetimeEarned = walletData.lifetimeEarned || wallet.lifetimeEarned || walletData.totalEarned || wallet.totalEarned || 0;
          const lifetimeSpent = walletData.lifetimeSpent || wallet.lifetimeSpent || walletData.lifetimeWithdrawn || wallet.lifetimeWithdrawn || walletData.totalSpent || wallet.totalSpent || 0;
          
          return {
            ...wallet,
            user: userData,
            totalcoins: Number(totalcoins),
            lockedcoins: Number(lockedcoins),
            lifetimeEarned: Number(lifetimeEarned),
            lifetimeSpent: Number(lifetimeSpent)
          };
        });
        
        setSubWallets(processedData);
        setSubTotalPages(response.data.pages);
      }
    } catch (error) {
      console.error('Error fetching subscription wallets:', error);
      toast.error('Failed to fetch subscription wallets');
    } finally {
      setSubLoading(false);
    }
  };

  // Fetch Referral Wallet Stats
  const fetchRefStats = async () => {
    try {
      const response = await referralAPI.getWalletStats();
      if (response.data.success) {
        setRefStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching referral wallet stats:', error);
    }
  };

  // Fetch Referral Wallets
  const fetchRefWallets = async () => {
    try {
      setRefLoading(true);
      const response = await referralAPI.getAllWallets({
        search: refSearchTerm,
        page: refPage,
        limit: walletsPerPage
      });
      
      if (response.data.success) {
        // Process the data to ensure proper structure and handle edge cases
        const processedData = response.data.data.map((wallet) => {
          // Handle different possible response structures
          let walletData = wallet;
          
          // If wallet has a nested wallet property, use that
          if (wallet.wallet) {
            walletData = { ...wallet, ...wallet.wallet };
          }
          
          // If wallet has a nested data property, use that
          if (wallet.data) {
            walletData = { ...wallet, ...wallet.data };
          }
          
          // Ensure user data is properly accessible
          let userData = wallet.user || wallet.userData || {};
          
          // Store userId for API calls - get from populated user or wallet itself
          const userId = userData._id || (typeof wallet.user === 'string' ? wallet.user : wallet.user?._id) || wallet.userId;
          
          // If user data doesn't have referralCode but wallet does, merge it
          if (wallet.referralCode && !userData.referralCode) {
            userData = { ...userData, referralCode: wallet.referralCode };
          }
          
          // Ensure _id is in userData for API calls
          if (userId && !userData._id) {
            userData = { ...userData, _id: userId };
          }
          
          // Extract wallet fields from the backend API response (using correct field names)
          const totalcoins = walletData.balance || wallet.balance || walletData.totalcoins || wallet.totalcoins || walletData.coins || wallet.coins || 0;
          const lockedcoins = walletData.lockedBalance || wallet.lockedBalance || walletData.lockedcoins || wallet.lockedcoins || walletData.locked_coins || wallet.locked_coins || 0;
          const lifetimeEarned = walletData.lifetimeEarned || wallet.lifetimeEarned || walletData.totalEarned || wallet.totalEarned || 0;
          const lifetimeSpent = walletData.lifetimeWithdrawn || wallet.lifetimeWithdrawn || walletData.lifetimeSpent || wallet.lifetimeSpent || walletData.totalSpent || wallet.totalSpent || 0;
          
          return {
            ...wallet,
            user: userData,
            userId: userId, // Store userId separately for easy access
            totalcoins: Number(totalcoins),
            lockedcoins: Number(lockedcoins),
            lifetimeEarned: Number(lifetimeEarned),
            lifetimeSpent: Number(lifetimeSpent)
          };
        });
        
        setRefWallets(processedData);
        setRefTotalPages(response.data.pages);
      }
    } catch (error) {
      console.error('Error fetching referral wallets:', error);
      toast.error('Failed to fetch referral wallets');
    } finally {
      setRefLoading(false);
    }
  };



  // Load data based on active tab
  useEffect(() => {
    if (activeTab === 'subscription') {
      fetchSubStats();
      setSubPage(1); // Reset to first page when switching tabs
      fetchSubWallets();
    } else if (activeTab === 'referral') {
      fetchRefStats();
      setRefPage(1); // Reset to first page when switching tabs
      fetchRefWallets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Handle subscription wallet pagination and search
  useEffect(() => {
    if (activeTab === 'subscription') {
      const timer = setTimeout(() => {
        fetchSubWallets();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subSearchTerm, subPage]);

  // Handle referral wallet pagination and search
  useEffect(() => {
    if (activeTab === 'referral') {
      const timer = setTimeout(() => {
        fetchRefWallets();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refSearchTerm, refPage]);



  const handleViewTransactions = async (wallet) => {
    setSelectedWallet(wallet);
    setShowTransactionsModal(true);
    // Reset filters
    setFilterType('all');
    setFilterDate('');
    setFilterMonth('');
    setFilterYear('');
    setFilterSource('all');
    // Sort transactions by date (recent first)
    const sortedTransactions = [...(wallet.transactions || [])].sort((a, b) => 
      new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)
    );
    setTransactions(sortedTransactions);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setFilterType('all');
    setFilterDate('');
    setFilterMonth('');
    setFilterYear('');
    setFilterSource('all');
  };

  // Filter transactions based on selected filters
  const getFilteredTransactions = () => {
    let filtered = [...transactions];

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(t => t.type === filterType);
    }

    // Filter by source (admin adjustment)
    if (filterSource !== 'all') {
      filtered = filtered.filter(t => {
        const source = (t.source || '').toLowerCase();
        return source.includes(filterSource.toLowerCase());
      });
    }

    // Filter by specific date
    if (filterDate) {
      filtered = filtered.filter(t => {
        const transactionDate = new Date(t.createdAt || t.date);
        const selectedDate = new Date(filterDate);
        return transactionDate.toDateString() === selectedDate.toDateString();
      });
    }

    // Filter by month (if no specific date is selected)
    if (filterMonth && !filterDate) {
      filtered = filtered.filter(t => {
        const transactionDate = new Date(t.createdAt || t.date);
        return transactionDate.getMonth() + 1 === parseInt(filterMonth);
      });
    }

    // Filter by year
    if (filterYear) {
      filtered = filtered.filter(t => {
        const transactionDate = new Date(t.createdAt || t.date);
        return transactionDate.getFullYear() === parseInt(filterYear);
      });
    }

    return filtered;
  };

  const handleOpencoinsModal = (type, wallet) => {
    // Extract userId from wallet object
    const userId = wallet.userId || wallet.user?._id || (typeof wallet.user === 'string' ? wallet.user : null);
    
    if (!userId) {
      toast.error('User ID not found. Cannot proceed.');
      return;
    }
    
    setcoinsModalType(type);
    setcoinsUserId(userId);
    setSelectedUserForCoins(wallet);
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

    if (!coinsUserId) {
      toast.error('User ID is missing. Cannot proceed.');
      return;
    }

    try {
      const data = {
        userId: coinsUserId,
        amount: parseFloat(coinsAmount),
        description: coinsDescription
      };

      let response;
      if (activeTab === 'subscription') {
        response = coinsModalType === 'add' 
          ? await subscriptionAPI.addcoinsToUser(data)
          : await subscriptionAPI.deductcoinsFromUser(data);
      } else if (activeTab === 'referral') {
        response = coinsModalType === 'add' 
          ? await referralAPI.addcoins(data)
          : await referralAPI.deductcoins(data);
      }

      if (response.data.success) {
        toast.success(`Rupees ${coinsModalType === 'add' ? 'added' : 'deducted'} successfully!`);
        setShowcoinsModal(false);
        if (activeTab === 'subscription') {
          fetchSubWallets();
          fetchSubStats();
        } else if (activeTab === 'referral') {
          fetchRefWallets();
          fetchRefStats();
        }
      }
    } catch (error) {
      console.error('Error updating coins:', error);
      toast.error(error.response?.data?.message || 'Failed to update rupees');
    }
  };



  const renderWalletTable = () => {
    const wallets = activeTab === 'subscription' ? subWallets : refWallets;
    const loading = activeTab === 'subscription' ? subLoading : refLoading;

    return (
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead style={{ backgroundColor: '#f8f9fa' }}>
            <tr>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ borderRight: '1px solid #dee2e6' }}>S.No</th>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ borderRight: '1px solid #dee2e6' }}>User</th>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ borderRight: '1px solid #dee2e6' }}>Phone</th>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ borderRight: '1px solid #dee2e6' }}>Available</th>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ borderRight: '1px solid #dee2e6' }}>Earned</th>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ borderRight: '1px solid #dee2e6' }}>Spent</th>
              <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="text-muted mt-2 mb-0">Loading wallets...</p>
                </td>
              </tr>
            ) : wallets.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-5 text-muted">
                  <FiCreditCard size={48} className="mb-3 opacity-50" />
                  <p className="mb-0">No wallets found</p>
                </td>
              </tr>
            ) : (
              wallets.map((wallet) => (
                <tr key={`${activeTab}-${wallet._id}`}>
                  <td className="px-4 py-3 text-center" style={{ borderRight: '1px solid #dee2e6' }}>{wallets.indexOf(wallet) + 1 + ((activeTab === 'subscription' ? subPage : refPage) - 1) * 20}</td>
                  <td className="px-4 py-3 text-start" style={{ borderRight: '1px solid #dee2e6' }}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="rounded-circle bg-white d-flex align-items-center justify-content-center"
                           style={{ width: '40px', height: '40px', border: '1px solid #dee2e6' }}>
                        <span className="fw-bold text-primary">
                          {wallet.user?.name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div>
                        <div className="fw-semibold">{wallet.user?.name || 'Unknown'}</div>
                        <div className="small" style={{ color: '#0066cc', fontFamily: 'monospace' }}>{wallet.user?.referralCode || wallet.referralCode || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center" style={{ borderRight: '1px solid #dee2e6' }}>{wallet.user?.phone || 'N/A'}</td>
                  <td className="px-4 py-3 text-center" style={{ borderRight: '1px solid #dee2e6' }}>
                    <span className="fw-bold text-success" title={`Available: ${Number(wallet.totalcoins || 0)} - ${Number(wallet.lockedcoins || 0)} = ${Math.max(0, Number(wallet.totalcoins || 0) - Number(wallet.lockedcoins || 0))}`}>
                      {Math.max(0, Number(wallet.totalcoins || 0) - Number(wallet.lockedcoins || 0))}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center" style={{ borderRight: '1px solid #dee2e6' }}>
                    <span className="text-success">+{Number(wallet.lifetimeEarned || 0)}</span>
                  </td>
                  <td className="px-4 py-3 text-center" style={{ borderRight: '1px solid #dee2e6' }}>
                    <span className="text-danger">-{Number(wallet.lifetimeSpent || 0)}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="d-flex gap-2 justify-content-center">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleViewTransactions(wallet)}
                        title="View Transactions"
                      >
                        <FiEye size={16} />
                      </button>
                      {/* Add/Deduct buttons for both Digital ID and Agent Wallets */}
                      <button
                        className="btn btn-sm btn-outline-success"
                        onClick={() => handleOpencoinsModal('add', wallet)}
                        title="Add rupees"
                      >
                        <FiPlus size={16} />
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleOpencoinsModal('deduct', wallet)}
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
    );
  };

  return (
    <div className="wallet-page container-fluid p-4 animate-fadeIn">
      {/* Page Header */}
      <div className="wallet-header card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }}>
        <div className="card-body p-4">
          <h1 className="h2 fw-bold mb-2 d-flex align-items-center gap-2">
            <FiCreditCard size={32} />
            Wallet Management
          </h1>
          <p className="mb-0 opacity-75">Manage digital ID and agent wallets</p>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-pills mb-4">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'subscription' ? 'active' : ''}`}
            onClick={() => setActiveTab('subscription')}
          >
            <FiGift className="me-2" />
            Digital ID Wallets
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'referral' ? 'active' : ''}`}
            onClick={() => setActiveTab('referral')}
          >
            <FiAward className="me-2" />
            Agent Wallets
          </button>
        </li>
      </ul>



      {/* Wallets Table */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
        <div className="card-header bg-white border-bottom py-3 px-4">
          <div className="row align-items-center g-3">
            <div className="col-12 col-lg-6">
              <h5 className="fw-bold mb-0">
                {activeTab === 'subscription' ? 'Digital ID Wallets' : 'Agent Wallets'} ({activeTab === 'subscription' ? subStats.totalWallets : refStats.totalWallets})
              </h5>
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
                  value={activeTab === 'subscription' ? subSearchTerm : refSearchTerm}
                  onChange={(e) => {
                    if (activeTab === 'subscription') setSubSearchTerm(e.target.value);
                    else setRefSearchTerm(e.target.value);
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {renderWalletTable()}

        {/* Pagination */}
        {(() => {
          const currentPage = activeTab === 'subscription' ? subPage : refPage;
          const totalPages = activeTab === 'subscription' ? subTotalPages : refTotalPages;
          const setPage = activeTab === 'subscription' ? setSubPage : setRefPage;

          if (totalPages <= 1) return null;

          return (
            <div className="card-footer bg-white border-top-0 py-3 px-4">
              <div className="d-flex justify-content-between align-items-center">
                <p className="text-muted small mb-0">Page {currentPage} of {totalPages}</p>
                <div className="wallet-pagination">
                  <button className="wallet-page-btn" disabled={currentPage === 1} onClick={() => setPage(1)}>First</button>
                  <button className="wallet-page-btn" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Prev</button>
                  <button className="wallet-page-btn" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
                  <button className="wallet-page-btn" disabled={currentPage === totalPages} onClick={() => setPage(totalPages)}>Last</button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Transaction History Modal - Professional Design */}
      {showTransactionsModal && selectedWallet && (
        <div className="modal show d-block wallet-txn-modal">
          <div className="wallet-txn-modal-inner">
            <div className="wallet-txn-modal-content">
              {/* Header */}
              <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '12px 20px' }}>
                <div className="d-flex justify-content-between align-items-center modal-header-row">
                  <div className="d-flex align-items-center gap-2">
                    <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.3)' }}>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: '#fff' }}>{selectedWallet.user?.name?.charAt(0).toUpperCase() || 'U'}</span>
                    </div>
                    <div>
                      <h5 style={{ color: '#fff', fontWeight: '600', fontSize: '0.95rem', margin: '0 0 1px 0' }}>Transaction History</h5>
                      <p style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '400', margin: '0', fontSize: '0.75rem' }}>{selectedWallet.user?.name || 'Unknown'} • {selectedWallet.user?.email || 'N/A'}</p>
                    </div>
                  </div>
                  
                  <div className="d-flex gap-2 align-items-center modal-header-stats">
                    <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '6px 10px', minWidth: '90px', textAlign: 'center' }}>
                      <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.6rem', marginBottom: '1px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Balance</p>
                      <p style={{ color: '#fff', fontSize: '0.9rem', fontWeight: '700', margin: 0 }}>{selectedWallet.totalcoins || 0}</p>
                    </div>
                    <div style={{ background: 'rgba(16,185,129,0.3)', borderRadius: '8px', padding: '6px 10px', minWidth: '90px', textAlign: 'center' }}>
                      <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.6rem', marginBottom: '1px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Earned</p>
                      <p style={{ color: '#6ee7b7', fontSize: '0.9rem', fontWeight: '700', margin: 0 }}>+{selectedWallet.lifetimeEarned || 0}</p>
                    </div>
                    <div style={{ background: 'rgba(239,68,68,0.3)', borderRadius: '8px', padding: '6px 10px', minWidth: '90px', textAlign: 'center' }}>
                      <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.6rem', marginBottom: '1px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Spent</p>
                      <p style={{ color: '#fca5a5', fontSize: '0.9rem', fontWeight: '700', margin: 0 }}>-{selectedWallet.lifetimeSpent || 0}</p>
                    </div>
                  </div>
                  
                  <button className="modal-close-btn" onClick={() => setShowTransactionsModal(false)} style={{ width: '32px', height: '32px', borderRadius: '6px', background: 'rgba(255,255,255,0.25)', border: '1px solid rgba(255,255,255,0.4)', color: '#fff', fontSize: '18px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: '1', flexShrink: 0 }}>×</button>
                </div>
              </div>
              
              {/* Filters Section */}
              <div style={{ background: '#fff', padding: '10px 20px', borderBottom: '1px solid #e2e8f0' }}>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <h6 style={{ margin: 0, color: '#1e293b', fontWeight: '600', fontSize: '0.8rem' }}>
                    <FiSearch size={13} style={{ marginRight: '4px', marginTop: '-2px' }} />
                    Filters
                  </h6>
                  <button 
                    onClick={handleClearFilters}
                    style={{ 
                      padding: '3px 10px', 
                      borderRadius: '5px', 
                      background: '#f1f5f9', 
                      border: '1px solid #cbd5e1', 
                      color: '#475569', 
                      fontSize: '0.7rem', 
                      fontWeight: '600', 
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = '#e2e8f0'}
                    onMouseOut={(e) => e.currentTarget.style.background = '#f1f5f9'}
                  >
                    Clear
                  </button>
                </div>
                
                <div className="wallet-filters-row">
                  {/* Transaction Type Filter */}
                  <div className="wallet-filter-item">
                    <label style={{ fontSize: '0.7rem', fontWeight: '600', color: '#64748b', marginBottom: '3px', display: 'block' }}>Type</label>
                    <select 
                      className="form-select form-select-sm"
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      style={{ borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.75rem', padding: '4px 8px' }}
                    >
                      <option value="all">All</option>
                      <option value="credit">Credit</option>
                      <option value="debit">Debit</option>
                    </select>
                  </div>

                  {/* Source Filter (Admin Adjustment) */}
                  <div className="wallet-filter-item">
                    <label style={{ fontSize: '0.7rem', fontWeight: '600', color: '#64748b', marginBottom: '3px', display: 'block' }}>Source</label>
                    <select 
                      className="form-select form-select-sm"
                      value={filterSource}
                      onChange={(e) => setFilterSource(e.target.value)}
                      style={{ borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.75rem', padding: '4px 8px' }}
                    >
                      <option value="all">All</option>
                      <option value="admin_adjustment">Admin Adjustment</option>
                      <option value="referral">Referral</option>
                      <option value="subscription">Subscription</option>
                    </select>
                  </div>

                  {/* Date Filter */}
                  <div className="wallet-filter-item">
                    <label style={{ fontSize: '0.7rem', fontWeight: '600', color: '#64748b', marginBottom: '3px', display: 'block' }}>Date</label>
                    <input 
                      type="date"
                      className="form-control form-control-sm"
                      value={filterDate}
                      onChange={(e) => setFilterDate(e.target.value)}
                      style={{ borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.75rem', padding: '4px 8px' }}
                    />
                  </div>

                  {/* Month Filter */}
                  <div className="wallet-filter-item">
                    <label style={{ fontSize: '0.7rem', fontWeight: '600', color: '#64748b', marginBottom: '3px', display: 'block' }}>Month</label>
                    <select 
                      className="form-select form-select-sm"
                      value={filterMonth}
                      onChange={(e) => setFilterMonth(e.target.value)}
                      style={{ borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.75rem', padding: '4px 8px' }}
                    >
                      <option value="">All</option>
                      <option value="1">Jan</option>
                      <option value="2">Feb</option>
                      <option value="3">Mar</option>
                      <option value="4">Apr</option>
                      <option value="5">May</option>
                      <option value="6">Jun</option>
                      <option value="7">Jul</option>
                      <option value="8">Aug</option>
                      <option value="9">Sep</option>
                      <option value="10">Oct</option>
                      <option value="11">Nov</option>
                      <option value="12">Dec</option>
                    </select>
                  </div>

                  {/* Year Filter */}
                  <div className="wallet-filter-item">
                    <label style={{ fontSize: '0.7rem', fontWeight: '600', color: '#64748b', marginBottom: '3px', display: 'block' }}>Year</label>
                    <select 
                      className="form-select form-select-sm"
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      style={{ borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.75rem', padding: '4px 8px' }}
                    >
                      <option value="">All</option>
                      <option value="2026">2026</option>
                      <option value="2025">2025</option>
                      <option value="2024">2024</option>
                      <option value="2023">2023</option>
                      <option value="2022">2022</option>
                    </select>
                  </div>
                </div>

                {/* Active Filters Summary */}
                {(filterType !== 'all' || filterSource !== 'all' || filterDate || filterMonth || filterYear) && (
                  <div style={{ marginTop: '6px', padding: '5px 10px', background: '#f0fdf4', borderRadius: '5px', border: '1px solid #bbf7d0' }}>
                    <small style={{ color: '#15803d', fontWeight: '600', fontSize: '0.7rem' }}>
                      Active Filters: 
                      {filterType !== 'all' && ` Type: ${filterType.charAt(0).toUpperCase() + filterType.slice(1)}`}
                      {filterSource !== 'all' && ` | Source: ${filterSource.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}`}
                      {filterDate && ` | Date: ${format(new Date(filterDate), 'MMM dd, yyyy')}`}
                      {filterMonth && !filterDate && ` | Month: ${new Date(2000, parseInt(filterMonth) - 1).toLocaleString('default', { month: 'long' })}`}
                      {filterYear && ` | Year: ${filterYear}`}
                    </small>
                  </div>
                )}
              </div>
              
              {/* Body */}
              <div className="modal-body p-0" style={{ background: '#f8fafc', maxHeight: '450px', overflowY: 'auto' }}>
                {getFilteredTransactions().length === 0 ? (
                  <div className="text-center py-5">
                    <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 15px' }}>
                      <FiCreditCard size={35} style={{ color: '#94a3b8' }} />
                    </div>
                    <p style={{ color: '#64748b', fontWeight: '500' }}>
                      {transactions.length === 0 ? 'No transactions found' : 'No transactions match the selected filters'}
                    </p>
                    {transactions.length > 0 && (
                      <button 
                        onClick={handleClearFilters}
                        style={{ 
                          padding: '8px 20px', 
                          borderRadius: '8px', 
                          background: '#667eea', 
                          border: 'none', 
                          color: '#fff', 
                          fontSize: '0.85rem', 
                          fontWeight: '600', 
                          cursor: 'pointer',
                          marginTop: '10px'
                        }}
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div style={{ padding: '20px' }}>
                    {getFilteredTransactions().map((transaction, idx) => (
                      <div key={transaction._id || idx} className="wallet-txn-card" style={{ background: '#fff', borderRadius: '14px', padding: '16px 20px', marginBottom: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', transition: 'all 0.2s' }}>
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 txn-inner">
                          <div className="d-flex align-items-center gap-3">
                            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: transaction.type === 'credit' ? 'linear-gradient(135deg, #d1fae5, #a7f3d0)' : 'linear-gradient(135deg, #fee2e2, #fecaca)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {transaction.type === 'credit' ? <FiArrowDownRight size={22} style={{ color: '#059669' }} /> : <FiArrowUpRight size={22} style={{ color: '#dc2626' }} />}
                            </div>
                            <div>
                              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                                <span style={{ padding: '3px 8px', borderRadius: '5px', fontSize: '0.65rem', fontWeight: '600', textTransform: 'uppercase', background: transaction.type === 'credit' ? '#dcfce7' : '#fee2e2', color: transaction.type === 'credit' ? '#166534' : '#991b1b' }}>{transaction.type}</span>
                                <span style={{ padding: '3px 8px', borderRadius: '5px', fontSize: '0.65rem', fontWeight: '600', background: '#ede9fe', color: '#6d28d9' }}>{transaction.source || 'System'}</span>
                              </div>
                              <p style={{ color: '#475569', fontSize: '0.85rem', margin: 0, maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{transaction.description || 'No description'}</p>
                            </div>
                          </div>
                          <div className="txn-amount" style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '1.15rem', fontWeight: '700', margin: '0 0 4px 0', color: transaction.type === 'credit' ? '#059669' : '#dc2626' }}>{transaction.type === 'credit' ? '+' : '-'}{transaction.amount}</p>
                            <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>{transaction.date ? format(new Date(transaction.date), 'MMM dd, yyyy HH:mm') : 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Footer */}
              <div style={{ background: '#fff', padding: '16px 24px', borderTop: '1px solid #e2e8f0' }}>
                <div className="d-flex justify-content-between align-items-center modal-footer-inner">
                  <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                    Showing {getFilteredTransactions().length} of {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
                  </span>
                  <button onClick={() => setShowTransactionsModal(false)} style={{ padding: '10px 24px', borderRadius: '10px', background: 'linear-gradient(135deg, #667eea, #764ba2)', border: 'none', color: '#fff', fontWeight: '600', cursor: 'pointer' }}>Close</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* coins Modal */}
      {showcoinsModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg overflow-hidden" style={{ borderRadius: '20px' }}>
              <div className="modal-header border-0"
                   style={{
                     background: 'linear-gradient(180deg, #2196F3 0%, #1976D2 100%)',
                     padding: '1.15rem 1.25rem'
                   }}>
                <h5 className="modal-title wallet-coins-modal-title fw-bold" style={{ color: '#ffffff', marginBottom: 0 }}>
                  {coinsModalType === 'add' ? 'Add Rupees' : 'Deduct Rupees'} - {selectedUserForCoins?.user?.name || 'User'}
                </h5>
                <button
                  type="button"
                  onClick={() => setShowcoinsModal(false)}
                  aria-label="Close"
                  className="d-flex align-items-center justify-content-center"
                  style={{
                    width: '38px',
                    height: '38px',
                    minWidth: '38px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255, 255, 255, 0.45)',
                    background: 'rgba(255, 255, 255, 0.16)',
                    color: '#ffffff',
                    fontSize: '1.45rem',
                    fontWeight: '700',
                    lineHeight: '1',
                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.15)',
                    padding: 0,
                    textAlign: 'center'
                  }}
                >
                  <span style={{ display: 'block', lineHeight: 1, transform: 'translateY(-1px)' }}>×</span>
                </button>
              </div>
              <form onSubmit={handlecoinsSubmit}>
                <div className="modal-body p-4" style={{ background: 'linear-gradient(180deg, #f8fbff 0%, #ffffff 100%)' }}>
                  {/* User Info */}
                  <div className="alert small mb-3" style={{ background: '#eef6ff', border: '1px solid #bfdbfe', color: '#1e293b', borderRadius: '16px' }}>
                    <strong>User:</strong> {selectedUserForCoins?.user?.name || 'N/A'}<br/>
                    <strong>Phone:</strong> {selectedUserForCoins?.user?.phone || 'N/A'}<br/>
                    <strong>Current Balance:</strong> {selectedUserForCoins?.totalcoins || 0} rupees
                  </div>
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
                <div className="modal-footer border-0" style={{ background: '#f8fbff' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowcoinsModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn text-white border-0"
                    style={{ background: 'linear-gradient(180deg, #2196F3 0%, #1976D2 100%)' }}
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

export default WalletNew;