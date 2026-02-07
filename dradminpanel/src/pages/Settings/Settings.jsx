import { useState } from 'react';
import { FiSettings, FiUser, FiLock, FiBell, FiSave, FiEye, FiEyeOff } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../config/api';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');
  
  // Password change state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleSave = () => {
    toast.success('Settings saved successfully!');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error('Please fill all password fields');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New password and confirm password do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }

    try {
      setIsChangingPassword(true);
      const response = await api.put('/admin/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      if (response.data.success) {
        toast.success(response.data.message || 'Password changed successfully!');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
      }
    } catch (error) {
      console.error('Error changing password:', error);
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="container-fluid p-4 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)' }}>
        <div className="card-body p-4">
          <h1 className="h2 fw-bold mb-2 d-flex align-items-center gap-2">
            <FiSettings size={32} />
            Settings
          </h1>
          <p className="mb-0 opacity-75">Manage your application settings</p>
        </div>
      </div>

      <div className="row g-4">
        {/* Sidebar */}
        <div className="col-12 col-lg-3">
          <div className="card border-0 shadow-lg rounded-4 hover-lift">
            <div className="list-group list-group-flush">
              <button
                className={`list-group-item list-group-item-action border-0 d-flex align-items-center gap-2 ${
                  activeTab === 'profile' ? 'active' : ''
                }`}
                onClick={() => setActiveTab('profile')}
              >
                <FiUser size={18} />
                Profile
              </button>
              <button
                className={`list-group-item list-group-item-action border-0 d-flex align-items-center gap-2 ${
                  activeTab === 'security' ? 'active' : ''
                }`}
                onClick={() => setActiveTab('security')}
              >
                <FiLock size={18} />
                Security
              </button>
              <button
                className={`list-group-item list-group-item-action border-0 d-flex align-items-center gap-2 ${
                  activeTab === 'notifications' ? 'active' : ''
                }`}
                onClick={() => setActiveTab('notifications')}
              >
                <FiBell size={18} />
                Notifications
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="col-12 col-lg-9">
          <div className="card border-0 shadow-lg rounded-4 hover-lift">
            <div className="card-body p-4">
              {activeTab === 'profile' && (
                <div>
                  <h5 className="fw-bold mb-4">Profile Settings</h5>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Full Name</label>
                      <input type="text" className="form-control form-control-lg rounded-3" placeholder="Enter your name" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Email Address</label>
                      <input type="email" className="form-control form-control-lg rounded-3" placeholder="Enter your email" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Phone Number</label>
                      <input type="tel" className="form-control form-control-lg rounded-3" placeholder="Enter your phone" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Role</label>
                      <select className="form-select form-select-lg rounded-3">
                        <option>Admin</option>
                        <option>Super Admin</option>
                        <option>Manager</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold">Bio</label>
                      <textarea className="form-control rounded-3" rows="4" placeholder="Tell us about yourself"></textarea>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'security' && (
                <div>
                  <h5 className="fw-bold mb-4">Change Password</h5>
                  <form onSubmit={handlePasswordChange}>
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label fw-semibold">Current Password</label>
                        <div className="input-group">
                          <input 
                            type={showCurrentPassword ? "text" : "password"}
                            className="form-control form-control-lg rounded-start-3" 
                            placeholder="Enter current password"
                            value={passwordData.currentPassword}
                            onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                            required
                          />
                          <button
                            className="btn btn-outline-secondary rounded-end-3"
                            type="button"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          >
                            {showCurrentPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                          </button>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">New Password</label>
                        <div className="input-group">
                          <input 
                            type={showNewPassword ? "text" : "password"}
                            className="form-control form-control-lg rounded-start-3" 
                            placeholder="Enter new password"
                            value={passwordData.newPassword}
                            onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                            required
                            minLength={6}
                          />
                          <button
                            className="btn btn-outline-secondary rounded-end-3"
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                          >
                            {showNewPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                          </button>
                        </div>
                        <small className="text-muted">Minimum 6 characters</small>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">Confirm New Password</label>
                        <div className="input-group">
                          <input 
                            type={showConfirmPassword ? "text" : "password"}
                            className="form-control form-control-lg rounded-start-3" 
                            placeholder="Confirm new password"
                            value={passwordData.confirmPassword}
                            onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                            required
                          />
                          <button
                            className="btn btn-outline-secondary rounded-end-3"
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          >
                            {showConfirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                          </button>
                        </div>
                      </div>
                      <div className="col-12">
                        <button 
                          type="submit" 
                          className="btn btn-primary btn-lg rounded-pill px-4"
                          disabled={isChangingPassword}
                        >
                          {isChangingPassword ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                              Changing Password...
                            </>
                          ) : (
                            <>
                              <FiLock className="me-2" />
                              Change Password
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'notifications' && (
                <div>
                  <h5 className="fw-bold mb-4">Notification Preferences</h5>
                  <div className="d-flex flex-column gap-3">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="emailNotif" defaultChecked />
                      <label className="form-check-label" htmlFor="emailNotif">
                        Email Notifications
                      </label>
                    </div>
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="pushNotif" defaultChecked />
                      <label className="form-check-label" htmlFor="pushNotif">
                        Push Notifications
                      </label>
                    </div>
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="smsNotif" />
                      <label className="form-check-label" htmlFor="smsNotif">
                        SMS Notifications
                      </label>
                    </div>
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="marketingNotif" />
                      <label className="form-check-label" htmlFor="marketingNotif">
                        Marketing Emails
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'general' && (
                <div>
                  <h5 className="fw-bold mb-4">General Settings</h5>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Language</label>
                      <select className="form-select form-select-lg rounded-3">
                        <option>English</option>
                        <option>Hindi</option>
                        <option>Spanish</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Timezone</label>
                      <select className="form-select form-select-lg rounded-3">
                        <option>Asia/Kolkata</option>
                        <option>America/New_York</option>
                        <option>Europe/London</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Date Format</label>
                      <select className="form-select form-select-lg rounded-3">
                        <option>DD/MM/YYYY</option>
                        <option>MM/DD/YYYY</option>
                        <option>YYYY-MM-DD</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Currency</label>
                      <select className="form-select form-select-lg rounded-3">
                        <option>INR (₹)</option>
                        <option>USD ($)</option>
                        <option>EUR (€)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Save Button */}
              <div className="d-flex justify-content-end gap-3 mt-4 pt-4 border-top">
                <button className="btn btn-outline-secondary px-4 rounded-3">
                  Cancel
                </button>
                <button onClick={handleSave} className="btn btn-primary px-4 rounded-3 d-flex align-items-center gap-2">
                  <FiSave size={18} />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
