import { useState, useEffect, useCallback } from 'react';
import { 
  FiDollarSign, FiClock, FiCheckCircle, FiXCircle, 
  FiX, FiRefreshCw, FiSearch, FiFilter, FiUser,
  FiAlertCircle, FiCalendar, FiMessageSquare, FiUpload, FiImage, 
  FiBarChart2, FiTrendingUp, FiBookOpen, FiGrid, FiList
} from 'react-icons/fi';
import { settlementAPI } from '../../config/api';
import './ProviderWithdrawals.css';

const ProviderWithdrawals = () => {
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewMode, setViewMode] = useState('daily'); // 'daily', 'monthly', 'provider', 'providerList'
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [providerSettlements, setProviderSettlements] = useState([]);
  const [allProviders, setAllProviders] = useState([]);
  
  const [filters, setFilters] = useState({
    role: '',
    date: '',  // Empty by default to show all settlements
    search: '',
    month: '',
    year: new Date().getFullYear()
  });
  
  const [stats, setStats] = useState({
    today: { coinsReceived: 0, providersSettled: 0 },
    currentMonth: { coinsReceived: 0 },
    currentYear: { coinsReceived: 0 },
    pending: { coinsInProviderWallets: 0, providersWithBalance: 0 },
    allTime: { coinsReceived: 0, totalSettlements: 0 }
  });
  
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalPages: 1
  });

  const fetchSettlements = useCallback(async () => {
    try {
      setLoading(true);
      // Only include non-empty filter values
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };
      
      // Add filters only if they have values
      if (filters.role) params.role = filters.role;
      if (filters.date) params.date = filters.date;
      if (filters.search) params.search = filters.search;
      if (filters.month) params.month = filters.month;
      if (filters.year) params.year = filters.year;

      if (viewMode === 'daily') {
        const response = await settlementAPI.getAdminDailyRecords(params);
        if (response.data.success) {
          setSettlements(response.data.data || []);
          setPagination(prev => ({
            ...prev,
            totalPages: response.data.pagination?.totalPages || Math.ceil(response.data.totalProviders / pagination.limit)
          }));
        } else {
          setSettlements([]);
          setPagination(prev => ({ ...prev, totalPages: 1 }));
        }
      } else if (viewMode === 'monthly') {
        const response = await settlementAPI.getAdminMonthwiseRecords(params);
        if (response.data.success) {
          setSettlements(response.data.data || []);
          setPagination(prev => ({
            ...prev,
            totalPages: Math.ceil(response.data.data.length / pagination.limit)
          }));
        } else {
          setSettlements([]);
          setPagination(prev => ({ ...prev, totalPages: 1 }));
        }
      }
    } catch (error) {
      console.error('Error fetching settlements:', error);
      setSettlements([]);
      setPagination(prev => ({ ...prev, totalPages: 1 }));
    } finally {
      setLoading(false);
    }
  }, [viewMode, pagination.page, pagination.limit, filters]);

  const fetchProviderSettlements = async (providerId) => {
    try {
      const response = await settlementAPI.getAdminProviderHistory(providerId, {
        year: filters.year,
        month: filters.month,
        page: pagination.page,
        limit: pagination.limit
      });
      if (response.data.success) {
        setProviderSettlements(response.data.data || []);
        setSelectedProvider(response.data.provider);
        setViewMode('provider');
      }
    } catch (error) {
      console.error('Error fetching provider settlements:', error);
    }
  };

  const fetchAllProviders = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        role: filters.role,
        search: filters.search,
        year: filters.year,
        month: filters.month,
        page: pagination.page,
        limit: pagination.limit
      };
      
      const response = await settlementAPI.getAdminAllProviders(params);
      if (response.data.success) {
        setAllProviders(response.data.data || []);
        setPagination(prev => ({
          ...prev,
          totalPages: response.data.pagination.totalPages
        }));
      } else {
        setAllProviders([]);
      }
    } catch (error) {
      console.error('Error fetching all providers:', error);
      setAllProviders([]);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.limit]);

  const fetchStats = async () => {
    try {
      const response = await settlementAPI.getAdminSettlementStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching settlement stats:', error);
    }
  };

  useEffect(() => {
    if (viewMode === 'providerList') {
      fetchAllProviders();
    } else {
      fetchSettlements();
    }
    fetchStats();
  }, [filters, pagination.page, viewMode, fetchAllProviders, fetchSettlements]);

  const handleViewDetails = (settlement) => {
    setSelectedSettlement(settlement);
    setShowDetailModal(true);
  };

  const getRoleBadge = (role) => {
    const roleConfig = {
      hospital: { color: 'primary', text: 'Hospital', emoji: '🏥' },
      clinic: { color: 'info', text: 'Clinic', emoji: '🏪' },
      medical: { color: 'secondary', text: 'Medical', emoji: '💊' }
    };

    const config = roleConfig[role] || { color: 'secondary', text: role, emoji: '👤' };

    return (
      <span className={`badge badge-${config.color}`}>
        {config.emoji} {config.text}
      </span>
    );
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      completed: { bg: '#00FF00', color: '#000000', icon: FiCheckCircle, text: 'Completed' },
      failed: { bg: '#fee2e2', color: '#991b1b', icon: FiXCircle, text: 'Failed' }
    };

    const config = statusConfig[status] || statusConfig.completed;
    const Icon = config.icon;

    return (
      <span className="badge" style={{ backgroundColor: config.bg, color: config.color }}>
        <Icon size={12} /> {config.text}
      </span>
    );
  };

  const switchView = (mode) => {
    setViewMode(mode);
    setPagination({ page: 1, limit: 20, totalPages: 1 });
    setFilters(prev => ({ ...prev, search: '', role: '', month: '' }));
  };

  return (
    <div className="provider-withdrawals-container">
      <div className="withdrawals-header">
        <div className="header-title">
          <FiDollarSign size={28} />
          <h1>
            {viewMode === 'daily' && 'Daily Settlement Records'}
            {viewMode === 'monthly' && 'Monthly Settlement Summary'}
            {viewMode === 'providerList' && 'All Providers with Settlements'}
            {viewMode === 'provider' && `Provider Settlement History - ${selectedProvider?.name || ''}`}
          </h1>
        </div>
        <div className="header-actions">
          <div className="view-mode-selector">
            <button 
              className={`btn ${viewMode === 'daily' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => switchView('daily')}
              disabled={loading}
            >
              <FiList size={16} /> Daily
            </button>
            <button 
              className={`btn ${viewMode === 'monthly' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => switchView('monthly')}
              disabled={loading}
            >
              <FiGrid size={16} /> Monthly
            </button>
            <button 
              className={`btn ${viewMode === 'providerList' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => switchView('providerList')}
              disabled={loading}
            >
              <FiUser size={16} /> By Provider
            </button>
          </div>
          <button className="btn-refresh" onClick={() => {fetchSettlements(); fetchStats();}} disabled={loading}>
            <FiRefreshCw className={loading ? 'spinning' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card total">
          <div className="stat-icon">
            <FiDollarSign />
          </div>
          <div className="stat-content">
            <h3>{stats.today.coinsReceived}</h3>
            <p>Today's Rupees</p>
          </div>
        </div>

        <div className="stat-card pending">
          <div className="stat-icon">
            <FiClock />
          </div>
          <div className="stat-content">
            <h3>{stats.pending.coinsInProviderWallets}</h3>
            <p>Pending Rupees</p>
          </div>
        </div>

        <div className="stat-card completed">
          <div className="stat-icon">
            <FiCheckCircle />
          </div>
          <div className="stat-content">
            <h3>{stats.currentMonth.coinsReceived}</h3>
            <p>Monthly Total</p>
          </div>
        </div>

        <div className="stat-card amount">
          <div className="stat-icon">
            <FiDollarSign />
          </div>
          <div className="stat-content">
            <h3>{stats.allTime.coinsReceived}</h3>
            <p>All Time Rupees</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <FiSearch />
          <input
            type="text"
            placeholder="Search by provider name, email..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>

        <select
          value={filters.role}
          onChange={(e) => setFilters({ ...filters, role: e.target.value })}
        >
          <option value="">All Types</option>
          <option value="hospital">Hospital</option>
          <option value="clinic">Clinic</option>
          <option value="medical">Medical</option>
        </select>

        {viewMode === 'daily' && (
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            placeholder="Select Date"
          />
        )}

        {(viewMode === 'monthly' || viewMode === 'provider' || viewMode === 'providerList') && (
          <>
            <select
              value={filters.month}
              onChange={(e) => setFilters({ ...filters, month: e.target.value })}
            >
              <option value="">All Months</option>
              <option value="1">January</option>
              <option value="2">February</option>
              <option value="3">March</option>
              <option value="4">April</option>
              <option value="5">May</option>
              <option value="6">June</option>
              <option value="7">July</option>
              <option value="8">August</option>
              <option value="9">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
            
            <input
              type="number"
              value={filters.year}
              onChange={(e) => setFilters({ ...filters, year: parseInt(e.target.value) })}
              placeholder="Year"
              min="2020"
              max="2030"
            />
          </>
        )}
      </div>

      {/* Settlements List based on view mode */}
      <div className="withdrawals-list">
        {loading ? (
          <div className="loading">Loading settlements...</div>
        ) : viewMode === 'providerList' ? (
          // All Providers List View
          allProviders.length === 0 ? (
            <div className="no-data">
              <FiUser size={48} />
              <p>No providers found with settlements</p>
            </div>
          ) : (
            allProviders.map((provider) => (
              <div key={provider._id} className="withdrawal-card provider-card">
                <div className="withdrawal-header">
                  <div className="user-info">
                    <FiUser />
                    <div>
                      <h4>{provider.name}</h4>
                      <p>{provider.email}</p>
                    </div>
                  </div>
                  <div className="withdrawal-badges">
                    {getRoleBadge(provider.role)}
                  </div>
                </div>

                <div className="withdrawal-content provider-stats">
                  <div className="stat-item">
                    <span className="stat-label">Total Settlements:</span>
                    <span className="stat-value">{provider.totalSettlements}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Total Rupees:</span>
                    <span className="stat-value amount-highlight">{provider.totalcoinsTransferred} rupees</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Average Per Settlement:</span>
                    <span className="stat-value">{provider.averagePerSettlement} rupees</span>
                  </div>
                  {provider.lastSettlementDate && (
                    <div className="stat-item">
                      <span className="stat-label">Last Settlement:</span>
                      <span className="stat-value">
                        <FiCalendar size={14} style={{ marginRight: '5px' }} />
                        {formatDate(provider.lastSettlementDate)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="withdrawal-footer">
                  <button
                    className="btn btn-primary"
                    onClick={() => fetchProviderSettlements(provider._id)}
                  >
                    <FiBookOpen size={14} /> View Settlement History
                  </button>
                </div>
              </div>
            ))
          )
        ) : viewMode === 'provider' ? (
          // Provider-specific settlements view
          <div>
            <div className="back-to-list" style={{ marginBottom: '15px' }}>
              <button 
                className="btn btn-outline-secondary"
                onClick={() => setViewMode('providerList')}
              >
                ← Back to Provider List
              </button>
            </div>
            {providerSettlements.length === 0 ? (
              <div className="no-data">
                <FiDollarSign size={48} />
                <p>No settlement records found for this provider</p>
              </div>
            ) : (
              providerSettlements.map((settlement) => (
                <div key={settlement._id} className="withdrawal-card">
                  <div className="withdrawal-header">
                    <div className="user-info">
                      <FiUser />
                      <div>
                        <h4>{settlement.providerName}</h4>
                        <p>{settlement.providerEmail}</p>
                      </div>
                    </div>
                    <div className="withdrawal-badges">
                      {getStatusBadge(settlement.status)}
                      {getRoleBadge(settlement.providerRole)}
                    </div>
                  </div>

                  <div className="withdrawal-content">
                    <div className="amount-section">
                      <span className="amount-label">Rupees Transferred:</span>
                      <span className="amount-value">{settlement.coinsTransferred} rupees</span>
                    </div>
                    <div className="date-section">
                      <FiCalendar size={14} />
                      <span>{formatDate(settlement.settlementDate)}</span>
                    </div>
                  </div>

                  <div className="withdrawal-footer">
                    <button
                      className="btn-view"
                      onClick={() => handleViewDetails(settlement)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : viewMode === 'monthly' ? (
          // Monthly summary view
          settlements.length === 0 ? (
            <div className="no-data">
              <FiDollarSign size={48} />
              <p>No monthly settlement summaries found</p>
            </div>
          ) : (
            settlements.map((monthData) => (
              <div key={monthData.month} className="withdrawal-card">
                <div className="withdrawal-header">
                  <div className="user-info">
                    <FiCalendar />
                    <div>
                      <h4>{monthData.monthName} {monthData.year}</h4>
                      <p>Monthly Summary</p>
                    </div>
                  </div>
                  <div className="withdrawal-badges">
                    <span className="badge badge-primary">
                      {monthData.providerCount} Providers
                    </span>
                  </div>
                </div>

                <div className="withdrawal-content">
                  <div className="amount-section">
                    <span className="amount-label">Total Rupees:</span>
                    <span className="amount-value">{monthData.grandTotal} rupees</span>
                  </div>
                  <div className="date-section">
                    <FiTrendingUp size={14} />
                    <span>{monthData.providerCount} providers</span>
                  </div>
                </div>

                <div className="withdrawal-footer">
                  <button
                    className="btn-view"
                    onClick={() => {
                      // Show detailed view for this month
                      setFilters(prev => ({ ...prev, month: monthData.month.toString(), year: monthData.year }));
                      setViewMode('daily');
                    }}
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))
          )
        ) : (
          // Daily settlements view (default) - TABLE FORMAT
          settlements.length === 0 ? (
            <div className="no-data">
              <FiDollarSign size={48} />
              <p>No settlement records found</p>
            </div>
          ) : (
            <div className="settlements-table-container">
              <table className="settlements-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Provider</th>
                    <th>Type</th>
                    <th>Rupees Transferred</th>
                    <th>Status</th>
                    <th>Settlement Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {settlements.map((settlement, index) => (
                    <tr key={settlement._id}>
                      <td className="serial-no">{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td className="provider-cell">
                        <div className="provider-info">
                          <FiUser className="provider-icon" />
                          <div>
                            <span className="provider-name">{settlement.providerName}</span>
                            <span className="provider-email">{settlement.providerEmail}</span>
                          </div>
                        </div>
                      </td>
                      <td>{getRoleBadge(settlement.providerRole)}</td>
                      <td className="coins-cell">
                        <span className="coins-value">{settlement.coinsTransferred}</span>
                        <span className="coins-label">rupees</span>
                      </td>
                      <td>{getStatusBadge(settlement.status)}</td>
                      <td className="date-cell">
                        <FiCalendar size={14} />
                        <span>{formatDate(settlement.settlementDate)}</span>
                      </td>
                      <td>
                        <button
                          className="btn-view-table"
                          onClick={() => handleViewDetails(settlement)}
                        >
                          <FiBarChart2 size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && viewMode !== 'provider' && (
        <div className="pagination">
          <button
            onClick={() => setPagination({ ...pagination, page: Math.max(1, pagination.page - 1) })}
            disabled={pagination.page === 1}
          >
            Previous
          </button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <button
            onClick={() => setPagination({ ...pagination, page: Math.min(pagination.totalPages, pagination.page + 1) })}
            disabled={pagination.page === pagination.totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedSettlement && (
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
            zIndex: 9999
          }} 
          onClick={() => setShowDetailModal(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()} 
            style={{ 
              width: '90%',
              maxWidth: '800px',
              margin: '0 auto'
            }}
          >
            <div className="bg-white border-0 shadow-lg rounded-4" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-0 py-3 rounded-top-4" style={{ flexShrink: 0, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                <h5 className="fw-bold d-flex align-items-center gap-2" style={{ margin: 0, fontSize: '1.4rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>💰</span>
                  <span style={{ color: '#ffc107', fontSize: '1.4rem' }}>Settlement Details</span>
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    background: '#ffc107',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    color: '#000',
                    lineHeight: 1
                  }}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="modal-body p-0" style={{ overflowY: 'auto', flex: 1 }}>
                {/* Provider Information Section */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 p-3 border-start border-primary border-4">
                    <h6 className="fw-bold text-dark mb-0">🏥 Provider Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Provider Name:</td>
                        <td className="fw-semibold">{selectedSettlement.providerName}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Email:</td>
                        <td className="fw-semibold">{selectedSettlement.providerEmail}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Type:</td>
                        <td>{getRoleBadge(selectedSettlement.providerRole)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Settlement Details Section */}
                <div className="mb-0">
                  <div className="bg-success bg-opacity-10 p-3 border-start border-success border-4">
                    <h6 className="fw-bold text-dark mb-0">💵 Settlement Details</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Rupees Transferred:</td>
                        <td className="fw-bold text-success fs-5">{selectedSettlement.coinsTransferred} rupees</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Status:</td>
                        <td>{getStatusBadge(selectedSettlement.status)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Settlement Date:</td>
                        <td className="fw-semibold">{formatDate(selectedSettlement.settlementDate)}</td>
                      </tr>
                      {selectedSettlement.processedAt && (
                        <tr>
                          <td className="text-muted fw-semibold">Processed At:</td>
                          <td className="fw-semibold">{formatDate(selectedSettlement.processedAt)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Source Transactions Section */}
                {selectedSettlement.sourceTransactions && selectedSettlement.sourceTransactions.length > 0 && (
                  <div className="mb-0">
                    <div className="bg-warning bg-opacity-10 p-3 border-start border-warning border-4">
                      <h6 className="fw-bold text-dark mb-0">📋 Source Transactions</h6>
                    </div>
                    <div className="p-3">
                      <div className="table-responsive">
                        <table className="table table-sm table-hover mb-0">
                          <thead className="table-light">
                            <tr>
                              <th>#</th>
                              <th>Amount</th>
                              <th>Source</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedSettlement.sourceTransactions.slice(0, 10).map((tx, index) => (
                              <tr key={index}>
                                <td>{index + 1}</td>
                                <td className="fw-bold text-success">{tx.amount} rupees</td>
                                <td><span className="badge bg-info text-dark">{tx.source}</span></td>
                                <td>{formatDate(tx.date)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {selectedSettlement.sourceTransactions.length > 10 && (
                          <div className="alert alert-info small mt-2 mb-0">
                            ... and {selectedSettlement.sourceTransactions.length - 10} more transactions
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="modal-footer border-0 bg-light rounded-bottom-4" style={{ flexShrink: 0 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3" 
                  onClick={() => setShowDetailModal(false)}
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

export default ProviderWithdrawals;