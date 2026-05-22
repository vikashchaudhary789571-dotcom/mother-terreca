import { FiMenu, FiSearch, FiX } from 'react-icons/fi';

const Header = ({ toggleSidebar, isOpen = true, isDesktop = true }) => {
  return (
    <header 
      className="main-header bg-white border-bottom shadow-sm position-fixed top-0" 
      style={{ 
        height: '70px', 
        zIndex: 1020, 
        backdropFilter: 'blur(10px)', 
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        left: isDesktop ? (isOpen ? '260px' : '70px') : '0',
        width: isDesktop ? (isOpen ? 'calc(100% - 260px)' : 'calc(100% - 70px)') : '100%',
        transition: 'left 0.3s ease, width 0.3s ease'
      }}
    >
      <div className="container-fluid h-100 px-3 px-lg-4" style={{ maxWidth: '100%' }}>
        <div className="row h-100 align-items-center">
          {/* Left side */}
          <div className="col d-flex align-items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="btn btn-light rounded-3"
              style={{ padding: '0.5rem' }}
              title={isOpen ? "Close Sidebar" : "Open Sidebar"}
            >
              {isOpen ? <FiX size={24} /> : <FiMenu size={24} />}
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
        </div>
      </div>
    </header>
  );
};

export default Header;
