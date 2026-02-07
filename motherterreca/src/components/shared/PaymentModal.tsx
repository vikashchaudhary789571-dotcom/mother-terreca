import React, { useState } from 'react';
import { useNotifications } from '../../contexts/NotificationContext';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceProvider: {
    name: string;
    type: 'hospital' | 'clinic' | 'pharmacy' | 'medical';
    service: string;
    price: number;
    walletAddress: string;
  };
  onPaymentComplete: (transactionId: string, amount: number) => void;
}

interface WalletBalance {
  healthCoins: number;
  lastUpdated: Date;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ 
  isOpen, 
  onClose, 
  serviceProvider, 
  onPaymentComplete 
}) => {
  const { addNotification } = useNotifications();
  const [userWallet] = useState<WalletBalance>({
    healthCoins: 3250, // User's wallet balance
    lastUpdated: new Date()
  });
  const [paymentMethod, setPaymentMethod] = useState<'healthcoins' | 'card' | 'upi'>('healthcoins');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: ''
  });
  const [upiId, setUpiId] = useState('');

  if (!isOpen) return null;

  const getProviderIcon = () => {
    const icons = {
      hospital: '🏥',
      clinic: '🩺', 
      pharmacy: '💊',
      medical: '🧪'
    };
    return icons[serviceProvider.type];
  };

  const handlePayment = async () => {
    if (paymentMethod === 'healthcoins' && userWallet.healthCoins < serviceProvider.price) {
      addNotification({
        type: 'error',
        title: 'Insufficient HealthCoins',
        message: `You need ${serviceProvider.price} HealthCoins but only have ${userWallet.healthCoins}`
      });
      return;
    }

    if (paymentMethod === 'card' && (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvv)) {
      addNotification({
        type: 'warning',
        title: 'Card Details Required',
        message: 'Please fill in all card details'
      });
      return;
    }

    if (paymentMethod === 'upi' && !upiId) {
      addNotification({
        type: 'warning', 
        title: 'UPI ID Required',
        message: 'Please enter your UPI ID'
      });
      return;
    }

    setIsProcessing(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 3000));

    const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    onPaymentComplete(transactionId, serviceProvider.price);
    
    addNotification({
      type: 'success',
      title: 'Payment Successful! 🎉',
      message: `₹${serviceProvider.price} paid to ${serviceProvider.name} via ${paymentMethod === 'healthcoins' ? 'HealthCoins' : paymentMethod.toUpperCase()}`
    });

    setIsProcessing(false);
    onClose();
  };

  return (
    <div className="payment-modal-overlay">
      <div className="payment-modal">
        <div className="payment-header">
          <h2>💰 Complete Payment</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="payment-details">
          <div className="service-info">
            <div className="provider-card">
              <span className="provider-icon">{getProviderIcon()}</span>
              <div className="provider-details">
                <h3>{serviceProvider.name}</h3>
                <p className="service-name">{serviceProvider.service}</p>
                <div className="service-price">₹{serviceProvider.price}</div>
              </div>
            </div>
          </div>

          <div className="payment-methods">
            <h3>Select Payment Method</h3>
            
            <div className="method-options">
              <div 
                className={`method-option ${paymentMethod === 'healthcoins' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('healthcoins')}
              >
                <div className="method-header">
                  <span className="method-icon">🪙</span>
                  <div className="method-info">
                    <span className="method-name">HealthCoins</span>
                    <span className="method-balance">Balance: {userWallet.healthCoins} rupees</span>
                  </div>
                  <span className="recommended-badge">Recommended</span>
                </div>
                {paymentMethod === 'healthcoins' && (
                  <div className="method-details">
                    <div className="coin-calculation">
                      <div className="calc-row">
                        <span>Service Cost:</span>
                        <span>{serviceProvider.price} HealthCoins</span>
                      </div>
                      <div className="calc-row">
                        <span>Your Balance:</span>
                        <span>{userWallet.healthCoins} HealthCoins</span>
                      </div>
                      <div className="calc-row total">
                        <span>After Payment:</span>
                        <span>{userWallet.healthCoins - serviceProvider.price} HealthCoins</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div 
                className={`method-option ${paymentMethod === 'card' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('card')}
              >
                <div className="method-header">
                  <span className="method-icon">💳</span>
                  <div className="method-info">
                    <span className="method-name">Credit/Debit Card</span>
                    <span className="method-desc">Visa, Mastercard, RuPay</span>
                  </div>
                </div>
                {paymentMethod === 'card' && (
                  <div className="method-details">
                    <div className="card-form">
                      <input
                        type="text"
                        placeholder="Card Number"
                        value={cardDetails.number}
                        onChange={(e) => setCardDetails({...cardDetails, number: e.target.value})}
                        maxLength={16}
                      />
                      <div className="card-row">
                        <input
                          type="text"
                          placeholder="MM/YY"
                          value={cardDetails.expiry}
                          onChange={(e) => setCardDetails({...cardDetails, expiry: e.target.value})}
                          maxLength={5}
                        />
                        <input
                          type="text"
                          placeholder="CVV"
                          value={cardDetails.cvv}
                          onChange={(e) => setCardDetails({...cardDetails, cvv: e.target.value})}
                          maxLength={3}
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Cardholder Name"
                        value={cardDetails.name}
                        onChange={(e) => setCardDetails({...cardDetails, name: e.target.value})}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div 
                className={`method-option ${paymentMethod === 'upi' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('upi')}
              >
                <div className="method-header">
                  <span className="method-icon">📱</span>
                  <div className="method-info">
                    <span className="method-name">UPI Payment</span>
                    <span className="method-desc">PhonePe, Paytm, GPay</span>
                  </div>
                </div>
                {paymentMethod === 'upi' && (
                  <div className="method-details">
                    <div className="upi-form">
                      <input
                        type="text"
                        placeholder="Enter UPI ID (e.g., 9876543210@paytm)"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="payment-summary">
            <div className="summary-row">
              <span>Service Amount:</span>
              <span>₹{serviceProvider.price}</span>
            </div>
            <div className="summary-row">
              <span>Processing Fee:</span>
              <span>₹0</span>
            </div>
            <div className="summary-row total">
              <span>Total Amount:</span>
              <span>₹{serviceProvider.price}</span>
            </div>
          </div>
        </div>

        <div className="payment-actions">
          <button className="cancel-btn" onClick={onClose}>Cancel</button>
          <button 
            className="pay-btn" 
            onClick={handlePayment}
            disabled={isProcessing || (paymentMethod === 'healthcoins' && userWallet.healthCoins < serviceProvider.price)}
          >
            {isProcessing ? '⏳ Processing Payment...' : `💰 Pay ₹${serviceProvider.price}`}
          </button>
        </div>

        {isProcessing && (
          <div className="processing-overlay">
            <div className="processing-animation">
              <div className="loading-spinner"></div>
              <p>Securely processing your payment...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Enhanced Wallet Widget Component
interface EnhancedWalletWidgetProps {
  userType: 'patient' | 'hospital' | 'clinic' | 'pharmacy' | 'medical';
  balance: number;
  onTopUp?: () => void;
  onWithdraw?: () => void;
  recentTransactions?: Array<{
    id: string;
    type: 'received' | 'sent' | 'earned';
    amount: number;
    description: string;
    timestamp: Date;
  }>;
}

export const EnhancedWalletWidget: React.FC<EnhancedWalletWidgetProps> = ({
  userType,
  balance,
  onTopUp,
  onWithdraw,
  recentTransactions = []
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const getWalletIcon = () => {
    return userType === 'patient' ? '👤' : 
           userType === 'hospital' ? '🏥' : 
           userType === 'clinic' ? '🩺' :
           userType === 'pharmacy' ? '💊' : '🧪';
  };

  const getGradient = () => {
    return userType === 'patient' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' :
           userType === 'hospital' ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' :
           userType === 'clinic' ? 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' :
           userType === 'pharmacy' ? 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' :
           'linear-gradient(135deg, #fa709a 0%, #fee140 100%)';
  };

  return (
    <div className="enhanced-wallet-widget" style={{ 
      background: 'white',
      borderRadius: '10px',
      boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
      overflow: 'hidden',
      border: '1px solid rgba(0, 0, 0, 0.06)'
    }}>
      <div 
        className="wallet-summary" 
        onClick={() => setShowDetails(!showDetails)}
        style={{
          background: getGradient(),
          padding: '0.5rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.375rem',
          transition: 'all 0.3s'
        }}
      >
        <div className="wallet-icon" style={{
          fontSize: '1.125rem',
          filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1))'
        }}>
          {getWalletIcon()}
        </div>
        <div className="wallet-info" style={{ flex: 1 }}>
          <div className="wallet-balance" style={{
            fontSize: '0.9375rem',
            fontWeight: '700',
            color: 'white',
            lineHeight: '1',
            marginBottom: '0.0625rem',
            textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
          }}>
            🪙 {balance.toLocaleString()}
          </div>
          <div className="wallet-type" style={{
            fontSize: '0.5625rem',
            color: 'rgba(255, 255, 255, 0.9)',
            fontWeight: '600'
          }}>
            {userType.charAt(0).toUpperCase() + userType.slice(1)} Wallet
          </div>
        </div>
        <button 
          className="expand-btn"
          style={{
            background: 'rgba(255, 255, 255, 0.2)',
            border: 'none',
            borderRadius: '5px',
            width: '20px',
            height: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '0.625rem',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          {showDetails ? '▼' : '▶'}
        </button>
      </div>

      {showDetails && (
        <div className="wallet-details" style={{
          padding: '0.5rem',
          animation: 'slideDown 0.3s ease-out'
        }}>
          <div className="wallet-actions" style={{
            display: 'flex',
            gap: '0.25rem',
            marginBottom: recentTransactions.length > 0 ? '0.5rem' : '0'
          }}>
            {userType === 'patient' && onTopUp && (
              <button 
                className="wallet-action-btn topup" 
                onClick={onTopUp}
                style={{
                  flex: 1,
                  padding: '0.375rem',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '0.625rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.1875rem',
                  transition: 'all 0.2s',
                  boxShadow: '0 1px 2px rgba(16, 185, 129, 0.2)'
                }}
              >
                <span>⬆️</span>
                <span>Top Up</span>
              </button>
            )}
            {userType !== 'patient' && onWithdraw && (
              <button 
                className="wallet-action-btn withdraw" 
                onClick={onWithdraw}
                style={{
                  flex: 1,
                  padding: '0.375rem',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '0.625rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.1875rem',
                  transition: 'all 0.2s',
                  boxShadow: '0 1px 2px rgba(245, 158, 11, 0.2)'
                }}
              >
                <span>⬇️</span>
                <span>Withdraw</span>
              </button>
            )}
          </div>
          
          {recentTransactions.length > 0 && (
            <div className="recent-transactions">
              <h4 style={{
                fontSize: '0.5625rem',
                fontWeight: '700',
                color: '#4b5563',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '0.375rem'
              }}>Recent Transactions</h4>
              {recentTransactions.slice(0, 3).map(transaction => (
                <div 
                  key={transaction.id} 
                  className="transaction-mini"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.375rem',
                    background: '#f9fafb',
                    borderRadius: '5px',
                    marginBottom: '0.1875rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <span 
                    className={`transaction-type ${transaction.type}`}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.5625rem',
                      background: transaction.type === 'received' ? 'linear-gradient(135deg, #10b981, #059669)' :
                                  transaction.type === 'sent' ? 'linear-gradient(135deg, #ef4444, #dc2626)' :
                                  'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      fontWeight: '700',
                      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
                    }}
                  >
                    {transaction.type === 'received' ? '⬇' : 
                     transaction.type === 'sent' ? '⬆' : '💰'}
                  </span>
                  <div className="transaction-details" style={{ flex: 1, minWidth: 0 }}>
                    <span 
                      className="transaction-desc"
                      style={{
                        display: 'block',
                        fontSize: '0.5625rem',
                        fontWeight: '600',
                        color: '#1f2937',
                        marginBottom: '0.03125rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >{transaction.description}</span>
                    <span 
                      className="transaction-amount"
                      style={{
                        fontSize: '0.5625rem',
                        fontWeight: '700',
                        color: transaction.type === 'sent' ? '#dc2626' : '#059669'
                      }}
                    >
                      {transaction.type === 'sent' ? '-' : '+'}₹{transaction.amount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentModal;