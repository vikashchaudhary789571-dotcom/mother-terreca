import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { 
  FiHome, FiUsers, FiCalendar, FiVideo, FiGift, 
  FiDollarSign, FiPackage, FiBell, FiSettings,
  FiLogOut, FiActivity, FiMessageSquare, FiHeart, FiImage, FiFileText, FiUserCheck, FiShare2, FiCreditCard, FiCheckCircle, FiShoppingBag, FiShield
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const location = useLocation();
  const { logout, admin } = useAuth();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const menuItems = [
    { path: '/', icon: FiHome, label: 'Dashboard' },
    { path: '/app-users', icon: FiUsers, label: 'App Users' },
    { path: '/users', icon: FiActivity, label: 'Healthcare Providers' },
    { path: '/doctors', icon: FiUserCheck, label: 'Doctors Management' },
    { path: '/pharmacists', icon: FiShoppingBag, label: 'Pharmacists Management' },
    { path: '/appointments', icon: FiCalendar, label: 'Appointments' },
    { path: '/videos', icon: FiVideo, label: 'Videos' },
    { path: '/referrals', icon: FiGift, label: 'Referrals' },
    { path: '/wallet', icon: FiDollarSign, label: 'Wallet' },
    { path: '/provider-withdrawals', icon: FiDollarSign, label: 'Daily Settlements' },
    { path: '/subscriptions', icon: FiPackage, label: 'Subscriptions' },
    { path: '/specializations', icon: FiActivity, label: 'Specializations' },
    { path: '/diseases', icon: FiFileText, label: 'Diseases' },
    { path: '/free-camps', icon: FiHeart, label: 'Free Health Camps' },
    { path: '/advertisements', icon: FiImage, label: 'Advertisements' },
    { path: '/social-media', icon: FiShare2, label: 'Social Media' },
    { path: '/bank-details', icon: FiCreditCard, label: 'Bank Details' },
    { path: '/payment-proofs', icon: FiCheckCircle, label: 'Payment Proofs' },
    { path: '/agreements', icon: FiFileText, label: 'Provider Agreements' },
    { path: '/payment-cards', icon: FiCreditCard, label: 'Payment Cards' },
    { path: '/withdrawal-requests', icon: FiDollarSign, label: 'Withdrawal Requests' },
    { path: '/terms-and-conditions', icon: FiFileText, label: 'Terms & Conditions' },
    { path: '/privacy-policy', icon: FiShield, label: 'Privacy Policy' },
    { path: '/support', icon: FiMessageSquare, label: 'Provider Support' },
    { path: '/settings', icon: FiSettings, label: 'Settings' },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  return (
    <>
      {/* Overlay - shows on mobile when sidebar is open */}
      {isOpen && isMobile && (
        <div 
          className="position-fixed top-0 start-0 w-100 h-100"
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.5)', 
            zIndex: 1040 
          }}
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`sidebar ${!isOpen ? 'sidebar-collapsed' : ''} d-flex flex-column`}
        style={{ 
          background: 'linear-gradient(180deg, #2196F3 0%, #1976D2 100%)',
        }}
      >
        {/* Admin Info */}
        <div className="p-3 border-bottom" style={{ borderColor: 'rgba(255, 255, 255, 0.2) !important', backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
          <div className="d-flex align-items-center gap-3">
            <div 
              className="d-flex align-items-center justify-content-center rounded-circle text-white fw-semibold shadow flex-shrink-0"
              style={{ 
                width: '44px', 
                height: '44px',
                background: 'rgba(255, 255, 255, 0.25)',
                border: '2px solid rgba(59, 130, 246, 0.3)'
              }}
            >
              {admin?.name?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className={`flex-fill overflow-hidden sidebar-text ${!isOpen ? 'd-none' : ''}`}>
              <p className="text-white small mb-0 fw-medium text-truncate">{admin?.name || 'Admin'}</p>
              <p className="text-muted small mb-0 text-truncate" style={{ fontSize: '0.75rem' }}>{admin?.email || ''}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-fill overflow-auto p-3">
          <div className="d-flex flex-column gap-2">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => isMobile && toggleSidebar()}
                className={`d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-decoration-none transition ${
                  isActive(item.path)
                    ? 'text-white shadow'
                    : 'text-light'
                }`}
                style={{
                  background: isActive(item.path) 
                    ? 'rgba(255, 255, 255, 0.25)' 
                    : 'transparent',
                  transition: 'all 0.2s ease',
                  transform: isActive(item.path) ? 'scale(1.02)' : 'scale(1)',
                  justifyContent: !isOpen ? 'center' : 'flex-start'
                }}
                title={!isOpen ? item.label : ''}
                onMouseEnter={(e) => {
                  if (!isActive(item.path)) {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                    e.currentTarget.style.transform = isOpen ? 'translateX(5px)' : 'scale(1.05)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive(item.path)) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.transform = isOpen ? 'translateX(0)' : 'scale(1)';
                  }
                }}
              >
                <item.icon style={{ width: '20px', height: '20px', flexShrink: 0 }} />
                <span className={`fw-medium sidebar-text ${!isOpen ? 'd-none' : ''}`}>{item.label}</span>
              </Link>
            ))}
          </div>
        </nav>

        {/* Logout Button */}
        <div className="p-3 border-top" style={{ borderColor: 'rgba(255, 255, 255, 0.2) !important', backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
          <button
            onClick={handleLogout}
            className="w-100 d-flex align-items-center gap-3 px-3 py-3 rounded-3 border text-decoration-none btn"
            style={{
              color: '#ffffff',
              borderColor: 'rgba(255, 255, 255, 0.3)',
              backgroundColor: 'rgba(239, 68, 68, 0.2)',
              transition: 'all 0.2s ease',
              justifyContent: !isOpen ? 'center' : 'flex-start'
            }}
            title={!isOpen ? 'Logout' : ''}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.4)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
            }}
          >
            <FiLogOut style={{ width: '20px', height: '20px', flexShrink: 0 }} />
            <span className={`fw-medium sidebar-text ${!isOpen ? 'd-none' : ''}`}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
