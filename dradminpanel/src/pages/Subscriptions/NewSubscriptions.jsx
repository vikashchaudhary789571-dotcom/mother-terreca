import { useEffect, useState } from 'react';
import { subscriptionAPI } from '../../config/api';
import { 
  FiPackage, FiCheck, FiStar, FiUsers, FiDollarSign, FiTrendingUp, 
  FiCalendar, FiEdit, FiTrash2, FiEye, FiPlus, FiX, FiCheckCircle, FiXCircle,
  FiFilter, FiRefreshCw, FiSearch, FiGift, FiClock, FiActivity
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import './NewSubscriptions.css';

// Helper function to convert days to months
const convertDaysToMonths = (days) => {
  if (!days) return 0;
  return Math.floor(days / 30);
};

const NewSubscriptions = () => {
  // Stats State
  const [stats, setStats] = useState({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    expiredSubscriptions: 0,
    pendingPayments: 0,
    revenueToday: 0,
    revenueMonthly: 0,
    revenue3Months: 0,
    revenue6Months: 0,
    revenueYearly: 0,
    topPlans: []
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [completedSubs, setCompletedSubs] = useState([]);
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterType, setFilterType] = useState('monthly'); // 'monthly', '3months', '6months'
  const [customRevenue, setCustomRevenue] = useState(0);
  const [planRevenue, setPlanRevenue] = useState({});

  // Plans State
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);

  // Subscriptions State
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false);
  const [filters, setFilters] = useState({
    userId: '',
    planId: '',
    status: '',
    paymentStatus: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSubscriptions, setTotalSubscriptions] = useState(0);

  // Plan Modal State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planModalMode, setPlanModalMode] = useState('create');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    planName: '',
    duration: '30',
    price: '',
    monthlyCoins: '',
    referralBonus: '',
    features: [{ title: '', description: '' }],
    isActive: true
  });

  // Subscription Detail Modal State
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);

  // Plan View Modal State
  const [showPlanViewModal, setShowPlanViewModal] = useState(false);
  const [viewingPlan, setViewingPlan] = useState(null);

  const subscriptionsPerPage = 20;

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      
      // Fetch subscription stats (plan counts)
      const statsResponse = await subscriptionAPI.getSubscriptionStats();
      
      // Fetch all actual user subscriptions to calculate real revenue
      const allSubsResponse = await subscriptionAPI.getAllSubscriptions({});
      
      if (statsResponse.data.success && allSubsResponse.data.success) {
        const planStats = statsResponse.data.data;
        const userSubscriptions = allSubsResponse.data.data || [];
        
        console.log('📊 User Subscriptions Data:', userSubscriptions);
        console.log('📦 Total User Subscriptions:', userSubscriptions.length);
        
        // Calculate real total revenue from actual purchases
        // Only count completed payments
        const completedSubscriptions = userSubscriptions.filter(sub => 
          sub.paymentStatus === 'completed'
        );
        
        const totalRevenue = completedSubscriptions.reduce((sum, sub) => {
          // Try to get price from planSnapshot first, then subscriptionPlan
          const price = sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0;
          return sum + price;
        }, 0);

        // Calculate Breakdown Revenue
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfLast30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const startOfLast3Months = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        const startOfLast6Months = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
        const startOfLastYear = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

        const getRevenue = (list) => list.reduce((sum, sub) => sum + (sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0), 0);

        const revToday = getRevenue(completedSubscriptions.filter(sub => new Date(sub.purchaseDate) >= startOfToday));
        const revMonthly = getRevenue(completedSubscriptions.filter(sub => new Date(sub.purchaseDate) >= startOfLast30Days));
        const rev3Months = getRevenue(completedSubscriptions.filter(sub => new Date(sub.purchaseDate) >= startOfLast3Months));
        const rev6Months = getRevenue(completedSubscriptions.filter(sub => new Date(sub.purchaseDate) >= startOfLast6Months));
        const revYearly = getRevenue(completedSubscriptions.filter(sub => new Date(sub.purchaseDate) >= startOfLastYear));
        
        // Update stats with real revenue
        setStats({
          ...planStats,
          pendingPayments: totalRevenue,
          revenueToday: revToday,
          revenueMonthly: revMonthly,
          revenue3Months: rev3Months,
          revenue6Months: rev6Months,
          revenueYearly: revYearly,
          totalRevenue: totalRevenue,
          totalPurchases: userSubscriptions.length,
          completedPurchases: completedSubscriptions.length
        });
        
        // Calculate per-plan revenue
        const revenueByPlan = {};
        completedSubscriptions.forEach(sub => {
          const planId = sub.subscriptionPlan?._id || sub.subscriptionPlan || 'unknown';
          const price = sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0;
          revenueByPlan[planId] = (revenueByPlan[planId] || 0) + price;
        });
        setPlanRevenue(revenueByPlan);
        
        setCompletedSubs(completedSubscriptions);
      } else {
        toast.error('Failed to fetch subscription statistics');
      }
    } catch (error) {
      console.error('❌ Error fetching stats:', error);
      toast.error('Failed to fetch subscription statistics');
    } finally {
      setStatsLoading(false);
    }
  };

  // Auto-refresh stats and plans every 30 seconds for "real-time" updates
  useEffect(() => {
    fetchStats();
    fetchPlans();
    fetchSubscriptions(1);

    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing data...');
      fetchStats();
      fetchPlans();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, []); // Run on mount

  // Calculate Custom Revenue based on Month/Year/Range filter
  useEffect(() => {
    if (completedSubs.length > 0) {
      let filtered = [];
      const now = new Date();

      if (filterType === 'monthly') {
        filtered = completedSubs.filter(sub => {
          const d = new Date(sub.purchaseDate);
          return d.getMonth() === parseInt(filterMonth) && d.getFullYear() === parseInt(filterYear);
        });
      } else if (filterType === '3months') {
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        filtered = completedSubs.filter(sub => new Date(sub.purchaseDate) >= threeMonthsAgo);
      } else if (filterType === '6months') {
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
        filtered = completedSubs.filter(sub => new Date(sub.purchaseDate) >= sixMonthsAgo);
      }

      const total = filtered.reduce((sum, sub) => sum + (sub.planSnapshot?.price || sub.subscriptionPlan?.price || 0), 0);
      setCustomRevenue(total);
    } else {
      setCustomRevenue(0);
    }
  }, [filterMonth, filterYear, filterType, completedSubs]);

  const fetchPlans = async () => {
    try {
      setPlansLoading(true);
      const response = await subscriptionAPI.getPlans();
      
      if (response.data.success) {
        const allPlans = response.data.data;
        setPlans(allPlans);
        
        // Calculate stats from plans based on isActive field
        const activePlans = allPlans.filter(plan => plan.isActive === true).length;
        const inactivePlans = allPlans.filter(plan => plan.isActive === false).length;
        
        // Update stats with plan counts
        setStats(prev => ({
          ...prev,
          totalSubscriptions: allPlans.length,
          activeSubscriptions: activePlans,
          expiredSubscriptions: inactivePlans
        }));
      } else {
        toast.error('Failed to fetch subscription plans');
      }
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast.error('Failed to fetch subscription plans');
    } finally {
      setPlansLoading(false);
    }
  };

  const fetchSubscriptions = async (page = 1) => {
    try {
      setSubscriptionsLoading(true);
      const params = {
        ...filters,
        page,
        limit: subscriptionsPerPage
      };
      
      const response = await subscriptionAPI.getAllSubscriptions(params);
      
      if (response.data.success) {
        setSubscriptions(response.data.data);
        setTotalSubscriptions(response.data.count);
        setTotalPages(Math.ceil(response.data.count / subscriptionsPerPage));
        setCurrentPage(page);
      } else {
        toast.error('Failed to fetch subscriptions');
      }
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      toast.error('Failed to fetch subscriptions');
    } finally {
      setSubscriptionsLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const applyFilters = () => {
    fetchSubscriptions(1);
  };

  const resetFilters = () => {
    setFilters({
      userId: '',
      planId: '',
      status: '',
      paymentStatus: ''
    });
    fetchSubscriptions(1);
  };

  const handleCreatePlan = async () => {
    try {
      // Validate Plan Name first
      if (!planForm.planName || planForm.planName.trim() === '') {
        toast.error('Plan Name is required! Please scroll to the top and fill it.');
        return;
      }

      // Prepare data with proper types
      const cleanedFeatures = planForm.features
        .filter(f => f && f.title && f.title.trim() !== '')
        .map(f => ({
          title: f.title.trim(),
          description: f.description ? f.description.trim() : ''
        }));

      const submitData = {
        planName: planForm.planName.trim(),
        duration: parseInt(planForm.duration) || 30,
        price: parseFloat(planForm.price) || 0,
        monthlyCoins: parseInt(planForm.monthlyCoins) || 0,
        referralBonus: parseInt(planForm.referralBonus) || 0,
        features: cleanedFeatures,
        isActive: planForm.isActive
      };
      
      console.log('RAW planForm:', planForm);
      console.log('CLEANED features:', cleanedFeatures);
      console.log('FINAL submitData:', JSON.stringify(submitData, null, 2));
      
      const response = await subscriptionAPI.createPlan(submitData);
      
      console.log('Create plan response:', response);
      
      if (response.data.success) {
        toast.success('Subscription plan created successfully');
        setShowPlanModal(false);
        fetchPlans();
        resetPlanForm();
      } else {
        toast.error(response.data.message || 'Failed to create plan');
      }
    } catch (error) {
      console.error('Error creating plan:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      console.error('Error message:', error.message);
      
      const errorMsg = error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to create subscription plan';
      toast.error(errorMsg);
      
      // Show full error details in console
      if (error.response?.data) {
        console.error('FULL ERROR DATA:', JSON.stringify(error.response.data, null, 2));
      }
    }
  };

  const handleUpdatePlan = async () => {
    try {
      // Prepare data with proper types
      const submitData = {
        planName: planForm.planName,
        duration: parseInt(planForm.duration) || 30,
        price: parseFloat(planForm.price) || 0,
        monthlyCoins: parseInt(planForm.monthlyCoins) || 0,
        referralBonus: parseInt(planForm.referralBonus) || 0,
        features: planForm.features.filter(f => f.title), // Remove empty features
        isActive: planForm.isActive
      };
      
      const response = await subscriptionAPI.updatePlan(selectedPlan._id, submitData);
      
      if (response.data.success) {
        toast.success('Subscription plan updated successfully');
        setShowPlanModal(false);
        fetchPlans();
        resetPlanForm();
      } else {
        toast.error(response.data.message || 'Failed to update plan');
      }
    } catch (error) {
      console.error('Error updating plan:', error);
      toast.error(error.response?.data?.message || 'Failed to update subscription plan');
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Are you sure you want to delete this subscription plan?')) {
      return;
    }

    try {
      const response = await subscriptionAPI.deletePlan(planId);
      
      if (response.data.success) {
        toast.success('Subscription plan deleted successfully');
        fetchPlans();
      } else {
        toast.error(response.data.message || 'Failed to delete plan');
      }
    } catch (error) {
      console.error('Error deleting plan:', error);
      toast.error('Failed to delete subscription plan');
    }
  };

  const resetPlanForm = () => {
    setPlanForm({
      planName: '',
      duration: '30',
      price: '',
      monthlyCoins: '',
      referralBonus: '',
      features: [{ title: '', description: '' }],
      isActive: true
    });
    setSelectedPlan(null);
    setPlanModalMode('create');
  };

  const openPlanModal = (mode, plan = null) => {
    // Handle view mode separately
    if (mode === 'view' && plan) {
      setViewingPlan(plan);
      setShowPlanViewModal(true);
      return;
    }
    
    setPlanModalMode(mode);
    setSelectedPlan(plan);
    
    if (plan) {
      setPlanForm({
        planName: plan.planName || plan.name,
        duration: plan.duration,
        price: plan.price,
        monthlyCoins: plan.monthlyCoins || plan.monthlycoins,
        referralBonus: plan.referralBonus,
        features: plan.features || [{ title: '', description: '' }],
        isActive: plan.isActive
      });
    } else {
      resetPlanForm();
    }
    
    setShowPlanModal(true);
  };

  const openSubscriptionDetails = (subscription) => {
    setSelectedSubscription(subscription);
    setShowDetailModal(true);
  };

  useEffect(() => {
    fetchStats();
    fetchPlans();
    fetchSubscriptions();
  }, []);

  // Inline Styles
  const styles = {
    container: {
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      padding: '24px'
    },
    wrapper: {
      maxWidth: '1400px',
      margin: '0 auto'
    },
    header: {
      background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%)',
      borderRadius: '20px',
      padding: '32px',
      marginBottom: '24px',
      boxShadow: '0 20px 40px rgba(59, 130, 246, 0.3)'
    },
    headerContent: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '16px'
    },
    headerLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: '16px'
    },
    headerIcon: {
      width: '64px',
      height: '64px',
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: '16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    headerTitle: {
      fontSize: '28px',
      fontWeight: '700',
      color: 'white',
      margin: 0
    },
    headerSubtitle: {
      color: 'rgba(255,255,255,0.8)',
      margin: '4px 0 0 0',
      fontSize: '15px'
    },
    createBtn: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '14px 24px',
      backgroundColor: 'white',
      color: '#3b82f6',
      border: 'none',
      borderRadius: '12px',
      fontSize: '15px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '20px',
      marginBottom: '24px'
    },
    statCard: {
      backgroundColor: 'white',
      borderRadius: '16px',
      padding: '24px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      border: '2px solid #e2e8f0'
    },
    statCardHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '16px'
    },
    statIconBlue: {
      width: '56px',
      height: '56px',
      background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
      borderRadius: '14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)'
    },
    statIconGreen: {
      width: '56px',
      height: '56px',
      background: 'linear-gradient(135deg, #10b981, #059669)',
      borderRadius: '14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)'
    },
    statIconRed: {
      width: '56px',
      height: '56px',
      background: 'linear-gradient(135deg, #ef4444, #dc2626)',
      borderRadius: '14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)'
    },
    statIconYellow: {
      width: '56px',
      height: '56px',
      background: 'linear-gradient(135deg, #f59e0b, #d97706)',
      borderRadius: '14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 4px 15px rgba(245, 158, 11, 0.4)'
    },
    statLabel: {
      fontSize: '13px',
      fontWeight: '600',
      color: '#64748b',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      margin: '0 0 8px 0'
    },
    statValue: {
      fontSize: '36px',
      fontWeight: '700',
      color: '#1e293b',
      margin: 0
    },
    statSubtext: {
      fontSize: '13px',
      color: '#94a3b8',
      marginTop: '8px'
    },
    section: {
      backgroundColor: 'white',
      borderRadius: '20px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      overflow: 'hidden',
      marginBottom: '24px',
      border: '2px solid #e2e8f0'
    },
    sectionHeader: {
      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
      padding: '20px 28px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    sectionHeaderPink: {
      background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
      padding: '20px 28px'
    },
    sectionTitle: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    },
    sectionTitleText: {
      fontSize: '20px',
      fontWeight: '700',
      color: 'white',
      margin: 0
    },
    sectionContent: {
      padding: '28px'
    },
    plansGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
      gap: '24px'
    },
    planCard: {
      backgroundColor: '#fafbfc',
      borderRadius: '16px',
      border: '2px solid #e2e8f0',
      padding: '24px',
      transition: 'all 0.3s ease',
      position: 'relative'
    },
    planHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '20px'
    },
    planName: {
      fontSize: '20px',
      fontWeight: '700',
      color: '#1e293b',
      margin: '0 0 8px 0'
    },
    planPrice: {
      fontSize: '32px',
      fontWeight: '700',
      color: '#3b82f6'
    },
    planDuration: {
      color: '#64748b',
      fontSize: '14px'
    },
    planActions: {
      display: 'flex',
      gap: '8px'
    },
    editBtn: {
      padding: '8px',
      backgroundColor: '#eff6ff',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      color: '#3b82f6'
    },
    deleteBtn: {
      padding: '8px',
      backgroundColor: '#fef2f2',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      color: '#ef4444'
    },
    featureRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '12px 14px',
      borderRadius: '10px',
      marginBottom: '10px'
    },
    featureRowBlue: {
      backgroundColor: '#eff6ff'
    },
    featureRowGreen: {
      backgroundColor: '#ecfdf5'
    },
    featureRowPurple: {
      backgroundColor: '#f5f3ff'
    },
    featureLabel: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    featureIcon: {
      padding: '6px',
      borderRadius: '6px'
    },
    filterSection: {
      padding: '24px 28px',
      backgroundColor: '#f8fafc',
      borderBottom: '2px solid #e2e8f0'
    },
    filterGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '16px',
      marginBottom: '20px'
    },
    inputLabel: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '13px',
      fontWeight: '600',
      color: '#374151',
      marginBottom: '8px'
    },
    input: {
      width: '100%',
      padding: '12px 14px',
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      fontSize: '14px',
      outline: 'none',
      boxSizing: 'border-box'
    },
    select: {
      width: '100%',
      padding: '12px 14px',
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      fontSize: '14px',
      outline: 'none',
      backgroundColor: 'white',
      cursor: 'pointer',
      boxSizing: 'border-box'
    },
    filterBtnPrimary: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '12px 20px',
      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
      color: 'white',
      border: 'none',
      borderRadius: '10px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)'
    },
    filterBtnSecondary: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '12px 20px',
      backgroundColor: '#f1f5f9',
      color: '#475569',
      border: 'none',
      borderRadius: '10px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse'
    },
    th: {
      padding: '16px 20px',
      textAlign: 'left',
      fontSize: '12px',
      fontWeight: '700',
      color: '#64748b',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      backgroundColor: '#f8fafc'
    },
    td: {
      padding: '16px 20px'
    },
    userAvatar: {
      width: '40px',
      height: '40px',
      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontWeight: '700',
      fontSize: '14px'
    },
    badge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      padding: '6px 12px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'uppercase'
    },
    badgeActive: {
      backgroundColor: '#00FF00',
      color: '#000000'
    },
    badgeExpired: {
      backgroundColor: '#fee2e2',
      color: '#991b1b'
    },
    badgePending: {
      backgroundColor: '#FFFF00',
      color: '#000000'
    },
    viewBtn: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '13px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)'
    },
    pagination: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '20px 28px',
      backgroundColor: '#f8fafc',
      borderTop: '2px solid #e2e8f0'
    },
    modal: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      zIndex: 1060,
      backdropFilter: 'blur(4px)'
    },
    modalContent: {
      backgroundColor: 'white',
      borderRadius: '24px',
      maxWidth: '700px',
      width: '100%',
      maxHeight: '90vh',
      overflow: 'auto',
      boxShadow: '0 25px 50px rgba(0,0,0,0.25)'
    },
    modalHeader: {
      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
      padding: '24px 28px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky',
      top: 0,
      zIndex: 10
    },
    modalHeaderGreen: {
      background: 'linear-gradient(135deg, #10b981, #14b8a6)',
      padding: '24px 28px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'sticky',
      top: 0,
      zIndex: 10
    },
    modalBody: {
      padding: '28px'
    },
    modalFooter: {
      padding: '20px 28px',
      backgroundColor: '#f8fafc',
      borderTop: '2px solid #e2e8f0',
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '12px',
      position: 'sticky',
      bottom: 0
    },
    closeBtn: {
      padding: '8px',
      backgroundColor: 'rgba(255,255,255,0.2)',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      color: 'white'
    },
    cancelBtn: {
      padding: '12px 24px',
      backgroundColor: 'white',
      color: '#475569',
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer'
    },
    submitBtn: {
      padding: '12px 24px',
      background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
      color: 'white',
      border: 'none',
      borderRadius: '10px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)'
    },
    infoBox: {
      borderRadius: '16px',
      padding: '20px',
      marginBottom: '20px'
    },
    infoBoxBlue: {
      backgroundColor: '#f0f9ff',
      border: '2px solid #bae6fd'
    },
    infoBoxPurple: {
      backgroundColor: '#faf5ff',
      border: '2px solid #e9d5ff'
    },
    infoBoxGreen: {
      backgroundColor: '#ecfdf5',
      border: '2px solid #a7f3d0'
    },
    infoBoxOrange: {
      backgroundColor: '#fff7ed',
      border: '2px solid #fed7aa'
    },
    infoGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: '16px'
    },
    infoGrid3: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '16px'
    },
    infoItem: {
      backgroundColor: 'white',
      padding: '14px',
      borderRadius: '10px',
      border: '1px solid #e2e8f0'
    },
    infoLabel: {
      fontSize: '11px',
      fontWeight: '600',
      color: '#64748b',
      textTransform: 'uppercase',
      margin: '0 0 4px 0'
    },
    infoValue: {
      fontSize: '15px',
      fontWeight: '600',
      color: '#1e293b',
      margin: 0
    },
    loadingSpinner: {
      width: '48px',
      height: '48px',
      border: '4px solid #e2e8f0',
      borderTopColor: '#3b82f6',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite',
      margin: '0 auto'
    },
    emptyIcon: {
      width: '80px',
      height: '80px',
      backgroundColor: '#f1f5f9',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto 16px auto'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.wrapper}>
        
        {/* Header Section */}
        <div style={styles.header}>
          <div style={styles.headerContent}>
            <div style={styles.headerLeft}>
              <div style={styles.headerIcon}>
                <FiPackage style={{ width: '32px', height: '32px', color: 'white' }} />
              </div>
              <div>
                <h1 style={styles.headerTitle}>Subscription Management</h1>
                <p style={styles.headerSubtitle}>Manage App User subscription plans and monitor active subscriptions</p>
              </div>
            </div>
            <button onClick={() => openPlanModal('create')} style={styles.createBtn}>
              <FiPlus style={{ width: '20px', height: '20px' }} />
              Create New Plan
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="row g-0 mb-4">
          {/* Total Plans */}
          <div className="col-md-3">
            <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#8b5cf6' }}>
              <div className="card-body p-2 text-white">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <FiPackage size={20} />
                  </div>
                </div>
                <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.totalSubscriptions || 0}</h3>
                <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Plans</p>
              </div>
            </div>
          </div>

          {/* Active Plans */}
          <div className="col-md-3">
            <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#10b981' }}>
              <div className="card-body p-2 text-white">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <FiCheckCircle size={20} />
                  </div>
                </div>
                <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.activeSubscriptions || 0}</h3>
                <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Active Plans</p>
              </div>
            </div>
          </div>

          {/* Inactive Plans */}
          <div className="col-md-3">
            <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#ef4444' }}>
              <div className="card-body p-2 text-white">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <FiXCircle size={20} />
                  </div>
                </div>
                <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.expiredSubscriptions || 0}</h3>
                <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Inactive Plans</p>
              </div>
            </div>
          </div>

          {/* Total Revenue */}
          <div className="col-md-3">
            <div className="card border-0 shadow-sm h-100" style={{ backgroundColor: '#f59e0b' }}>
              <div className="card-body p-2 text-white">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <FiDollarSign size={20} />
                  </div>
                </div>
                <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>₹{stats.pendingPayments?.toLocaleString('en-IN') || 0}</h3>
                <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Revenue</p>
              </div>
            </div>
          </div>
        </div>        {/* Quick Stats Row */}
        <div className="row g-1 mb-4">
          <div className="col-md-6">
            <div className="card border-0 shadow-sm" style={{ backgroundColor: '#2563eb', borderRadius: '12px' }}>
              <div className="card-body p-3 text-white d-flex align-items-center justify-content-between">
                <div>
                  <p className="mb-0 small opacity-75">Today's Revenue</p>
                  <h4 className="fw-bold mb-0">₹{stats.revenueToday?.toLocaleString('en-IN') || 0}</h4>
                </div>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '10px', borderRadius: '10px' }}>
                  <FiClock size={24} />
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card border-0 shadow-sm" style={{ backgroundColor: '#10b981', borderRadius: '12px' }}>
              <div className="card-body p-3 text-white d-flex align-items-center justify-content-between">
                <div>
                  <p className="mb-0 small opacity-75">Yearly Revenue</p>
                  <h4 className="fw-bold mb-0">₹{stats.revenueYearly?.toLocaleString('en-IN') || 0}</h4>
                </div>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '10px', borderRadius: '10px' }}>
                  <FiActivity size={24} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Professional Revenue Filter Section */}
        <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '15px', background: 'linear-gradient(135deg, #1e293b, #0f172a)' }}>
          <div className="card-body p-4">
            <div className="row align-items-center">
              <div className="col-lg-4 mb-3 mb-lg-0">
                <h5 className="text-white fw-bold mb-1">
                  <FiActivity className="me-2 text-primary" />
                  Period-Wise Revenue
                </h5>
                <p className="text-white-50 small mb-0">Deep dive into monthly financial performance</p>
              </div>
              <div className="col-lg-5 mb-3 mb-lg-0">
                <div className="d-flex gap-2">
                  <select 
                    className="form-select bg-dark border-secondary text-white"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    style={{ borderRadius: '10px', minWidth: '130px' }}
                  >
                    <option value="monthly">By Month</option>
                    <option value="3months">Last 3 Months</option>
                    <option value="6months">Last 6 Months</option>
                  </select>

                  {/* Always show Month and Year selects, but disable them if range filter is active */}
                  <select 
                    className={`form-select bg-dark border-secondary text-white ${filterType !== 'monthly' ? 'opacity-50' : ''}`}
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    disabled={filterType !== 'monthly'}
                    style={{ borderRadius: '10px' }}
                  >
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                      <option key={i} value={i}>{m}</option>
                    ))}
                  </select>
                  <select 
                    className={`form-select bg-dark border-secondary text-white ${filterType !== 'monthly' ? 'opacity-50' : ''}`}
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    disabled={filterType !== 'monthly'}
                    style={{ borderRadius: '10px' }}
                  >
                    {[2024, 2025, 2026].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="col-lg-3 text-lg-end">
                <div className="p-3 rounded-4" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                  <p className="text-primary small fw-bold mb-0 opacity-75">Filtered Revenue</p>
                  <h3 className="text-primary fw-bold mb-0">₹{customRevenue.toLocaleString('en-IN')}</h3>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <div style={styles.sectionTitle}>
              <FiStar style={{ width: '24px', height: '24px', color: 'white' }} />
              <h2 style={styles.sectionTitleText}>Subscription Plans</h2>
            </div>
            <button onClick={fetchPlans} style={{ ...styles.filterBtnSecondary, backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}>
              <FiRefreshCw style={{ width: '16px', height: '16px' }} />
              Refresh
            </button>
          </div>

          <div style={styles.sectionContent}>
            {plansLoading ? (
              <div style={{ textAlign: 'center', padding: '48px' }}>
                <div style={styles.loadingSpinner}></div>
                <p style={{ color: '#64748b', marginTop: '16px', fontSize: '15px' }}>Loading subscription plans...</p>
              </div>
            ) : plans.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px' }}>
                <div style={styles.emptyIcon}>
                  <FiPackage style={{ width: '40px', height: '40px', color: '#94a3b8' }} />
                </div>
                <p style={{ color: '#64748b', fontSize: '16px', fontWeight: '500', marginBottom: '16px' }}>No subscription plans found</p>
                <button onClick={() => openPlanModal('create')} style={styles.viewBtn}>
                  Create Your First Plan
                </button>
              </div>
            ) : (
              <div style={styles.plansGrid}>
                {plans.map((plan) => (
                  <div key={plan._id} style={styles.planCard}>
                    <div style={styles.planHeader}>
                      <div>
                        <h3 style={styles.planName}>{plan.planName}</h3>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                          <span style={styles.planPrice}>₹{plan.price}</span>
                          <span style={styles.planDuration}>/ {plan.duration} days ({convertDaysToMonths(plan.duration)} months)</span>
                        </div>
                      </div>
                      <div style={styles.planActions}>
                        <button onClick={() => openPlanModal('edit', plan)} style={styles.editBtn} title="Edit Plan">
                          <FiEdit style={{ width: '18px', height: '18px' }} />
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                      <div style={{ ...styles.featureRow, ...styles.featureRowBlue }}>
                        <div style={styles.featureLabel}>
                          <div style={{ ...styles.featureIcon, backgroundColor: '#dbeafe' }}>
                            <FiCalendar style={{ width: '18px', height: '18px', color: '#3b82f6' }} />
                          </div>
                          <span style={{ fontSize: '14px', fontWeight: '500', color: '#475569' }}>Duration</span>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#3b82f6' }}>{plan.duration} Days ({convertDaysToMonths(plan.duration)} Months)</span>
                      </div>

                      <div style={{ ...styles.featureRow, background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
                        <div style={styles.featureLabel}>
                          <div style={{ ...styles.featureIcon, backgroundColor: '#fcd34d' }}>
                            <span style={{ fontSize: '16px' }}>🪙</span>
                          </div>
                          <span style={{ fontSize: '14px', fontWeight: '500', color: '#92400e' }}>Monthly Coins</span>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#b45309' }}>{plan.monthlyCoins || plan.monthlycoins || 0}</span>
                      </div>

                      <div style={{ ...styles.featureRow, ...styles.featureRowPurple }}>
                        <div style={styles.featureLabel}>
                          <div style={{ ...styles.featureIcon, backgroundColor: '#ede9fe' }}>
                            <FiGift style={{ width: '18px', height: '18px', color: '#8b5cf6' }} />
                          </div>
                          <span style={{ fontSize: '14px', fontWeight: '500', color: '#475569' }}>Referral Bonus</span>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#8b5cf6' }}>{plan.referralBonus}</span>
                      </div>

                      <div style={{ ...styles.featureRow, background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)', border: '1px solid #86efac' }}>
                        <div style={styles.featureLabel}>
                          <div style={{ ...styles.featureIcon, backgroundColor: '#4ade80' }}>
                            <FiDollarSign style={{ width: '18px', height: '18px', color: '#064e3b' }} />
                          </div>
                          <span style={{ fontSize: '14px', fontWeight: '700', color: '#064e3b' }}>Total Revenue</span>
                        </div>
                        <span style={{ fontSize: '16px', fontWeight: '800', color: '#166534' }}>₹{(planRevenue[plan._id] || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>

                    <div style={{ paddingTop: '16px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        backgroundColor: plan.isActive ? '#dcfce7' : '#f1f5f9',
                        color: plan.isActive ? '#166534' : '#64748b',
                        border: `2px solid ${plan.isActive ? '#bbf7d0' : '#e2e8f0'}`
                      }}>
                        <FiCheckCircle style={{ width: '14px', height: '14px' }} />
                        {plan.isActive ? 'Active Plan' : 'Inactive'}
                      </span>
                      <button 
                        onClick={() => openPlanModal('view', plan)} 
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 16px',
                          background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)'
                        }}
                        title="View Plan Details"
                      >
                        <FiEye style={{ width: '14px', height: '14px' }} />
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* App User Subscriptions Section */}
        <div style={styles.section}>
          <div style={styles.sectionHeaderPink}>
            <div style={styles.sectionTitle}>
              <FiUsers style={{ width: '24px', height: '24px', color: 'white' }} />
              <div>
                <h2 style={styles.sectionTitleText}>App User Subscriptions</h2>
                <p style={{ color: 'rgba(255,255,255,0.8)', margin: '4px 0 0 0', fontSize: '14px' }}>
                  Monitor and manage all app user subscriptions
                </p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div style={styles.filterSection}>
            <div style={styles.filterGrid}>
              <div>
                <label style={styles.inputLabel}>
                  <FiSearch style={{ width: '14px', height: '14px' }} />
                  User ID
                </label>
                <input
                  type="text"
                  value={filters.userId}
                  onChange={(e) => handleFilterChange('userId', e.target.value)}
                  placeholder="Search by user ID"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.inputLabel}>
                  <FiPackage style={{ width: '14px', height: '14px' }} />
                  Plan
                </label>
                <select value={filters.planId} onChange={(e) => handleFilterChange('planId', e.target.value)} style={styles.select}>
                  <option value="">All Plans</option>
                  {plans.map(plan => (
                    <option key={plan._id} value={plan._id}>{plan.planName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.inputLabel}>
                  <FiActivity style={{ width: '14px', height: '14px' }} />
                  Status
                </label>
                <select value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)} style={styles.select}>
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label style={styles.inputLabel}>
                  <FiDollarSign style={{ width: '14px', height: '14px' }} />
                  Payment Status
                </label>
                <select value={filters.paymentStatus} onChange={(e) => handleFilterChange('paymentStatus', e.target.value)} style={styles.select}>
                  <option value="">All Payments</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={applyFilters} style={styles.filterBtnPrimary}>
                <FiFilter style={{ width: '16px', height: '16px' }} />
                Apply Filters
              </button>
              <button onClick={resetFilters} style={styles.filterBtnSecondary}>
                <FiRefreshCw style={{ width: '16px', height: '16px' }} />
                Reset
              </button>
            </div>
          </div>

          {/* Subscriptions Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={{ ...styles.th, width: '60px', textAlign: 'center' }}>S.No</th>
                  <th style={styles.th}>User Details</th>
                  <th style={styles.th}>Plan</th>
                  <th style={styles.th}>Amount</th>
                  <th style={styles.th}>Monthly Coins</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Payment</th>
                  <th style={styles.th}>Start Date</th>
                  <th style={styles.th}>End Date</th>
                  <th style={{ ...styles.th, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscriptionsLoading ? (
                  <tr>
                    <td colSpan="10" style={{ padding: '48px', textAlign: 'center' }}>
                      <div style={styles.loadingSpinner}></div>
                      <p style={{ color: '#64748b', marginTop: '16px' }}>Loading subscriptions...</p>
                    </td>
                  </tr>
                ) : subscriptions.length === 0 ? (
                  <tr>
                    <td colSpan="10" style={{ padding: '48px', textAlign: 'center' }}>
                      <div style={{ ...styles.emptyIcon, width: '64px', height: '64px' }}>
                        <FiPackage style={{ width: '32px', height: '32px', color: '#94a3b8' }} />
                      </div>
                      <p style={{ color: '#64748b', fontSize: '16px', fontWeight: '500' }}>No subscriptions found</p>
                      <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '4px' }}>Try adjusting your filters</p>
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((subscription, index) => (
                    <tr key={subscription._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ ...styles.td, textAlign: 'center' }}>
                        <span style={{ padding: '4px 10px', background: '#f1f5f9', borderRadius: '4px', fontWeight: '600', fontSize: '12px', border: '1px solid #e2e8f0' }}>{index + 1}</span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={styles.userAvatar}>
                            {subscription.appUser?.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b', margin: 0 }}>
                              {subscription.appUser?.name || 'Unknown User'}
                            </p>
                            <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>
                              {subscription.appUser?.email || 'No email'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <p style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b', margin: 0 }}>
                          {subscription.subscriptionPlan?.planName || subscription.planSnapshot?.planName || 'N/A'}
                        </p>
                        <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>
                          {subscription.planSnapshot?.duration || subscription.subscriptionPlan?.duration || 0} days ({convertDaysToMonths(subscription.planSnapshot?.duration || subscription.subscriptionPlan?.duration || 0)} months)
                        </p>
                      </td>
                      <td style={styles.td}>
                        <p style={{ fontSize: '14px', fontWeight: '700', color: '#10b981', margin: 0 }}>
                          ₹{subscription.planSnapshot?.price || subscription.subscriptionPlan?.price || 0}
                        </p>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ 
                            padding: '6px 12px', 
                            background: 'linear-gradient(135deg, #fef3c7, #fde68a)', 
                            borderRadius: '8px', 
                            fontSize: '14px', 
                            fontWeight: '700', 
                            color: '#b45309',
                            border: '1px solid #fcd34d'
                          }}>
                            🪙 {subscription.planSnapshot?.monthlyCoins || subscription.subscriptionPlan?.monthlyCoins || 0}
                          </span>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.badge,
                          ...(subscription.status === 'active' ? styles.badgeActive : subscription.status === 'expired' ? styles.badgeExpired : {})
                        }}>
                          {subscription.status === 'active' && <FiCheckCircle style={{ width: '12px', height: '12px' }} />}
                          {subscription.status === 'expired' && <FiXCircle style={{ width: '12px', height: '12px' }} />}
                          {subscription.status}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.badge,
                          ...(subscription.paymentStatus === 'completed' ? styles.badgeActive : subscription.paymentStatus === 'pending' ? styles.badgePending : styles.badgeExpired)
                        }}>
                          {subscription.paymentStatus}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <p style={{ fontSize: '14px', fontWeight: '500', color: '#1e293b', margin: 0 }}>
                          {format(new Date(subscription.startDate), 'MMM dd, yyyy')}
                        </p>
                      </td>
                      <td style={styles.td}>
                        <p style={{ fontSize: '14px', fontWeight: '500', color: '#1e293b', margin: 0 }}>
                          {format(new Date(subscription.endDate), 'MMM dd, yyyy')}
                        </p>
                      </td>
                      <td style={{ ...styles.td, textAlign: 'center' }}>
                        <button onClick={() => openSubscriptionDetails(subscription)} style={styles.viewBtn}>
                          <FiEye style={{ width: '14px', height: '14px' }} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={styles.pagination}>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
                Showing <strong style={{ color: '#3b82f6' }}>{(currentPage - 1) * subscriptionsPerPage + 1}</strong> to{' '}
                <strong style={{ color: '#3b82f6' }}>{Math.min(currentPage * subscriptionsPerPage, totalSubscriptions)}</strong> of{' '}
                <strong style={{ color: '#3b82f6' }}>{totalSubscriptions}</strong> subscriptions
              </p>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button
                  onClick={() => fetchSubscriptions(currentPage - 1)}
                  disabled={currentPage === 1}
                  style={{
                    padding: '10px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    backgroundColor: 'white',
                    color: currentPage === 1 ? '#cbd5e1' : '#475569',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                  }}
                >
                  ← Previous
                </button>
                <span style={{
                  padding: '10px 18px',
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  borderRadius: '8px',
                  fontWeight: '700',
                  fontSize: '14px'
                }}>
                  {currentPage}
                </span>
                <span style={{ color: '#94a3b8', fontWeight: '500' }}>of</span>
                <span style={{
                  padding: '10px 18px',
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  borderRadius: '8px',
                  fontWeight: '700',
                  fontSize: '14px'
                }}>
                  {totalPages}
                </span>
                <button
                  onClick={() => fetchSubscriptions(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  style={{
                    padding: '10px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    backgroundColor: 'white',
                    color: currentPage === totalPages ? '#cbd5e1' : '#475569',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                  }}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Plan Modal */}
      {showPlanModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ padding: '10px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '10px' }}>
                  <FiPackage style={{ width: '24px', height: '24px', color: 'white' }} />
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'white', margin: 0 }}>
                  {planModalMode === 'create' ? 'Create New Subscription Plan' : 'Edit Subscription Plan'}
                </h3>
              </div>
              <button onClick={() => setShowPlanModal(false)} style={styles.closeBtn}>
                <FiX style={{ width: '20px', height: '20px' }} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '24px' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={styles.inputLabel}>
                    <FiStar style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    value={planForm.planName}
                    onChange={(e) => setPlanForm({...planForm, planName: e.target.value})}
                    placeholder="e.g., Premium Plan, Gold Plan"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.inputLabel}>
                    <FiCalendar style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
                    Duration (days) *
                  </label>
                  <input
                    type="number"
                    value={planForm.duration || ''}
                    onChange={(e) => setPlanForm({...planForm, duration: e.target.value})}
                    placeholder="30"
                    min="1"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.inputLabel}>
                    <FiDollarSign style={{ width: '16px', height: '16px', color: '#10b981' }} />
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    value={planForm.price}
                    onChange={(e) => setPlanForm({...planForm, price: e.target.value})}
                    placeholder="999"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.inputLabel}>
                    <FiDollarSign style={{ width: '16px', height: '16px', color: '#10b981' }} />
                    Monthly coins *
                  </label>
                  <input
                    type="number"
                    value={planForm.monthlyCoins}
                    onChange={(e) => setPlanForm({...planForm, monthlyCoins: e.target.value})}
                    placeholder="100"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.inputLabel}>
                    <FiGift style={{ width: '16px', height: '16px', color: '#8b5cf6' }} />
                    Referral Bonus *
                  </label>
                  <input
                    type="number"
                    value={planForm.referralBonus}
                    onChange={(e) => setPlanForm({...planForm, referralBonus: e.target.value})}
                    placeholder="50"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={planForm.isActive}
                    onChange={(e) => setPlanForm({...planForm, isActive: e.target.checked})}
                    style={{ width: '20px', height: '20px', accentColor: '#10b981' }}
                  />
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>Active Plan</span>
                </label>
              </div>

              <div style={{ borderTop: '2px solid #e2e8f0', paddingTop: '24px' }}>
                <label style={{ ...styles.inputLabel, marginBottom: '16px' }}>
                  <FiCheck style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
                  Plan Features (Optional)
                </label>
                {planForm.features.map((feature, index) => (
                  <div key={index} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '12px', marginBottom: '12px' }}>
                    <input
                      type="text"
                      value={feature.title}
                      onChange={(e) => {
                        const newFeatures = [...planForm.features];
                        newFeatures[index].title = e.target.value;
                        setPlanForm({...planForm, features: newFeatures});
                      }}
                      placeholder="Feature title"
                      style={{ ...styles.input, width: 'auto' }}
                    />
                    <input
                      type="text"
                      value={feature.description}
                      onChange={(e) => {
                        const newFeatures = [...planForm.features];
                        newFeatures[index].description = e.target.value;
                        setPlanForm({...planForm, features: newFeatures});
                      }}
                      placeholder="Feature description"
                      style={{ ...styles.input, width: 'auto' }}
                    />
                    {planForm.features.length > 1 && (
                      <button
                        onClick={() => {
                          const newFeatures = planForm.features.filter((_, i) => i !== index);
                          setPlanForm({...planForm, features: newFeatures});
                        }}
                        style={styles.deleteBtn}
                      >
                        <FiTrash2 style={{ width: '18px', height: '18px' }} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => setPlanForm({
                    ...planForm,
                    features: [...planForm.features, { title: '', description: '' }]
                  })}
                  style={{ ...styles.editBtn, display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 16px' }}
                >
                  <FiPlus style={{ width: '16px', height: '16px' }} />
                  Add Feature
                </button>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button onClick={() => setShowPlanModal(false)} style={styles.cancelBtn}>Cancel</button>
              <button onClick={planModalMode === 'create' ? handleCreatePlan : handleUpdatePlan} style={styles.submitBtn}>
                {planModalMode === 'create' ? '✨ Create Plan' : '💾 Update Plan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Detail Modal */}
      {showDetailModal && selectedSubscription && (
        <div className="sub-detail-modal" style={styles.modal}>
          <div className="sub-detail-modal-content" style={{ ...styles.modalContent, maxWidth: '800px' }}>
            <div className="sub-detail-modal-header" style={styles.modalHeaderGreen}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="header-icon" style={{ padding: '10px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '10px' }}>
                  <FiEye style={{ width: '24px', height: '24px', color: 'white' }} />
                </div>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'white', margin: 0 }}>
                    Subscription Details
                  </h3>
                  <p style={{ color: 'rgba(255,255,255,0.8)', margin: '4px 0 0 0', fontSize: '13px' }}>
                    Complete subscription information
                  </p>
                </div>
              </div>
              <button onClick={() => setShowDetailModal(false)} style={styles.closeBtn}>
                <FiX style={{ width: '20px', height: '20px' }} />
              </button>
            </div>

            <div className="sub-detail-modal-body" style={styles.modalBody}>
              {/* User Info */}
              <div className="sub-info-box" style={{ ...styles.infoBox, ...styles.infoBoxBlue }}>
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiUsers style={{ width: '18px', height: '18px', color: '#3b82f6' }} />
                  User Information
                </h4>
                <div className="sub-info-grid-2" style={styles.infoGrid}>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Name</p>
                    <p className="sub-info-value" style={styles.infoValue}>{selectedSubscription.appUser?.name || 'N/A'}</p>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Email</p>
                    <p className="sub-info-value" style={styles.infoValue}>{selectedSubscription.appUser?.email || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Plan Info */}
              <div className="sub-info-box" style={{ ...styles.infoBox, ...styles.infoBoxPurple }}>
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiPackage style={{ width: '18px', height: '18px', color: '#8b5cf6' }} />
                  Plan Details
                </h4>
                <div className="sub-info-grid-3" style={styles.infoGrid3}>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Plan Name</p>
                    <p className="sub-info-value" style={{ ...styles.infoValue, fontWeight: '700' }}>{selectedSubscription.subscriptionPlan?.planName || selectedSubscription.planSnapshot?.planName || 'N/A'}</p>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Duration</p>
                    <p className="sub-info-value" style={{ ...styles.infoValue, fontWeight: '700' }}>{selectedSubscription.planSnapshot?.duration || 0} Days ({convertDaysToMonths(selectedSubscription.planSnapshot?.duration || 0)} Months)</p>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Amount Paid</p>
                    <p className="sub-info-value" style={{ ...styles.infoValue, fontWeight: '700', color: '#10b981' }}>₹{selectedSubscription.planSnapshot?.price || 0}</p>
                  </div>
                </div>
                
                {/* Monthly Coins & Referral Bonus Row */}
                <div className="sub-coins-grid" style={{ ...styles.infoGrid, marginTop: '16px' }}>
                  <div className="sub-info-item" style={{ ...styles.infoItem, background: 'linear-gradient(135deg, #fef3c7, #fde68a)', border: '2px solid #fcd34d' }}>
                    <p className="sub-info-label" style={{ ...styles.infoLabel, color: '#92400e' }}>🪙 Monthly Coins</p>
                    <p className="sub-info-value" style={{ ...styles.infoValue, fontWeight: '700', color: '#b45309', fontSize: '20px' }}>
                      {selectedSubscription.planSnapshot?.monthlyCoins || selectedSubscription.subscriptionPlan?.monthlyCoins || 0}
                    </p>
                  </div>
                  <div className="sub-info-item" style={{ ...styles.infoItem, background: 'linear-gradient(135deg, #f3e8ff, #e9d5ff)', border: '2px solid #d8b4fe' }}>
                    <p className="sub-info-label" style={{ ...styles.infoLabel, color: '#7c3aed' }}>🎁 Referral Bonus</p>
                    <p className="sub-info-value" style={{ ...styles.infoValue, fontWeight: '700', color: '#7c3aed', fontSize: '20px' }}>
                      {selectedSubscription.planSnapshot?.referralBonus || selectedSubscription.subscriptionPlan?.referralBonus || 0}
                    </p>
                  </div>
                </div>
              </div>

              {/* Status Info */}
              <div className="sub-info-box" style={{ ...styles.infoBox, ...styles.infoBoxGreen }}>
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiCheckCircle style={{ width: '18px', height: '18px', color: '#10b981' }} />
                  Payment & Status
                </h4>
                <div className="sub-info-grid-3" style={styles.infoGrid3}>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={{ ...styles.infoLabel, marginBottom: '8px' }}>Subscription Status</p>
                    <span style={{
                      ...styles.badge,
                      ...(selectedSubscription.status === 'active' ? styles.badgeActive : styles.badgeExpired)
                    }}>
                      {selectedSubscription.status}
                    </span>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={{ ...styles.infoLabel, marginBottom: '8px' }}>Payment Status</p>
                    <span style={{
                      ...styles.badge,
                      ...(selectedSubscription.paymentStatus === 'completed' ? styles.badgeActive : styles.badgePending)
                    }}>
                      {selectedSubscription.paymentStatus}
                    </span>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Payment Method</p>
                    <p className="sub-info-value" style={{ ...styles.infoValue, textTransform: 'capitalize' }}>{selectedSubscription.paymentMethod || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Coins Tracking */}
              {/* <div style={{ ...styles.infoBox, background: 'linear-gradient(135deg, #e0f2fe, #bae6fd)', border: '2px solid #7dd3fc' }}>
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  🪙 Coins Tracking
                </h4>
                <div style={styles.infoGrid3}>
                  <div style={{ ...styles.infoItem, textAlign: 'center' }}>
                    <p style={{ ...styles.infoLabel, marginBottom: '8px' }}>Total Allocated</p>
                    <p style={{ ...styles.infoValue, fontWeight: '700', color: '#059669', fontSize: '24px' }}>
                      {selectedSubscription.totalCoinsAllocated || 0}
                    </p>
                  </div>
                  <div style={{ ...styles.infoItem, textAlign: 'center' }}>
                    <p style={{ ...styles.infoLabel, marginBottom: '8px' }}>Used</p>
                    <p style={{ ...styles.infoValue, fontWeight: '700', color: '#dc2626', fontSize: '24px' }}>
                      {selectedSubscription.coinsUsed || 0}
                    </p>
                  </div>
                  <div style={{ ...styles.infoItem, textAlign: 'center' }}>
                    <p style={{ ...styles.infoLabel, marginBottom: '8px' }}>Remaining</p>
                    <p style={{ ...styles.infoValue, fontWeight: '700', color: '#2563eb', fontSize: '24px' }}>
                      {selectedSubscription.coinsRemaining || 0}
                    </p>
                  </div>
                </div>
              </div> */}

              {/* Timeline */}
              <div className="sub-info-box" style={{ ...styles.infoBox, ...styles.infoBoxOrange }}>
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiCalendar style={{ width: '18px', height: '18px', color: '#f97316' }} />
                  Timeline
                </h4>
                <div className="sub-info-grid-3" style={styles.infoGrid3}>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Purchase Date</p>
                    <p className="sub-info-value" style={styles.infoValue}>{format(new Date(selectedSubscription.purchaseDate), 'MMM dd, yyyy')}</p>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>Start Date</p>
                    <p className="sub-info-value" style={styles.infoValue}>{format(new Date(selectedSubscription.startDate), 'MMM dd, yyyy')}</p>
                  </div>
                  <div className="sub-info-item" style={styles.infoItem}>
                    <p className="sub-info-label" style={styles.infoLabel}>End Date</p>
                    <p className="sub-info-value" style={styles.infoValue}>{format(new Date(selectedSubscription.endDate), 'MMM dd, yyyy')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="sub-detail-modal-footer" style={styles.modalFooter}>
              <button onClick={() => setShowDetailModal(false)} style={styles.submitBtn}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan View Modal */}
      {showPlanViewModal && viewingPlan && (
        <div style={styles.modal}>
          <div style={{ ...styles.modalContent, maxWidth: '600px' }}>
            <div style={{ 
              background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', 
              padding: '24px 28px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'sticky',
              top: 0,
              zIndex: 10
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ padding: '10px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '10px' }}>
                  <FiStar style={{ width: '24px', height: '24px', color: 'white' }} />
                </div>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'white', margin: 0 }}>
                    {viewingPlan.planName}
                  </h3>
                  <p style={{ color: 'rgba(255,255,255,0.8)', margin: '4px 0 0 0', fontSize: '13px' }}>
                    Subscription Plan Details
                  </p>
                </div>
              </div>
              <button onClick={() => setShowPlanViewModal(false)} style={styles.closeBtn}>
                <FiX style={{ width: '20px', height: '20px' }} />
              </button>
            </div>

            <div style={styles.modalBody}>
              {/* Price & Duration */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                gap: '24px', 
                marginBottom: '24px',
                flexWrap: 'wrap'
              }}>
                <div style={{ 
                  textAlign: 'center', 
                  padding: '20px 32px', 
                  background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)', 
                  borderRadius: '16px',
                  border: '2px solid #a7f3d0',
                  minWidth: '140px'
                }}>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#059669', margin: '0 0 8px 0', textTransform: 'uppercase' }}>Price</p>
                  <p style={{ fontSize: '32px', fontWeight: '700', color: '#047857', margin: 0 }}>₹{viewingPlan.price}</p>
                </div>
                <div style={{ 
                  textAlign: 'center', 
                  padding: '20px 32px', 
                  background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', 
                  borderRadius: '16px',
                  border: '2px solid #93c5fd',
                  minWidth: '140px'
                }}>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#2563eb', margin: '0 0 8px 0', textTransform: 'uppercase' }}>Duration</p>
                  <p style={{ fontSize: '32px', fontWeight: '700', color: '#1d4ed8', margin: 0 }}>{viewingPlan.duration}</p>
                  <p style={{ fontSize: '14px', color: '#3b82f6', margin: '4px 0 0 0' }}>Days ({convertDaysToMonths(viewingPlan.duration)} Months)</p>
                </div>
              </div>

              {/* Monthly Coins & Referral Bonus */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                <div style={{ 
                  padding: '20px', 
                  background: 'linear-gradient(135deg, #fef3c7, #fde68a)', 
                  borderRadius: '16px',
                  border: '2px solid #fcd34d',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '28px', marginBottom: '8px' }}>🪙</div>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#92400e', margin: '0 0 8px 0', textTransform: 'uppercase' }}>Monthly Coins</p>
                  <p style={{ fontSize: '28px', fontWeight: '700', color: '#b45309', margin: 0 }}>
                    {viewingPlan.monthlyCoins || viewingPlan.monthlycoins || 0}
                  </p>
                </div>
                <div style={{ 
                  padding: '20px', 
                  background: 'linear-gradient(135deg, #f3e8ff, #e9d5ff)', 
                  borderRadius: '16px',
                  border: '2px solid #d8b4fe',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '28px', marginBottom: '8px' }}>🎁</div>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#7c3aed', margin: '0 0 8px 0', textTransform: 'uppercase' }}>Referral Bonus</p>
                  <p style={{ fontSize: '28px', fontWeight: '700', color: '#7c3aed', margin: 0 }}>
                    {viewingPlan.referralBonus || 0}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                padding: '16px', 
                background: viewingPlan.isActive ? '#dcfce7' : '#f1f5f9',
                borderRadius: '12px',
                border: `2px solid ${viewingPlan.isActive ? '#bbf7d0' : '#e2e8f0'}`,
                marginBottom: '24px'
              }}>
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  color: viewingPlan.isActive ? '#166534' : '#64748b'
                }}>
                  {viewingPlan.isActive ? (
                    <><FiCheckCircle style={{ width: '18px', height: '18px' }} /> Active Plan</>
                  ) : (
                    <><FiXCircle style={{ width: '18px', height: '18px' }} /> Inactive Plan</>
                  )}
                </span>
              </div>

              {/* Features */}
              {viewingPlan.features && viewingPlan.features.length > 0 && viewingPlan.features.some(f => f.title) && (
                <div style={{ 
                  padding: '20px', 
                  background: '#f8fafc', 
                  borderRadius: '12px',
                  border: '2px solid #e2e8f0'
                }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FiCheck style={{ width: '16px', height: '16px', color: '#10b981' }} />
                    Plan Features
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {viewingPlan.features.filter(f => f.title).map((feature, idx) => (
                      <div key={idx} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        gap: '12px',
                        padding: '12px',
                        background: 'white',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0'
                      }}>
                        <div style={{ 
                          padding: '6px', 
                          backgroundColor: '#dcfce7', 
                          borderRadius: '50%',
                          flexShrink: 0
                        }}>
                          <FiCheck style={{ width: '14px', height: '14px', color: '#16a34a' }} />
                        </div>
                        <div>
                          <p style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b', margin: 0 }}>{feature.title}</p>
                          {feature.description && (
                            <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>{feature.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Created/Updated Info */}
              {(viewingPlan.createdAt || viewingPlan.updatedAt) && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '20px' }}>
                  {viewingPlan.createdAt && (
                    <div style={{ ...styles.infoItem, textAlign: 'center' }}>
                      <p style={styles.infoLabel}>Created At</p>
                      <p style={styles.infoValue}>{format(new Date(viewingPlan.createdAt), 'MMM dd, yyyy')}</p>
                    </div>
                  )}
                  {viewingPlan.updatedAt && (
                    <div style={{ ...styles.infoItem, textAlign: 'center' }}>
                      <p style={styles.infoLabel}>Last Updated</p>
                      <p style={styles.infoValue}>{format(new Date(viewingPlan.updatedAt), 'MMM dd, yyyy')}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={styles.modalFooter}>
              <button 
                onClick={() => {
                  setShowPlanViewModal(false);
                  openPlanModal('edit', viewingPlan);
                }} 
                style={{ ...styles.cancelBtn, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FiEdit style={{ width: '16px', height: '16px' }} />
                Edit Plan
              </button>
              <button onClick={() => setShowPlanViewModal(false)} style={styles.submitBtn}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSS Animation Keyframes */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default NewSubscriptions;
