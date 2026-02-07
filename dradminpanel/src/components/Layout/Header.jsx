import { FiMenu, FiBell, FiSearch } from 'react-icons/fi';
import { useState } from 'react';

const Header = ({ toggleSidebar }) => {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="main-header bg-white border-bottom shadow-sm position-fixed top-0" style={{ height: '70px', zIndex: 1020, backdropFilter: 'blur(10px)', backgroundColor: 'rgba(255, 255, 255, 0.95)' }}>
      <div className="container-fluid h-100 px-3 px-lg-4">
        <div className="row h-100 align-items-center">
          {/* Left side */}
          <div className="col d-flex align-items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="btn btn-light d-lg-none rounded-3"
              style={{ padding: '0.5rem' }}
            >
              <FiMenu size={24} />
            </button>

            {/* Search Bar */}
            <div className="d-none d-md-flex flex-fill" style={{ maxWidth: '400px' }}>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 rounded-start-3">
                  <FiSearch size={18} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 bg-light"
                  placeholder="Search..."
                  style={{ borderRadius: '0 0.75rem 0.75rem 0' }}
                />
              </div>
            </div>
          </div>

          {/* Right side */}
          <div className="col-auto">
            <div className="d-flex align-items-center gap-3">
              {/* Notifications */}
              <div className="position-relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="btn btn-light rounded-3 position-relative"
                  style={{ padding: '0.5rem' }}
                >
                  <FiBell size={22} />
                  <span 
                    className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle"
                    style={{ width: '12px', height: '12px' }}
                  >
                    <span className="visually-hidden">New alerts</span>
                  </span>
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div 
                    className="position-absolute end-0 mt-2 bg-white rounded-3 shadow-lg border animate-fadeIn"
                    style={{ width: '320px', zIndex: 1050 }}
                  >
                    <div className="p-3 border-bottom">
                      <h6 className="mb-0 fw-bold">Notifications</h6>
                    </div>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                      <div className="p-3 border-start border-4 border-primary border-start-0 hover-bg-light" style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                           onMouseEnter={(e) => e.currentTarget.style.borderLeftColor = '#3b82f6'}
                           onMouseLeave={(e) => e.currentTarget.style.borderLeftColor = 'transparent'}>
                        <p className="mb-1 fw-medium small">New user registered</p>
                        <p className="mb-0 text-muted" style={{ fontSize: '0.75rem' }}>2 minutes ago</p>
                      </div>
                      <div className="p-3 border-start border-4 border-primary border-start-0 hover-bg-light" style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                           onMouseEnter={(e) => e.currentTarget.style.borderLeftColor = '#3b82f6'}
                           onMouseLeave={(e) => e.currentTarget.style.borderLeftColor = 'transparent'}>
                        <p className="mb-1 fw-medium small">Appointment scheduled</p>
                        <p className="mb-0 text-muted" style={{ fontSize: '0.75rem' }}>1 hour ago</p>
                      </div>
                    </div>
                    <div className="p-3 border-top">
                      <button className="btn btn-link btn-sm text-primary text-decoration-none fw-medium p-0">
                        View all notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
