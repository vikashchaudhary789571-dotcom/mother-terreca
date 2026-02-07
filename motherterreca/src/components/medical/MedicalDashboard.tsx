import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useRealTime } from '../../contexts/RealTimeContext';
import { getImageUrl } from '../../utils/mediaUtils';
import { walletAPI, settlementAPI, videoAPI, api } from '../../utils/api';
import ContentCreator from '../shared/ContentCreator';
import PaymentModal from '../shared/PaymentModal';
import { LineChart, BarChart, PieChart, StatCard } from '../shared/Charts';
import VideoUpload from '../shared/VideoUpload';
import VideoList from '../shared/VideoList';
import VideoAnalytics from '../shared/VideoAnalytics';
import MedicalProfileEditModal from './MedicalProfileEditModal';
import QRCodeGenerator from '../shared/QRCodeGenerator';
import SupportQueries from '../shared/SupportQueries';
import CardPaymentModal from '../shared/CardPaymentModal';
import SecuritySettings from '../SecuritySettings';
import TermsAndConditions from './TermsAndConditions';
import PrivacyPolicy from './PrivacyPolicy';
import './MedicalDashboard.css';
import '../shared/PaymentModal.css';

const MedicalDashboard: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();
  const { addNotification } = useNotifications();
  const {
    events,
    isConnected,
    unreadCount,
    showPanel,
    togglePanel,
    clearAllEvents
  } = useRealTime();

  // Persist activeTab in localStorage to maintain state on refresh
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('medical_dashboard_tab');
    return saved || 'overview';
  });

  // Save activeTab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('medical_dashboard_tab', activeTab);
  }, [activeTab]);
  const [showContentCreator, setShowContentCreator] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentService, setPaymentService] = useState<any>(null);
  const [showVideoUpload, setShowVideoUpload] = useState(false);
  const [showVideoAnalytics, setShowVideoAnalytics] = useState(false);
  const [videoRefreshTrigger, setVideoRefreshTrigger] = useState(0);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [showCardPayment, setShowCardPayment] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);

  // Doctor Management States (prepared for future implementation)
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [showEditDoctor, setShowEditDoctor] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  
  // Photo Carousel Modal States
  const [showPhotoCarousel, setShowPhotoCarousel] = useState(false);
  const [carouselPhotos, setCarouselPhotos] = useState<any[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  // Mobile Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Wallet & Settlement State
  const [walletData, setWalletData] = useState<any>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  
  // ============ NEW EARNING SUMMARY STATE ============
  const [earningSummary, setEarningSummary] = useState({
    todayRupees: 0,
    monthlyRupees: 0,
    totalRupees: 0,
    walletBalance: 0
  });
  const [earningLoading, setEarningLoading] = useState(false);
  const [earningError, setEarningError] = useState<string | null>(null);

  // Overview Page Specific State - Separate from wallet page
  const [overviewWallet, setOverviewWallet] = useState<{
    balance: number;
    totalEarned: number;
  }>({
    balance: 0,
    totalEarned: 0
  });

  const [overviewVideos, setOverviewVideos] = useState<{
    totalVideos: number;
    publishedVideos: number;
    draftVideos: number;
    expiredVideos: number;
  }>({
    totalVideos: 0,
    publishedVideos: 0,
    draftVideos: 0,
    expiredVideos: 0
  });

  const [settlementSummary, setSettlementSummary] = useState<any>(null);
  const [dayWiseSettlements, setDayWiseSettlements] = useState<any[]>([]);
  const [monthWiseSettlements, setMonthWiseSettlements] = useState<any[]>([]);
  const [settlementLoading, setSettlementLoading] = useState(false);
  const [showMonthDetailsModal, setShowMonthDetailsModal] = useState(false);
  const [selectedMonthDetails, setSelectedMonthDetails] = useState<any>(null);
  const [monthDetailRecords, setMonthDetailRecords] = useState<any[]>([]);
  const [monthDetailsLoading, setMonthDetailsLoading] = useState(false);
  const [reportViewMode, setReportViewMode] = useState<'daywise' | 'monthwise'>('daywise');
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);

  // Content/Video Stats
  const [contentStats, setContentStats] = useState<{
    totalVideos: number;
    totalViews: number;
    totalLikes: number;
    totalBookmarks: number;
  }>({
    totalVideos: 0,
    totalViews: 0,
    totalLikes: 0,
    totalBookmarks: 0
  });

  // Fetch Overview Wallet Data - Separate API call for overview
  const fetchOverviewWalletData = async () => {
    try {
      console.log('💰 Fetching overview wallet data...');
      const response = await walletAPI.getMyWallet();
      console.log('💰 Wallet API Response:', response.data);
      
      if (response.data.success) {
        const data = response.data.data;
        const walletBalance = data?.balances?.rupees || 0;
        const totalEarned = data?.lifetime?.rupeesEarned || data?.lifetime?.coinsEarned || 0;
        
        console.log('💰 Setting overview wallet:', { balance: walletBalance, totalEarned });
        setOverviewWallet({
          balance: walletBalance,
          totalEarned: totalEarned
        });
      } else {
        console.error('❌ Wallet API returned error:', response.data.message);
      }
    } catch (error: any) {
      console.error('❌ Error fetching overview wallet:', error);
      console.error('❌ Error details:', error.response?.data);
    }
  };

  // Fetch Overview Video Stats - Separate API call for overview
  const fetchOverviewVideoStats = async (userId?: string) => {
    try {
      const id = userId || user?.id || user?._id;
      if (!id) {
        console.log('⚠️ User ID not available');
        return;
      }
      
      console.log('🎬 USER ID:', id);
      
      // Call API without status filter to get ALL videos
      const response = await api.get(`/videos/hospital/${id}`, { 
        params: { status: '', limit: 1000 } 
      });
      
      console.log('🎬 RAW API RESPONSE:', response);
      console.log('🎬 RESPONSE DATA:', response.data);
      
      if (response.data.success) {
        const videos = response.data.data || [];
        console.log('🎬 VIDEOS ARRAY:', videos);
        console.log('🎬 VIDEOS LENGTH:', videos.length);
        
        if (videos.length > 0) {
          console.log('🎬 FIRST VIDEO:', videos[0]);
        }
        
        const published = videos.filter((v: any) => v.publish_status === 'published').length;
        const draft = videos.filter((v: any) => v.publish_status === 'draft').length;
        const expired = videos.filter((v: any) => v.publish_status === 'expired').length;
        
        const stats = {
          totalVideos: videos.length,
          publishedVideos: published,
          draftVideos: draft,
          expiredVideos: expired
        };
        
        console.log('✅✅✅ SETTING STATS:', stats);
        setOverviewVideos(stats);
      } else {
        console.error('❌ API SUCCESS FALSE:', response.data);
      }
    } catch (error: any) {
      console.error('❌❌❌ FETCH ERROR:', error);
      console.error('ERROR MESSAGE:', error.message);
      console.error('ERROR RESPONSE:', error.response?.data);
    }
  };

  // Handler for video stats update from VideoList component
  const handleVideoStatsUpdate = (stats: {
    totalVideos: number;
    totalViews: number;
    totalLikes: number;
    totalBookmarks: number;
  }) => {
    console.log('📊 Medical Dashboard received video stats:', stats);
    setContentStats(stats);
  };

  // Medical lab wallet and payment data
  const labWallet = {
    balance: 6250,
    recentTransactions: [
      { id: 'txn1', type: 'received' as const, amount: 800, description: 'Blood Test - Patient #9876', timestamp: new Date() },
      { id: 'txn2', type: 'received' as const, amount: 1200, description: 'MRI Scan - Patient #5432', timestamp: new Date() },
      { id: 'txn3', type: 'received' as const, amount: 500, description: 'X-Ray - Patient #1098', timestamp: new Date() },
      { id: 'txn4', type: 'earned' as const, amount: 3000, description: 'Monthly Performance Bonus', timestamp: new Date() }
    ]
  };

  const handleCreateContent = (contentData: any) => {
    addNotification({
      type: 'success',
      title: '✅ Content Published!',
      message: `Your ${contentData.type} "${contentData.title}" has been published successfully`
    });
    setShowContentCreator(false);
  };

  const handleVideoUploadSuccess = (video: any) => {
    console.log('Video uploaded successfully:', video);
    addNotification({
      type: 'success',
      title: '✅ Video Uploaded!',
      message: `Your video "${video.title}" has been uploaded successfully`
    });
    setVideoRefreshTrigger(prev => prev + 1);
  };

  const handleVideoEdit = (video: any) => {
    console.log('Edit video:', video);
  };

  const handleVideoDelete = (videoId: string) => {
    console.log('Video deleted:', videoId);
    addNotification({
      type: 'success',
      title: '✅ Video Deleted!',
      message: 'Video has been deleted successfully'
    });
    setVideoRefreshTrigger(prev => prev + 1);
  };

  const handleServicePayment = (serviceType: string, amount: number) => {
    setPaymentService({
      name: user?.name || 'Medical Lab Center',
      type: 'medical',
      service: serviceType,
      price: amount,
      walletAddress: `lab_${user?.id}`
    });
    setShowPaymentModal(true);
  };

  const handlePaymentComplete = (_transactionId: string, amount: number) => {
    addNotification({
      type: 'success',
      title: 'Test Payment Received! 🧪',
      message: `₹${amount} received from patient`
    });
    setShowPaymentModal(false);
  };

  const fetchWalletData = async () => {
    try {
      setWalletLoading(true);
      const response = await walletAPI.getMyWallet();
      if (response.data.success) {
        setWalletData(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error fetching wallet data:', error);
    } finally {
      setWalletLoading(false);
    }
  };

  // ============ NEW: Fetch Provider Earning Summary ============
  const fetchEarningSummary = async () => {
    try {
      setEarningLoading(true);
      setEarningError(null);
      console.log('📈 Fetching provider earning summary...');

      // Make API call to new endpoint
      const response = await fetch('/api/wallet/provider-earnings', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      console.log('📈 Earning Summary Response:', result);

      if (result.success && result.data) {
        setEarningSummary({
          todayRupees: result.data.todayRupees || 0,
          monthlyRupees: result.data.monthlyRupees || 0,
          totalRupees: result.data.totalRupees || 0,
          walletBalance: result.data.walletBalance || 0
        });
        console.log('✅ Earning summary updated successfully');
      } else {
        throw new Error(result.message || 'Failed to fetch earning summary');
      }
    } catch (error: any) {
      console.error('❌ Error fetching earning summary:', error);
      setEarningError(error.message || 'Failed to fetch earning summary');
      
      // Set fallback data
      setEarningSummary({
        todayRupees: 0,
        monthlyRupees: 0,
        totalRupees: 0,
        walletBalance: 0
      });
    } finally {
      setEarningLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setTransactionsLoading(true);
      const response = await walletAPI.getTransactions();
      if (response.data.success) {
        setTransactions(response.data.data.transactions || []);
      }
    } catch (error) {
      console.error('❌ Error fetching transactions:', error);
    } finally {
      setTransactionsLoading(false);
    }
  };

  const fetchSettlementData = async () => {
    try {
      setSettlementLoading(true);

      // Fetch summary
      const summaryRes = await settlementAPI.getSettlementSummary();
      if (summaryRes.data.success) {
        setSettlementSummary(summaryRes.data.data);
      }

      // Fetch report data based on view mode
      if (reportViewMode === 'daywise') {
        const reportRes = await settlementAPI.getDaywiseSummary({
          year: reportYear,
          month: reportMonth
        });
        if (reportRes.data.success) {
          setDayWiseSettlements(reportRes.data.data || []);
        }
      } else {
        const reportRes = await settlementAPI.getMonthwiseSummary({
          year: reportYear
        });
        if (reportRes.data.success) {
          setMonthWiseSettlements(reportRes.data.data || []);
        }
      }
    } catch (error) {
      console.error('❌ Error fetching settlement data:', error);
    } finally {
      setSettlementLoading(false);
    }
  };

  const fetchMonthDetails = async (monthData: any) => {
    try {
      setMonthDetailsLoading(true);
      setSelectedMonthDetails(monthData);
      setShowMonthDetailsModal(true);
      
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                         'July', 'August', 'September', 'October', 'November', 'December'];
      const monthNumber = monthNames.indexOf(monthData.monthName) + 1;
      
      const response = await settlementAPI.getDaywiseSummary({
        year: reportYear,
        month: monthNumber
      });
      
      if (response.data.success) {
        setMonthDetailRecords(response.data.data || []);
      }
    } catch (error) {
      console.error('❌ Error fetching month details:', error);
      setMonthDetailRecords([]);
    } finally {
      setMonthDetailsLoading(false);
    }
  };

  // Load doctors from user profile (doctors are stored in user.medicalDetails.doctors)
  useEffect(() => {
    if (activeTab === 'doctors') {
      setDoctorsLoading(true);
      // Get doctors from user profile
      const medicalDoctors = user?.medicalDetails?.doctors || [];
      setDoctors(medicalDoctors);
      setDoctorsLoading(false);
    }
  }, [activeTab, user]);

  // Fetch data when tabs change
  React.useEffect(() => {
    if (activeTab === 'wallet') {
      if (!walletData) {
        fetchWalletData();
        fetchTransactions();
      }
      fetchSettlementData();
    }
  }, [activeTab, reportYear, reportMonth, reportViewMode]);

  const stats = {
    dailyTests: 85,
    weeklyReports: 324,
    monthlyRevenue: walletData?.balances?.rupees || 0,
    pendingResults: 23,
    equipmentUtilization: 78,
    walletBalance: overviewWallet.balance,
    coinsEarned: overviewWallet.totalEarned,
    totalVideos: overviewVideos.totalVideos,
    publishedVideos: overviewVideos.publishedVideos,
    draftVideos: overviewVideos.draftVideos,
    expiredVideos: overviewVideos.expiredVideos
  };

  // Debug log
  console.log('📊 Current overviewVideos state:', overviewVideos);
  console.log('📊 Current stats object:', stats);

  // Load wallet data on mount and when tab changes to overview
  useEffect(() => {
    if (activeTab === 'overview') {
      console.log('📍 Overview tab active - fetching overview data');
      fetchOverviewWalletData();
      const userId = user?.id || user?._id;
      if (userId) {
        fetchOverviewVideoStats(userId);
      }
    } else if (activeTab === 'wallet') {
      fetchWalletData();
      fetchTransactions();
      fetchSettlementData();
    }
    
    // Refresh user data and debug log when profile tab is active
    if (activeTab === 'profile') {
      refreshUser(); // Force refresh user data from backend
      console.log('🔍 Medical User Data:', user);
      console.log('🔍 Medical Details:', user?.medicalDetails);
      console.log('🔍 Pharmacist Data:', user?.medicalDetails?.pharmacist);
    }
  }, [activeTab, user?.id, user?._id]);

  // Load initial data IMMEDIATELY on mount - fetch data as soon as component renders
  useEffect(() => {
    console.log('🚀 Component mounted - fetching initial data');
    fetchOverviewWalletData();
    
    // If user is already available, fetch video stats
    const userId = user?.id || user?._id;
    if (userId) {
      fetchOverviewVideoStats(userId);
    }
  }, []); // Empty dependency - runs once on mount

  // Fetch video stats when user becomes available
  useEffect(() => {
    const userId = user?.id || user?._id;
    if (userId) {
      console.log('👤 User available - fetching video stats for:', userId);
      fetchOverviewVideoStats(userId);
    }
  }, [user?.id, user?._id]);

  const testData = [
    { label: 'Blood Tests', value: 145, color: '#e53e3e' },
    { label: 'X-Ray', value: 89, color: '#3182ce' },
    { label: 'MRI', value: 34, color: '#38a169' },
    { label: 'CT Scan', value: 28, color: '#dd6b20' },
    { label: 'Ultrasound', value: 67, color: '#9f7aea' }
  ];

  const weeklyTests = [
    { label: 'Mon', value: 78 },
    { label: 'Tue', value: 85 },
    { label: 'Wed', value: 92 },
    { label: 'Thu', value: 73 },
    { label: 'Fri', value: 89 },
    { label: 'Sat', value: 65 },
    { label: 'Sun', value: 45 }
  ];

  const monthlyRevenue = [
    { label: 'Jan', value: 98000 },
    { label: 'Feb', value: 105000 },
    { label: 'Mar', value: 112000 },
    { label: 'Apr', value: 125000 },
    { label: 'May', value: 118000 },
    { label: 'Jun', value: 125000 }
  ];

  return (
    <div className="medical-dashboard">
      {/* Mobile Menu Toggle */}
      <button
        className="mobile-menu-toggle"
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        aria-label="Toggle Menu"
      >
        {isSidebarOpen ? '\u2715' : '\u2630'}
      </button>

      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="lab-info">
            <div className="lab-avatar">
              {user?.profileImage ? (
                <img src={getImageUrl(user.profileImage)} alt={user.name} />
              ) : (
                <div className="avatar-placeholder">🧪</div>
              )}
            </div>
            <div className="lab-details">
              <h2>{user?.name || 'Medical Lab Center'}</h2>
              <p>Pathology & Diagnostics</p>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {[
            { id: 'overview', label: 'Dashboard', icon: '📊' },
            { id: 'videos', label: 'Posts & Media', icon: '🎬' },
            { id: 'wallet', label: 'Wallet', icon: '💰' },
            { id: 'profile', label: 'Profile', icon: '👤' },
            { id: 'support', label: 'Support', icon: '💬' },
            { id: 'terms', label: 'Terms & Conditions', icon: '📋' },
            { id: 'privacy', label: 'Privacy Policy', icon: '🔒' }
          ].map(tab => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => { setActiveTab(tab.id); setIsSidebarOpen(false); }}
            >
              <span className="nav-icon">{tab.icon}</span>
              <span className="nav-label">{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={logout} className="logout-btn">
            <span className="nav-icon">🚪</span>
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        {activeTab === 'overview' && (
          <div style={{ fontFamily: 'Inter, system-ui, sans-serif', padding: '1rem' }}>
            {/* Header */}
            <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{
                  fontSize: '2rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  letterSpacing: '-0.025em'
                }}>
                  Dashboard Overview
                </h1>
                <p style={{ fontSize: '0.9375rem', color: '#64748b', margin: '0.5rem 0 0 0' }}>
                  Welcome back, {user?.name}! Here's your medical store summary
                </p>
              </div>
              <button
                onClick={() => {
                  console.log('🔄 Manual refresh triggered');
                  fetchOverviewWalletData();
                  fetchOverviewVideoStats();
                }}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: '#3b82f6',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                🔄 Refresh Data
              </button>
            </div>

            {/* Quick Stats Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              {/* Wallet Balance Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative'
              }}
              onClick={() => setActiveTab('wallet')}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '2rem' }}>💰</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b' }}>Wallet Balance</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#10b981' }}>
                      ₹{stats.walletBalance.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div style={{ 
                  fontSize: '0.8125rem', 
                  color: '#64748b',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid #f1f5f9'
                }}>
                  Total Earned: <span style={{ fontWeight: '600', color: '#0f172a' }}>₹{stats.coinsEarned.toLocaleString()}</span>
                </div>
              </div>

              {/* Posts & Media Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative'
              }}
              onClick={() => setActiveTab('videos')}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '2rem' }}>🎬</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b' }}>Posts & Media</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6' }}>
                      {overviewVideos.totalVideos}
                    </div>
                  </div>
                </div>
                <div style={{ 
                  fontSize: '0.75rem', 
                  color: '#64748b',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid #f1f5f9',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '0.5rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <span>✅</span>
                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{overviewVideos.publishedVideos}</span>
                    <span>Published</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <span>📝</span>
                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{overviewVideos.draftVideos}</span>
                    <span>Draft</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <span>⏱️</span>
                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{overviewVideos.expiredVideos}</span>
                    <span>Expired</span>
                  </div>
                </div>
              </div>

              {/* Profile Status Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative'
              }}
              onClick={() => setActiveTab('profile')}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '2rem' }}>👤</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b' }}>Profile Status</div>
                    <div style={{ fontSize: '1.125rem', fontWeight: '700', color: '#0f172a' }}>
                      {user?.name || 'Medical Store'}
                    </div>
                  </div>
                </div>
                <div style={{ 
                  fontSize: '0.8125rem', 
                  paddingTop: '0.75rem',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  gap: '0.5rem',
                  flexWrap: 'wrap'
                }}>
                  <span style={{
                    padding: '0.25rem 0.625rem',
                    background: user?.isActive ? '#dcfce7' : '#fee2e2',
                    color: user?.isActive ? '#15803d' : '#991b1b',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: '600'
                  }}>
                    {user?.isActive ? '🟢 Active' : '🔴 Inactive'}
                  </span>
                </div>
              </div>

              {/* Support Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative'
              }}
              onClick={() => setActiveTab('support')}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '2rem' }}>💬</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b' }}>Support & Help</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#ec4899' }}>
                      24/7
                    </div>
                  </div>
                </div>
                <div style={{ 
                  fontSize: '0.8125rem', 
                  color: '#64748b',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid #f1f5f9'
                }}>
                  📧 Submit queries & get instant responses
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '1.5rem',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
              border: '1px solid #e2e8f0',
              marginBottom: '2rem'
            }}>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: '600',
                color: '#0f172a',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span>⚡</span> Quick Actions
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem'
              }}>
                <button
                  onClick={() => setShowVideoUpload(true)}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                    border: '1px solid #bae6fd',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>📤</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0369a1' }}>Upload Video</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Share new content</div>
                </button>

                <button
                  onClick={() => setActiveTab('wallet')}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                    border: '1px solid #bbf7d0',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>💳</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#15803d' }}>View Transactions</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Check wallet activity</div>
                </button>

                <button
                  onClick={() => setShowProfileEdit(true)}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                    border: '1px solid #fde047',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>✏️</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#b45309' }}>Edit Profile</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Update your info</div>
                </button>

                <button
                  onClick={() => setActiveTab('support')}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
                    border: '1px solid #f9a8d4',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🆘</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#9f1239' }}>Get Support</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Contact admin</div>
                </button>
              </div>
            </div>

            {/* Store Information Summary */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.25rem'
            }}>
              {/* Store Details */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0'
              }}>
                <h3 style={{
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#0f172a',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <span>🏪</span> Store Information
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Store Type</span>
                    <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>
                      {user?.medicalDetails?.storeType ? user.medicalDetails.storeType.charAt(0).toUpperCase() + user.medicalDetails.storeType.slice(1) : 'N/A'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Established</span>
                    <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>
                      {user?.medicalDetails?.establishedYear || 'N/A'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Delivery</span>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      background: user?.medicalDetails?.deliveryAvailable ? '#dcfce7' : '#fee2e2',
                      color: user?.medicalDetails?.deliveryAvailable ? '#15803d' : '#991b1b'
                    }}>
                      {user?.medicalDetails?.deliveryAvailable ? '✓ Available' : '✗ Not Available'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Generic Medicines</span>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      background: user?.medicalDetails?.genericMedicinesAvailable ? '#dcfce7' : '#fee2e2',
                      color: user?.medicalDetails?.genericMedicinesAvailable ? '#15803d' : '#991b1b'
                    }}>
                      {user?.medicalDetails?.genericMedicinesAvailable ? '✓ Available' : '✗ Not Available'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0'
              }}>
                <h3 style={{
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#0f172a',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <span>📞</span> Contact Details
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Phone</div>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{user?.phone || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Email</div>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{user?.email || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Location</div>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>
                      {user?.address?.city && user?.address?.state 
                        ? `${user.address.city}, ${user.address.state}` 
                        : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Doctors Management Tab */}
        {activeTab === 'doctors' && (
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <div>
                <h1 style={{
                  fontSize: '1.75rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  letterSpacing: '-0.025em'
                }}>Medical Staff</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Manage doctors and medical professionals</p>
              </div>
              <button
                onClick={() => setShowAddDoctor(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Doctor
              </button>
            </div>

            {doctorsLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  border: '3px solid #e2e8f0',
                  borderTopColor: '#8b5cf6',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 1rem'
                }}></div>
                Loading doctors...
              </div>
            ) : doctors.length > 0 ? (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '1.25rem'
              }}>
                {doctors.map((doctor: any) => (
                  <div key={doctor._id} style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0',
                    position: 'relative',
                    opacity: doctor.isActive ? 1 : 0.6
                  }}>
                    {/* Action buttons */}
                    <div style={{
                      position: 'absolute',
                      top: '0.75rem',
                      right: '0.75rem',
                      display: 'flex',
                      gap: '0.375rem'
                    }}>
                      <button
                        onClick={() => {
                          setSelectedDoctor(doctor);
                          setShowEditDoctor(true);
                        }}
                        style={{
                          padding: '0.375rem 0.625rem',
                          background: '#3b82f6',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                        title="Edit Doctor"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Remove ${doctor.name}?`)) {
                            // Handle delete
                            console.log('Delete doctor:', doctor._id);
                          }
                        }}
                        style={{
                          padding: '0.375rem 0.625rem',
                          background: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                        title="Remove Doctor"
                      >
                        🗑️
                      </button>
                    </div>

                    {/* Doctor Info */}
                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem' }}>
                      <div style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        background: '#f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '2rem',
                        flexShrink: 0
                      }}>
                        {doctor.photo ? (
                          <img
                            src={getImageUrl(doctor.photo)}
                            alt={doctor.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              borderRadius: '50%',
                              objectFit: 'cover'
                            }}
                          />
                        ) : '👨‍⚕️'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{
                          fontSize: '1rem',
                          fontWeight: '600',
                          color: '#0f172a',
                          margin: '0 0 0.25rem 0'
                        }}>{doctor.name}</h4>
                        <p style={{
                          fontSize: '0.8125rem',
                          color: '#8b5cf6',
                          fontWeight: '600',
                          margin: 0
                        }}>{doctor.designation}</p>
                      </div>
                    </div>

                    {/* Doctor Details */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      {doctor.specialization && (
                        <span style={{
                          fontSize: '0.8125rem',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem'
                        }}>
                          🩺 {typeof doctor.specialization === 'object' ? doctor.specialization.name : doctor.specialization}
                        </span>
                      )}
                      {doctor.degrees && doctor.degrees.length > 0 && (
                        <span style={{
                          fontSize: '0.8125rem',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem'
                        }}>
                          🎓 {doctor.degrees.join(', ')}
                        </span>
                      )}
                      {doctor.experience && (
                        <span style={{
                          fontSize: '0.8125rem',
                          color: '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem'
                        }}>
                          📅 {doctor.experience} years experience
                        </span>
                      )}
                      {doctor.consultationFee && (
                        <span style={{
                          fontSize: '0.8125rem',
                          color: '#10b981',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem'
                        }}>
                          💰 ₹{doctor.consultationFee} consultation
                        </span>
                      )}
                    </div>

                    {/* Availability */}
                    {doctor.availableDays && doctor.availableDays.length > 0 && (
                      <div style={{
                        marginTop: '0.75rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid #e2e8f0'
                      }}>
                        <div style={{
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          color: '#2563eb',
                          marginBottom: '0.5rem'
                        }}>
                          🗓️ Available Days
                        </div>
                        <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.25rem'
                        }}>
                          {doctor.availableDays.map((day: string, idx: number) => (
                            <span
                              key={idx}
                              style={{
                                background: '#dbeafe',
                                color: '#1e40af',
                                padding: '0.125rem 0.5rem',
                                borderRadius: '4px',
                                fontSize: '0.6875rem',
                                fontWeight: '600'
                              }}
                            >
                              {day.slice(0, 3)}
                            </span>
                          ))}
                        </div>
                        {doctor.timings && (doctor.timings.from || doctor.timings.to) && (
                          <span style={{
                            fontSize: '0.75rem',
                            color: '#475569',
                            display: 'block',
                            marginTop: '0.375rem'
                          }}>
                            ⏰ {doctor.timings.from || '--:--'} - {doctor.timings.to || '--:--'}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Photo Gallery Display */}
                    {doctor.photos && doctor.photos.length > 0 && (
                      <div style={{
                        marginTop: '0.75rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid #e2e8f0'
                      }}>
                        <div 
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            color: '#f59e0b',
                            marginBottom: '0.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            setCarouselPhotos(doctor.photos);
                            setCurrentPhotoIndex(0);
                            setShowPhotoCarousel(true);
                          }}
                        >
                          📸 Photo Gallery ({doctor.photos.length})
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.375rem' }}>
                          {doctor.photos.slice(0, 6).map((photo: any, idx: number) => {
                            const photoUrl = typeof photo === 'string' ? photo : (photo?.url || '');
                            return (
                              <div
                                key={idx}
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  paddingBottom: '100%',
                                  overflow: 'hidden',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  border: '2px solid #e2e8f0'
                                }}
                                onClick={() => {
                                  setCarouselPhotos(doctor.photos);
                                  setCurrentPhotoIndex(idx);
                                  setShowPhotoCarousel(true);
                                }}
                              >
                                <img
                                  src={getImageUrl(photoUrl)}
                                  alt={`Gallery ${idx + 1}`}
                                  style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover'
                                  }}
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23f1f5f9" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-size="40"%3E📷%3C/text%3E%3C/svg%3E';
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>
                        {doctor.photos.length > 6 && (
                          <div 
                            style={{ marginTop: '0.375rem', fontSize: '0.75rem', color: '#64748b', textAlign: 'center', cursor: 'pointer' }}
                            onClick={() => {
                              setCarouselPhotos(doctor.photos);
                              setCurrentPhotoIndex(0);
                              setShowPhotoCarousel(true);
                            }}
                          >
                            +{doctor.photos.length - 6} more photos
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '4rem 2rem',
                background: '#ffffff',
                borderRadius: '12px',
                border: '1px dashed #cbd5e1'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem', opacity: 0.5 }}>👨‍⚕️</div>
                <h3 style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#475569',
                  margin: '0 0 0.5rem 0'
                }}>No Doctors Added Yet</h3>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#94a3b8',
                  margin: '0 0 1.5rem 0'
                }}>Add doctors to your medical facility</p>
                <button
                  onClick={() => setShowAddDoctor(true)}
                  style={{
                    padding: '0.625rem 1.5rem',
                    background: '#8b5cf6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.9375rem',
                    fontWeight: '600'
                  }}
                >
                  Add Your First Doctor
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'videos' && (
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            {/* Professional Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <div>
                <h1 style={{
                  fontSize: '1.75rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  letterSpacing: '-0.025em'
                }}>Video Management</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Upload and manage your video content</p>
              </div>
              <button
                onClick={() => setShowVideoUpload(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  background: '#3b82f6',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(59, 130, 246, 0.2)'
                }}
              >
                📹 Upload Video
              </button>
            </div>

            {/* Content Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1.5rem'
            }}>
              {[
                { label: 'Total Videos', value: contentStats.totalVideos, color: '#3b82f6', icon: '🎬' },
                { label: 'Total Views', value: contentStats.totalViews, color: '#10b981', icon: '👁️' },
                { label: 'Total Likes', value: contentStats.totalLikes, color: '#ef4444', icon: '❤️' },
                { label: 'Saved', value: contentStats.totalBookmarks, color: '#8b5cf6', icon: '🔖' }
              ].map((stat, index) => (
                <div
                  key={index}
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}
                >
                  <span style={{ fontSize: '1.5rem' }}>{stat.icon}</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b' }}>{stat.label}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: stat.color }}>{stat.value.toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Video List */}
            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Your Videos</h3>
              </div>
              <div style={{ padding: '1rem' }}>
                <VideoList
                  hospitalId={user?.id}
                  onVideoClick={(video) => console.log('Video clicked:', video)}
                  onDelete={handleVideoDelete}
                  showActions={true}
                  refreshTrigger={videoRefreshTrigger}
                  onStatsUpdate={handleVideoStatsUpdate}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'wallet' && (
          <div className="payments-tab" style={{ padding: '0 0.5rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Payments & Wallet</h2>
                <p style={{ color: '#64748b', margin: '0.25rem 0 0 0' }}>Manage your medical store earnings and settlements</p>
              </div>

            </div>

            {/* Settlement Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              {/* Today */}
              <div style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #3b82f6', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.5rem' }}>📅</div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Today Settlement</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a' }}>₹{walletData?.balances?.coins || 0}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>Auto-settles tonight</div>
                </div>
              </div>
              {/* Monthly */}
              <div style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #8b5cf6', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.5rem' }}>📊</div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Monthly Settlement</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a' }}>₹{settlementSummary?.currentMonth?.totalCoins || 0}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>{settlementSummary?.currentMonth?.daysSettled || 0} settlements</div>
                </div>
              </div>
              {/* Total */}
              <div style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #10b981', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.5rem' }}>🏆</div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Total Settlement</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a' }}>₹{walletData?.lifetime?.rupeesEarned || walletData?.lifetime?.coinsEarned || 0}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>Lifetime Earnings</div>
                </div>
              </div>
            </div>

            {/* Reports Report Table */}
            <div style={{ background: '#ffffff', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '2rem', overflow: 'hidden' }}>
              <div style={{ padding: '1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Admin Settlement Report</h2>
                  <div style={{ display: 'flex', gap: '0.5rem', background: '#f1f5f9', padding: '0.25rem', borderRadius: '8px' }}>
                    <button onClick={() => setReportViewMode('daywise')} style={{ padding: '0.5rem 1rem', border: 'none', background: reportViewMode === 'daywise' ? '#ffffff' : 'transparent', color: reportViewMode === 'daywise' ? '#0f172a' : '#64748b', boxShadow: reportViewMode === 'daywise' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', borderRadius: '6px', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}>Day-wise</button>
                    <button onClick={() => setReportViewMode('monthwise')} style={{ padding: '0.5rem 1rem', border: 'none', background: reportViewMode === 'monthwise' ? '#ffffff' : 'transparent', color: reportViewMode === 'monthwise' ? '#0f172a' : '#64748b', boxShadow: reportViewMode === 'monthwise' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', borderRadius: '6px', fontSize: '0.875rem', fontWeight: '500', cursor: 'pointer' }}>Month-wise</button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <select value={reportYear} onChange={(e) => setReportYear(parseInt(e.target.value))} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer' }}>{Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}</select>
                  {reportViewMode === 'daywise' && <select value={reportMonth} onChange={(e) => setReportMonth(parseInt(e.target.value))} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer' }}>{Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{new Date(2000, m - 1).toLocaleDateString('en-IN', { month: 'long' })}</option>)}</select>}
                </div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                {settlementLoading ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>Loading...</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>{reportViewMode === 'daywise' ? 'Date' : 'Month'}</th>
                        <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>Amount (₹)</th>
                        <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>Status</th>
                        {reportViewMode === 'monthwise' && (
                          <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {reportViewMode === 'daywise' ? (
                        dayWiseSettlements.length > 0 ? dayWiseSettlements.map((r: any) => (
                          <tr key={r._id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '1rem' }}>{new Date(r.settlementDate).toLocaleDateString()}</td>
                            <td style={{ padding: '1rem', textAlign: 'right', color: '#10b981', fontWeight: '600' }}>₹{r.coinsTransferred}</td>
                            <td style={{ padding: '1rem', textAlign: 'center' }}><span style={{ padding: '0.25rem 0.75rem', borderRadius: '20px', background: r.status === 'completed' ? '#dcfce7' : '#fee2e2', color: r.status === 'completed' ? '#166534' : '#991b1b', fontSize: '0.75rem', fontWeight: '600' }}>{r.status}</span></td>
                          </tr>
                        )) : <tr><td colSpan={3} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No records</td></tr>
                      ) : (
                        monthWiseSettlements.length > 0 ? monthWiseSettlements.map((r: any, i: number) => (
                          <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '1rem' }}>{r.monthName} {reportYear}</td>
                            <td style={{ padding: '1rem', textAlign: 'right', color: '#10b981', fontWeight: '600' }}>₹{r.totalCoins}</td>
                            <td style={{ padding: '1rem', textAlign: 'center' }}><span style={{ padding: '0.25rem 0.75rem', background: '#f1f5f9', borderRadius: '20px', fontSize: '0.75rem' }}>{r.totalDays} days</span></td>
                            <td style={{ padding: '1rem', textAlign: 'center' }}>
                              <button
                                onClick={() => fetchMonthDetails(r)}
                                style={{
                                  padding: '0.5rem 1rem',
                                  background: '#3b82f6',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  fontWeight: '500',
                                  cursor: 'pointer',
                                  transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => e.currentTarget.style.background = '#2563eb'}
                                onMouseOut={(e) => e.currentTarget.style.background = '#3b82f6'}
                              >
                                View All Records
                              </button>
                            </td>
                          </tr>
                        )) : <tr><td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No records</td></tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Transaction History */}
            <div style={{ background: '#ffffff', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '2rem', overflow: 'hidden' }}>
              <div style={{ padding: '1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Transaction History</h3>
              </div>
              <div>
                {transactionsLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading transactions...</div>
                ) : transactions.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      {transactions.map((tx: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{ padding: '0.5rem', background: tx.type === 'credit' ? '#dcfce7' : '#fee2e2', borderRadius: '8px', fontSize: '1.25rem' }}>
                                {tx.type === 'credit' ? '⬇️' : '⬆️'}
                              </div>
                              <div>
                                <div style={{ fontWeight: '500', color: '#0f172a' }}>{tx.description}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{new Date(tx.date).toLocaleDateString()}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'right', fontWeight: '600', color: tx.type === 'credit' ? '#10b981' : '#ef4444' }}>
                            {tx.type === 'credit' ? '+' : '-'} {tx.amount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No transactions found</div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tests' && (
          <div className="tests-content">
            <div className="tests-header">
              <h2>🧪 Tests & Reports</h2>
              <div className="test-filters">
                <select>
                  <option>All Tests</option>
                  <option>Blood Tests</option>
                  <option>X-Ray</option>
                  <option>MRI</option>
                  <option>CT Scan</option>
                </select>
                <select>
                  <option>Today</option>
                  <option>This Week</option>
                  <option>This Month</option>
                </select>
              </div>
            </div>

            <div className="tests-list">
              <div className="test-item">
                <div className="test-id">#LAB001</div>
                <div className="test-details">
                  <div className="test-name">Complete Blood Count</div>
                  <div className="patient-info">Patient #12345 • Age 34</div>
                  <div className="test-time">Today, 09:15 AM</div>
                </div>
                <div className="test-status completed">Report Ready</div>
                <div className="test-actions">
                  <button className="view-btn">View Report</button>
                  <button className="send-btn">Send to Patient</button>
                </div>
              </div>

              <div className="test-item">
                <div className="test-id">#LAB002</div>
                <div className="test-details">
                  <div className="test-name">X-Ray Chest PA View</div>
                  <div className="patient-info">Patient #67890 • Age 28</div>
                  <div className="test-time">Today, 10:30 AM</div>
                </div>
                <div className="test-status processing">Under Review</div>
                <div className="test-actions">
                  <button className="view-btn">View Images</button>
                  <button className="notes-btn">Add Notes</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="analytics-content">
            <div className="page-header">
              <h2>Lab Analytics</h2>
              <div className="analytics-filters">
                <select>
                  <option>Last 7 days</option>
                  <option>Last 30 days</option>
                  <option>Last 3 months</option>
                </select>
              </div>
            </div>

            <div className="analytics-grid">
              <StatCard
                title="Daily Tests"
                value={stats.dailyTests}
                change={{ value: 12, type: 'increase' }}
                icon="🧪"
                trend={weeklyTests}
              />
              <StatCard
                title="Equipment Utilization"
                value={`${stats.equipmentUtilization}%`}
                change={{ value: 5, type: 'increase' }}
                icon="⚙️"
                trend={weeklyTests}
              />
              <StatCard
                title="Monthly Revenue"
                value={stats.monthlyRevenue}
                change={{ value: 18, type: 'increase' }}
                icon="💰"
                trend={monthlyRevenue}
              />
              <StatCard
                title="Report Turnaround"
                value="2.4 hrs"
                change={{ value: 0.3, type: 'decrease' }}
                icon="⏱️"
                trend={weeklyTests}
              />
            </div>

            <div className="detailed-charts">
              <div className="chart-container large">
                <h3>Monthly Revenue Trend</h3>
                <LineChart data={monthlyRevenue} />
              </div>
              <div className="chart-container">
                <h3>Test Volume by Type</h3>
                <PieChart data={testData} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div style={{ fontFamily: 'Inter, system-ui, sans-serif', padding: '0.5rem' }}>
            {/* Profile Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '1rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <div>
                <h2 style={{
                  fontSize: '1.5rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem'
                  }}>
                    🧪
                  </div>
                  Medical Store Profile
                </h2>
                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
                  Manage your medical store information and settings
                </p>
              </div>
              <button
                onClick={() => setShowProfileEdit(true)}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                Edit Profile
              </button>
            </div>

            {/* Profile Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
              {/* Basic Information */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  background: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                    🏪
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#065f46', margin: 0 }}>Basic Information</h3>
                </div>
                <div style={{ padding: '1rem 1.25rem' }}>
                  {[
                    { label: 'Store Name', value: user?.name },
                    { label: 'Email', value: user?.email },
                    { label: 'Phone', value: user?.phone },
                    { label: 'Established Year', value: user?.medicalDetails?.establishedYear },
                    {
                      label: 'Store Type', value: user?.medicalDetails?.storeType ?
                        (user.medicalDetails.storeType.charAt(0).toUpperCase() + user.medicalDetails.storeType.slice(1)) : 'N/A'
                    }
                  ].map((item, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.625rem 0',
                      borderBottom: index < 4 ? '1px solid #f1f5f9' : 'none'
                    }}>
                      <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: '500' }}>{item.label}</span>
                      <span style={{ fontSize: '0.875rem', color: '#0f172a', fontWeight: '600' }}>{item.value || 'N/A'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Medical/License Details */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                    📋
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#3730a3', margin: 0 }}>Medical License Details</h3>
                </div>
                <div style={{ padding: '1rem 1.25rem' }}>
                  {[
                    { label: 'Medical License', value: user?.medicalDetails?.licenseNumber },
                    { label: 'Drug License', value: user?.medicalDetails?.drugLicenseNumber },
                    { label: 'GST Number', value: user?.medicalDetails?.gstNumber },
                    { 
                      label: 'Discount Percentage', 
                      value: user?.medicalDetails?.discountPercentage ? `${user.medicalDetails.discountPercentage}%` : '0%'
                    }
                  ].map((item, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.625rem 0',
                      borderBottom: index < 3 ? '1px solid #f1f5f9' : 'none'
                    }}>
                      <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: '500' }}>{item.label}</span>
                      <span style={{ fontSize: '0.875rem', color: '#0f172a', fontWeight: '600' }}>{item.value || 'N/A'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Address Information */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#b45309', margin: 0 }}>Address & Location</h3>
                </div>
                <div style={{ padding: '1rem 1.25rem' }}>
                  {[
                    { label: 'Street', value: user?.address?.street },
                    { label: 'Landmark', value: user?.address?.landmark },
                    { label: 'City', value: user?.address?.city },
                    { label: 'State', value: user?.address?.state },
                    { label: 'PIN Code', value: user?.address?.pincode },
                    { label: 'Country', value: user?.address?.country || 'India' }
                  ].map((item, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.625rem 0',
                      borderBottom: index < 5 ? '1px solid #f1f5f9' : 'none'
                    }}>
                      <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: '500' }}>{item.label}</span>
                      <span style={{ fontSize: '0.875rem', color: '#0f172a', fontWeight: '600' }}>{item.value || 'N/A'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Services & Features */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                    ⚙️
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#1e40af', margin: 0 }}>Services & Features</h3>
                </div>
                <div style={{ padding: '1rem 1.25rem' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.625rem 0',
                    borderBottom: '1px solid #f1f5f9'
                  }}>
                    <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: '500' }}>Delivery Available</span>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      background: user?.medicalDetails?.deliveryAvailable ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#f1f5f9',
                      color: user?.medicalDetails?.deliveryAvailable ? 'white' : '#64748b'
                    }}>
                      {user?.medicalDetails?.deliveryAvailable ? '✓ Yes' : '✗ No'}
                    </span>
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.625rem 0'
                  }}>
                    <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: '500' }}>Generic Medicines</span>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      background: user?.medicalDetails?.genericMedicinesAvailable ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#f1f5f9',
                      color: user?.medicalDetails?.genericMedicinesAvailable ? 'white' : '#64748b'
                    }}>
                      {user?.medicalDetails?.genericMedicinesAvailable ? '✓ Available' : '✗ Not Available'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Specialties */}
              {user?.medicalDetails?.specialties && user.medicalDetails.specialties.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    padding: '1rem 1.25rem',
                    background: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      🏥
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#9f1239', margin: 0 }}>Specialties</h3>
                  </div>
                  <div style={{ padding: '1rem 1.25rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {user.medicalDetails.specialties.map((specialty: string, index: number) => (
                        <span key={index} style={{
                          padding: '0.375rem 0.875rem',
                          background: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
                          color: 'white',
                          borderRadius: '20px',
                          fontSize: '0.8125rem',
                          fontWeight: '600'
                        }}>
                          {specialty}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Services */}
              {user?.medicalDetails?.services && user.medicalDetails.services.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    padding: '1rem 1.25rem',
                    background: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      📦
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#065f46', margin: 0 }}>Services Offered</h3>
                  </div>
                  <div style={{ padding: '1rem 1.25rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {user.medicalDetails.services.map((service: string, index: number) => (
                        <span key={index} style={{
                          padding: '0.375rem 0.875rem',
                          background: '#f1f5f9',
                          borderRadius: '20px',
                          fontSize: '0.8125rem',
                          fontWeight: '500',
                          color: '#475569'
                        }}>
                          ✓ {service}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Brands Available */}
              {user?.medicalDetails?.brandsAvailable && user.medicalDetails.brandsAvailable.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    padding: '1rem 1.25rem',
                    background: 'linear-gradient(135deg, #fed7aa 0%, #fdba74 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f97316', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      🏷️
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#9a3412', margin: 0 }}>Brands Available</h3>
                  </div>
                  <div style={{ padding: '1rem 1.25rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {user.medicalDetails.brandsAvailable.map((brand: string, index: number) => (
                        <span key={index} style={{
                          padding: '0.375rem 0.875rem',
                          background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                          color: 'white',
                          borderRadius: '20px',
                          fontSize: '0.8125rem',
                          fontWeight: '600'
                        }}>
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Modes */}
              {user?.medicalDetails?.paymentModes && user.medicalDetails.paymentModes.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    padding: '1rem 1.25rem',
                    background: 'linear-gradient(135deg, #c7d2fe 0%, #a5b4fc 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      💳
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#3730a3', margin: 0 }}>Payment Modes</h3>
                  </div>
                  <div style={{ padding: '1rem 1.25rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {user.medicalDetails.paymentModes.map((mode: string, index: number) => (
                        <span key={index} style={{
                          padding: '0.375rem 0.875rem',
                          background: '#f1f5f9',
                          borderRadius: '20px',
                          fontSize: '0.8125rem',
                          fontWeight: '500',
                          color: '#475569'
                        }}>
                          💰 {mode}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Pharmacist Details - Full Width Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                gridColumn: '1 / -1'
              }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  background: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                    👨‍⚕️
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#9f1239', margin: 0 }}>Pharmacist Information</h3>
                </div>
                <div style={{ padding: '1.5rem 1.25rem' }}>
                  {!user?.medicalDetails?.pharmacist ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '2rem',
                      color: '#64748b',
                      fontSize: '0.875rem'
                    }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👨‍⚕️</div>
                      <p style={{ margin: 0 }}>No pharmacist information available</p>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.75rem' }}>
                        Please update your profile to add pharmacist details
                      </p>
                    </div>
                  ) : (
                    <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1.5rem', alignItems: 'start' }}>
                      {/* Pharmacist Photo */}
                      {user?.medicalDetails?.pharmacist?.photo && (
                        <div>
                          <img
                            src={getImageUrl(user.medicalDetails.pharmacist.photo)}
                            alt={user.medicalDetails.pharmacist.name}
                            style={{
                              width: '120px',
                              height: '120px',
                              borderRadius: '12px',
                              objectFit: 'cover',
                              border: '3px solid #ec4899',
                              boxShadow: '0 4px 12px rgba(236, 72, 153, 0.2)'
                            }}
                          />
                        </div>
                      )}

                      {/* Pharmacist Details Grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.75rem' }}>
                        {[
                          { label: 'Name', value: user?.medicalDetails?.pharmacist?.name },
                          { label: 'Registration Number', value: user?.medicalDetails?.pharmacist?.registrationNumber },
                          { label: 'Phone', value: user?.medicalDetails?.pharmacist?.phone },
                          { label: 'Designation', value: user?.medicalDetails?.pharmacist?.designation },
                          { label: 'Experience', value: user?.medicalDetails?.pharmacist?.experience ? `${user.medicalDetails.pharmacist.experience} years` : 'N/A' },
                          {
                            label: 'Working Hours',
                            value: user?.medicalDetails?.pharmacist?.timings?.from && user?.medicalDetails?.pharmacist?.timings?.to
                              ? `${user.medicalDetails.pharmacist.timings.from} - ${user.medicalDetails.pharmacist.timings.to}`
                              : 'N/A'
                          }
                        ].map((item, index) => (
                          <div key={index} style={{
                            display: 'flex',
                            flexDirection: 'column',
                            padding: '0.625rem',
                            background: '#f8fafc',
                            borderRadius: '8px'
                          }}>
                            <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '500', marginBottom: '0.25rem' }}>
                              {item.label}
                            </span>
                            <span style={{ fontSize: '0.875rem', color: '#0f172a', fontWeight: '600' }}>
                              {item.value || 'N/A'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Qualifications */}
                    {user?.medicalDetails?.pharmacist?.degrees && user.medicalDetails.pharmacist.degrees.length > 0 && (
                      <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                        <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', marginBottom: '0.75rem' }}>
                          Qualifications
                        </h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {user.medicalDetails.pharmacist.degrees.map((degree: string, index: number) => (
                            <span key={index} style={{
                              padding: '0.375rem 0.875rem',
                              background: '#f1f5f9',
                              borderRadius: '20px',
                              fontSize: '0.8125rem',
                              fontWeight: '500',
                              color: '#475569'
                            }}>
                              🎓 {degree}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Available Days */}
                    {user?.medicalDetails?.pharmacist?.availableDays && user.medicalDetails.pharmacist.availableDays.length > 0 && (
                      <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                        <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', marginBottom: '0.75rem' }}>
                          Available Days
                        </h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {user.medicalDetails.pharmacist.availableDays.map((day: string, index: number) => (
                            <span key={index} style={{
                              padding: '0.375rem 0.875rem',
                              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                              color: 'white',
                              borderRadius: '20px',
                              fontSize: '0.8125rem',
                              fontWeight: '600'
                            }}>
                              📅 {day}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Certificates */}
                    {user?.medicalDetails?.pharmacist?.certificates && user.medicalDetails.pharmacist.certificates.length > 0 && (
                      <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                        <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', marginBottom: '0.75rem' }}>
                          Certificates
                        </h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
                          {user.medicalDetails.pharmacist.certificates.map((cert: any, index: number) => (
                            <div key={index} style={{
                              padding: '0.75rem',
                              background: '#f8fafc',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}>
                              <span style={{ fontSize: '1.25rem' }}>📜</span>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#0f172a' }}>
                                  {typeof cert === 'string' ? cert : cert.name || 'Certificate'}
                                </div>
                                {typeof cert === 'object' && cert.url && (
                                  <a 
                                    href={getImageUrl(cert.url)} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    style={{ fontSize: '0.75rem', color: '#3b82f6', textDecoration: 'none' }}
                                  >
                                    View Certificate →
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Status */}
                    <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                      <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', marginBottom: '0.75rem' }}>
                        Status
                      </h4>
                      <span style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        fontSize: '0.8125rem',
                        fontWeight: '600',
                        background: user?.medicalDetails?.pharmacist?.isActive 
                          ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                          : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                        color: 'white',
                        display: 'inline-block'
                      }}>
                        {user?.medicalDetails?.pharmacist?.isActive ? '✓ Active' : '✗ Inactive'}
                      </span>
                    </div>

                    {/* Gallery Photos */}
                    {user?.medicalDetails?.pharmacist?.photos && user.medicalDetails.pharmacist.photos.length > 0 && (
                      <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                        <h4 
                          style={{ 
                            fontSize: '0.875rem', 
                            fontWeight: '600', 
                            color: '#64748b', 
                            marginBottom: '0.75rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                          onClick={() => {
                            setCarouselPhotos(user.medicalDetails.pharmacist.photos);
                            setCurrentPhotoIndex(0);
                            setShowPhotoCarousel(true);
                          }}
                        >
                          📸 Photo Gallery ({user.medicalDetails.pharmacist.photos.length})
                        </h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.75rem' }}>
                          {user.medicalDetails.pharmacist.photos.map((photo: any, index: number) => (
                            <div 
                              key={index} 
                              style={{ 
                                position: 'relative', 
                                aspectRatio: '1', 
                                borderRadius: '8px', 
                                overflow: 'hidden',
                                cursor: 'pointer',
                                border: '2px solid #e2e8f0',
                                transition: 'transform 0.2s'
                              }}
                              onClick={() => {
                                setCarouselPhotos(user.medicalDetails.pharmacist.photos);
                                setCurrentPhotoIndex(index);
                                setShowPhotoCarousel(true);
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            >
                              <img
                                src={getImageUrl(photo.url)}
                                alt={photo.caption || 'Gallery'}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                              {photo.caption && (
                                <div style={{
                                  position: 'absolute',
                                  bottom: 0,
                                  left: 0,
                                  right: 0,
                                  background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)',
                                  padding: '0.5rem',
                                  fontSize: '0.75rem',
                                  color: 'white'
                                }}>
                                  {photo.caption}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    </>
                  )}
                </div>
              </div>

              {/* Medical Store Gallery */}
              {user?.images?.gallery && user.images.gallery.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden'
                }}>
                  <div 
                    style={{
                      padding: '1rem 1.25rem',
                      background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                      borderBottom: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      setCarouselPhotos(user.images.gallery);
                      setCurrentPhotoIndex(0);
                      setShowPhotoCarousel(true);
                    }}
                  >
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>
                      📸
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#92400e', margin: 0 }}>Medical Store Gallery ({user.images.gallery.length})</h3>
                  </div>
                  <div style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
                      {user.images.gallery.map((photo: any, index: number) => (
                        <div 
                          key={index} 
                          style={{ 
                            position: 'relative', 
                            aspectRatio: '1', 
                            borderRadius: '12px', 
                            overflow: 'hidden', 
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                            cursor: 'pointer',
                            border: '2px solid #e2e8f0',
                            transition: 'transform 0.2s, box-shadow 0.2s'
                          }}
                          onClick={() => {
                            setCarouselPhotos(user.images.gallery);
                            setCurrentPhotoIndex(index);
                            setShowPhotoCarousel(true);
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'scale(1.05)';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
                          }}
                        >
                          <img
                            src={getImageUrl(photo.url)}
                            alt={photo.caption || `Gallery ${index + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          {photo.caption && (
                            <div style={{
                              position: 'absolute',
                              bottom: 0,
                              left: 0,
                              right: 0,
                              background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)',
                              padding: '0.5rem',
                              fontSize: '0.75rem',
                              color: 'white'
                            }}>
                              {photo.caption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Description */}
              {user?.description && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  gridColumn: '1 / -1'
                }}>
                  <div style={{
                    padding: '1rem 1.25rem',
                    background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#0ea5e9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                      </svg>
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0369a1', margin: 0 }}>About Store</h3>
                  </div>
                  <div style={{ padding: '1.25rem' }}>
                    <p style={{ margin: 0, lineHeight: '1.7', color: '#475569', fontSize: '0.9375rem' }}>{user.description}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'subscriptions' && (
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            <div style={{
              marginBottom: '1.5rem'
            }}>
              <h1 style={{
                fontSize: '1.75rem',
                fontWeight: '700',
                color: '#0f172a',
                margin: 0,
                letterSpacing: '-0.025em'
              }}>Subscription Management</h1>
              <p style={{
                fontSize: '0.9375rem',
                color: '#64748b',
                margin: '0.25rem 0 0 0'
              }}>Manage your subscription plans and partnerships</p>
            </div>
            <SubscriptionManagement />
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            <div style={{
              marginBottom: '1.5rem'
            }}>
              <h1 style={{
                fontSize: '1.75rem',
                fontWeight: '700',
                color: '#0f172a',
                margin: 0,
                letterSpacing: '-0.025em'
              }}>Settings & Security</h1>
              <p style={{
                fontSize: '0.9375rem',
                color: '#64748b',
                margin: '0.25rem 0 0 0'
              }}>Manage your account security and preferences</p>
            </div>
            <SecuritySettings />
          </div>
        )}

        {/* Terms & Conditions Tab */}
        {activeTab === 'terms' && (
          <TermsAndConditions />
        )}

        {/* Privacy Policy Tab */}
        {activeTab === 'privacy' && (
          <PrivacyPolicy />
        )}

        {/* Support Tab */}
        {activeTab === 'support' && (
          <SupportQueries />
        )}

      </main>

      {/* Modals */}
      {showContentCreator && (
        <ContentCreator
          userType="medical"
          onClose={() => setShowContentCreator(false)}
          onContentCreated={handleCreateContent}
        />
      )}

      {showPaymentModal && paymentService && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          serviceProvider={paymentService}
          onPaymentComplete={handlePaymentComplete}
        />
      )}

      {/* Real-time Panel */}
      {showPanel && (
        <div className="realtime-panel">
          <div className="panel-header">
            <h3>🔴 Live Updates</h3>
            <div className="panel-actions">
              <button onClick={clearAllEvents}>Clear All</button>
              <button onClick={togglePanel}>✕</button>
            </div>
          </div>
          <div className="events-list">
            {events.length === 0 ? (
              <div className="no-events">No new events</div>
            ) : (
              events.map((event, index) => (
                <div key={index} className={`event-item ${event.type}`}>
                  <div className="event-icon">
                    {event.type === 'appointment' && '📅'}
                    {event.type === 'emergency' && '🚨'}
                    {event.type === 'prescription' && '💊'}
                    {event.type === 'lab_result' && '🔬'}
                    {event.type === 'message' && '💬'}
                  </div>
                  <div className="event-content">
                    <div className="event-title">{event.title}</div>
                    <div className="event-message">{event.message}</div>
                    <div className="event-time">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Video Upload Modal */}
      {showVideoUpload && (
        <VideoUpload
          hospitalId={user?.id || ''}
          hospitalName={user?.name || ''}
          hospitalLocation={{
            coordinates: user?.geoLocation?.coordinates || [77.5946, 12.9716],
            address: user?.geoLocation?.formattedAddress || user?.address?.city || 'India',
            city: user?.address?.city || 'India'
          }}
          onClose={() => setShowVideoUpload(false)}
          onSuccess={handleVideoUploadSuccess}
        />
      )}

      {/* Video Analytics Modal */}
      {showVideoAnalytics && (
        <VideoAnalytics
          hospitalId={user?.id}
          onClose={() => setShowVideoAnalytics(false)}
        />
      )}

      {/* QR Code Generator Modal */}
      {showQRGenerator && (
        <QRCodeGenerator
          onClose={() => setShowQRGenerator(false)}
          userName={user?.name}
          onSuccess={(data) => {
            console.log('✅ QR Generated:', data);
          }}
        />
      )}

      {/* Card Payment Modal */}
      <CardPaymentModal
        isOpen={showCardPayment}
        onClose={() => setShowCardPayment(false)}
        onPaymentComplete={(data) => {
          console.log('✅ Card Payment Received:', data);
          // Refresh wallet data if needed
        }}
        providerName={user?.name || 'Medical Lab'}
        providerType="medical"
      />

      {/* Profile Edit Modal */}
      <MedicalProfileEditModal
        isOpen={showProfileEdit}
        onClose={() => setShowProfileEdit(false)}
        userData={user}
        onSave={() => {
          setShowProfileEdit(false);
          addNotification({
            type: 'success',
            title: '✅ Profile Updated',
            message: 'Your profile has been updated successfully'
          });
          // Reload page to show updated data
          window.location.reload();
        }}
      />

      {/* Photo Carousel Modal */}
      {showPhotoCarousel && carouselPhotos.length > 0 && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '2rem'
        }}>
          <button
            onClick={() => setShowPhotoCarousel(false)}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'rgba(255, 255, 255, 0.2)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '48px',
              height: '48px',
              fontSize: '1.5rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s',
              zIndex: 10001
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
          >
            ✕
          </button>
          {carouselPhotos.length > 1 && (
            <>
              <button
                onClick={() => setCurrentPhotoIndex((prev) => (prev === 0 ? carouselPhotos.length - 1 : prev - 1))}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50%',
                  width: '56px',
                  height: '56px',
                  fontSize: '2rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  zIndex: 10001
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
              >
                ‹
              </button>
              <button
                onClick={() => setCurrentPhotoIndex((prev) => (prev === carouselPhotos.length - 1 ? 0 : prev + 1))}
                style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50%',
                  width: '56px',
                  height: '56px',
                  fontSize: '2rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  zIndex: 10001
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
              >
                ›
              </button>
            </>
          )}
          <div style={{
            maxWidth: '90vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <img
              src={getImageUrl(typeof carouselPhotos[currentPhotoIndex] === 'string' 
                ? carouselPhotos[currentPhotoIndex] 
                : carouselPhotos[currentPhotoIndex]?.url || '')}
              alt={`Photo ${currentPhotoIndex + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '12px',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
              }}
            />
            <div style={{
              background: 'rgba(255, 255, 255, 0.2)',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              fontSize: '0.875rem',
              fontWeight: '600'
            }}>
              {currentPhotoIndex + 1} / {carouselPhotos.length}
            </div>
            {typeof carouselPhotos[currentPhotoIndex] === 'object' && carouselPhotos[currentPhotoIndex]?.caption && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.15)',
                color: 'white',
                padding: '0.75rem 1.5rem',
                borderRadius: '12px',
                fontSize: '0.9375rem',
                maxWidth: '600px',
                textAlign: 'center'
              }}>
                {carouselPhotos[currentPhotoIndex].caption}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Month Details Modal */}
      {showMonthDetailsModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '20px'
          }}
          onClick={() => setShowMonthDetailsModal(false)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '900px',
              maxHeight: '80vh',
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              display: 'flex',
              flexDirection: 'column'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              padding: '1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              color: 'white'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>
                  {selectedMonthDetails?.monthName} {reportYear} - Daily Settlements
                </h3>
                <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#166534', fontWeight: '600' }}>
                  Total: ₹{selectedMonthDetails?.totalCoins?.toLocaleString('en-IN')} | 
                  Days: {selectedMonthDetails?.totalDays}
                </p>
              </div>
              <button
                onClick={() => setShowMonthDetailsModal(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  color: 'white',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
              >
                ×
              </button>
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '1.5rem' }}>
              {monthDetailsLoading ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                  <div style={{ 
                    width: '48px', 
                    height: '48px', 
                    border: '4px solid #e2e8f0', 
                    borderTopColor: '#3b82f6', 
                    borderRadius: '50%', 
                    animation: 'spin 1s linear infinite', 
                    margin: '0 auto 1rem' 
                  }}></div>
                  Loading daily records...
                </div>
              ) : monthDetailRecords.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                          Date
                        </th>
                        <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                          Amount (₹)
                        </th>
                        <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                          Status
                        </th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                          Settled At
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthDetailRecords.map((record: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#0f172a' }}>
                            {new Date(record.settlementDate).toLocaleDateString('en-IN', { 
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'right', fontWeight: '600', color: '#10b981', fontSize: '0.9375rem' }}>
                            ₹{record.coinsTransferred?.toLocaleString('en-IN')}
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'center' }}>
                            <span style={{
                              padding: '0.375rem 0.75rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              background: record.status === 'completed' ? '#dcfce7' : record.status === 'pending' ? '#fef3c7' : '#fee2e2',
                              color: record.status === 'completed' ? '#166534' : record.status === 'pending' ? '#92400e' : '#991b1b',
                              textTransform: 'capitalize'
                            }}>
                              {record.status}
                            </span>
                          </td>
                          <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>
                            {record.processedAt ? new Date(record.processedAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ 
                  padding: '3rem', 
                  textAlign: 'center', 
                  color: '#94a3b8',
                  background: '#f8fafc',
                  borderRadius: '12px'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📊</div>
                  <p style={{ margin: 0, fontSize: '1rem', fontWeight: '500' }}>No daily records found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalDashboard;