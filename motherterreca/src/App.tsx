import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactElement } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { RealTimeProvider } from './contexts/RealTimeContext';
import Login from './components/Login';
import HospitalRegistration from './components/hospital/HospitalRegistration';
import CompleteClinicRegistration from './components/clinic-registration/CompleteClinicRegistration';
import MedicalStoreRegistration from './pages/MedicalStoreRegistration';
import HospitalDashboard from './components/hospital/HospitalDashboard';
import ClinicDashboard from './components/clinic/ClinicDashboard';
import MedicalDashboard from './components/medical/MedicalDashboard';
import './App.css';

const ProtectedRoute = ({ children }: { children: ReactElement }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-container">
          <div className="logo-container">
            <div className="logo-icon">⚕️</div>
            <h1 className="logo-text">Mother Terecca</h1>
            <p className="logo-subtitle">Healthcare Management System</p>
          </div>
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
          <p className="loading-text">Initializing your healthcare dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const DashboardRouter = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case 'hospital':
      return <HospitalDashboard />;
    case 'clinic':
      return <ClinicDashboard />;
    case 'medical':
      return <MedicalDashboard />;
    default:
      return <Navigate to="/login" replace />;
  }
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <RealTimeProvider>
            <div className="app">
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/hospital-register" element={<HospitalRegistration />} />
                <Route path="/clinic-register" element={<CompleteClinicRegistration />} />
                <Route path="/medical-register" element={<MedicalStoreRegistration />} />
                <Route 
                  path="/" 
                  element={
                    <ProtectedRoute>
                      <DashboardRouter />
                    </ProtectedRoute>
                  } 
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </RealTimeProvider>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
