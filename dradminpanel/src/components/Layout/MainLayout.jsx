import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const MainLayout = () => {
  // Initialize sidebar state based on screen size (open on desktop, closed on mobile)
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    return typeof window !== 'undefined' && window.innerWidth > 768;
  });

  const [isDesktop, setIsDesktop] = useState(() => {
    return typeof window !== 'undefined' && window.innerWidth > 768;
  });

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Handle window resize for sidebar responsiveness
  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth > 768;
      setIsDesktop(desktop);
      
      if (desktop && !sidebarOpen) {
        setSidebarOpen(true);
      } else if (!desktop && sidebarOpen) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [sidebarOpen]);

  return (
    <div className="d-flex" style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)' }}>
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      
      <div 
        className="main-content-wrapper flex-fill d-flex flex-column"
        style={{
          marginLeft: isDesktop ? (sidebarOpen ? '260px' : '70px') : '0',
          transition: 'margin-left 0.3s ease'
        }}
      >
        <Header toggleSidebar={toggleSidebar} isOpen={sidebarOpen} isDesktop={isDesktop} />
        
        <main className="flex-fill overflow-auto" style={{ marginTop: '70px', padding: '0' }}>
          <div className="animate-fadeIn" style={{ padding: '0' }}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
