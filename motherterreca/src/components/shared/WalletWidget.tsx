import { useState, useEffect } from 'react';
import { walletAPI } from '../../utils/api';
import type { Wallet, Transaction } from '../../types';
import './WalletWidget.css';

const WalletWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState<any>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      fetchWalletData();
    }
  }, [isOpen]);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      console.log('💰 Fetching wallet data...');

      // Fetch wallet summary
      const summaryResponse = await walletAPI.getSummary();
      console.log('📊 Wallet Summary:', summaryResponse.data);

      if (summaryResponse.data.success) {
        setWallet(summaryResponse.data.data);
      }

      // Fetch recent transactions
      const transactionsResponse = await walletAPI.getTransactions({ limit: 5 });
      console.log('📜 Recent Transactions:', transactionsResponse.data);

      if (transactionsResponse.data.success) {
        setRecentTransactions(transactionsResponse.data.data.transactions || []);
      }
    } catch (error: any) {
      console.error('❌ Error fetching wallet data:', error);
    } finally {
      setLoading(false);
    }
  };



  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  return (
    <div className="wallet-widget">
      <button
        className="wallet-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="wallet-icon">🪙</span>
        <span className="wallet-balance">
          {loading ? '...' : wallet ? `${wallet.totalCoins || 0}` : '0'}
        </span>
        <span className="dropdown-arrow">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="wallet-dropdown">
          {loading ? (
            <div className="wallet-loading">
              <div className="spinner"></div>
              <span>Loading...</span>
            </div>
          ) : wallet ? (
            <>
              <div className="wallet-header">
                <div className="header-top">
                  <div className="wallet-icon-large">🪙</div>
                  <div className="wallet-main-balance">
                    <div className="balance-amount">{wallet.totalCoins || 0}</div>
                    <div className="balance-label">Total Rupees</div>
                  </div>
                </div>
                <div className="wallet-stats">
                  <div className="stat-item">
                    <span className="stat-icon">🔒</span>
                    <div className="stat-content">
                      <div className="stat-value">{wallet.lockedCoins || 0}</div>
                      <div className="stat-label">Locked</div>
                    </div>
                  </div>
                  <div className="stat-divider"></div>
                  <div className="stat-item">
                    <span className="stat-icon">💵</span>
                    <div className="stat-content">
                      <div className="stat-value">₹{wallet.rupeeBalance || 0}</div>
                      <div className="stat-label">Balance</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="wallet-actions">
                <button className="wallet-action-btn primary">
                  <span>💳</span>
                  <span>Add</span>
                </button>

              </div>

              <div className="transactions-section">
                <div className="section-header">
                  <h4>Recent</h4>
                  <span className="transaction-count">{recentTransactions.length}</span>
                </div>
                <div className="transactions-list">
                  {recentTransactions.length > 0 ? (
                    recentTransactions.slice(0, 3).map((transaction, index) => (
                      <div key={transaction._id || index} className="transaction-item">
                        <div className={`transaction-icon ${transaction.type}`}>
                          {transaction.type === 'credit' ? '↓' : '↑'}
                        </div>
                        <div className="transaction-details">
                          <div className="transaction-description">
                            {transaction.description || transaction.source}
                          </div>
                          <div className="transaction-date">
                            {new Date(transaction.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                          </div>
                        </div>
                        <div className={`transaction-amount ${transaction.type}`}>
                          {transaction.type === 'credit' ? '+' : '-'}{transaction.amount}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-transactions">
                      <span>📭</span>
                      <span>No transactions yet</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="wallet-footer">
                <button className="view-all-btn">
                  View All →
                </button>
              </div>
            </>
          ) : (
            <div className="wallet-error">Failed to load wallet data</div>
          )}
        </div>
      )}
    </div>
  );
};

export default WalletWidget;