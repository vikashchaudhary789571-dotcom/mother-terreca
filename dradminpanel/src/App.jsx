import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import MainLayout from './components/Layout/MainLayout';

// Pages
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import Dashboard from './pages/Dashboard/Dashboard';
import AppUsers from './pages/AppUsers/AppUsers';
import Users from './pages/Users/Users';
import Appointments from './pages/Appointments/Appointments';
import Videos from './pages/Videos/Videos';
import Referrals from './pages/Referrals/Referrals';
import WalletNew from './pages/Wallet/WalletNew';
import Subscriptions from './pages/Subscriptions/Subscriptions';
import Notifications from './pages/Notifications/Notifications';
import Settings from './pages/Settings/Settings';
import Support from './pages/Support/Support';
import AppUserSupport from './pages/Support/AppUserSupport';
import FreeCamps from './pages/FreeCamps/FreeCamps';
import Advertisements from './pages/Advertisements/Advertisements';
import Specializations from './pages/Specializations/Specializations';
import Diseases from './pages/Diseases/Diseases';
import ProviderWithdrawals from './pages/Wallet/ProviderWithdrawals';
import DoctorsManagement from './pages/DoctorsManagement';
import PharmacistsManagement from './pages/PharmacistsManagement';
import SocialMedia from './pages/SocialMedia/SocialMedia';
import BankDetails from './pages/BankDetails/BankDetails';
import PaymentProofs from './pages/PaymentProofs/PaymentProofs';
import TermsAndConditions from './pages/TermsAndConditions/TermsAndConditions';
import PrivacyPolicy from './pages/PrivacyPolicy/PrivacyPolicy';
import WithdrawalRequests from './pages/WithdrawalRequests/WithdrawalRequests';
import Agreements from './pages/Agreements/Agreements';
import PaymentCards from './pages/PaymentCards/PaymentCards';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#fff',
              color: '#111827',
              border: '1px solid #E5E7EB',
            },
            success: {
              iconTheme: {
                primary: '#10B981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#EF4444',
                secondary: '#fff',
              },
            },
          }}
        />
        
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <MainLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="app-users" element={<AppUsers />} />
            <Route path="users" element={<Users />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="videos" element={<Videos />} />
            <Route path="referrals" element={<Referrals />} />
            <Route path="wallet" element={<WalletNew />} />
            <Route path="provider-withdrawals" element={<ProviderWithdrawals />} />
            <Route path="subscriptions" element={<Subscriptions />} />
            <Route path="free-camps" element={<FreeCamps />} />
            <Route path="doctors" element={<DoctorsManagement />} />
            <Route path="pharmacists" element={<PharmacistsManagement />} />
            <Route path="advertisements" element={<Advertisements />} />
            <Route path="social-media" element={<SocialMedia />} />
            <Route path="bank-details" element={<BankDetails />} />
            <Route path="payment-proofs" element={<PaymentProofs />} />
            <Route path="withdrawal-requests" element={<WithdrawalRequests />} />
            <Route path="terms-and-conditions" element={<TermsAndConditions />} />
            <Route path="privacy-policy" element={<PrivacyPolicy />} />
            <Route path="specializations" element={<Specializations />} />
            <Route path="diseases" element={<Diseases />} />
            <Route path="agreements" element={<Agreements />} />
            <Route path="payment-cards" element={<PaymentCards />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="support" element={<Support />} />
            <Route path="app-user-support" element={<AppUserSupport />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;

