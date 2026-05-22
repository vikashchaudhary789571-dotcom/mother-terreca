import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI, /* appointmentAPI, */ videoAPI, walletAPI, subscriptionAPI, referralAPI, freeCampAPI, appUserAPI, userAPI } from '../../config/api';
import { FiUsers, FiCalendar, FiVideo, FiDollarSign, FiTrendingUp, FiRefreshCw, FiAlertCircle, FiMapPin, FiClock, FiCheckCircle, FiXCircle, FiInfo, FiActivity } from 'react-icons/fi';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import React from 'react';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  // const [appointmentStats, setAppointmentStats] = useState(null);
  const [videoStats, setVideoStats] = useState(null);
  const [walletStats, setWalletStats] = useState(null);
  const [referralStats, setReferralStats] = useState(null);
  const [subscriptionStats, setSubscriptionStats] = useState(null);
  const [subscriptionWalletStats, setSubscriptionWalletStats] = useState(null);
  const [referralWalletStats, setReferralWalletStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [recentCamps, setRecentCamps] = useState([]);
  const [recentAppUsers, setRecentAppUsers] = useState([]);
  const [recentBusinessUsers, setRecentBusinessUsers] = useState([]);
  const [revenueChartData, setRevenueChartData] = useState([]);

  useEffect(() => {
    fetchAllDashboardData();
  }, []);

  const fetchAllDashboardData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      // Fetch all stats in parallel for optimal performance
      const [
        dashboardRes,
        // appointmentRes,
        videoRes,
        walletRes,
        referralRes,
        subscriptionRes,
        campsRes,
        appUsersRes,
        hospitalsRes,
        clinicsRes,
        medicalsRes,
        subscriptionWalletRes,
        referralWalletRes
      ] = await Promise.allSettled([
        dashboardAPI.getStats(),
        // appointmentAPI.getStats(),
        videoAPI.getStats(),
        walletAPI.getStats(),
        referralAPI.getSystemStats(),
        subscriptionAPI.getSubscriptionStats(),
        freeCampAPI.getAll(),
        appUserAPI.getAll({ params: { page: 1, limit: 5 } }),
        userAPI.getAllHospitals(),
        userAPI.getAllClinics(),
        userAPI.getAllMedicals(),
        subscriptionAPI.getWalletStats(),
        referralAPI.getWalletStats()
      ]);

      // Process dashboard stats
      if (dashboardRes.status === 'fulfilled' && dashboardRes.value.data.success) {
        setStats(dashboardRes.value.data.data);
      }

      // Process appointment stats
      // if (appointmentRes.status === 'fulfilled' && appointmentRes.value.data.success) {
      //   console.log('Appointment API Response:', appointmentRes.value.data.data);
      //   setAppointmentStats(appointmentRes.value.data.data);
      // } else if (appointmentRes.status === 'rejected') {
      //   console.error('Appointment API Error:', appointmentRes.reason);
      // }

      // Process video stats
      if (videoRes.status === 'fulfilled' && videoRes.value.data.success) {
        setVideoStats(videoRes.value.data.data);
      }

      // Process wallet stats
      if (walletRes.status === 'fulfilled' && walletRes.value.data.success) {
        setWalletStats(walletRes.value.data.data);
      }

      // Process referral stats
      if (referralRes.status === 'fulfilled' && referralRes.value.data.success) {
        setReferralStats(referralRes.value.data.data);
      }

      // Process subscription wallet stats
      if (subscriptionWalletRes.status === 'fulfilled' && subscriptionWalletRes.value.data.success) {
        setSubscriptionWalletStats(subscriptionWalletRes.value.data.data);
      }

      // Process referral wallet stats
      if (referralWalletRes.status === 'fulfilled' && referralWalletRes.value.data.success) {
        setReferralWalletStats(referralWalletRes.value.data.data);
      }

      // Process subscription stats
      if (subscriptionRes.status === 'fulfilled' && subscriptionRes.value.data.success) {
        const subData = subscriptionRes.value.data.data;
        console.log('📊 Subscription API Response:', subData);
        
        // Fetch all actual user subscriptions to calculate real revenue
        try {
          const allSubsRes = await subscriptionAPI.getAllSubscriptions({});
          
          if (allSubsRes.data.success) {
            const userSubscriptions = allSubsRes.data.data || [];
            
            console.log('📦 Total User Subscriptions:', userSubscriptions.length);
            
            // Calculate real total revenue from completed purchases only
            const completedSubscriptions = userSubscriptions.filter(sub => 
              sub.paymentStatus === 'completed'
            );
            
            const totalRevenue = completedSubscriptions.reduce((sum, sub) => {
              const price = sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0;
              return sum + price;
            }, 0);

            // Generate Chart Data (Last 7 Months)
            const months = [];
            for (let i = 6; i >= 0; i--) {
              const d = new Date();
              d.setMonth(d.getMonth() - i);
              months.push({
                name: format(d, 'MMM'),
                month: d.getMonth(),
                year: d.getFullYear(),
                revenue: 0
              });
            }

            completedSubscriptions.forEach(sub => {
              const date = new Date(sub.purchaseDate);
              const subMonth = date.getMonth();
              const subYear = date.getFullYear();
              const price = sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0;

              const monthData = months.find(m => m.month === subMonth && m.year === subYear);
              if (monthData) {
                monthData.revenue += price;
              }
            });

            console.log('📈 Revenue Chart Data:', months);
            setRevenueChartData(months);
            
            // Calculate Today and Monthly Revenue
            const now = new Date();
            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfLast30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

            const revenueToday = completedSubscriptions
              .filter(sub => new Date(sub.purchaseDate) >= startOfToday)
              .reduce((sum, sub) => sum + (sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0), 0);

            const revenueMonthly = completedSubscriptions
              .filter(sub => new Date(sub.purchaseDate) >= startOfLast30Days)
              .reduce((sum, sub) => sum + (sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0), 0);

            console.log('✅ Completed Subscriptions:', completedSubscriptions.length);
            console.log('💵 Dashboard Total Revenue:', totalRevenue);
            
            // Set stats with real revenue
            setSubscriptionStats({
              ...subData,
              pendingPayments: totalRevenue,
              totalRevenue: totalRevenue,
              revenueToday,
              revenueMonthly,
              totalPurchases: userSubscriptions.length,
              completedPurchases: completedSubscriptions.length
            });
          } else {
            // Fallback to original stats if fetch fails
            setSubscriptionStats(subData);
          }
        } catch (err) {
          console.error('❌ Error fetching user subscriptions for revenue:', err);
          // Fallback to original stats
          setSubscriptionStats(subData);
        }
      } else if (subscriptionRes.status === 'rejected') {
        console.error('Subscription API Error:', subscriptionRes.reason);
      }

      // Process recent camps
      if (campsRes.status === 'fulfilled' && campsRes.value?.data?.success) {
        const campsData = campsRes.value.data?.data || [];
        // If campsData is an object with pagination info, extract the actual array
        setRecentCamps(Array.isArray(campsData) ? campsData.slice(0, 5) : (campsData.docs || []).slice(0, 5));
      } else {
        console.error('Free Camp API Error:', campsRes.reason || 'Unknown error');
        setRecentCamps([]);
      }

      // Process recent app users
      if (appUsersRes.status === 'fulfilled' && appUsersRes.value?.data?.success) {
        const appUsersData = appUsersRes.value.data?.data || [];
        setRecentAppUsers(Array.isArray(appUsersData) ? appUsersData.slice(0, 5) : (appUsersData.docs || []).slice(0, 5));
      } else {
        console.error('App User API Error:', appUsersRes.reason || 'Unknown error');
        setRecentAppUsers([]);
      }

      // Process recent business users (combining hospitals, clinics, and medicals)
      const allBusinessUsers = [];
      
      if (hospitalsRes.status === 'fulfilled' && hospitalsRes.value?.data?.success) {
        const hospitals = hospitalsRes.value.data?.data || [];
        const hospitalsArray = Array.isArray(hospitals) ? hospitals : (hospitals.docs || []);
        hospitalsArray.forEach(user => {
          allBusinessUsers.push({ ...user, userType: 'Hospital' });
        });
      }
      
      if (clinicsRes.status === 'fulfilled' && clinicsRes.value?.data?.success) {
        const clinics = clinicsRes.value.data?.data || [];
        const clinicsArray = Array.isArray(clinics) ? clinics : (clinics.docs || []);
        clinicsArray.forEach(user => {
          allBusinessUsers.push({ ...user, userType: 'Clinic' });
        });
      }
      
      if (medicalsRes.status === 'fulfilled' && medicalsRes.value?.data?.success) {
        const medicals = medicalsRes.value.data?.data || [];
        const medicalsArray = Array.isArray(medicals) ? medicals : (medicals.docs || []);
        medicalsArray.forEach(user => {
          allBusinessUsers.push({ ...user, userType: 'Medical' });
        });
      }
      
      // Sort by createdAt (newest first) and take top 5
      allBusinessUsers.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setRecentBusinessUsers(allBusinessUsers.slice(0, 5));

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchAllDashboardData(true);
  };

  const StatCard = ({ title, value, icon, trend, trendValue, color = 'gray' }) => {
    const colorClasses = {
      blue: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)',
      green: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
      purple: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
      yellow: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
    };
    
    return (
      <div className="card h-100 border-0 shadow hover-lift">
        <div className="card-body p-3">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <div 
              className="d-flex align-items-center justify-content-center rounded-3 shadow"
              style={{ 
                width: '40px', 
                height: '40px',
                background: colorClasses[color]
              }}
            >
              {icon ? React.createElement(icon, { className: 'text-white', size: 18 }) : null}
            </div>
            {trend && (
              <span className={`badge ${trend === 'up' ? 'bg-success' : 'bg-danger'} d-flex align-items-center gap-1`} style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>
                {trend === 'up' ? <FiTrendingUp size={11} /> : <FiTrendingDown size={11} />}
                {trendValue}
              </span>
            )}
          </div>
          <h4 className="fw-bold mb-1" style={{ fontSize: '1.5rem' }}>{value || '0'}</h4>
          <p className="text-muted mb-0" style={{ fontSize: '0.8rem' }}>{title}</p>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status" style={{ width: '3rem', height: '3rem' }}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted fw-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid p-4">
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <FiAlertCircle size={24} className="me-2" />
          <div className="flex-grow-1">
            <h5 className="alert-heading mb-1">Error Loading Dashboard</h5>
            <p className="mb-2">{error}</p>
            <button className="btn btn-sm btn-danger" onClick={() => fetchAllDashboardData()}>
              <FiRefreshCw className="me-1" /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Prepare chart data from API responses
  // const appointmentDistributionData = appointmentStats ? [
  //   { name: 'Pending', value: appointmentStats.pending || 0, color: '#FFA500' },
  //   { name: 'Confirmed', value: appointmentStats.confirmed || 0, color: '#3B82F6' },
  //   { name: 'Completed', value: appointmentStats.completed || 0, color: '#10B981' },
  //   { name: 'Cancelled', value: appointmentStats.cancelled || 0, color: '#EF4444' },
  // ] : [];



  const CHART_COLORS = ['#3B82F6', '#10B981', '#FFA500', '#EF4444', '#8B5CF6', '#F59E0B'];

  return (
    <div className="container-fluid p-0" style={{ backgroundColor: '#f8fafc' }}>
      {/* Page Header with Gradient */}
      <div className="card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
        <div className="card-body p-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
            <div>
              <h1 className="fw-bold mb-2" style={{ fontSize: '2rem' }}>📊 Dashboard</h1>
              <p className="mb-0 opacity-90">
                Welcome back! Here's your business overview for {format(new Date(), 'MMMM dd, yyyy')}
              </p>
            </div>
            <button 
              className={`btn btn-light btn-sm d-flex align-items-center gap-2 px-3 py-2 ${refreshing ? 'disabled' : ''}`}
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <FiRefreshCw className={refreshing ? 'spinner-border spinner-border-sm' : ''} size={18} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Data'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Stats Row */}
      <div className="row g-0 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm hover-lift" style={{ borderLeft: '4px solid #3b82f6', transition: 'all 0.3s' }}>
            <div className="card-body p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px', background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' }}>
                  <FiUsers size={24} color="#1e40af" />
                </div>
              </div>
              <h3 className="fw-bold mb-1">{stats?.appUsers?.total || 0}</h3>
              <p className="text-muted small mb-2">Total App Users</p>
              <div className="d-flex align-items-center gap-2 small">
                <span className="badge bg-success">Active: {stats?.appUsers?.active || 0}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm hover-lift" style={{ borderLeft: '4px solid #8b5cf6', transition: 'all 0.3s' }}>
            <div className="card-body p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px', background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)' }}>
                  <FiVideo size={24} color="#5b21b6" />
                </div>
              </div>
              <h3 className="fw-bold mb-1">{videoStats?.totalVideos || 0}</h3>
              <p className="text-muted small mb-2">Total Videos</p>
              <div className="d-flex align-items-center gap-2 small">
                <span className="badge bg-info">Published: {videoStats?.publishedVideos || 0}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm hover-lift" style={{ borderLeft: '4px solid #10b981', transition: 'all 0.3s' }}>
            <div className="card-body p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px', background: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)' }}>
                  <FiDollarSign size={24} color="#047857" />
                </div>
              </div>
              <h3 className="fw-bold mb-1">₹{subscriptionStats?.pendingPayments?.toLocaleString('en-IN') || 0}</h3>
              <p className="text-muted small mb-2">Total Revenue</p>
              <div className="d-flex align-items-center gap-2 small">
                <span className="badge bg-success">Total Subs: {subscriptionStats?.totalSubscriptions || 0}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm hover-lift" style={{ borderLeft: '4px solid #f59e0b', transition: 'all 0.3s' }}>
            <div className="card-body p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px', background: 'linear-gradient(135deg, #fed7aa 0%, #fdba74 100%)' }}>
                  <FiCheckCircle size={24} color="#92400e" />
                </div>
              </div>
              <h3 className="fw-bold mb-1">{subscriptionStats?.activeSubscriptions || 0}</h3>
              <p className="text-muted small mb-2">Active Subscriptions</p>
              <div className="d-flex align-items-center gap-2 small">
                <span className="badge bg-danger">Expired: {subscriptionStats?.expiredSubscriptions || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Stats Row */}
      <div className="row g-0 mb-4">
        <div className="col-12 col-md-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm" style={{ background: 'linear-gradient(135deg, #f3e8ff 0%, #fce7f3 100%)' }}>
            <div className="card-body p-3">
              <h6 className="text-muted fw-semibold small mb-3">🏥 Business Users</h6>
              <div className="mb-3">
                <h4 className="fw-bold mb-2">{stats?.businessUsers?.total || 0}</h4>
                <div className="progress rounded-3" style={{ height: '4px' }}>
                  <div className="progress-bar bg-primary" style={{ width: '100%' }}></div>
                </div>
              </div>
              <div className="d-flex flex-column gap-2 small">
                <span className="d-flex justify-content-between"><strong>Hospitals:</strong> <span className="badge bg-primary">{stats?.businessUsers?.hospitals || 0}</span></span>
                <span className="d-flex justify-content-between"><strong>Clinics:</strong> <span className="badge bg-success">{stats?.businessUsers?.clinics || 0}</span></span>
                <span className="d-flex justify-content-between"><strong>Medicals:</strong> <span className="badge bg-warning">{stats?.businessUsers?.medicals || 0}</span></span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #e0f2fe 100%)' }}>
            <div className="card-body p-3">
              <h6 className="text-muted fw-semibold small mb-3">💰 Wallet System</h6>
              <div className="mb-2">
                <h4 className="fw-bold mb-1">{walletStats?.totalCoinsInSystem?.toLocaleString() || 0}</h4>
                <small className="text-muted">Total App User Coins</small>
              </div>
              <div className="d-flex flex-column gap-1 small">
                <span className="d-flex justify-content-between align-items-center">

                  <strong>� Subscription Wallets:</strong> 
                  <span className="badge bg-success">{subscriptionWalletStats?.totalWallets || 0}</span>
                </span>
                <span className="d-flex justify-content-between align-items-center">
                  <strong>🎁 Referral Wallets:</strong> 
                  <span className="badge bg-primary">{referralWalletStats?.totalWallets || 0}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm" style={{ background: 'linear-gradient(135deg, #fecaca 0%, #fca5a5 100%)' }}>
            <div className="card-body p-3">
              <h6 className="text-muted fw-semibold small mb-3">🔗 Referral System</h6>
              <div className="mb-3">
                <h4 className="fw-bold mb-2">{referralStats?.totalReferrals || 0}</h4>
                <div className="progress rounded-3" style={{ height: '4px' }}>
                  <div className="progress-bar bg-danger" style={{ width: '100%' }}></div>
                </div>
              </div>
              <div className="d-flex flex-column gap-2 small">
                <span className="d-flex justify-content-between"><strong>Completed:</strong> <span className="badge bg-success">{referralStats?.completedReferrals || 0}</span></span>
                <span className="d-flex justify-content-between"><strong>Commission:</strong> <span className="badge bg-warning">₹{referralStats?.totalCommission || 0}</span></span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <div className="card h-100 border-0 rounded-4 shadow-sm" style={{ background: 'linear-gradient(135deg, #bfdbfe 0%, #93c5fd 100%)' }}>
            <div className="card-body p-3">
              <h6 className="text-muted fw-semibold small mb-3">📋 Plans & Subscriptions</h6>
              <div className="mb-2">
                <h4 className="fw-bold mb-1">{subscriptionStats?.totalSubscriptions || 0}</h4>
                <small className="text-muted">Total Subscriptions</small>
              </div>
              <div className="d-flex flex-column gap-1 small">
                <span className="d-flex justify-content-between"><strong>Total Plans:</strong> <span className="badge bg-primary">{stats?.plans?.total || 0}</span></span>
                <span className="d-flex justify-content-between"><strong>Active Plans:</strong> <span className="badge bg-success">{stats?.plans?.active || 0}</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Revenue Analysis Chart Section */}
      <div className="row g-0 mb-4">
        <div className="col-12">
          <div className="card border-0 rounded-4 shadow-sm">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h5 className="fw-bold mb-1 d-flex align-items-center gap-2">
                    <FiTrendingUp className="text-primary" />
                    Revenue Analysis
                  </h5>
                  <p className="text-muted small mb-0">Monthly revenue trends from subscriptions</p>
                </div>
                <div className="d-flex gap-2">
                  <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2 border border-primary border-opacity-25">
                    Last 7 Months
                  </span>
                </div>
              </div>
              
              <div style={{ width: '100%', height: 350 }}>
                <ResponsiveContainer>
                  <LineChart data={revenueChartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(value) => `₹${value.toLocaleString()}`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        padding: '12px'
                      }}
                      formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#3b82f6" 
                      strokeWidth={4} 
                      dot={{ r: 6, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 8, strokeWidth: 0 }}
                      animationDuration={1500}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Small Revenue Benefit Cards below Chart */}
              <div className="row g-1 mt-4">
                <div className="col-md-6">
                  <div className="p-3 rounded-4 border-0 shadow-sm h-100" style={{ backgroundColor: '#f0f9ff', border: '1px solid #e0f2fe' }}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="rounded-circle bg-white shadow-sm d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                        <FiClock className="text-primary" />
                      </div>
                      <div>
                        <p className="text-muted small mb-0 fw-medium">Today's Revenue</p>
                        <h5 className="fw-bold mb-0 text-primary">₹{subscriptionStats?.revenueToday?.toLocaleString('en-IN') || 0}</h5>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="p-3 rounded-4 border-0 shadow-sm h-100" style={{ backgroundColor: '#ecfdf5', border: '1px solid #d1fae5' }}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="rounded-circle bg-white shadow-sm d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                        <FiTrendingUp className="text-success" />
                      </div>
                      <div>
                        <p className="text-muted small mb-0 fw-medium">Overall Revenue</p>
                        <h5 className="fw-bold mb-0 text-success">₹{subscriptionStats?.totalRevenue?.toLocaleString('en-IN') || 0}</h5>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="row g-0 mb-4">
        {/* <div className="col-12 col-md-6">
          <div className="card border-0 shadow hover-lift h-100">
            <div className="card-body p-2">
              <h6 className="card-title fw-bold d-flex align-items-center mb-2" style={{ fontSize: '0.9rem' }}>
                <span className="bg-info rounded-pill me-2" style={{ width: '4px', height: '20px' }}></span>
                Appointment Overview
              </h6>
              <div className="row g-0">
                <div className="col-6">
                  <div className="p-2 rounded-3" style={{ backgroundColor: '#FFF7ED' }}>
                    <p className="mb-1" style={{ fontSize: '0.7rem', color: '#6B7280' }}>Pending</p>
                    <h5 className="fw-bold mb-0 text-warning" style={{ fontSize: '1.1rem' }}>{appointmentStats?.pending || 0}</h5>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-2 rounded-3" style={{ backgroundColor: '#EFF6FF' }}>
                    <p className="mb-1" style={{ fontSize: '0.7rem', color: '#6B7280' }}>Confirmed</p>
                    <h5 className="fw-bold mb-0 text-primary" style={{ fontSize: '1.1rem' }}>{appointmentStats?.confirmed || 0}</h5>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-2 rounded-3" style={{ backgroundColor: '#F0FDF4' }}>
                    <p className="mb-1" style={{ fontSize: '0.7rem', color: '#6B7280' }}>Completed</p>
                    <h5 className="fw-bold mb-0 text-success" style={{ fontSize: '1.1rem' }}>{appointmentStats?.completed || 0}</h5>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-2 rounded-3" style={{ backgroundColor: '#FEF2F2' }}>
                    <p className="mb-1" style={{ fontSize: '0.7rem', color: '#6B7280' }}>Cancelled</p>
                    <h5 className="fw-bold mb-0 text-danger" style={{ fontSize: '1.1rem' }}>{appointmentStats?.cancelled || 0}</h5>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div> */}


      </div>

      {/* Recent Activity Section - Two Tables in First Row */}
      <div className="row g-0 mb-4">
        {/* Recent Free Camps Table */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="card-title fw-bold mb-0 d-flex align-items-center">
                  <span className="rounded-circle me-2 d-flex align-items-center justify-content-center" 
                        style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)' }}>
                    <FiInfo size={16} className="text-white" />
                  </span>
                  Recent Free Camps
                </h6>
                <button 
                  className="btn btn-sm btn-outline-primary rounded-pill px-3"
                  onClick={() => navigate('/free-camps')}
                  style={{ fontSize: '0.75rem' }}
                >
                  View All
                </button>
              </div>
              <div className="table-responsive" style={{ 
                maxHeight: '300px', 
                overflowY: 'auto', 
                overflowX: 'auto',
                borderRadius: '8px',
                scrollbarWidth: 'none', /* Firefox */
                msOverflowStyle: 'none' /* IE and Edge */
              }}>
                <style>
                  {`
                    .table-responsive::-webkit-scrollbar {
                      display: none; /* Chrome, Safari and Opera */
                    }
                  `}
                </style>
                <table className="table table-hover align-middle mb-0">
                  <thead style={{ background: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)', position: 'sticky', top: 0, zIndex: 1 }}>
                    <tr>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '50px', borderBottom: '1px solid #dee2e6' }}>S.No</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '120px', borderBottom: '1px solid #dee2e6' }}>Camp Name</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '100px', borderBottom: '1px solid #dee2e6' }}>Hospital/Clinic</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '100px', borderBottom: '1px solid #dee2e6' }}>Specializations</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '80px', borderBottom: '1px solid #dee2e6' }}>Date</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '120px', borderBottom: '1px solid #dee2e6' }}>Location</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '80px', borderBottom: '1px solid #dee2e6' }}>Registrations</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '80px', borderBottom: '1px solid #dee2e6' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentCamps.length > 0 ? (
                      recentCamps.map((camp, index) => (
                        <tr key={camp._id}>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>
                            <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem', borderBottom: '1px solid #dee2e6' }}>
                            <div>
                              <div className="fw-semibold">{camp.name}</div>
                              <small className="text-muted">
                                {camp.description?.substring(0, 30)}...
                              </small>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                            <div className="fw-semibold">{camp.hospitalId?.name || 'N/A'}</div>
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                            {camp.specializations && camp.specializations.length > 0 ? (
                              <div className="d-flex flex-wrap gap-1">
                                {camp.specializations.slice(0, 2).map((spec, idx) => (
                                  <span key={idx} className="badge bg-purple bg-opacity-10 text-dark" style={{ fontSize: '0.65rem' }}>
                                    {spec.name || spec.title || spec.label || 'Specialization'}
                                  </span>
                                ))}
                                {camp.specializations.length > 2 && (
                                  <span className="badge bg-secondary" style={{ fontSize: '0.65rem' }}>
                                    +{camp.specializations.length - 2}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted">None</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                            <div className="d-flex align-items-center gap-2">
                              <FiCalendar className="text-muted" size={12} />
                              <span>{format(new Date(camp.date), 'MMM dd, yyyy')}</span>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                            <div className="d-flex align-items-center gap-2">
                              <FiMapPin className="text-muted" size={12} />
                              {camp.location ? (
                                <span>
                                  {[camp.location.address, camp.location.district, camp.location.state]
                                    .filter(Boolean)
                                    .join(', ') || 'N/A'}
                                </span>
                              ) : (
                                <span>N/A</span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                            <span className="badge bg-info" style={{ fontSize: '0.65rem' }}>
                              {camp.registrations?.length || 0} registered
                            </span>
                          </td>
                          <td style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                            {new Date(camp.date) > new Date() && camp.isActive ? (
                              <span className="badge bg-info" style={{ fontSize: '0.65rem' }}>
                                <FiClock size={10} className="me-1" />
                                Upcoming
                              </span>
                            ) : new Date(camp.date).toDateString() === new Date().toDateString() && camp.isActive ? (
                              <span className="badge bg-success" style={{ fontSize: '0.65rem' }}>
                                <FiCheckCircle size={10} className="me-1" />
                                Active Today
                              </span>
                            ) : new Date(camp.date) < new Date() && camp.isActive ? (
                              <span className="badge bg-warning" style={{ fontSize: '0.65rem' }}>
                                <FiClock size={10} className="me-1" />
                                Completed
                              </span>
                            ) : camp.isActive ? (
                              <span className="badge bg-success" style={{ fontSize: '0.65rem' }}>
                                <FiCheckCircle size={10} className="me-1" />
                                Active
                              </span>
                            ) : (
                              <span className="badge bg-secondary" style={{ fontSize: '0.65rem' }}>
                                <FiXCircle size={10} className="me-1" />
                                Inactive
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="text-center" style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                          No recent camps
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Recent App Users Table */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="card-title fw-bold mb-0 d-flex align-items-center">
                  <span className="rounded-circle me-2 d-flex align-items-center justify-content-center" 
                        style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                    <FiUsers size={16} className="text-white" />
                  </span>
                  Recent App Users
                </h6>
                <button 
                  className="btn btn-sm btn-outline-primary rounded-pill px-3"
                  onClick={() => navigate('/app-users')}
                  style={{ fontSize: '0.75rem' }}
                >
                  View All
                </button>
              </div>
              <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto', borderRadius: '8px' }}>
                <table className="table table-hover align-middle mb-0">
                  <thead style={{ background: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)', position: 'sticky', top: 0, zIndex: 1 }}>
                    <tr>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '50px', borderBottom: '1px solid #dee2e6' }}>S.No</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '100px', borderBottom: '1px solid #dee2e6' }}>Name</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '120px', borderBottom: '1px solid #dee2e6' }}>Email</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '80px', borderBottom: '1px solid #dee2e6' }}>Phone</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '80px', borderBottom: '1px solid #dee2e6' }}>Created</th>
                      <th style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.75rem', color: '#374151', minWidth: '60px', borderBottom: '1px solid #dee2e6' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppUsers.length > 0 ? (
                      recentAppUsers.map((user, index) => (
                        <tr key={user._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ fontSize: '0.8rem', padding: '0.75rem', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>
                            <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                          </td>
                          <td style={{ fontSize: '0.8rem', padding: '0.75rem', fontWeight: '500', color: '#111827', borderBottom: '1px solid #dee2e6' }}>
                            <div className="d-flex align-items-center">
                              <div className="rounded-circle me-2" style={{ width: '6px', height: '6px', background: '#10b981' }}></div>
                              {user.name}
                            </div>
                          </td>
                          <td style={{ fontSize: '0.8rem', padding: '0.75rem', color: '#6b7280' }}>{user.email}</td>
                          <td style={{ fontSize: '0.8rem', padding: '0.75rem', color: '#6b7280' }}>{user.phone || 'N/A'}</td>
                          <td style={{ fontSize: '0.8rem', padding: '0.75rem', color: '#6b7280' }}>{format(new Date(user.createdAt), 'dd MMM yyyy')}</td>
                          <td style={{ fontSize: '0.8rem', padding: '0.75rem' }}>
                            <span className={`badge`} style={{ background: user.isVerified ? 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)' : 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', color: user.isVerified ? '#065f46' : '#92400e', fontSize: '0.7rem', padding: '0.35rem 0.65rem', fontWeight: '500' }}>
                              {user.isVerified ? 'Verified' : 'Pending'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="text-center py-4">
                          <div className="text-muted">
                            <FiUsers size={40} className="mb-2 opacity-50" />
                            <p className="small mb-0">No recent app users</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Single Table in Second Row */}
      <div className="row g-0 mb-2">
        {/* Recent Business Users (Hospital/Clinic/Medical) Table */}
        <div className="col-12">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="card-title fw-bold mb-0 d-flex align-items-center">
                  <span className="rounded-circle me-3 d-flex align-items-center justify-content-center" 
                        style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                    <FiActivity size={18} className="text-white" />
                  </span>
                  Recent Business Users (Hospital/Clinic/Medical)
                </h5>
                <button 
                  className="btn btn-sm btn-outline-primary rounded-pill px-3"
                  onClick={() => navigate('/users')}
                  style={{ fontSize: '0.8rem' }}
                >
                  View All
                </button>
              </div>
              <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto', borderRadius: '8px' }}>
                <table className="table table-hover align-middle mb-0">
                  <thead style={{ background: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)', position: 'sticky', top: 0, zIndex: 1, borderBottom: '2px solid #e5e7eb' }}>
                    <tr>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '50px', borderBottom: '1px solid #dee2e6' }}>S.No</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '120px', borderBottom: '1px solid #dee2e6' }}>Name</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '100px', borderBottom: '1px solid #dee2e6' }}>Type</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '150px', borderBottom: '1px solid #dee2e6' }}>Email</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '100px', borderBottom: '1px solid #dee2e6' }}>Phone</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '120px', borderBottom: '1px solid #dee2e6' }}>Unique ID</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '100px', borderBottom: '1px solid #dee2e6' }}>Created</th>
                      <th style={{ fontSize: '0.8rem', fontWeight: '600', padding: '1rem', color: '#374151', minWidth: '80px', borderBottom: '1px solid #dee2e6' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBusinessUsers.length > 0 ? (
                      recentBusinessUsers.map((user, index) => (
                        <tr key={user._id} style={{ borderBottom: '1px solid #f3f4f6', transition: 'all 0.2s' }}>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>
                            <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                          </td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', fontWeight: '500', color: '#111827', borderBottom: '1px solid #dee2e6' }}>
                            <div className="d-flex align-items-center">
                              <div className="rounded-circle me-2" style={{ width: '8px', height: '8px', background: '#f59e0b' }}></div>
                              {user.businessName || user.name || 'N/A'}
                            </div>
                          </td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', borderBottom: '1px solid #dee2e6' }}>
                            <span className="badge" style={{ 
                              background: user.userType === 'Hospital' 
                                ? 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' 
                                : user.userType === 'Clinic' 
                                  ? 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)' 
                                  : 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', 
                              color: user.userType === 'Hospital' 
                                ? '#1e40af' 
                                : user.userType === 'Clinic' 
                                  ? '#065f46' 
                                  : '#92400e', 
                              fontSize: '0.7rem', 
                              padding: '0.35rem 0.65rem', 
                              fontWeight: '500' 
                            }}>
                              {user.userType || user.role || 'N/A'}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', color: '#6b7280', borderBottom: '1px solid #dee2e6' }}>{user.email || 'N/A'}</td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', color: '#6b7280', borderBottom: '1px solid #dee2e6' }}>{user.phone || user.contactNumber || 'N/A'}</td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', borderBottom: '1px solid #dee2e6' }}>
                            <code style={{ background: '#f1f5f9', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', color: '#0066cc', fontFamily: 'monospace' }}>
                              {user.uniqueID || user.uniqueId || user.referralCode || 'N/A'}
                            </code>
                          </td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', color: '#6b7280', borderBottom: '1px solid #dee2e6' }}>
                            {user.createdAt ? format(new Date(user.createdAt), 'dd MMM yyyy') : 'N/A'}
                          </td>
                          <td style={{ fontSize: '0.85rem', padding: '1rem', borderBottom: '1px solid #dee2e6' }}>
                            <span className="badge" style={{ 
                              background: user.isActive || user.status === 'active' 
                                ? 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)' 
                                : 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)', 
                              color: user.isActive || user.status === 'active' ? '#065f46' : '#dc2626', 
                              fontSize: '0.75rem', 
                              padding: '0.4rem 0.8rem', 
                              fontWeight: '500' 
                            }}>
                              {user.isActive || user.status === 'active' ? 'Active' : user.status || 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8" className="text-center py-5">
                          <div className="text-muted">
                            <FiActivity size={48} className="mb-3 opacity-50" />
                            <p>No recent business users</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
