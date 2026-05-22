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
  const { login, isLoading, error } = useAuth();
  const toast = useToast();
  const [showForgot, setShowForgot] = useState(false);
  const lastErrorRef = useRef<string | null>(null);
  const toastRef = useRef(toast);
  
  // Keep toast ref updated
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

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

    // Clear ALL stored navigation state before login
    sessionStorage.clear();
    localStorage.removeItem('redirectPath');
    localStorage.removeItem('hospital_dashboard_tab');
    localStorage.removeItem('clinic_dashboard_tab');
    localStorage.removeItem('medical_dashboard_tab');
    
    const success = await login(email, password, selectedRole);
    if (success) {
      toast.success('Login Successful', `Welcome to Novamax Digital!`);
      // Force immediate redirect to dashboard root
      window.location.replace('/');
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
        {/* Logo Section */}
        <div className="login-header">
          <div className="logo-section">
            <h1 className="brand-name">NOVAMAX DIGITAL</h1>
            <p className="brand-tagline">Empowering Healthcare</p>
          </div>
        </div>

        {/* Login Card */}
        <div className="login-card">
          <h2 className="login-title">Vendor Login</h2>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {/* Email Input */}
            <div className="form-group">
              <div className="input-wrapper">
                <span className="input-icon">👤</span>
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
                  placeholder="User ID / Email"
                  className={validationErrors.email ? 'error' : ''}
                  disabled={isLoading}
                  autoComplete="email"
                  required
                />
              </div>
              {validationErrors.email && (
                <div className="validation-error">{validationErrors.email}</div>
              )}
            </div>

            {/* Password Input */}
            <div className="form-group">
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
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
                  placeholder="Password"
                  className={validationErrors.password ? 'error' : ''}
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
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
            </div>

            {/* Login Button */}
            <button 
              type="submit" 
              className={`login-btn ${isLoading ? 'loading' : ''}`} 
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="btn-loading">
                  <div className="btn-spinner"></div>
                  <span>Signing In...</span>
                </div>
              ) : (
                'LOGIN'
              )}
            </button>

            {/* Forgot Password Link */}
            <div className="forgot-password-section">
              <button 
                type="button" 
                className="forgot-link" 
                onClick={() => setShowForgot(true)}
              >
                Forgot Password?
              </button>
            </div>
          </form>

          {/* Role Selection Cards - After Forgot Password */}
          <div className="role-selection-section">
            <div className="role-cards">
              <button 
                type="button"
                className={`role-card hospital-role ${selectedRole === 'hospital' ? 'active' : ''}`}
                onClick={() => setSelectedRole('hospital')}
              >
                <div className="role-icon">🏥</div>
                <div className="role-label">HOSPITAL</div>
              </button>
              <button 
                type="button"
                className={`role-card clinic-role ${selectedRole === 'clinic' ? 'active' : ''}`}
                onClick={() => setSelectedRole('clinic')}
              >
                <div className="role-icon">🩺</div>
                <div className="role-label">CLINIC</div>
              </button>
              <button 
                type="button"
                className={`role-card medical-role ${selectedRole === 'medical' ? 'active' : ''}`}
                onClick={() => setSelectedRole('medical')}
              >
                <div className="role-icon">💊</div>
                <div className="role-label">MEDICAL STORE</div>
              </button>
            </div>
          </div>

          {/* Register Section */}
          <div className="register-section">
            <p className="register-text">Don't have an account? Register as:</p>
            <div className="register-cards">
              <button 
                className="register-card hospital-card"
                onClick={() => navigate('/hospital-register')}
              >
                <div className="register-label">HOSPITAL</div>
              </button>
              <button 
                className="register-card clinic-card"
                onClick={() => navigate('/clinic-register')}
              >
                <div className="register-label">CLINIC</div>
              </button>
              <button 
                className="register-card medical-card"
                onClick={() => navigate('/medical-register')}
              >
                <div className="register-label">MEDICAL STORE</div>
              </button>
            </div>
          </div>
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