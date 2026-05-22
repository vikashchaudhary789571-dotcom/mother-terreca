import React, { useState } from 'react';
import { useNotifications } from '../../contexts/NotificationContext';
import { paymentCardAPI } from '../../utils/api';

interface CardPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentComplete: (data: PaymentResult) => void;
  providerName: string;
  providerType: 'hospital' | 'clinic' | 'medical';
}

interface PaymentResult {
  success: boolean;
  amount: number;
  from: {
    name: string;
    phone: string;
    newBalance: number;
  };
  to: {
    name: string;
    type: string;
    newBalance: number;
  };
  timestamp: Date;
}

const CardPaymentModal: React.FC<CardPaymentModalProps> = ({
  isOpen,
  onClose,
  onPaymentComplete,
  providerName,
  providerType
}) => {
  const { addNotification } = useNotifications();
  const [cardId, setCardId] = useState('');
  const [pin, setPin] = useState('');
  const [amount, setAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const getProviderIcon = () => {
    const icons = {
      hospital: '🏥',
      clinic: '🩺',
      medical: '🧪'
    };
    return icons[providerType];
  };

  const handlePayment = async () => {
    setError(null);

    // Validation
    if (!cardId.trim()) {
      setError('Please enter the Card ID');
      return;
    }

    if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError('PIN must be exactly 4 digits');
      return;
    }

    const amountValue = parseFloat(amount);
    if (isNaN(amountValue) || amountValue <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setIsProcessing(true);

    try {
      console.log('💳 Processing card payment...', { cardId, amount: amountValue });
      
      const response = await paymentCardAPI.transferCoins({
        cardId: cardId.trim().toLowerCase(),
        pin,
        amount: amountValue
      });

      console.log('✅ Payment response:', response.data);

      if (response.data.success) {
        addNotification({
          type: 'success',
          title: '✅ Payment Successful!',
          message: `Received 🪙 ${amountValue} HealthCoins from ${response.data.data.from.name}`
        });

        onPaymentComplete(response.data.data);
        handleClose();
      } else {
        setError(response.data.message || 'Payment failed');
      }
    } catch (err: any) {
      console.error('❌ Payment error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Payment failed. Please try again.';
      setError(errorMessage);
      
      addNotification({
        type: 'error',
        title: '❌ Payment Failed',
        message: errorMessage
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setCardId('');
    setPin('');
    setAmount('');
    setError(null);
    setShowPin(false);
    onClose();
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(value);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '440px',
        boxShadow: '0 25px 50px rgba(0, 0, 0, 0.25)',
        overflow: 'hidden',
        animation: 'slideUp 0.3s ease-out'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
          padding: '1.5rem',
          color: '#ffffff',
          position: 'relative'
        }}>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              width: '40px',
              height: '40px',
              minWidth: '40px',
              minHeight: '40px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              background: 'rgba(255, 255, 255, 0.2)',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '22px',
              fontWeight: '500',
              color: '#ffffff',
              transition: 'all 0.2s',
              padding: '0',
              flexShrink: 0,
              opacity: isProcessing ? 0.5 : 1
            }}
            onMouseEnter={(e) => {
              if (!isProcessing) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
            }}
          >
            ✕
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.75rem'
            }}>
              💳
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.375rem', fontWeight: '700' }}>Card Payment</h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '1rem', fontWeight: '600', color: '#ffffff', textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                {getProviderIcon()} {providerName}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '1.5rem' }}>
          {/* Info Box */}
          <div style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-start'
          }}>
            <span style={{ fontSize: '1.25rem' }}>ℹ️</span>
            <div style={{ fontSize: '0.875rem', color: '#1e40af' }}>
              Enter the patient's <strong>Card ID</strong> and <strong>4-digit PIN</strong> to receive HealthCoins from their subscription wallet.
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '10px',
              padding: '0.875rem 1rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span style={{ fontSize: '1rem' }}>⚠️</span>
              <span style={{ color: '#dc2626', fontSize: '0.875rem', fontWeight: '500' }}>{error}</span>
            </div>
          )}

          {/* Form Fields */}
          <form autoComplete="off" onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Honeypot fields to block browser autofill */}
            <div style={{ display: 'none', visibility: 'hidden', position: 'absolute', left: '-9999px' }}>
              <input type="text" name="username" autoComplete="username" tabIndex={-1} />
              <input type="email" name="email" autoComplete="email" tabIndex={-1} />
              <input type="password" name="password" autoComplete="current-password" tabIndex={-1} />
            </div>

            {/* Card ID */}
            <div>
              <label style={{ 
                display: 'block', 
                fontSize: '0.875rem', 
                fontWeight: '600', 
                color: '#374151', 
                marginBottom: '0.5rem' 
              }}>
                Card ID
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: '1.25rem',
                  zIndex: 1,
                  pointerEvents: 'none'
                }}>
                  🪪
                </span>
                <input
                  type="text"
                  name={`card-id-${Math.random()}`}
                  id="patient-card-id-field"
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value)}
                  placeholder="Patient Card ID"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  data-form-type="other"
                  data-lpignore="true"
                  disabled={isProcessing}
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem 0.875rem 3rem',
                    border: '2px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '1rem',
                    transition: 'border-color 0.2s',
                    outline: 'none',
                    boxSizing: 'border-box',
                    background: '#ffffff'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
              </div>
            </div>

            {/* PIN */}
            <div>
              <label style={{ 
                display: 'block', 
                fontSize: '0.875rem', 
                fontWeight: '600', 
                color: '#374151', 
                marginBottom: '0.5rem' 
              }}>
                4-Digit PIN
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: '1.25rem'
                }}>
                  🔐
                </span>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={handlePinChange}
                  placeholder="••••"
                  maxLength={4}
                  disabled={isProcessing}
                  style={{
                    width: '100%',
                    padding: '0.875rem 3rem 0.875rem 3rem',
                    border: '2px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '1.25rem',
                    letterSpacing: '0.5rem',
                    textAlign: 'center',
                    transition: 'border-color 0.2s',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.25rem',
                    color: '#6b7280'
                  }}
                >
                  {showPin ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            {/* Amount */}
            <div>
              <label style={{ 
                display: 'block', 
                fontSize: '0.875rem', 
                fontWeight: '600', 
                color: '#374151', 
                marginBottom: '0.5rem' 
              }}>
                Amount (HealthCoins)
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: '1.25rem'
                }}>
                  🪙
                </span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  min="1"
                  disabled={isProcessing}
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem 0.875rem 3rem',
                    border: '2px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '1rem',
                    transition: 'border-color 0.2s',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                />
              </div>
            </div>
          </form>

          {/* Quick Amount Buttons */}
          <div style={{ marginTop: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.5rem' }}>Quick Select:</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[100, 200, 500, 1000, 2000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val.toString())}
                  disabled={isProcessing}
                  style={{
                    padding: '0.5rem 0.875rem',
                    background: amount === val.toString() ? '#3b82f6' : '#f1f5f9',
                    border: '1px solid',
                    borderColor: amount === val.toString() ? '#3b82f6' : '#e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: amount === val.toString() ? '#ffffff' : '#475569',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  🪙 {val}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '1rem 1.5rem 1.5rem',
          borderTop: '1px solid #e5e7eb',
          display: 'flex',
          gap: '0.75rem'
        }}>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            style={{
              flex: 1,
              padding: '0.875rem',
              background: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              fontSize: '0.9375rem',
              fontWeight: '600',
              color: '#475569',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            disabled={isProcessing || !cardId || !pin || !amount}
            style={{
              flex: 2,
              padding: '0.875rem',
              background: isProcessing ? '#9ca3af' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              borderRadius: '10px',
              fontSize: '0.9375rem',
              fontWeight: '600',
              color: '#ffffff',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
              boxShadow: isProcessing ? 'none' : '0 4px 12px rgba(16, 185, 129, 0.3)'
            }}
          >
            {isProcessing ? (
              <>
                <div style={{
                  width: '18px',
                  height: '18px',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#ffffff',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }} />
                Processing...
              </>
            ) : (
              <>
                <span>💳</span>
                Receive Payment
              </>
            )}
          </button>
        </div>

        {/* Animation Keyframes */}
        <style>{`
          @keyframes slideUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
};

export default CardPaymentModal;
