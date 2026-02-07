import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate('/');
    }
    
    setLoading(false);
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center py-5 px-3" style={{ background: 'linear-gradient(135deg, #e0e7ff 0%, #f3e8ff 50%, #fce7f3 100%)' }}>
      <div className="w-100 animate-fadeIn" style={{ maxWidth: '450px' }}>
        {/* Header */}
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center justify-content-center p-3 rounded-4 shadow-lg mb-3" 
               style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)' }}>
            <div className="bg-white rounded-3 d-flex align-items-center justify-content-center" 
                 style={{ width: '48px', height: '48px' }}>
              <span className="fs-3 fw-bold gradient-text">M</span>
            </div>
          </div>
          <h2 className="fw-bold mb-2" style={{ fontSize: '2rem' }}>
            Login
          </h2>
          <p className="text-muted">
            Mother Teresa Healthcare Management System
          </p>
        </div>

        {/* Login Form */}
        <div className="card shadow-lg border-0" style={{ backdropFilter: 'blur(10px)', backgroundColor: 'rgba(255, 255, 255, 0.95)' }}>
          <div className="card-body p-4">
            <h3 className="fw-bold mb-4 gradient-text">Sign In</h3>
            
            <form onSubmit={handleSubmit}>
              {/* Email */}
              <div className="mb-3">
                <label className="form-label fw-semibold small">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <FiMail size={18} className="text-muted" />
                  </span>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="form-control border-start-0 bg-light"
                    placeholder="admin@example.com"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-3">
                <label className="form-label fw-semibold small">Password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <FiLock size={18} className="text-muted" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="form-control border-start-0 border-end-0 bg-light"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="btn btn-light border border-start-0"
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-100 py-3 fw-semibold shadow"
                style={{ 
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  border: 'none'
                }}
              >
                {loading ? (
                  <span className="d-flex align-items-center justify-content-center gap-2">
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    Signing in...
                  </span>
                ) : 'Sign In'}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-4 text-center">
              <p className="small text-muted mb-0">
                Don't have an account?{' '}
                <Link to="/signup" className="text-primary fw-semibold text-decoration-none">
                  Sign Up
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <p className="text-center small text-muted mt-4">
          © 2025 Mother Teresa Healthcare. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default Login;
