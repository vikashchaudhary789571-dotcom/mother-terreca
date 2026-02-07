import { useState, useEffect, useRef } from 'react';
import ForgotPasswordModal from './ForgotPasswordModal';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/NotificationContext';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('hospital');
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});
  const { user, login, isLoading, error } = useAuth();
  const toast = useToast();
  const [showForgot, setShowForgot] = useState(false);
  const lastErrorRef = useRef<string | null>(null);
  const toastRef = useRef(toast);
  
  // Keep toast ref updated
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  // Redirect to dashboard if already logged in
  useEffect(() => {
    if (user && !isLoading) {
      navigate('/', { replace: true });
    }
  }, [user, isLoading, navigate]);

  // Show error notifications - only once per unique error
  useEffect(() => {
    if (error && error !== lastErrorRef.current) {
      lastErrorRef.current = error;
      const errorMessage = typeof error === 'string' ? error : 'Login failed. Please try again.';
      toastRef.current.error('Login Failed', errorMessage);
    } else if (!error) {
      lastErrorRef.current = null;
    }
  }, [error]);

  const validateForm = () => {
    const errors: {[key: string]: string} = {};
    
    if (!email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.warning('Form Errors', 'Please fix the errors below');
      return;
    }

    const success = await login(email, password, selectedRole);
    if (success) {
      toast.success('Login Successful', `Welcome to Mother Terecca ${selectedRole} dashboard!`);
      // Redirect to dashboard after successful login
      navigate('/');
    }
  };

  const handleDemoFill = (roleId: string) => {
    const demoCredentials = {
      hospital: { email: 'hospital@motherterecca.com' },
      clinic: { email: 'doctor@motherterecca.com' },
      medical: { email: 'medical@motherterecca.com' }
    };

    const demo = demoCredentials[roleId as keyof typeof demoCredentials];
    if (demo) {
      setEmail(demo.email);
      setPassword('admin123');
      setSelectedRole(roleId);
      setValidationErrors({});
      toast.info('Demo Filled', 'Use password: admin123');
    }
  };

  const handleQuickLogin = async (roleId: string) => {
    const demoCredentials = {
      hospital: { email: 'hospital@motherterecca.com' },
      clinic: { email: 'doctor@motherterecca.com' },
      medical: { email: 'medical@motherterecca.com' }
    };

    const demo = demoCredentials[roleId as keyof typeof demoCredentials];
    if (demo) {
      const success = await login(demo.email, 'admin123', roleId);
      if (success) {
        toast.success('Quick Login Successful!', `Welcome to ${roleId} dashboard`);
        // Redirect to dashboard after successful login
        navigate('/');
      }
    }
  };

  const roles = [
    { id: 'hospital', name: 'Hospital', icon: '🏥', description: 'Manage hospital operations, post videos & stories' },
    { id: 'clinic', name: 'Clinic', icon: '🩺', description: 'Doctor dashboard for clinic management' },
    { id: 'medical', name: 'Medical', icon: '🧪', description: 'Medical store & pathology services' }
  ];

  return (
    <>
      <div className="login-container">
        <div className="login-header">
          <div className="logo-animation">
            <div className="logo-pulse">⚕️</div>
          </div>
          <h1>Mother Terecca</h1>
          <p>Healthcare Management Platform</p>
        </div>

        <div className="login-card card-enhanced">
          <h2>Welcome Back</h2>
          <p>Please select your role and sign in to continue</p>

          {/* Quick Login Section */}
          <div className="quick-login-section">
            <h3>🚀 Quick Login Options</h3>
            <div className="quick-login-grid">
              {roles.map(role => (
                <button
                  key={`quick-${role.id}`}
                  type="button"
                  className="quick-login-card"
                  onClick={() => handleQuickLogin(role.id)}
                  disabled={isLoading}
                >
                  <div className="quick-icon">{role.icon}</div>
                  <div className="quick-text">
                    <span className="quick-name">{role.name}</span>
                    <span className="quick-action">One-Click Login</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="divider">
              <span>OR</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <div className="role-selection">
              <label>Select Your Role:</label>
              <div className="role-grid">
                {roles.map(role => (
                  <div
                    key={role.id}
                    className={`role-card ${selectedRole === role.id ? 'active' : ''}`}
                    onClick={() => setSelectedRole(role.id)}
                  >
                    <div className="role-icon">{role.icon}</div>
                    <div className="role-name">{role.name}</div>
                    <div className="role-description">{role.description}</div>
                    <div className="role-actions">
                      <button
                        type="button"
                        className="demo-btn btn-enhanced"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDemoFill(role.id);
                        }}
                        disabled={isLoading}
                      >
                        📝 Fill Demo
                      </button>
                      <button
                        type="button"
                        className="quick-login-btn btn-enhanced"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickLogin(role.id);
                        }}
                        disabled={isLoading}
                      >
                        🚀 Quick Login
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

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
                disabled={isLoading}
                autoComplete="email"
                required
              />
              {validationErrors.email && (
                <div className="validation-error">{validationErrors.email}</div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (validationErrors.password) {
                      setValidationErrors(prev => ({...prev, password: ''}));
                    }
                  }}
                  placeholder="Enter your password"
                  className={validationErrors.password ? 'error' : ''}
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {validationErrors.password && (
                <div className="validation-error">{validationErrors.password}</div>
              )}
              <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
                <button type="button" className="link-button" style={{fontSize:'1rem',color:'#007bff',background:'none',border:'none',cursor:'pointer'}} onClick={() => setShowForgot(true)}>
                  Forgot Password?
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              className={`login-button btn-enhanced ${isLoading ? 'loading' : ''}`} 
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="btn-loading">
                  <div className="btn-spinner"></div>
                  <span>Signing In...</span>
                </div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="login-footer">
            <div className="demo-info">
              <h4>🚀 Quick Demo Access</h4>
              <p>Click "Try Demo" on any role above or use password: <strong>admin123</strong></p>
            </div>
            <div className="signup-link">
              <p>Register your organization: 
                <button onClick={() => navigate('/hospital-register')} className="link-button">Hospital</button> | 
                <button onClick={() => navigate('/clinic-register')} className="link-button">Clinic</button> | 
                <button onClick={() => navigate('/medical-register')} className="link-button">Medical Store</button>
              </p>
            </div>
            <div className="help-links">
              <a href="#" onClick={(e) => {
                e.preventDefault();
                toast.info('Support', 'For technical support, contact: support@motherterecca.com');
              }}>
                Need Help?
              </a>
            </div>
          </div>
        </div>

        <div className="company-info">
          <h3>Powered by BHOOMI TECHZONE</h3>
          <p>Creating beautiful digital experiences for healthcare</p>
        </div>
      </div>
      <ForgotPasswordModal 
        isOpen={showForgot} 
        onClose={() => setShowForgot(false)} 
        initialRole={selectedRole}
      />
    </>
  );
};

export default Login;