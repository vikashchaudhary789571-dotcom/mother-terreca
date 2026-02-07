import { useState, useEffect } from 'react';
import PasswordResetAPI from '../services/passwordResetAPI';
import './ForgotPasswordModal.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: string;
}

const roles = [
  { id: 'hospital', name: 'Hospital', icon: '🏥', description: 'Hospital management account' },
  { id: 'clinic', name: 'Clinic', icon: '🩺', description: 'Clinic/Doctor account' },
  { id: 'medical', name: 'Medical Store', icon: '🧪', description: 'Medical store/Pharmacy account' }
];

const ForgotPasswordModal = ({ isOpen, onClose, initialRole = 'hospital' }: Props) => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(initialRole);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setEmail('');
      setRole(initialRole);
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('');
      setValidationErrors({});
    }
  }, [isOpen, initialRole]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const setErrorMessage = (msg: string) => {
    setMessage(msg);
    setMessageType('error');
  };

  const setSuccessMessage = (msg: string) => {
    setMessage(msg);
    setMessageType('success');
  };

  const setInfoMessage = (msg: string) => {
    setMessage(msg);
    setMessageType('info');
  };

  const handleSendCode = async () => {
    // Validation
    const errors: {[key: string]: string} = {};
    
    if (!email) {
      errors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!role) {
      errors.role = 'Please select your role';
    }

    setValidationErrors(errors);
    
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Please fix the errors below');
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const result = await PasswordResetAPI.forgotPassword(email, role);
      
      if (result.success) {
        setSuccessMessage(result.message);
        setStep(2);
        setInfoMessage('Please check your email for the verification code. It may take a few minutes to arrive.');
      } else {
        setErrorMessage(result.message || 'Failed to send verification code');
      }
    } catch (error) {
      setErrorMessage('Network error. Please check your connection and try again.');
    }
    
    setLoading(false);
  };

  const handleVerifyCode = async () => {
    // Validation
    const errors: {[key: string]: string} = {};
    
    if (!code) {
      errors.code = 'Verification code is required';
    } else if (code.length !== 6) {
      errors.code = 'Verification code must be 6 digits';
    }

    setValidationErrors(errors);
    
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Please enter a valid 6-digit verification code');
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const result = await PasswordResetAPI.verifyCode(email, code, role);
      
      if (result.success) {
        setSuccessMessage(result.message);
        setStep(3);
        setInfoMessage('Code verified! Now enter your new password.');
      } else {
        setErrorMessage(result.message || 'Invalid verification code');
      }
    } catch (error) {
      setErrorMessage('Network error. Please check your connection and try again.');
    }
    
    setLoading(false);
  };

  const handleResetPassword = async () => {
    // Validation
    const errors: {[key: string]: string} = {};
    
    if (!newPassword) {
      errors.newPassword = 'New password is required';
    } else if (!validatePassword(newPassword)) {
      errors.newPassword = 'Password must be at least 6 characters long';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setValidationErrors(errors);
    
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Please fix the errors below');
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const result = await PasswordResetAPI.resetPassword(email, code, newPassword, role);
      
      if (result.success) {
        setSuccessMessage('Password reset successfully! You can now login with your new password.');
        setTimeout(() => {
          onClose();
        }, 2000);
      } else {
        setErrorMessage(result.message || 'Failed to reset password');
      }
    } catch (error) {
      setErrorMessage('Network error. Please check your connection and try again.');
    }
    
    setLoading(false);
  };

  const handleResendCode = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      const result = await PasswordResetAPI.forgotPassword(email, role);
      
      if (result.success) {
        setSuccessMessage('New verification code sent to your email!');
      } else {
        setErrorMessage(result.message || 'Failed to resend verification code');
      }
    } catch (error) {
      setErrorMessage('Network error. Please try again.');
    }
    
    setLoading(false);
  };

  const handleClose = () => {
    setStep(1);
    setEmail('');
    setCode('');
    setNewPassword('');
    setConfirmPassword('');
    setMessage('');
    setValidationErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="forgot-modal-overlay">
      <div className="forgot-modal">
        <div className="forgot-modal-header">
          <h2>🔐 Reset Password</h2>
          <button className="close-btn" onClick={handleClose} aria-label="Close">
            &times;
          </button>
        </div>

        <div className="forgot-modal-content">
          {/* Step Indicator */}
          <div className="step-indicator">
            <div className={`step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
              <span className="step-number">1</span>
              <span className="step-label">Email</span>
            </div>
            <div className={`step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
              <span className="step-number">2</span>
              <span className="step-label">Verify</span>
            </div>
            <div className={`step ${step >= 3 ? 'active' : ''}`}>
              <span className="step-number">3</span>
              <span className="step-label">Reset</span>
            </div>
          </div>

          {/* Step 1: Email and Role */}
          {step === 1 && (
            <div className="step-content">
              <h3>Enter your email address</h3>
              <p>We'll send you a verification code to reset your password.</p>
              
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (validationErrors.email) {
                      setValidationErrors(prev => ({...prev, email: ''}));
                    }
                  }}
                  placeholder="Enter your email"
                  className={validationErrors.email ? 'error' : ''}
                  disabled={loading}
                  autoComplete="email"
                />
                {validationErrors.email && (
                  <div className="validation-error">{validationErrors.email}</div>
                )}
              </div>

              <div className="form-group">
                <label>Select Your Role</label>
                <div className="role-selection">
                  {roles.map(r => (
                    <div
                      key={r.id}
                      className={`role-option ${role === r.id ? 'selected' : ''}`}
                      onClick={() => setRole(r.id)}
                    >
                      <div className="role-icon">{r.icon}</div>
                      <div className="role-info">
                        <div className="role-name">{r.name}</div>
                        <div className="role-desc">{r.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {validationErrors.role && (
                  <div className="validation-error">{validationErrors.role}</div>
                )}
              </div>

              <button 
                onClick={handleSendCode} 
                disabled={loading}
                className="primary-btn"
              >
                {loading ? (
                  <div className="btn-loading">
                    <div className="spinner"></div>
                    <span>Sending...</span>
                  </div>
                ) : (
                  'Send Verification Code'
                )}
              </button>
            </div>
          )}

          {/* Step 2: Verify Code */}
          {step === 2 && (
            <div className="step-content">
              <h3>Enter verification code</h3>
              <p>We've sent a 6-digit code to <strong>{email}</strong></p>
              
              <div className="form-group">
                <label htmlFor="code">Verification Code</label>
                <input
                  type="text"
                  id="code"
                  value={code}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setCode(value);
                    if (validationErrors.code) {
                      setValidationErrors(prev => ({...prev, code: ''}));
                    }
                  }}
                  placeholder="Enter 6-digit code"
                  className={validationErrors.code ? 'error' : ''}
                  disabled={loading}
                  maxLength={6}
                  autoComplete="one-time-code"
                />
                {validationErrors.code && (
                  <div className="validation-error">{validationErrors.code}</div>
                )}
              </div>

              <div className="button-group">
                <button 
                  onClick={handleVerifyCode} 
                  disabled={loading}
                  className="primary-btn"
                >
                  {loading ? (
                    <div className="btn-loading">
                      <div className="spinner"></div>
                      <span>Verifying...</span>
                    </div>
                  ) : (
                    'Verify Code'
                  )}
                </button>
                
                <button 
                  onClick={handleResendCode} 
                  disabled={loading}
                  className="secondary-btn"
                >
                  Resend Code
                </button>
              </div>

              <button 
                onClick={() => setStep(1)} 
                className="back-btn"
                disabled={loading}
              >
                ← Back to Email
              </button>
            </div>
          )}

          {/* Step 3: Reset Password */}
          {step === 3 && (
            <div className="step-content">
              <h3>Create new password</h3>
              <p>Enter a strong password for your account.</p>
              
              <div className="form-group">
                <label htmlFor="newPassword">New Password</label>
                <div className="password-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="newPassword"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (validationErrors.newPassword) {
                        setValidationErrors(prev => ({...prev, newPassword: ''}));
                      }
                    }}
                    placeholder="Enter new password"
                    className={validationErrors.newPassword ? 'error' : ''}
                    disabled={loading}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
                {validationErrors.newPassword && (
                  <div className="validation-error">{validationErrors.newPassword}</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="password-container">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (validationErrors.confirmPassword) {
                        setValidationErrors(prev => ({...prev, confirmPassword: ''}));
                      }
                    }}
                    placeholder="Confirm new password"
                    className={validationErrors.confirmPassword ? 'error' : ''}
                    disabled={loading}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                  >
                    {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
                {validationErrors.confirmPassword && (
                  <div className="validation-error">{validationErrors.confirmPassword}</div>
                )}
              </div>

              <div className="password-requirements">
                <h4>Password Requirements:</h4>
                <ul>
                  <li className={newPassword.length >= 6 ? 'valid' : ''}>
                    At least 6 characters long
                  </li>
                  <li className={newPassword === confirmPassword && newPassword ? 'valid' : ''}>
                    Passwords match
                  </li>
                </ul>
              </div>

              <button 
                onClick={handleResetPassword} 
                disabled={loading}
                className="primary-btn"
              >
                {loading ? (
                  <div className="btn-loading">
                    <div className="spinner"></div>
                    <span>Resetting...</span>
                  </div>
                ) : (
                  'Reset Password'
                )}
              </button>

              <button 
                onClick={() => setStep(2)} 
                className="back-btn"
                disabled={loading}
              >
                ← Back to Verification
              </button>
            </div>
          )}

          {/* Message Display */}
          {message && (
            <div className={`message ${messageType}`}>
              <div className="message-icon">
                {messageType === 'success' && '✅'}
                {messageType === 'error' && '❌'}
                {messageType === 'info' && 'ℹ️'}
              </div>
              <div className="message-text">{message}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
