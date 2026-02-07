import SecuritySettings from '../SecuritySettings';
import SettingsPage from '../shared/SettingsPage';
import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useRealTime } from '../../contexts/RealTimeContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { walletAPI, videoAPI, authAPI, specializationAPI, appointmentAPI, settlementAPI } from '../../utils/api';
import freeCampsAPI from '../../services/freeCampsAPI';
import { getImageUrl } from '../../utils/mediaUtils';
// import type { Post } from '../../types'; // Not currently used
import ContentCreator from '../shared/ContentCreator';
import PaymentModal from '../shared/PaymentModal';
import { LineChart, BarChart, PieChart, StatCard } from '../shared/Charts';
import AppointmentScheduler from '../shared/AppointmentScheduler';
import PatientHistory from '../shared/PatientHistory';
import PatientManagement from '../shared/PatientManagement';
import VideoUpload from '../shared/VideoUpload';
import VideoList from '../shared/VideoList';
import VideoAnalytics from '../shared/VideoAnalytics';
import QRCodeGenerator from '../shared/QRCodeGenerator';
import SupportQueries from '../shared/SupportQueries';
import ProviderWithdrawalManagement from '../hospital/ProviderWithdrawalManagement';
import DoctorHospitalTerms from '../shared/DoctorHospitalTerms';
import CardPaymentModal from '../shared/CardPaymentModal';
import ProfileEditModal from './ProfileEditModal';
import './ClinicDashboard.css';
import '../shared/PaymentModal.css';

const ClinicDashboard = () => {
  const { user, logout, refreshUser } = useAuth();
  const { addNotification } = useNotifications();
  const {
    events,
    // isConnected, // Not currently used
    // unreadCount, // Not currently used
    showPanel,
    togglePanel,
    clearAllEvents
  } = useRealTime();

  // Persist activeTab in localStorage to maintain state on refresh
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('clinic_dashboard_tab');
    return saved || 'overview';
  });

  // Save activeTab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('clinic_dashboard_tab', activeTab);
  }, [activeTab]);
  // const [posts] = useState<Post[]>([]); // Not currently used
  const [showContentCreator, setShowContentCreator] = useState(false);
  const [showPatientHistory, setShowPatientHistory] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentService, setPaymentService] = useState<any>(null);
  const [showVideoUpload, setShowVideoUpload] = useState(false);
  const [showVideoAnalytics, setShowVideoAnalytics] = useState(false);
  const [videoRefreshTrigger, setVideoRefreshTrigger] = useState(0);
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Wallet States
  const [walletData, setWalletData] = useState<any>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [settlementSummary, setSettlementSummary] = useState<any>(null);
  const [dayWiseSettlements, setDayWiseSettlements] = useState<any[]>([]);
  const [monthWiseSettlements, setMonthWiseSettlements] = useState<any[]>([]);
  const [settlementLoading, setSettlementLoading] = useState(false);
  const [showMonthDetailsModal, setShowMonthDetailsModal] = useState(false);
  const [selectedMonthDetails, setSelectedMonthDetails] = useState<any>(null);
  const [monthDetailRecords, setMonthDetailRecords] = useState<any[]>([]);
  const [monthDetailsLoading, setMonthDetailsLoading] = useState(false);
  
  // ============ NEW EARNING SUMMARY STATE ============
  const [earningSummary, setEarningSummary] = useState({
    todayRupees: 0,
    monthlyRupees: 0,
    totalRupees: 0,
    walletBalance: 0
  });
  const [earningLoading, setEarningLoading] = useState(false);
  const [earningError, setEarningError] = useState<string | null>(null);
  const [reportViewMode, setReportViewMode] = useState<'daywise' | 'monthwise'>('daywise');
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
  const [transactions, setTransactions] = useState<{id: string, type: string, amount: number, description: string, timestamp: Date}[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionFilter, setTransactionFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [showCardPayment, setShowCardPayment] = useState(false);

  // Content Studio States
  const [contentStats, setContentStats] = useState<{
    totalVideos: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    totalFollowers: number;
  }>({
    totalVideos: 0,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalShares: 0,
    totalFollowers: 0
  });
  const [contentLoading, setContentLoading] = useState(false);
  const [recentVideos, setRecentVideos] = useState<any[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);

  // Overview Stats State - Production Level Dynamic Data - Match Hospital Dashboard Structure
  const [overviewStats, setOverviewStats] = useState<{
    appointmentsCount: number;
    todayAppointmentsCount: number;
    videosCount: number;
    freeCampsCount: number;
    subscriptionsCount: number;
    recentAppointments: any[];
    upcomingCamps: any[];
    loading: boolean;
    error: string | null;
  }>({
    appointmentsCount: 0,
    todayAppointmentsCount: 0,
    videosCount: 0,
    freeCampsCount: 0,
    subscriptionsCount: 0,
    recentAppointments: [],
    upcomingCamps: [],
    loading: false,
    error: null
  });

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<{_id: string, patientId: string, doctorId: string, appointmentDate: string, problem: string, status: string, notes?: string} | null>(null);

  // Free Camps States
  const [camps, setCamps] = useState<Record<string, unknown>[]>([]);
  const [campsLoading, setCampsLoading] = useState(false);
  const [campSearchQuery, setCampSearchQuery] = useState('');
  const [campFilters, setCampFilters] = useState({
    status: 'all',
    location: 'all',
    dateFrom: '',
    dateTo: ''
  });
  const [showCreateCamp, setShowCreateCamp] = useState(false);
  const [showEditCamp, setShowEditCamp] = useState(false);
  const [showViewCamp, setShowViewCamp] = useState(false);
  const [showPatientsListModal, setShowPatientsListModal] = useState(false);
  const [selectedCamp, setSelectedCamp] = useState<any>(null);
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  
  // Create Camp Form States
  const [campFormData, setCampFormData] = useState({
    name: '',
    description: '',
    campType: '',
    maxParticipants: '',
    address: '',
    district: '',
    state: '',
    pincode: '',
    country: 'India',
    date: '',
    time: '',
    phone: '',
    isActive: true
  });
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>([]);
  const [campImages, setCampImages] = useState<File[]>([]);
  const [campImagePreviews, setCampImagePreviews] = useState<string[]>([]);
  const [isSubmittingCamp, setIsSubmittingCamp] = useState(false);
  
  // Doctor Management States
  const [doctors, setDoctors] = useState<Array<{_id: string, name: string, phone: string, designation: string, specialization: string, degrees: string[], experience: number, consultationFee: number, availableDays: string[], timings: {from: string, to: string}, isActive: boolean, photos?: Array<{url: string, caption: string, uploadedAt: string}>}>>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showEditDoctor, setShowEditDoctor] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [selectedDegrees, setSelectedDegrees] = useState<string[]>([]);
  const [showOtherDegree, setShowOtherDegree] = useState(false);
  const [otherDegreeValue, setOtherDegreeValue] = useState('');
  
  // Doctor Photo Gallery States
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);
  const [selectedDoctorForGallery, setSelectedDoctorForGallery] = useState<any>(null);
  const [doctorPhotos, setDoctorPhotos] = useState<Array<{url: string, caption: string, uploadedAt: string, file?: File}>>([]);
  const [photoUploadLoading, setPhotoUploadLoading] = useState(false);
  const [photoCaption, setPhotoCaption] = useState('');
  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  
  // Photo Carousel Modal States
  const [showPhotoCarousel, setShowPhotoCarousel] = useState(false);
  const [carouselPhotos, setCarouselPhotos] = useState<any[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  
  // Doctor Certificates State
  const [doctorCertificates, setDoctorCertificates] = useState<Array<{name: string, type: string, file: File, preview?: string}>>([]);
  const [newCertificateName, setNewCertificateName] = useState('');
  const [newCertificateType, setNewCertificateType] = useState<'degree' | 'certificate' | 'license' | 'other'>('certificate');
  // Existing certificates from server (for edit mode - to track deletions)
  const [existingCertificates, setExistingCertificates] = useState<Array<{
    name: string;
    url: string;
    type: string;
    uploadedAt?: string;
  }>>([]);
  
  // Doctor Service Discounts State
  const [doctorServiceDiscounts, setDoctorServiceDiscounts] = useState<Array<{serviceName: string, discountPercentage: number, description?: string, isActive?: boolean}>>([]);
  const [newDoctorServiceName, setNewDoctorServiceName] = useState('');
  const [newDoctorDiscountPercentage, setNewDoctorDiscountPercentage] = useState(0);
  const [newDoctorServiceDescription, setNewDoctorServiceDescription] = useState('');

  // Mobile Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Degree and Day options for doctor form
  const degreeOptions = ['MBBS', 'MD', 'MS', 'BDS', 'MDS', 'BAMS', 'BHMS', 'BUMS', 'BPT', 'MPT', 'DNB', 'DM', 'MCh', 'OTHER'];
  const daysOptions = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Common services for quick-add in Service Discounts section
  const commonDoctorServices = [
    { name: 'OPD Consultation', description: 'Outpatient consultation' },
    { name: 'Follow-up Visit', description: 'Follow-up consultation' },
    { name: 'Online Consultation', description: 'Video/Audio consultation' },
    { name: 'Home Visit', description: 'Home visit charges' },
    { name: 'Minor Procedure', description: 'Minor surgical procedures' },
    { name: 'Lab Tests', description: 'Laboratory tests' },
    { name: 'X-ray', description: 'X-ray imaging' },
    { name: 'Ultrasound', description: 'Ultrasound scan' },
  ];

  // Handler for video stats update from VideoList component
  const handleVideoStatsUpdate = (stats: {
    totalVideos: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
  }) => {
    console.log('📊 Clinic Dashboard received video stats:', stats);
    setContentStats({
      totalVideos: stats.totalVideos,
      totalViews: stats.totalViews,
      totalLikes: stats.totalLikes,
      totalComments: stats.totalComments,
      totalShares: stats.totalShares,
      totalFollowers: 0 // Set a default value
    });
  };

  // Fetch Overview Stats - Production Level API Integration - Match Hospital Dashboard Structure
  const fetchOverviewStats = async () => {
    if (!user?._id && !user?.id) {
      console.warn('⚠️ User ID not available yet, skipping fetchOverviewStats');
      return;
    }

    const userId = user._id || user.id;
    setOverviewStats((prev) => ({ ...prev, loading: true, error: null }));

    try {
      console.log('🔄 Fetching clinic overview stats (Appointments, Videos, Free Camps, Subscriptions)...');
      console.log('👤 Current User ID:', userId);

      // Fetch all stats in parallel
      const [
        appointmentStatsRes,
        appointmentsListRes,
        videosRes,
        freeCampsRes
      ] = await Promise.allSettled([
        appointmentAPI.getProviderStats(),
        appointmentAPI.getProviderAppointments({ limit: 1000, sortBy: 'createdAt', sortOrder: 'desc' }), // Fetch all appointments to count today's
        videoAPI.getHospitalVideos(userId, { limit: 1000 }), // Use correct endpoint: /videos/hospital/:hospitalId
        freeCampsAPI.getAllCamps()
      ]);
      
      console.log('✅ API Responses received');
      
      // Process appointment count
      let appointmentsCount = 0;
      let todayAppointmentsCount = 0;
      if (appointmentStatsRes.status === 'fulfilled' && appointmentStatsRes.value?.data?.success) {
        appointmentsCount = appointmentStatsRes.value.data.data?.total || 0;
      }
      
      // Process recent appointments for table
      let recentAppointments: any[] = [];
      if (appointmentsListRes.status === 'fulfilled' && appointmentsListRes.value?.data?.success) {
        recentAppointments = appointmentsListRes.value.data.data || [];
        console.log('📋 Recent Appointments:', recentAppointments);
      
        // Calculate today's appointments count
        const today = new Date();
        const todayDateStr = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
        todayAppointmentsCount = recentAppointments.filter((apt: any) => {
          const aptDate = apt.date ? new Date(apt.date).toISOString().split('T')[0] : '';
          return aptDate === todayDateStr;
        }).length;
        console.log('📅 Today\'s Appointments:', todayAppointmentsCount, 'of', recentAppointments.length);
      }
      
      // Process video count - videoAPI.getAll() returns /videos/my-videos (clinic's own videos)
      let videosCount = 0;
      if (videosRes.status === 'fulfilled' && videosRes.value?.data?.success) {
        // Response can have totalVideos field or data array
        videosCount = videosRes.value.data.totalVideos || videosRes.value.data.data?.length || 0;
        console.log('📹 Videos Response:', videosRes.value.data, 'Count:', videosCount);
      }
      
      // Process free camps count - freeCampsAPI returns { success, data } directly (not nested)
      let freeCampsCount = 0;
      let upcomingCamps: any[] = [];
      if (freeCampsRes.status === 'fulfilled') {
        // freeCampsAPI.getAllCamps() returns response.data which has { success, data: camps[] }
        const response = freeCampsRes.value;
        console.log('🏕️ Free Camps Response:', response);
      
        if (response?.success && response?.data) {
          const camps: any[] = Array.isArray(response.data) ? response.data : [];
          // Filter camps by current clinic - check both hospitalId and hospital._id
          const myCamps = camps.filter((c: any) => {
            const campHospitalId = c.hospitalId?._id || c.hospitalId || c.hospital?._id || c.hospital;
            return campHospitalId === userId || String(campHospitalId) === String(userId);
          });
          freeCampsCount = myCamps.length;
      
          // Filter upcoming camps (future dates only)
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          upcomingCamps = myCamps
            .filter((camp: any) => new Date(camp.date) >= today)
            .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(0, 5); // Show only 5 upcoming camps
      
          console.log('🏕️ My Camps:', myCamps.length, 'of', camps.length);
          console.log('📅 Upcoming Camps:', upcomingCamps.length);
        }
      }
      
      setOverviewStats({
        appointmentsCount,
        todayAppointmentsCount,
        videosCount,
        freeCampsCount,
        subscriptionsCount: 0, // Set to 0 since subscription management is admin-only
        recentAppointments,
        upcomingCamps,
        loading: false,
        error: null
      });
      
      console.log('✅ Clinic overview stats loaded:', { appointmentsCount, todayAppointmentsCount, videosCount, freeCampsCount, subscriptionsCount: 0 });
    } catch (error) {
      console.error('❌ Error fetching overview stats:', error);
      setOverviewStats((prev) => ({ ...prev, loading: false, error: 'Failed to load stats' }));
    }
  };

  // Clinic wallet and payment data (fallback/static)
  const clinicWallet = {
    balance: 4750,
    recentTransactions: [
      { id: 'txn1', type: 'received' as const, amount: 1500, description: 'Consultation - Patient #1234', timestamp: new Date() },
      { id: 'txn2', type: 'received' as const, amount: 800, description: 'Follow-up - Patient #5678', timestamp: new Date() },
      { id: 'txn3', type: 'earned' as const, amount: 2500, description: 'Monthly Incentive', timestamp: new Date() }
    ]
  };

  // Fetch Wallet Data
  const fetchWalletData = async () => {
    try {
      setWalletLoading(true);
      console.log('💰 Fetching clinic wallet data...');

      const response = await walletAPI.getMyWallet();
      console.log('✅ Wallet Data:', response.data);

      if (response.data.success) {
        setWalletData(response.data.data);
      }
    } catch (error: any) {
      console.error('❌ Error fetching wallet:', error);
    } finally {
      setWalletLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setTransactionsLoading(true);
      console.log('💸 Fetching transactions...');

      const response = await walletAPI.getTransactions({ limit: 20 });
      console.log('📊 Transactions:', response.data);

      if (response.data.success) {
        setTransactions(response.data.data.transactions || []);
      }
    } catch (error: any) {
      console.error('❌ Error fetching transactions:', error);
    } finally {
      setTransactionsLoading(false);
    }
  };



  const fetchCamps = async () => {
    try {
      setCampsLoading(true);
      console.log('🏕️ Fetching free camps for clinic...');
      const response = await freeCampsAPI.getAllCamps();
      
      if (response?.success && response?.data) {
        const allCamps = Array.isArray(response.data) ? response.data : [];
        // Filter camps by current clinic
        const myCamps = allCamps.filter((c: any) => {
          const campHospitalId = typeof c.hospitalId === 'object' && c.hospitalId?._id ? c.hospitalId._id : (c.hospitalId || (typeof c.hospital === 'object' && c.hospital?._id ? c.hospital._id : c.hospital) || '');
          const userId = (user?._id || user?.id) ?? '';
          return campHospitalId === userId || String(campHospitalId) === String(userId);
        });
        
        // Add original index for serial numbers
        const campsWithIndex = myCamps.map((camp: any, index: number) => ({
          ...camp,
          originalIndex: index + 1
        }));
        
        setCamps(campsWithIndex);
        console.log('✅ Free camps fetched:', myCamps.length);
      }
    } catch (error: any) {
      console.error('❌ Error fetching camps:', error);
    } finally {
      setCampsLoading(false);
    }
  };

  const handleCreateCamp = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!campFormData.name.trim()) {
      alert('Please enter camp name');
      return;
    }
    if (!campFormData.campType) {
      alert('Please select camp type');
      return;
    }
    if (!campFormData.address.trim()) {
      alert('Please enter address');
      return;
    }
    if (!campFormData.district.trim()) {
      alert('Please enter district');
      return;
    }
    if (!campFormData.state) {
      alert('Please select state');
      return;
    }
    if (!campFormData.pincode || campFormData.pincode.length !== 6) {
      alert('Please enter valid 6-digit pincode');
      return;
    }
    if (!campFormData.date) {
      alert('Please select camp date');
      return;
    }
    if (!campFormData.time.trim()) {
      alert('Please enter camp time');
      return;
    }
    if (!campFormData.phone || campFormData.phone.length < 10) {
      alert('Please enter valid phone number');
      return;
    }

    setIsSubmittingCamp(true);

    try {
      // Get user ID properly - check both _id and id fields
      const userId = user?._id || user?.id;
      
      if (!userId) {
        alert('❌ User ID not found. Please logout and login again.');
        setIsSubmittingCamp(false);
        return;
      }

      console.log('👤 User ID for camp creation:', userId);
      console.log('👤 Full user object:', user);

      // Prepare camp data matching API structure
      const campData: any = {
        name: campFormData.name.trim(),
        description: campFormData.description.trim() || '',
        hospitalId: userId,
        date: campFormData.date,
        time: campFormData.time.trim(),
        campType: campFormData.campType,
        phone: campFormData.phone,
        maxParticipants: campFormData.maxParticipants ? parseInt(campFormData.maxParticipants) : undefined,
        location: {
          address: campFormData.address.trim(),
          district: campFormData.district.trim(),
          state: campFormData.state,
          pincode: campFormData.pincode,
          country: campFormData.country || 'India'
        },
        specializations: selectedSpecializations,
        images: campImages,
        isActive: campFormData.isActive
      };

      console.log('📤 Creating camp with data:', campData);

      let response;
      if (showEditCamp && selectedCamp?._id) {
        // Update existing camp
        response = await freeCampsAPI.updateCamp(selectedCamp._id, campData);
        console.log('✅ Camp updated successfully:', response.data);
      } else {
        // Create new camp
        response = await freeCampsAPI.createCamp(campData);
        console.log('✅ Camp created successfully:', response.data);
      }

      if (response.success) {

        // Reset form
        setCampFormData({
          name: '',
          description: '',
          campType: '',
          maxParticipants: '',
          address: '',
          district: '',
          state: '',
          pincode: '',
          country: 'India',
          date: '',
          time: '',
          phone: '',
          isActive: true
        });
        setSelectedSpecializations([]);
        setCampImages([]);
        setCampImagePreviews([]);

        // Refresh camps list and close modal
        fetchCamps();
        setShowCreateCamp(false);
        setShowEditCamp(false);
        setSelectedCamp(null);
        alert(showEditCamp ? '✅ Camp updated successfully!' : '✅ Camp created successfully!');
      }
    } catch (error: any) {
      console.error('❌ Error creating camp:', error);
      console.error('❌ Error response:', error.response);
      console.error('❌ Error message:', error.message);
      
      // Extract detailed error message
      let errorMessage = 'Failed to create camp. Please try again.';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Check for specific validation errors
      if (error.response?.status === 400) {
        if (errorMessage.includes('hospitalId')) {
          errorMessage = '❌ Hospital/Clinic ID is missing or invalid. Please logout and login again.';
        } else if (errorMessage.includes('required')) {
          errorMessage = `❌ Validation Error: ${errorMessage}`;
        }
      }
      
      alert(errorMessage);
    } finally {
      setIsSubmittingCamp(false);
    }
  };

  // Handle camp image selection
  const handleCampImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newFiles = Array.from(files);

    // Limit to 5 images
    if (campImages.length + newFiles.length > 5) {
      alert('Maximum 5 images allowed');
      return;
    }

    // Validate file types and sizes
    const validFiles: File[] = [];
    const validPreviews: string[] = [];

    newFiles.forEach(file => {
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} is not a valid image file`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert(`${file.name} is too large. Max size is 5MB`);
        return;
      }
      validFiles.push(file);
      validPreviews.push(URL.createObjectURL(file));
    });

    setCampImages(prev => [...prev, ...validFiles]);
    setCampImagePreviews(prev => [...prev, ...validPreviews]);
  };

  // Remove camp image
  const removeCampImage = (index: number) => {
    URL.revokeObjectURL(campImagePreviews[index]); // Clean up
    setCampImages(prev => prev.filter((_, i) => i !== index));
    setCampImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Handle specialization toggle
  const toggleSpecialization = (specId: string) => {
    setSelectedSpecializations(prev =>
      prev.includes(specId)
        ? prev.filter(id => id !== specId)
        : [...prev, specId]
    );
  };
  
  const getFilteredCamps = () => {
    return camps.filter(camp => {
      // Apply status filter
      if (campFilters.status !== 'all') {
        const now = new Date();
        const campDate = new Date(camp.date as string || '');
        const isToday = campDate.toDateString() === now.toDateString();
        const isUpcoming = campDate > now;
        
        if (campFilters.status === 'active' && !isToday) return false;
        if (campFilters.status === 'upcoming' && !isUpcoming) return false;
        if (campFilters.status === 'completed' && (isUpcoming || isToday)) return false;
      }
      
      // Apply location filter
      if (campFilters.location !== 'all') {
        const location = (camp.location as { district?: string })?.district?.toLowerCase() || '';
        if (!location.includes(campFilters.location.toLowerCase())) return false;
      }
      
      // Apply date range filter
      if (campFilters.dateFrom) {
        const campDate = new Date((camp.date as string) || '');
        const fromDate = new Date(campFilters.dateFrom);
        if (campDate < fromDate) return false;
      }
      
      if (campFilters.dateTo) {
        const campDate = new Date((camp.date as string) || '');
        const toDate = new Date(campFilters.dateTo);
        if (campDate > toDate) return false;
      }
      
      // Apply search query
      if (campSearchQuery) {
        const query = campSearchQuery.toLowerCase();
        const matchesTitle = camp.title?.toString()?.toLowerCase().includes(query);
        const matchesName = camp.name?.toString()?.toLowerCase().includes(query);
        const location = camp.location as any;
        const matchesLocation = location?.area?.toLowerCase().includes(query) || 
                             location?.address?.toLowerCase().includes(query) || 
                             location?.district?.toLowerCase().includes(query) || 
                             location?.pincode?.toLowerCase().includes(query);
        
        if (!(matchesTitle || matchesName || matchesLocation)) return false;
      }
      
      return true;
    });
  };
  
  const handleViewCamp = async (camp: any) => {
    try {
      // Fetch full camp details with populated user data (including referralCode)
      const response = await freeCampsAPI.getCampById(camp._id);
      if (response.success && response.data) {
        setSelectedCamp(response.data);
      } else {
        // Fallback to using the existing camp data
        setSelectedCamp(camp);
      }
    } catch (error) {
      console.error('❌ Error fetching camp details:', error);
      // Fallback to using the existing camp data
      setSelectedCamp(camp);
    }
    setShowViewCamp(true);
  };
  
  const handleEditCamp = async (camp: any) => {
    try {
      // Fetch full camp details with populated user data
      const response = await freeCampsAPI.getCampById(camp._id);
      if (response.success && response.data) {
        setSelectedCamp(response.data);
        
        // Populate form with existing camp data
        setCampFormData({
          name: response.data.name || '',
          description: response.data.description || '',
          campType: response.data.campType || '',
          maxParticipants: response.data.maxParticipants?.toString() || '',
          address: response.data.location?.address || '',
          district: response.data.location?.district || '',
          state: response.data.location?.state || '',
          pincode: response.data.location?.pincode || '',
          country: response.data.location?.country || 'India',
          date: response.data.date ? new Date(response.data.date).toISOString().split('T')[0] : '',
          time: response.data.time || '',
          phone: response.data.phone || '',
          isActive: response.data.isActive !== undefined ? response.data.isActive : true
        });
        
        // Set specializations
        if (response.data.specializations && Array.isArray(response.data.specializations)) {
          const specIds = response.data.specializations.map((s: any) => typeof s === 'object' ? s._id : s);
          setSelectedSpecializations(specIds);
        }
      } else {
        setSelectedCamp(camp);
      }
    } catch (error) {
      console.error('❌ Error fetching camp details:', error);
      setSelectedCamp(camp);
    }
    setShowEditCamp(true);
  };
  
  const handleDeleteCamp = async (campId: string) => {
    if (!window.confirm('Are you sure you want to delete this camp?')) return;
    
    try {
      console.log('🗑️ Deleting camp:', campId);
      const response = await freeCampsAPI.deleteCamp(campId);
      
      if (response.success) {
        console.log('✅ Camp deleted successfully');
        // Refresh camps list
        fetchCamps();
        
        addNotification({
          type: 'success',
          title: '✅ Camp Deleted!',
          message: 'Free camp has been deleted successfully'
        });
      }
    } catch (error) {
      console.error('❌ Error deleting camp:', error);
      addNotification({
        type: 'error',
        title: '❌ Error',
        message: 'Failed to delete camp'
      });
    }
  };
  
  const handleViewPatients = async (camp: any) => {
    try {
      // Fetch full camp details with populated user data (including referralCode)
      const response = await freeCampsAPI.getCampById(camp._id);
      if (response.success && response.data) {
        setSelectedCamp(response.data as Record<string, unknown>);
      } else {
        setSelectedCamp(camp as Record<string, unknown>);
      }
    } catch (error) {
      console.error('❌ Error fetching camp patients:', error);
      setSelectedCamp(camp as Record<string, unknown>);
    }
    setShowPatientsListModal(true);
    setPatientSearchQuery(''); // Reset search query when opening modal
  };

  const fetchSubscriptionPlans = async () => {
    try {
      console.log('🏥 Subscription plans are now managed in admin panel only');
      // Subscription management has been moved to admin panel
      // No need to fetch plans here
    } catch (error: any) {
      console.error('❌ Error with subscription plans:', error);
    }
  };

  const fetchSettlementData = async () => {
    try {
      setSettlementLoading(true);
      console.log('🔄 Fetching settlement data...');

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
      
      // Convert month name to month number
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

  const fetchPaymentHistory = async () => {
    try {
      console.log('💳 Fetching payment history...');
      // TODO: Implement actual payment history API call
      // For now, we'll use mock data or existing transactions
      const mockPaymentHistory = [
        {
          _id: '1',
          description: 'Patient Consultation Fee',
          amount: 500,
          source: 'Cash Payment',
          date: new Date(Date.now() - 86400000).toISOString() // Yesterday
        },
        {
          _id: '2',
          description: 'Lab Test Charges',
          amount: 1200,
          source: 'UPI Payment',
          date: new Date(Date.now() - 172800000).toISOString() // 2 days ago
        },
        {
          _id: '3',
          description: 'Medicine Sales',
          amount: 850,
          source: 'Card Payment',
          date: new Date(Date.now() - 259200000).toISOString() // 3 days ago
        }
      ];
      setPaymentHistory(mockPaymentHistory);
    } catch (error) {
      console.error('❌ Error fetching payment history:', error);
    }
  };

  // Doctor Management Functions
  const fetchSpecializations = async () => {
    try {
      console.log('🏥 Fetching specializations...');
      const response = await specializationAPI.getAllSpecializations();
      if (response.data.success) {
        setSpecializations(response.data.data || []);
        console.log('✅ Specializations fetched:', response.data.data);
      }
    } catch (error: any) {
      console.error('❌ Error fetching specializations:', error);
    }
  };

  const fetchDoctors = async () => {
    try {
      setDoctorsLoading(true);
      console.log('👨‍⚕️ Fetching doctors...');

      const response = await authAPI.getDoctors();
      if (response.data.success) {
        setDoctors(response.data.data || []);
        console.log('✅ Doctors fetched:', response.data.data);
      }
    } catch (error: any) {
      console.error('❌ Error fetching doctors:', error);
      // Use doctors from user object as fallback
      if (user?.clinicDetails?.doctors) {
        setDoctors(user.clinicDetails.doctors);
      }
    } finally {
      setDoctorsLoading(false);
    }
  };

  const handleAddDoctor = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      // Collect selected degrees
      const degrees = degreeOptions
        .filter(degree => formData.get(`degree_${degree}`) !== null)
        .map(degree => degree === 'OTHER' && otherDegreeValue ? otherDegreeValue : degree)
        .filter(degree => degree !== 'OTHER');

      // Validate degrees
      if (degrees.length === 0) {
        alert('Please select at least one degree');
        return;
      }

      // Collect selected days
      const availableDays = daysOptions
        .filter(day => formData.get(`day_${day}`) !== null);

      // Validate days
      if (availableDays.length === 0) {
        alert('Please select at least one available day');
        return;
      }

      // Check if photo is uploaded, gallery photos exist, or certificates exist
      const photoFile = formData.get('photo') as File;
      const hasPhoto = photoFile && photoFile.size > 0;
      const hasGalleryPhotos = doctorPhotos.length > 0;
      const hasCertificates = doctorCertificates.length > 0;

      // Always use FormData if there are files (photo, gallery photos or certificates)
      if (hasPhoto || hasGalleryPhotos || hasCertificates) {
        // Use FormData for multipart upload with photo/gallery photos/certificates
        const submitData = new FormData();
        if (hasPhoto) {
          submitData.append('photo', photoFile);
        }
        
        // Add gallery photos with captions
        if (hasGalleryPhotos) {
          // Process gallery photos first to handle async operations
          const photoPromises = [];
          for (let index = 0; index < doctorPhotos.length; index++) {
            const photo = doctorPhotos[index];
            if (photo.url.startsWith('blob:') || photo.url.startsWith('data:')) {
              // This is a new file that hasn't been saved yet
              // We need to create a file from the data URL
              if (photo.file) {
                // Use the existing file object
                photoPromises.push(Promise.resolve({ index, file: photo.file, caption: photo.caption || '' }));
              } else {
                // Convert data URL to file
                photoPromises.push(
                  dataURLtoFile(photo.url, `doctorPhoto${index}.jpg`).then(file => ({
                    index,
                    file,
                    caption: photo.caption || ''
                  }))
                );
              }
            }
          }
          
          // Wait for all file conversions to complete
          const processedPhotos = await Promise.all(photoPromises);
          
          // Now append the processed photos to FormData
          processedPhotos.forEach(({ index, file, caption }) => {
            submitData.append(`doctorPhoto${index}`, file);
            submitData.append(`doctorPhoto${index}Caption`, caption);
          });
        }
        
        submitData.append('name', formData.get('name') as string);
        submitData.append('phone', formData.get('phone') as string);
        submitData.append('designation', formData.get('designation') as string);
        submitData.append('specialization', formData.get('specialization') as string);
        submitData.append('degrees', JSON.stringify(degrees));
        submitData.append('experience', formData.get('experience') as string || '0');
        submitData.append('consultationFee', formData.get('consultationFee') as string || '0');
        submitData.append('availableDays', JSON.stringify(availableDays));
        submitData.append('timings', JSON.stringify({
          from: formData.get('timingsFrom') as string,
          to: formData.get('timingsTo') as string
        }));
        submitData.append('isActive', 'true');
        // Add service discounts
        submitData.append('serviceDiscounts', JSON.stringify(doctorServiceDiscounts));

        // Add certificates
        if (hasCertificates) {
          const certificatesMetadata: Array<{ name: string; type: string }> = [];
          doctorCertificates.forEach((cert, index) => {
            if (cert.file) {
              submitData.append(`certificate${index}`, cert.file);
              certificatesMetadata.push({ name: cert.name, type: cert.type });
            }
          });
          submitData.append('certificatesMetadata', JSON.stringify(certificatesMetadata));
        }

        // Debug: Log FormData contents
        console.log('➕ Adding doctor with files');
        console.log('📦 FormData contents:');
        for (const [key, value] of submitData.entries()) {
          if (value instanceof File) {
            console.log(`  ${key}: File(${value.name}, ${value.size} bytes, ${value.type})`);
          } else {
            console.log(`  ${key}: ${value}`);
          }
        }

        const response = await authAPI.addDoctor(submitData);

        if (response.data.success) {
          console.log('✅ Doctor added successfully with files');
          await refreshUser();
          fetchDoctors();
          setShowAddDoctor(false);
          setSelectedDegrees([]);
          setShowOtherDegree(false);
          setOtherDegreeValue('');
          setDoctorServiceDiscounts([]);
          setDoctorCertificates([]);
          setDoctorPhotos([]); // Reset gallery photos
          form.reset();
          // Reset photo preview
          const preview = document.getElementById('addDoctorPhotoPreview') as HTMLImageElement;
          const placeholder = document.getElementById('addDoctorPhotoPlaceholder');
          if (preview) preview.style.display = 'none';
          if (placeholder) placeholder.style.display = 'block';
          addNotification({
            type: 'success',
            title: '✅ Doctor Added!',
            message: 'Doctor has been added successfully with files'
          });
        }
      } else {
        // No files - send as JSON
        const doctorData = {
          name: formData.get('name') as string,
          phone: formData.get('phone') as string,
          designation: formData.get('designation') as string,
          specialization: formData.get('specialization') as string,
          degrees: degrees,
          experience: parseInt(formData.get('experience') as string) || 0,
          consultationFee: parseInt(formData.get('consultationFee') as string) || 0,
          availableDays: availableDays,
          timings: {
            from: formData.get('timingsFrom') as string,
            to: formData.get('timingsTo') as string
          },
          isActive: true,
          serviceDiscounts: doctorServiceDiscounts
        };

        console.log('➕ Adding doctor:', doctorData);
        const response = await authAPI.addDoctor(doctorData);

        if (response.data.success) {
          console.log('✅ Doctor added successfully');
          await refreshUser();
          fetchDoctors();
          setShowAddDoctor(false);
          setSelectedDegrees([]);
          setShowOtherDegree(false);
          setOtherDegreeValue('');
          setDoctorServiceDiscounts([]);
          setDoctorCertificates([]);
          setDoctorPhotos([]); // Reset gallery photos
          form.reset();
          addNotification({
            type: 'success',
            title: '✅ Doctor Added!',
            message: 'Doctor has been added successfully'
          });
        }
      }
    } catch (error: any) {
      console.error('❌ Error adding doctor:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error message:', error.response?.data?.error);
      alert(error.response?.data?.message || error.response?.data?.error || 'Failed to add doctor');
    }
  };
  
  // Helper function to convert data URL to File
  const dataURLtoFile = (dataurl: string, filename: string): Promise<File> => {
    return new Promise((resolve) => {
      const arr = dataurl.split(',');
      const mime = arr[0].match(/:(.*?);/)![1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const file = new File([u8arr], filename, { type: mime });
      resolve(file);
    });
  };

  // State for edit doctor photo
  const [editDoctorPhoto, setEditDoctorPhoto] = useState<File | null>(null);
  const [editDoctorPhotoPreview, setEditDoctorPhotoPreview] = useState<string | null>(selectedDoctor?.photo || null);

  const handleEditDoctor = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedDoctor) return;

    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      // Collect selected degrees
      const degrees = degreeOptions
        .filter(degree => formData.get(`degree_${degree}`) !== null)
        .map(degree => degree === 'OTHER' && otherDegreeValue ? otherDegreeValue : degree)
        .filter(degree => degree !== 'OTHER');

      // Collect selected days
      const availableDays = daysOptions
        .filter(day => formData.get(`day_${day}`) !== null);

      // Check if new photo is uploaded
      const hasNewPhoto = editDoctorPhoto && editDoctorPhoto.size > 0;

      let response;
      
      if (hasNewPhoto) {
        // Use FormData for multipart upload with photo
        const submitData = new FormData();
        submitData.append('photo', editDoctorPhoto);
        submitData.append('name', formData.get('name') as string);
        submitData.append('phone', formData.get('phone') as string);
        submitData.append('designation', formData.get('designation') as string);
        submitData.append('specialization', formData.get('specialization') as string);
        submitData.append('degrees', JSON.stringify(degrees));
        submitData.append('experience', formData.get('experience') as string || '0');
        submitData.append('consultationFee', formData.get('consultationFee') as string || '0');
        submitData.append('availableDays', JSON.stringify(availableDays));
        submitData.append('timings', JSON.stringify({
          from: formData.get('timingsFrom') as string,
          to: formData.get('timingsTo') as string
        }));

        console.log('✏️ Updating doctor with photo:', selectedDoctor._id);
        response = await authAPI.updateDoctor(selectedDoctor._id, submitData);
      } else {
        // No new photo - send as JSON
        const doctorData = {
          name: formData.get('name') as string,
          phone: formData.get('phone') as string,
          designation: formData.get('designation') as string,
          specialization: formData.get('specialization') as string,
          degrees: degrees,
          experience: parseInt(formData.get('experience') as string) || 0,
          consultationFee: parseInt(formData.get('consultationFee') as string) || 0,
          availableDays: availableDays,
          timings: {
            from: formData.get('timingsFrom') as string,
            to: formData.get('timingsTo') as string
          }
        };

        console.log('✏️ Updating doctor without photo:', selectedDoctor._id, doctorData);
        response = await authAPI.updateDoctor(selectedDoctor._id, doctorData);
      }

      if (response.data.success) {
        console.log('✅ Doctor updated successfully');
        fetchDoctors();
        setShowEditDoctor(false);
        setSelectedDoctor(null);
        setSelectedDegrees([]);
        setShowOtherDegree(false);
        setOtherDegreeValue('');
        setEditDoctorPhoto(null);
        setEditDoctorPhotoPreview(null);
        form.reset();
        addNotification({
          type: 'success',
          title: '✅ Doctor Updated!',
          message: 'Doctor details have been updated successfully'
        });
      }
    } catch (error: any) {
      console.error('❌ Error updating doctor:', error);
      alert(error.response?.data?.message || error.response?.data?.error || 'Failed to update doctor');
    }
  };

  const handleDeleteDoctor = async (doctorId: string) => {
    if (!confirm('Are you sure you want to remove this doctor?')) return;

    try {
      console.log('🗑️ Deleting doctor:', doctorId);
      const response = await authAPI.removeDoctor(doctorId);

      if (response.data.success) {
        console.log('✅ Doctor removed successfully');
        fetchDoctors();
        addNotification({
          type: 'success',
          title: '✅ Doctor Removed!',
          message: 'Doctor has been removed successfully'
        });
      }
    } catch (error: any) {
      console.error('❌ Error deleting doctor:', error);
      alert(error.response?.data?.message || error.response?.data?.error || 'Failed to remove doctor');
    }
  };

  const handleToggleDoctorStatus = async (doctor: any) => {
    try {
      const newStatus = !doctor.isActive;
      console.log('🔄 Toggling doctor status:', doctor._id, 'to', newStatus);

      const response = await authAPI.updateDoctor(doctor._id, { isActive: newStatus });

      if (response.data.success) {
        console.log('✅ Doctor status updated');
        fetchDoctors();
        addNotification({
          type: 'success',
          title: newStatus ? '✅ Doctor Activated!' : '⏸️ Doctor Deactivated!',
          message: `${doctor.name} is now ${newStatus ? 'active' : 'inactive'}`
        });
      }
    } catch (error: any) {
      console.error('❌ Error updating doctor status:', error);
      alert(error.response?.data?.message || 'Failed to update doctor status');
    }
  };

  // Doctor Photo Gallery Functions
  const openPhotoGallery = async (doctor: any) => {
    setSelectedDoctorForGallery(doctor);
    setShowPhotoGallery(true);
    try {
      const response = await authAPI.getDoctorPhotos(doctor._id);
      if (response.data.success) {
        setDoctorPhotos(response.data.photos || []);
      }
    } catch (error) {
      console.error('Error fetching doctor photos:', error);
      setDoctorPhotos([]);
    }
  };

  const handlePhotoUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorForGallery || !selectedPhotoFile) return;

    setPhotoUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append('photo', selectedPhotoFile);
      if (photoCaption.trim()) {
        formData.append('caption', photoCaption.trim());
      }

      const response = await authAPI.addDoctorPhoto(selectedDoctorForGallery._id, formData);
      if (response.data.success) {
        setDoctorPhotos(prev => [...prev, response.data.photo]);
        setSelectedPhotoFile(null);
        setPhotoCaption('');
        (document.getElementById('photoUploadInput') as HTMLInputElement).value = '';
        addNotification({
          type: 'success',
          title: '✅ Photo Added!',
          message: "Photo has been added to doctor's gallery"
        });
      }
    } catch (error: any) {
      console.error('Error uploading photo:', error);
      alert(error.response?.data?.message || 'Failed to upload photo');
    } finally {
      setPhotoUploadLoading(false);
    }
  };

  const handlePhotoDelete = async (photoId: string) => {
    if (!confirm('Are you sure you want to delete this photo?')) return;
    
    try {
      const response = await authAPI.removeDoctorPhoto(selectedDoctorForGallery._id, photoId);
      if (response.data.success) {
        setDoctorPhotos(prev => prev.filter(photo => photo._id !== photoId));
        addNotification({
          type: 'success',
          title: '✅ Photo Deleted!',
          message: 'Photo has been removed from gallery'
        });
      }
    } catch (error: any) {
      console.error('Error deleting photo:', error);
      alert(error.response?.data?.message || 'Failed to delete photo');
    }
  };

  const closePhotoGallery = () => {
    setShowPhotoGallery(false);
    setSelectedDoctorForGallery(null);
    setDoctorPhotos([]);
    setPhotoCaption('');
    setSelectedPhotoFile(null);
  };

  const getSpecializationName = (specId: any) => {
    // Handle ObjectId object or plain string
    const id = typeof specId === 'object' 
      ? (specId?._id || specId?.$oid || String(specId)) 
      : specId;
    
    const spec = specializations.find((s: any) => {
      const sId = typeof s._id === 'object' ? (s._id?.$oid || s._id) : s._id;
      return sId === id || String(sId) === String(id);
    });
    return spec?.name || id || 'N/A';
  };

  // Content Studio fetch functions
  const fetchContentStats = async () => {
    if (!user?.id) return;

    try {
      setContentLoading(true);
      console.log('🎬 Fetching content analytics for hospital:', user.id);

      const analyticsResponse = await videoAPI.getHospitalAnalytics(user.id);
      const stats = analyticsResponse.data.data;

      setContentStats({
        totalVideos: stats.total_videos || 0,
        totalViews: stats.total_views || 0,
        totalLikes: stats.total_likes || 0,
        totalComments: stats.total_comments || 0,
        totalShares: stats.total_shares || 0,
        totalFollowers: stats.total_followers || 0
      });

      console.log('✅ Content stats loaded:', stats);
    } catch (error) {
      console.error('❌ Failed to fetch content stats:', error);
      setContentStats({
        totalVideos: 0,
        totalViews: 0,
        totalLikes: 0,
        totalComments: 0,
        totalShares: 0,
        totalFollowers: 0
      });
    } finally {
      setContentLoading(false);
    }
  };

  const fetchRecentVideos = async () => {
    if (!user?.id) return;

    try {
      setVideosLoading(true);
      console.log('🎥 Fetching recent videos for hospital:', user.id);

      const response = await videoAPI.getHospitalVideos(user.id, {
        page: 1,
        limit: 5,
        status: '' // Get all statuses
      });

      setRecentVideos(response.data.data || []);
      console.log('✅ Recent videos loaded:', response.data.data?.length || 0, 'videos');
    } catch (error) {
      console.error('❌ Failed to fetch recent videos:', error);
      setRecentVideos([]);
    } finally {
      setVideosLoading(false);
    }
  };

  // Fetch overview stats when overview or analytics tab opens (only when user is loaded)
  useEffect(() => {
    const userId = user?._id || user?.id;
    console.log('🔍 useEffect triggered - activeTab:', activeTab, 'user._id:', user?._id, 'user.id:', user?.id, 'userId:', userId);
    if ((activeTab === 'overview' || activeTab === 'analytics') && userId) {
      console.log('✅ Calling fetchOverviewStats...');
      fetchOverviewStats();
    } else {
      console.log('⚠️ Conditions not met - activeTab:', activeTab, 'userId:', userId);
    }
  }, [activeTab, user?._id, user?.id]);

  // Fetch wallet data when payments or wallet tab opens
  useEffect(() => {
    if (activeTab === 'payments' && !walletData) {
      fetchWalletData();
      fetchTransactions();
    }
    if (activeTab === 'wallet') {
      if (!walletData) {
        fetchWalletData();
        fetchTransactions();
      }
      fetchSettlementData();
    }
    if (activeTab === 'content') {
      fetchContentStats();
      fetchRecentVideos();
    }
    if (activeTab === 'profile') {
      fetchDoctors();
      fetchSpecializations();
    }
    if (activeTab === 'freecamps') {
      fetchCamps();
    }
    if (activeTab === 'subscriptions') {
      fetchSubscriptionPlans();
    }
  }, [activeTab, reportYear, reportMonth, reportViewMode]);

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

  const handleShowAnalytics = () => {
    setShowVideoAnalytics(true);
  };

  const handleServicePayment = (serviceType: string, amount: number) => {
    setPaymentService({
      name: user?.name || 'Dr. Clinic',
      type: 'clinic',
      service: serviceType,
      price: amount,
      walletAddress: `clinic_${user?.id}`
    });
    setShowPaymentModal(true);
  };

  const handlePaymentComplete = (_transactionId: string, amount: number) => {
    addNotification({
      type: 'success',
      title: 'Payment Received! 💰',
      message: `₹${amount} received from patient`
    });
    setShowPaymentModal(false);
  };

  const stats = {
    todayPatients: 28,
    weekAppointments: 156,
    monthlyRevenue: 85000,
    consultationFees: 45000,
    videoViews: 8500,
    patientFollowers: 1240,
    walletBalance: clinicWallet.balance,
    coinsEarned: 12500
  };

  // Sample data for charts
  const dailyPatients = [
    { label: 'Mon', value: 25 },
    { label: 'Tue', value: 32 },
    { label: 'Wed', value: 18 },
    { label: 'Thu', value: 28 },
    { label: 'Fri', value: 35 },
    { label: 'Sat', value: 42 },
    { label: 'Sun', value: 15 }
  ];

  const consultationTypes = [
    { label: 'General', value: 45, color: '#3182ce' },
    { label: 'Follow-up', value: 30, color: '#38a169' },
    { label: 'Emergency', value: 15, color: '#e53e3e' },
    { label: 'Checkup', value: 10, color: '#dd6b20' }
  ];

  const monthlyRevenue = [
    { label: 'Jan', value: 65000 },
    { label: 'Feb', value: 72000 },
    { label: 'Mar', value: 68000 },
    { label: 'Apr', value: 85000 },
    { label: 'May', value: 78000 },
    { label: 'Jun', value: 85000 }
  ];

  return (
    <div className="clinic-dashboard">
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
          <div className="clinic-info">
            <div className="clinic-avatar">
              {user?.profileImage ? (
                <img src={getImageUrl(user.profileImage)} alt={user.name} />
              ) : (
                <div className="avatar-placeholder">🩺</div>
              )}
            </div>
            <div className="clinic-details">
              <h2>{user?.name}</h2>
              <p>Doctor's Clinic Dashboard</p>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {[
            { id: 'overview', label: 'Dashboard', icon: '📊' },
            { id: 'posts', label: 'Posts & Media', icon: '📹' },
            { id: 'appointments', label: 'Appointments', icon: '📅' },
            { id: 'freecamps', label: 'Free Camps', icon: '⛑️' },
            // { id: 'analytics', label: 'Analytics', icon: '📈' },
            { id: 'wallet', label: 'Payments & Wallet', icon: '💰' },
            { id: 'support', label: 'Support', icon: '💬' },
            { id: 'profile', label: 'Profile', icon: '👤' },
            { id: 'settings', label: 'Settings', icon: '⚙️' }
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
          <div className="overview-content">
            {/* Professional Header - Marvellous Style */}
            <div className="page-header" style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.75rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <div>
                <h1 style={{
                  fontSize: '1.75rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  fontFamily: 'Inter, sans-serif',
                  letterSpacing: '-0.025em'
                }}>Clinic Overview</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.375rem 0 0 0',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: '400'
                }}>Welcome back! Here's what's happening with your clinic today.</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button
                  onClick={fetchOverviewStats}
                  disabled={overviewStats.loading}
                  title="Refresh Stats"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 1rem',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    fontFamily: 'Inter, sans-serif',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: overviewStats.loading ? 'spin 1s linear infinite' : 'none' }}>
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <polyline points="1 20 1 14 7 14"></polyline>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                  </svg>
                  {overviewStats.loading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>

            {/* Overview Stats - 4 Cards Only */}
            {overviewStats.loading ? (
              <div className="loading-state" style={{ padding: '40px', textAlign: 'center' }}>
                <div className="spinner"></div>
                <p>Loading dashboard stats...</p>
              </div>
            ) : overviewStats.error ? (
              <div className="error-state" style={{ padding: '20px', textAlign: 'center', color: '#e53e3e' }}>
                {overviewStats.error}
                <button onClick={fetchOverviewStats} style={{ marginLeft: '10px' }}>Retry</button>
              </div>
            ) : (
              <>
                {/* 4 Professional Stats Cards - Marvellous Style */}
                <div className="stats-grid" style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1.25rem',
                  marginBottom: '0rem'
                }}>
                  {/* Appointments Count Card */}
                  <div
                    className="stat-card"
                    style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      padding: '1.5rem',
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
                      border: '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                    onClick={() => setActiveTab('appointments')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.borderColor = '#3b82f6';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.5rem', fontFamily: 'Inter, sans-serif' }}>Today's Appointments</div>
                      <div style={{ fontSize: '2rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{overviewStats.todayAppointmentsCount}</div>
                      <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#3b82f6', marginTop: '0.5rem', fontFamily: 'Inter, sans-serif' }}>View details</div>
                    </div>
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '12px',
                      background: '#3b82f6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                      </svg>
                    </div>
                  </div>

                  {/* Videos Count Card */}
                  <div
                    className="stat-card"
                    style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      padding: '1.5rem',
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
                      border: '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                    onClick={() => setActiveTab('content')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.borderColor = '#10b981';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.5rem', fontFamily: 'Inter, sans-serif' }}>Total Videos</div>
                      <div style={{ fontSize: '2rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{overviewStats.videosCount}</div>
                      <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#10b981', marginTop: '0.5rem', fontFamily: 'Inter, sans-serif' }}>View all</div>
                    </div>
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '12px',
                      background: '#10b981',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="23 7 16 12 23 17 23 7"></polygon>
                        <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                      </svg>
                    </div>
                  </div>

                  {/* Free Camps Count Card */}
                  <div
                    className="stat-card"
                    style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      padding: '1.5rem',
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
                      border: '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                    onClick={() => setActiveTab('freecamps')}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.borderColor = '#f97316';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.5rem', fontFamily: 'Inter, sans-serif' }}>Free Camps</div>
                      <div style={{ fontSize: '2rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{overviewStats.freeCampsCount}</div>
                      <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#f97316', marginTop: '0.5rem', fontFamily: 'Inter, sans-serif' }}>Manage camps</div>
                    </div>
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '12px',
                      background: '#f97316',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                        <polyline points="9 22 9 12 15 12 15 22"></polyline>
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Patient Appointments Table */}
                <div className="appointments-table-section" style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)', border: '1px solid #e2e8f0', position: 'relative' }}>
                  <div className="section-header" style={{ display: 'flex', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <h2 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#0f172a', margin: 0, fontFamily: 'Inter, sans-serif' }}>Patient Appointments</h2>
                    <button
                      className="view-all-btn"
                      onClick={() => setActiveTab('appointments')}
                      style={{
                        background: 'transparent',
                        color: '#3b82f6',
                        border: 'none',
                        padding: '0',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        fontFamily: 'Inter, sans-serif',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        width: 'fit-content',
                        position: 'absolute',
                        right: '1.5rem',
                        top: '1.5rem'
                      }}
                    >
                      View All
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    </button>
                  </div>

                  <div className="table-container" style={{ overflowX: 'auto', maxHeight: '400px', overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Inter, sans-serif' }}>
                      <thead style={{ position: 'sticky', top: 0, background: '#ffffff', zIndex: 1 }}>
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Patient Name</th>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Phone</th>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Date</th>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Time</th>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Symptoms</th>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Status</th>
                          <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overviewStats.recentAppointments.length > 0 ? (
                          overviewStats.recentAppointments.map((appointment: any, index: number) => (
                            <tr key={appointment._id || index} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                              <td style={{ padding: '0.875rem 1rem', borderRight: '1px solid #f1f5f9' }}>
                                <div style={{ color: '#0f172a', fontWeight: '500', fontSize: '0.9375rem' }}>
                                  {appointment.patientName || appointment.patient?.name || appointment.appUser?.name || 'N/A'}
                                </div>
                              </td>
                              <td style={{ padding: '0.875rem 1rem', color: '#64748b', fontSize: '0.9375rem', borderRight: '1px solid #f1f5f9' }}>
                                {appointment.patientPhone || appointment.patient?.phone || appointment.appUser?.phone || appointment.phone || 'N/A'}
                              </td>
                              <td style={{ padding: '0.875rem 1rem', color: '#64748b', fontSize: '0.9375rem', borderRight: '1px solid #f1f5f9' }}>
                                {appointment.appointmentDate ? new Date(appointment.appointmentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                              </td>
                              <td style={{ padding: '0.875rem 1rem', color: '#64748b', fontSize: '0.9375rem', borderRight: '1px solid #f1f5f9' }}>
                                {appointment.appointmentTime || appointment.timeSlot || 'N/A'}
                              </td>
                              <td style={{ padding: '0.875rem 1rem', color: '#64748b', fontSize: '0.9375rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #f1f5f9' }}>
                                {appointment.symptoms || appointment.reason || appointment.notes || 'General Checkup'}
                              </td>
                              <td style={{ padding: '0.875rem 1rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                                <span style={{
                                  padding: '0.25rem 0.625rem',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  fontWeight: '500',
                                  background: appointment.status === 'confirmed' ? '#dcfce7' :
                                    appointment.status === 'completed' ? '#d1fae5' :
                                      appointment.status === 'cancelled' ? '#fee2e2' :
                                        appointment.status === 'pending' ? '#fef3c7' : '#f1f5f9',
                                  color: appointment.status === 'confirmed' ? '#166534' :
                                    appointment.status === 'completed' ? '#047857' :
                                      appointment.status === 'cancelled' ? '#dc2626' :
                                        appointment.status === 'pending' ? '#ca8a04' : '#64748b'
                                }}>
                                  {appointment.status ? appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1) : 'Pending'}
                                </span>
                              </td>
                              <td style={{ padding: '0.875rem 1rem', textAlign: 'center' }}>
                                <button
                                  onClick={() => {
                                    setSelectedAppointment(appointment);
                                    setShowViewModal(true);
                                  }}
                                  title="View Details"
                                  style={{
                                    width: '28px',
                                    height: '28px',
                                    padding: 0,
                                    border: '1px solid #bfdbfe',
                                    background: '#dbeafe',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#2563eb'
                                  }}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                    <circle cx="12" cy="12" r="3"></circle>
                                  </svg>
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                              <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>📅</div>
                              <p style={{ fontSize: '0.9375rem', fontWeight: '500' }}>No appointments found</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Two Column Layout: Camps & Specializations */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.25rem' }}>
                  {/* Left: Upcoming Free Camps Table */}
                  <div className="camps-section" style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)', border: '1px solid #e2e8f0', position: 'relative' }}>
                    <div className="section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                      <h2 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#0f172a', margin: 0, fontFamily: 'Inter, sans-serif' }}>Upcoming Free Camps</h2>
                      <button
                        className="view-all-btn"
                        onClick={() => setActiveTab('freecamps')}
                        style={{
                          background: 'transparent',
                          color: '#3b82f6',
                          border: 'none',
                          padding: '0',
                          cursor: 'pointer',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          fontFamily: 'Inter, sans-serif',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          width: 'fit-content',
                          marginLeft: 'auto'
                        }}
                      >
                        View All
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                      </button>
                    </div>

                    <div className="table-container" style={{ overflowX: 'auto', maxHeight: '400px', overflowY: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Inter, sans-serif' }}>
                        <thead style={{ position: 'sticky', top: 0, background: '#ffffff', zIndex: 1 }}>
                          <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Camp Name</th>
                            <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Date</th>
                            <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Location</th>
                            <th style={{ padding: '0.75rem 0.5rem', textAlign: 'center', fontWeight: '500', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Participants</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overviewStats.upcomingCamps.length > 0 ? (
                            overviewStats.upcomingCamps.map((camp: any, index: number) => (
                              <tr key={camp._id || index} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                                <td style={{ padding: '0.75rem 0.5rem', color: '#0f172a', fontWeight: '500', fontSize: '0.8125rem', borderRight: '1px solid #f1f5f9' }}>
                                  {camp.title || camp.name || 'N/A'}
                                </td>
                                <td style={{ padding: '0.75rem 0.5rem', color: '#64748b', fontSize: '0.8125rem', whiteSpace: 'nowrap', borderRight: '1px solid #f1f5f9' }}>
                                  {camp.date ? new Date(camp.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                </td>
                                <td style={{ padding: '0.75rem 0.5rem', color: '#64748b', fontSize: '0.8125rem', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #f1f5f9' }}>
                                  {typeof camp.location === 'object'
                                    ? `${camp.location?.address || ''}${camp.location?.district ? ', ' + camp.location.district : ''}${camp.location?.state ? ', ' + camp.location.state : ''}`.trim() || 'N/A'
                                    : camp.location || camp.address || 'N/A'}
                                </td>
                                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                                  <span style={{
                                    padding: '0.25rem 0.625rem',
                                    borderRadius: '6px',
                                    fontSize: '0.75rem',
                                    fontWeight: '600',
                                    background: '#dbeafe',
                                    color: '#1e40af'
                                  }}>
                                    {camp.participants?.length || camp.registeredCount || 0}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8' }}>
                                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>🏕️</div>
                                <p style={{ fontSize: '0.9375rem', fontWeight: '500', margin: 0 }}>No upcoming camps</p>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Right: Clinic Specializations */}
                  <div className="specializations-section" style={{ background: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)', border: '1px solid #e2e8f0', position: 'relative' }}>
                    <div className="section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                      <h2 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#0f172a', margin: 0, fontFamily: 'Inter, sans-serif' }}>Our Specializations</h2>
                      <span style={{
                        padding: '0.375rem 0.75rem',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: '#ffffff'
                      }}>
                        {(user?.clinicDetails?.specialties?.length || user?.clinicDetails?.specializations?.length || 0)} Specialties
                      </span>
                    </div>

                    <div className="specializations-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', maxHeight: '400px', overflowY: 'auto' }}>
                      {((user?.clinicDetails?.specialties && user.clinicDetails.specialties.length > 0) || (user?.clinicDetails?.specializations && user.clinicDetails.specializations.length > 0)) ? (
                        (user?.clinicDetails?.specialties || user?.clinicDetails?.specializations || []).map((specialtyItem: any, index: number) => {
                          // Extract ID - handle ObjectId object or plain string
                          const specialtyId = typeof specialtyItem === 'object' 
                            ? (specialtyItem?._id || specialtyItem?.$oid || String(specialtyItem)) 
                            : specialtyItem;
                          
                          // Find matching specialization from the list
                          const specialtyData = specializations.find((s: any) => {
                            const sId = typeof s._id === 'object' ? (s._id?.$oid || s._id) : s._id;
                            return sId === specialtyId || String(sId) === String(specialtyId);
                          });
                          
                          const specialtyName = specialtyData?.name ||
                            (typeof specialtyItem === 'object' && specialtyItem?.name) ||
                            'Specialty';

                          return (
                            <div
                              key={index}
                              style={{
                                padding: '1rem',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, #667eea15 0%, #764ba215 100%)',
                                border: '1px solid #e9d5ff',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.2)';
                                e.currentTarget.style.borderColor = '#c084fc';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                                e.currentTarget.style.borderColor = '#e9d5ff';
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <div style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '8px',
                                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                                  </svg>
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{
                                    fontSize: '0.875rem',
                                    fontWeight: '600',
                                    color: '#0f172a',
                                    fontFamily: 'Inter, sans-serif',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}>
                                    {specialtyName}
                                  </div>
                                </div>
                              </div>
                              <div style={{
                                fontSize: '0.6875rem',
                                color: '#64748b',
                                fontFamily: 'Inter, sans-serif',
                                fontWeight: '500'
                              }}>
                                {specialtyData?.description?.substring(0, 50) || 'Expert medical care'}...
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div style={{ gridColumn: '1 / -1', padding: '3rem 1rem', textAlign: 'center', color: '#94a3b8' }}>
                          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>🏥</div>
                          <p style={{ fontSize: '0.9375rem', fontWeight: '500', margin: 0 }}>No specializations added</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'content' && (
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
                }}>Content Studio</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Manage your videos and media content</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => setShowVideoAnalytics(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    color: '#475569',
                    fontSize: '0.9375rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                  Analytics
                </button>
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
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  Upload Video
                </button>
              </div>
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
                { label: 'Comments', value: contentStats.totalComments, color: '#f97316', icon: '💬' }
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

        {activeTab === 'payments' && (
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
                }}>Payments & Wallet</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Manage your payments and wallet transactions</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={fetchPaymentHistory}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    color: '#475569',
                    fontSize: '0.9375rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="14" rx="2" ry="2" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  Payment History
                </button>
                <button
                  onClick={fetchWalletData}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 1.25rem',
                    background: '#10b981',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#ffffff',
                    fontSize: '0.9375rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="23 4 23 10 17 10" />
                    <polyline points="1 20 1 14 7 14" />
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                  </svg>
                  Refresh
                </button>
              </div>
            </div>

            {walletLoading ? (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '200px',
                background: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
                  <p style={{ color: '#64748b', margin: 0 }}>Loading wallet data...</p>
                </div>
              </div>
            ) : walletData ? (
              <>
                {/* Wallet Stats */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '1rem',
                  marginBottom: '1.5rem'
                }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    color: '#ffffff',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)'
                  }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: '500', opacity: 0.9, marginBottom: '0.25rem' }}>Rupees Balance</div>
                    <div style={{ fontSize: '2rem', fontWeight: '700', lineHeight: '1' }}>{walletData.balances.coins}</div>
                    <div style={{ fontSize: '0.8125rem', opacity: 0.9, marginTop: '0.25rem' }}>≈ ₹{walletData.balances.rupees}</div>
                  </div>
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>Lifetime Earned</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6', lineHeight: '1' }}>+{walletData.lifetime.coinsEarned}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>HealthCoins</div>
                  </div>
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>Lifetime Spent</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#ef4444', lineHeight: '1' }}>-{walletData.lifetime.coinsSpent}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>HealthCoins</div>
                  </div>
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>Locked Rupees</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#f97316', lineHeight: '1' }}>🔒 {walletData.balances.lockedCoins}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>Pending</div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                  border: '1px solid #e2e8f0',
                  padding: '1.25rem',
                  marginBottom: '1.5rem'
                }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0' }}>Quick Actions</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                    {[
                      { icon: '🎫', label: 'Generate QR', action: () => setShowQRGenerator(true), color: '#8b5cf6' },
                      { icon: '💰', label: 'Withdraw', action: () => setActiveTab('withdrawals'), color: '#10b981' },
                      { icon: '🔄', label: 'Exchange', action: () => { }, color: '#3b82f6' },
                      { icon: '📤', label: 'Transfer', action: () => { }, color: '#f97316' }
                    ].map((action, index) => (
                      <button
                        key={index}
                        onClick={action.action}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '1rem',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '10px',
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ fontSize: '1.5rem' }}>{action.icon}</span>
                        <span style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#0f172a' }}>{action.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transactions List */}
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
                    <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Recent Transactions</h3>
                  </div>
                  <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    {transactionsLoading ? (
                      <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading transactions...</div>
                    ) : transactions.length > 0 ? (
                      transactions.map((transaction: any, index: number) => (
                        <div
                          key={transaction._id || index}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                            padding: '1rem 1.25rem',
                            borderBottom: index < transactions.length - 1 ? '1px solid #f1f5f9' : 'none'
                          }}
                        >
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            background: transaction.type === 'credit' ? '#dcfce7' : '#fee2e2',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.25rem'
                          }}>
                            {transaction.type === 'credit' ? '⬇️' : '⬆️'}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{transaction.description}</div>
                            <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                              {transaction.source} • {new Date(transaction.date).toLocaleString()}
                            </div>
                          </div>
                          <div style={{
                            fontSize: '1rem',
                            fontWeight: '600',
                            color: transaction.type === 'credit' ? '#10b981' : '#ef4444'
                          }}>
                            {transaction.type === 'credit' ? '+' : '-'}{transaction.amount} 🪙
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</div>
                        No transactions found
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '3rem',
                textAlign: 'center',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
                <p style={{ color: '#64748b', marginBottom: '1rem' }}>Failed to load wallet data</p>
                <button
                  onClick={fetchWalletData}
                  style={{
                    padding: '0.625rem 1.5rem',
                    background: '#3b82f6',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'posts' && (
          <div className="posts-content" style={{ padding: '0' }}>
            {/* Professional Header - Posts & Media */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <div>
                <h1 style={{
                  fontSize: '1.75rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  fontFamily: 'Inter, sans-serif',
                  letterSpacing: '-0.025em'
                }}>Posts & Media</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.375rem 0 0 0',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: '400'
                }}>Manage your videos and media content</p>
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
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  fontFamily: 'Inter, sans-serif',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14"></path>
                </svg>
                Upload Video
              </button>
            </div>

            <VideoList
              hospitalId={user?.id}
              onVideoClick={(video) => console.log('Video clicked:', video)}
              onDelete={handleVideoDelete}
              showActions={true}
              refreshTrigger={videoRefreshTrigger}
            />
          </div>
        )}

        {activeTab === 'patients' && (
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
                }}>Patient Management</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Manage your patients and medical records</p>
              </div>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              padding: '1.25rem'
            }}>
              <PatientManagement />
            </div>
          </div>
        )}

        {activeTab === 'patient-history-old' && (
          <div className="patients-content-old">
            <div className="page-header">
              <h2>Patient Management</h2>
              <div className="header-actions">
                <button className="add-patient-btn">
                  + Add New Patient
                </button>
                <div className="search-bar">
                  <input type="text" placeholder="Search patients..." />
                  <button>🔍</button>
                </div>
              </div>
            </div>

            <div className="patients-stats">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <div className="stat-info">
                  <div className="stat-value">1,247</div>
                  <div className="stat-label">Total Patients</div>
                  <div className="stat-change positive">+12 this month</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">👨‍⚕️</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.todayPatients}</div>
                  <div className="stat-label">Today's Patients</div>
                  <div className="stat-change positive">+5 vs yesterday</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">❤️</div>
                <div className="stat-info">
                  <div className="stat-value">156</div>
                  <div className="stat-label">Critical Cases</div>
                  <div className="stat-change neutral">Need attention</div>
                </div>
              </div>
            </div>

            <div className="patients-filters">
              <div className="filter-group">
                <label>Status</label>
                <select>
                  <option>All Patients</option>
                  <option>Active</option>
                  <option>Critical</option>
                  <option>Discharged</option>
                </select>
              </div>
              <div className="filter-group">
                <label>Age Group</label>
                <select>
                  <option>All Ages</option>
                  <option>0-18</option>
                  <option>19-35</option>
                  <option>36-60</option>
                  <option>60+</option>
                </select>
              </div>
              <div className="filter-group">
                <label>Gender</label>
                <select>
                  <option>All</option>
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </div>
            </div>

            <div className="patients-list">
              <div className="patient-card">
                <div className="patient-avatar">👨</div>
                <div className="patient-info">
                  <div className="patient-name">Rajesh Kumar</div>
                  <div className="patient-details">
                    <span>Age: 45</span> • <span>Male</span> • <span>ID: P001247</span>
                  </div>
                  <div className="patient-contact">+91 9876543210</div>
                  <div className="patient-conditions">
                    <span className="condition">Hypertension</span>
                    <span className="condition">Diabetes</span>
                  </div>
                </div>
                <div className="patient-status">
                  <div className="status-badge critical">Critical</div>
                  <div className="last-visit">Last visit: 2 days ago</div>
                </div>
                <div className="patient-actions">
                  <button className="view-btn">👁️ View</button>
                  <button
                    className="history-btn"
                    onClick={() => {
                      setSelectedPatientId('patient_001');
                      setShowPatientHistory(true);
                    }}
                  >
                    📋 History
                  </button>
                  <button className="edit-btn">✏️ Edit</button>
                  <button className="consult-btn">💬 Consult</button>
                </div>
              </div>

              <div className="patient-card">
                <div className="patient-avatar">👩</div>
                <div className="patient-info">
                  <div className="patient-name">Priya Sharma</div>
                  <div className="patient-details">
                    <span>Age: 32</span> • <span>Female</span> • <span>ID: P001248</span>
                  </div>
                  <div className="patient-contact">+91 9876543211</div>
                  <div className="patient-conditions">
                    <span className="condition">Pregnancy</span>
                  </div>
                </div>
                <div className="patient-status">
                  <div className="status-badge active">Active</div>
                  <div className="last-visit">Last visit: 1 week ago</div>
                </div>
                <div className="patient-actions">
                  <button className="view-btn">👁️ View</button>
                  <button className="edit-btn">✏️ Edit</button>
                  <button className="consult-btn">💬 Consult</button>
                </div>
              </div>

              <div className="patient-card">
                <div className="patient-avatar">👨</div>
                <div className="patient-info">
                  <div className="patient-name">Amit Patel</div>
                  <div className="patient-details">
                    <span>Age: 28</span> • <span>Male</span> • <span>ID: P001249</span>
                  </div>
                  <div className="patient-contact">+91 9876543212</div>
                  <div className="patient-conditions">
                    <span className="condition">Recovery</span>
                  </div>
                </div>
                <div className="patient-status">
                  <div className="status-badge discharged">Discharged</div>
                  <div className="last-visit">Last visit: 3 weeks ago</div>
                </div>
                <div className="patient-actions">
                  <button className="view-btn">👁️ View</button>
                  <button className="edit-btn">✏️ Edit</button>
                  <button className="follow-up-btn">🔄 Follow-up</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="overview-content">
            <AppointmentScheduler />
          </div>
        )}

        {/* Consultations Tab - Temporarily Disabled */}
        {false && activeTab === 'consultations' && (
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
                }}>Digital Consultations</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Manage video and phone consultations</p>
              </div>
              <button
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  background: '#10b981',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#ffffff',
                  fontSize: '0.9375rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
                Start Video Call
              </button>
            </div>

            {/* Consultation Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              {[
                { label: 'Total Consultations', value: 145, change: '+15 this week', color: '#3b82f6', icon: '💬' },
                { label: 'Video Calls', value: 89, change: '+8 this week', color: '#8b5cf6', icon: '📹' },
                { label: 'Phone Calls', value: 56, change: '+7 this week', color: '#10b981', icon: '📞' },
                { label: 'Average Rating', value: '4.8', change: '+0.2 this month', color: '#f97316', icon: '⭐' }
              ].map((stat, index) => (
                <div
                  key={index}
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>{stat.icon}</span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem' }}>{stat.label}</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: '700', color: stat.color, lineHeight: '1' }}>{stat.value}</div>
                  <div style={{ fontSize: '0.75rem', color: '#10b981', marginTop: '0.25rem' }}>{stat.change}</div>
                </div>
              ))}
            </div>

            {/* Active Consultations */}
            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              marginBottom: '1.5rem',
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #e2e8f0',
                background: '#fef3c7'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#92400e', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#f97316',
                    animation: 'pulse 2s infinite'
                  }}></span>
                  Active Consultations
                </h3>
              </div>
              <div style={{ padding: '1rem' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1rem',
                  background: '#f8fafc',
                  borderRadius: '10px'
                }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: '#e0e7ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem'
                  }}>👩</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a' }}>Sarah Johnson</div>
                    <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>Started 15 min ago</div>
                  </div>
                  <span style={{
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                    background: '#dcfce7',
                    color: '#166534'
                  }}>In Progress</span>
                  <button style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.5rem 1rem',
                    background: '#3b82f6',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}>
                    📹 Join
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Consultations */}
            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #e2e8f0'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Recent Consultations</h3>
              </div>
              <div>
                {[
                  { patient: 'Rajesh Kumar', date: 'Dec 29, 2025', duration: '25 min', type: 'Video Call', rating: 5 },
                  { patient: 'Priya Sharma', date: 'Dec 28, 2025', duration: '15 min', type: 'Phone Call', rating: 4 },
                  { patient: 'Amit Patel', date: 'Dec 27, 2025', duration: '30 min', type: 'Video Call', rating: 5 }
                ].map((consultation, index) => (
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      padding: '1rem 1.25rem',
                      borderBottom: index < 2 ? '1px solid #f1f5f9' : 'none'
                    }}
                  >
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: '#f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1rem'
                    }}>👤</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{consultation.patient}</div>
                      <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>{consultation.date} • {consultation.duration}</div>
                    </div>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      background: consultation.type === 'Video Call' ? '#dbeafe' : '#dcfce7',
                      color: consultation.type === 'Video Call' ? '#1e40af' : '#166534'
                    }}>{consultation.type}</span>
                    <div style={{ color: '#f97316', fontSize: '0.875rem' }}>
                      {'⭐'.repeat(consultation.rating)}{'☆'.repeat(5 - consultation.rating)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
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
                }}>Clinic Analytics</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Track performance and growth metrics</p>
              </div>
              <select style={{
                padding: '0.625rem 1rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: '#374151',
                background: '#ffffff',
                cursor: 'pointer',
                outline: 'none'
              }}>
                <option>Last 7 days</option>
                <option>Last 30 days</option>
                <option>Last 3 months</option>
                <option>This Year</option>
              </select>
            </div>

            {/* Analytics Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                borderRadius: '12px',
                padding: '1.25rem',
                color: '#ffffff'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem'
                  }}>👥</div>
                  <span style={{ fontSize: '0.875rem', fontWeight: '500', opacity: 0.9 }}>Today's Patients</span>
                </div>
                <div style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '0.25rem' }}>{stats.todayPatients}</div>
                <div style={{ fontSize: '0.8125rem', opacity: 0.8 }}>
                  <span style={{ color: '#86efac' }}>↑ 8%</span> vs yesterday
                </div>
              </div>

              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#dcfce7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem'
                  }}>📅</div>
                  <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b' }}>Weekly Appointments</span>
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#10b981', marginBottom: '0.25rem' }}>{stats.weekAppointments}</div>
                <div style={{ fontSize: '0.8125rem', color: '#10b981' }}>↑ 15% vs last week</div>
              </div>

              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#fef3c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem'
                  }}>💰</div>
                  <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b' }}>Monthly Revenue</span>
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#f97316', marginBottom: '0.25rem' }}>₹{stats.monthlyRevenue?.toLocaleString()}</div>
                <div style={{ fontSize: '0.8125rem', color: '#10b981' }}>↑ 22% vs last month</div>
              </div>

              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: '#e0e7ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem'
                  }}>⭐</div>
                  <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b' }}>Patient Satisfaction</span>
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#8b5cf6', marginBottom: '0.25rem' }}>4.7/5</div>
                <div style={{ fontSize: '0.8125rem', color: '#10b981' }}>↑ 0.3 this month</div>
              </div>
            </div>

            {/* Charts Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
              gap: '1.5rem',
              marginBottom: '1.5rem'
            }}>
              {/* Daily Patient Flow Chart */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                padding: '1.25rem'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0' }}>Daily Patient Flow</h3>
                <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <LineChart
                    data={dailyPatients}
                    width={500}
                    height={280}
                  />
                </div>
              </div>

              {/* Consultation Types */}
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                padding: '1.25rem'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0' }}>Consultation Types</h3>
                <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <PieChart
                    data={consultationTypes}
                    size={280}
                  />
                </div>
              </div>
            </div>

            {/* Revenue Chart */}
            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0' }}>Monthly Revenue Growth</h3>
              <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BarChart
                  data={monthlyRevenue}
                  width={800}
                  height={280}
                />
              </div>
            </div>

            {/* Additional Stats Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1rem'
            }}>
              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                padding: '1.25rem'
              }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', margin: '0 0 1rem 0' }}>Top Services</h4>
                {[
                  { name: 'General Consultation', count: 145, percent: 40 },
                  { name: 'Follow-up Visits', count: 98, percent: 27 },
                  { name: 'Health Checkups', count: 76, percent: 21 },
                  { name: 'Vaccinations', count: 43, percent: 12 }
                ].map((service, index) => (
                  <div key={index} style={{ marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span style={{ fontSize: '0.8125rem', color: '#374151' }}>{service.name}</span>
                      <span style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#0f172a' }}>{service.count}</span>
                    </div>
                    <div style={{ background: '#f1f5f9', borderRadius: '4px', height: '6px', overflow: 'hidden' }}>
                      <div style={{
                        background: ['#3b82f6', '#10b981', '#f97316', '#8b5cf6'][index],
                        width: `${service.percent}%`,
                        height: '100%',
                        borderRadius: '4px'
                      }}></div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                padding: '1.25rem'
              }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', margin: '0 0 1rem 0' }}>Peak Hours</h4>
                {[
                  { time: '10:00 - 12:00', patients: 35, color: '#ef4444' },
                  { time: '14:00 - 16:00', patients: 28, color: '#f97316' },
                  { time: '09:00 - 10:00', patients: 22, color: '#fbbf24' },
                  { time: '16:00 - 18:00', patients: 18, color: '#84cc16' }
                ].map((hour, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem',
                    background: index === 0 ? '#fef2f2' : '#f8fafc',
                    borderRadius: '8px',
                    marginBottom: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: hour.color
                      }}></div>
                      <span style={{ fontSize: '0.8125rem', color: '#374151' }}>{hour.time}</span>
                    </div>
                    <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#0f172a' }}>{hour.patients} patients</span>
                  </div>
                ))}
              </div>

              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0',
                padding: '1.25rem'
              }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', margin: '0 0 1rem 0' }}>Patient Demographics</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {[
                    { label: 'Male', value: '48%', icon: '👨', bg: '#dbeafe' },
                    { label: 'Female', value: '52%', icon: '👩', bg: '#fce7f3' },
                    { label: 'Adults', value: '68%', icon: '🧑', bg: '#dcfce7' },
                    { label: 'Children', value: '32%', icon: '👶', bg: '#fef3c7' }
                  ].map((demo, index) => (
                    <div key={index} style={{
                      padding: '0.75rem',
                      background: demo.bg,
                      borderRadius: '10px',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{demo.icon}</div>
                      <div style={{ fontSize: '1.125rem', fontWeight: '700', color: '#0f172a' }}>{demo.value}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{demo.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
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
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  Clinic Profile
                </h2>
                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
                  Manage your clinic information and settings
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setShowProfileEdit(true)}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                Edit Profile
              </button>
              <button
                onClick={() => setShowAddDoctor(true)}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                  <line x1="23" y1="11" x2="17" y2="11" />
                </svg>
                ➕ Add Doctor
              </button>
              </div>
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
                  background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#1e40af', margin: 0 }}>Basic Information</h3>
                </div>
                <div style={{ padding: '1rem 1.25rem' }}>
                  {[
                    { label: 'Clinic Name', value: user?.name },
                    { label: 'Registration No', value: user?.clinicDetails?.registrationNumber },
                    { label: 'Email', value: user?.email },
                    { label: 'Phone', value: user?.phone },
                    { label: 'Established Year', value: user?.clinicDetails?.establishedYear },
                    { label: 'Total Rooms', value: user?.clinicDetails?.totalRooms },
                    { label: 'Specialization', value: user?.clinicDetails?.specialization }
                  ].map((item, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.625rem 0',
                      borderBottom: index < 6 ? '1px solid #f1f5f9' : 'none'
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
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0369a1', margin: 0 }}>About Clinic</h3>
                  </div>
                  <div style={{ padding: '1.25rem' }}>
                    <p style={{ margin: 0, lineHeight: '1.7', color: '#475569', fontSize: '0.9375rem' }}>{user.description}</p>
                  </div>
                </div>
              )}

              {/* Specializations */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '1rem 1.25rem',
                  background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                    </svg>
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#047857', margin: 0 }}>Specializations</h3>
                </div>
                <div style={{ padding: '1rem 1.25rem' }}>
                  {((user?.clinicDetails?.specialties && user.clinicDetails.specialties.length > 0) || (user?.clinicDetails?.specializations && user.clinicDetails.specializations.length > 0)) ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {(user?.clinicDetails?.specialties || user?.clinicDetails?.specializations || []).map((specialtyItem: any, index: number) => {
                        // Extract ID - handle ObjectId object or plain string
                        const specialtyId = typeof specialtyItem === 'object' 
                          ? (specialtyItem?._id || specialtyItem?.$oid || String(specialtyItem)) 
                          : specialtyItem;
                        return (
                          <span key={index} style={{
                            padding: '0.375rem 0.875rem',
                            background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                            color: '#047857',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            border: '1px solid #a7f3d0'
                          }}>
                            {getSpecializationName(specialtyId)}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: '0.875rem', margin: 0, textAlign: 'center' }}>No specializations added. Click Edit Profile to add.</p>
                  )}
                </div>
              </div>

              {/* Service Discounts Display */}
              {user?.serviceDiscounts && user.serviceDiscounts.length > 0 && (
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
                    background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                          <path d="M6 9H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-2m-4-3V7a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v1m4-3h4" />
                          <circle cx="9" cy="15" r="1" />
                          <circle cx="9" cy="15" r="4" fill="none" />
                        </svg>
                      </div>
                      <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#047857', margin: 0 }}>Service Discounts</h3>
                      <span style={{
                        marginLeft: '0.5rem',
                        padding: '0.25rem 0.75rem',
                        background: '#d1fae5',
                        color: '#047857',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}>
                        {user.serviceDiscounts.filter((s: any) => s.isActive !== false).length} Active
                      </span>
                    </div>
                    <button
                      onClick={() => setShowProfileEdit(true)}
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '0.8125rem',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      Edit
                    </button>
                  </div>

                  <div style={{ padding: '1rem 1.25rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
                      {user.serviceDiscounts
                        .filter((service: any) => service.isActive !== false)
                        .map((service: any, index: number) => (
                          <div
                            key={index}
                            style={{
                              position: 'relative',
                              padding: '1rem',
                              background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                              borderRadius: '12px',
                              border: '1px solid #a7f3d0',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-4px)';
                              e.currentTarget.style.boxShadow = '0 10px 20px rgba(16, 185, 129, 0.15)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          >
                            {/* Discount Badge */}
                            <div style={{
                              position: 'absolute',
                              top: '0.75rem',
                              right: '0.75rem',
                              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                              color: 'white',
                              padding: '0.375rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.875rem',
                              fontWeight: '700',
                              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                            }}>
                              {service.discountPercentage}% OFF
                            </div>

                            {/* Service Name */}
                            <div style={{ marginBottom: '0.5rem', paddingRight: '70px' }}>
                              <div style={{
                                fontSize: '0.9375rem',
                                fontWeight: '600',
                                color: '#047857',
                                marginBottom: '0.25rem'
                              }}>
                                {service.serviceName}
                              </div>
                              {service.description && (
                                <div style={{
                                  fontSize: '0.75rem',
                                  color: '#059669',
                                  fontWeight: '500'
                                }}>
                                  {service.description}
                                </div>
                              )}
                            </div>

                            {/* Meta Info */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              fontSize: '0.75rem',
                              color: '#047857',
                              fontWeight: '500',
                              paddingTop: '0.5rem',
                              borderTop: '1px solid #a7f3d0'
                            }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="1" />
                                <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m2.12 2.12l4.24 4.24M1 12h6m6 0h6m-1.78 6.22l-4.24-4.24m-2.12-2.12l-4.24-4.24" />
                              </svg>
                              Active Discount
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Doctors Section */}
              {doctors && doctors.length > 0 && (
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
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#0ea5e9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="8.5" cy="7" r="4" />
                          <polyline points="17 11 19 13 23 9" />
                        </svg>
                      </div>
                      <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0c4a6e', margin: 0 }}>Clinic Doctors</h3>
                    </div>
                    <div style={{
                      padding: '0.375rem 0.75rem',
                      background: '#0ea5e9',
                      color: 'white',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '600'
                    }}>
                      {doctors.length} {doctors.length === 1 ? 'Doctor' : 'Doctors'}
                    </div>
                  </div>
                  <div style={{ padding: '1rem' }}>
                    {doctorsLoading ? (
                      <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
                        <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#0ea5e9', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
                        Loading doctors...
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                        {doctors.map((doctor: any, index: number) => (
                          <div key={doctor._id || index} style={{
                            position: 'relative',
                            opacity: doctor.isActive ? 1 : 0.6,
                            background: '#fafafa',
                            borderRadius: '12px',
                            border: doctor.isActive ? '1px solid #e2e8f0' : '1px solid #f1f5f9',
                            padding: '1rem',
                            transition: 'all 0.2s ease'
                          }}>
                            {/* Action Buttons */}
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
                                  setSelectedDegrees(doctor.degrees || []);
                                  const hasOtherDegree = doctor.degrees?.some((d: string) =>
                                    !degreeOptions.includes(d)
                                  );
                                  if (hasOtherDegree) {
                                    setShowOtherDegree(true);
                                    const otherDegree = doctor.degrees?.find((d: string) =>
                                      !degreeOptions.includes(d)
                                    );
                                    setOtherDegreeValue(otherDegree || '');
                                  } else {
                                    setShowOtherDegree(false);
                                    setOtherDegreeValue('');
                                  }
                                  setDoctorServiceDiscounts(doctor.serviceDiscounts || []);
                                  setExistingCertificates(doctor.certificates || []);
                                  setDoctorCertificates([]);
                                  setNewCertificateName('');
                                  setNewCertificateType('certificate');
                                  setShowEditDoctor(true);
                                }}
                                style={{
                                  padding: '0.375rem 0.625rem',
                                  background: '#3b82f6',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.6875rem',
                                  fontWeight: '600'
                                }}
                                title="Edit Doctor"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDeleteDoctor(doctor._id)}
                                style={{
                                  padding: '0.375rem 0.625rem',
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.6875rem',
                                  fontWeight: '600'
                                }}
                                title="Remove Doctor"
                              >
                                🗑️
                              </button>
                              <button
                                onClick={() => handleToggleDoctorStatus(doctor)}
                                style={{
                                  padding: '0.375rem 0.625rem',
                                  background: doctor.isActive ? '#10b981' : '#6b7280',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.6875rem',
                                  fontWeight: '600'
                                }}
                                title={doctor.isActive ? 'Active' : 'Inactive'}
                              >
                                {doctor.isActive ? '✓' : '✗'}
                              </button>
                              <button
                                onClick={() => openPhotoGallery(doctor)}
                                style={{
                                  padding: '0.375rem 0.625rem',
                                  background: '#f59e0b',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.6875rem',
                                  fontWeight: '600'
                                }}
                                title="Photo Gallery"
                              >
                                📷
                              </button>
                            </div>

                            {/* Doctor Photo */}
                            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.5rem' }}>
                              <div style={{
                                width: '50px',
                                height: '50px',
                                borderRadius: '50%',
                                background: '#e2e8f0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                                flexShrink: 0
                              }}>
                                {doctor.photo ? (
                                  <img
                                    src={getImageUrl(doctor.photo)}
                                    alt={doctor.name}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                      const fallback = (e.target as HTMLImageElement).nextElementSibling as HTMLElement;
                                      if (fallback) fallback.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                <span style={{ fontSize: '1.5rem', display: doctor.photo ? 'none' : 'flex' }}>👨‍⚕️</span>
                              </div>
                              <div style={{ flex: 1 }}>
                                <h4 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 0.25rem 0' }}>{doctor.name}</h4>
                                <p style={{ fontSize: '0.75rem', color: '#0ea5e9', fontWeight: '600', margin: '0' }}>{doctor.designation}</p>
                              </div>
                            </div>

                            <div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                  🩺 {getSpecializationName(doctor.specialization)}
                                </span>
                                {doctor.degrees && doctor.degrees.length > 0 && (
                                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                    🎓 {doctor.degrees.join(', ')}
                                  </span>
                                )}
                                {doctor.phone && (
                                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                    📞 {doctor.phone}
                                  </span>
                                )}
                                {doctor.experience && (
                                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                    📅 {doctor.experience} years exp
                                  </span>
                                )}
                                {doctor.consultationFee && (
                                  <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                    💰 ₹{doctor.consultationFee}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Availability Section */}
                            {((doctor.availableDays && doctor.availableDays.length > 0) || (doctor.timings && (doctor.timings.from || doctor.timings.to))) && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                                <div style={{
                                  fontSize: '0.6875rem',
                                  fontWeight: '600',
                                  color: '#2563eb',
                                  marginBottom: '0.5rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}>
                                  🗓️ Availability
                                </div>
                                {doctor.availableDays && doctor.availableDays.length > 0 && (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '0.375rem' }}>
                                    {doctor.availableDays.map((day: string, idx: number) => (
                                      <span
                                        key={idx}
                                        style={{
                                          background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
                                          color: '#1d4ed8',
                                          padding: '0.125rem 0.375rem',
                                          borderRadius: '4px',
                                          fontSize: '0.625rem',
                                          fontWeight: '600'
                                        }}
                                      >
                                        {day.slice(0, 3)}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {doctor.timings && (doctor.timings.from || doctor.timings.to) && (
                                  <span style={{
                                    fontSize: '0.6875rem',
                                    color: '#475569',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    fontWeight: '500'
                                  }}>
                                    ⏰ {doctor.timings.from || '--:--'} - {doctor.timings.to || '--:--'}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Service Discounts Display */}
                            {doctor.serviceDiscounts && doctor.serviceDiscounts.length > 0 && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                                <div style={{
                                  fontSize: '0.6875rem',
                                  fontWeight: '600',
                                  color: '#16a34a',
                                  marginBottom: '0.5rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}>
                                  💰 Special Discounts
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                                  {doctor.serviceDiscounts.filter((sd: any) => sd.isActive !== false).slice(0, 4).map((discount: any, idx: number) => (
                                    <span
                                      key={idx}
                                      style={{
                                        background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                                        color: '#166534',
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '6px',
                                        fontSize: '0.6875rem',
                                        fontWeight: '600',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                    >
                                      {discount.serviceName}: {discount.discountPercentage}% OFF
                                    </span>
                                  ))}
                                  {doctor.serviceDiscounts.filter((sd: any) => sd.isActive !== false).length > 4 && (
                                    <span style={{
                                      background: '#f1f5f9',
                                      color: '#64748b',
                                      padding: '0.25rem 0.5rem',
                                      borderRadius: '6px',
                                      fontSize: '0.6875rem'
                                    }}>
                                      +{doctor.serviceDiscounts.filter((sd: any) => sd.isActive !== false).length - 4} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Photo Gallery Display */}
                            {doctor.photos && doctor.photos.length > 0 && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                                <div 
                                  style={{
                                    fontSize: '0.6875rem',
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
                                    style={{ marginTop: '0.375rem', fontSize: '0.6875rem', color: '#64748b', textAlign: 'center', cursor: 'pointer' }}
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

                            {/* Certificates Display */}
                            {doctor.certificates && doctor.certificates.length > 0 && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                                <div style={{
                                  fontSize: '0.6875rem',
                                  fontWeight: '600',
                                  color: '#7c3aed',
                                  marginBottom: '0.5rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}>
                                  📜 Certificates & Degrees
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                                  {doctor.certificates.slice(0, 3).map((cert: any, idx: number) => (
                                    <a
                                      key={idx}
                                      href={getImageUrl(cert.url)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        background: cert.type === 'degree' ? 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' :
                                          cert.type === 'license' ? 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' :
                                            'linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 100%)',
                                        color: cert.type === 'degree' ? '#1d4ed8' : cert.type === 'license' ? '#b45309' : '#7c3aed',
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '6px',
                                        fontSize: '0.6875rem',
                                        fontWeight: '600',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                        textDecoration: 'none'
                                      }}
                                    >
                                      {cert.type === 'degree' ? '🎓' : cert.type === 'license' ? '🪪' : '📜'} {cert.name}
                                    </a>
                                  ))}
                                  {doctor.certificates.length > 3 && (
                                    <span style={{
                                      background: '#f1f5f9',
                                      color: '#64748b',
                                      padding: '0.25rem 0.5rem',
                                      borderRadius: '6px',
                                      fontSize: '0.6875rem'
                                    }}>
                                      +{doctor.certificates.length - 3} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Doctor Gallery Photos */}
                            {/* {doctor.photos && doctor.photos.length > 0 && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                                <div style={{
                                  fontSize: '0.6875rem',
                                  fontWeight: '600',
                                  color: '#f59e0b',
                                  marginBottom: '0.5rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}>
                                  📷 Gallery ({doctor.photos.length} photos)
                                </div>
                                <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
                                  {doctor.photos.slice(0, 4).map((photo: any, idx: number) => (
                                    <img
                                      key={idx}
                                      src={getImageUrl(photo.url)}
                                      alt={photo.caption || `Photo ${idx + 1}`}
                                      style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '6px',
                                        objectFit: 'cover',
                                        cursor: 'pointer',
                                        border: '2px solid #fef3c7'
                                      }}
                                      onClick={() => window.open(getImageUrl(photo.url), '_blank')}
                                    />
                                  ))}
                                  {doctor.photos.length > 4 && (
                                    <div style={{
                                      width: '40px',
                                      height: '40px',
                                      borderRadius: '6px',
                                      background: '#f1f5f9',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '0.6875rem',
                                      color: '#64748b',
                                      fontWeight: '600'
                                    }}>
                                      +{doctor.photos.length - 4}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )} */}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Insurance & Payment */}
              {(user?.clinicDetails?.insuranceAccepted?.length > 0 || user?.clinicDetails?.paymentModes?.length > 0) && (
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
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                        <line x1="1" y1="10" x2="23" y2="10" />
                      </svg>
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#be185d', margin: 0 }}>Insurance & Payment</h3>
                  </div>
                  <div style={{ padding: '1rem 1.25rem' }}>
                    {user?.clinicDetails?.insuranceAccepted && user.clinicDetails.insuranceAccepted.length > 0 && (
                      <div style={{ marginBottom: user?.clinicDetails?.paymentModes?.length > 0 ? '1rem' : 0 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Insurance Accepted</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                          {user.clinicDetails.insuranceAccepted.map((ins: string, i: number) => (
                            <span key={i} style={{ padding: '0.25rem 0.75rem', background: '#fce7f3', color: '#be185d', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '500' }}>{ins}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {user?.clinicDetails?.paymentModes && user.clinicDetails.paymentModes.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Payment Modes</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                          {user.clinicDetails.paymentModes.map((mode: string, i: number) => (
                            <span key={i} style={{ padding: '0.25rem 0.75rem', background: '#eff6ff', color: '#1d4ed8', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '500' }}>{mode}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Accreditations */}
              {user?.clinicDetails?.accreditations && user.clinicDetails.accreditations.length > 0 && (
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
                    background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                        <circle cx="12" cy="8" r="7" />
                        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                      </svg>
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#b45309', margin: 0 }}>Accreditations & Certifications</h3>
                  </div>
                  <div style={{ padding: '1rem 1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
                    {user.clinicDetails.accreditations.map((acc: any, index: number) => (
                      <div key={index} style={{
                        padding: '0.75rem',
                        background: '#fffbeb',
                        borderRadius: '10px',
                        border: '1px solid #fef3c7'
                      }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#78350f', marginBottom: '0.25rem' }}>{acc.name}</div>
                        {acc.validTill && (
                          <div style={{ fontSize: '0.6875rem', color: '#b45309' }}>Valid till: {new Date(acc.validTill).toLocaleDateString()}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Images/Gallery */}
              {user?.images?.gallery && user.images.gallery.length > 0 && (
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  gridColumn: '1 / -1'
                }}>
                  <div 
                    style={{
                      padding: '1rem 1.25rem',
                      background: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
                      borderBottom: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      setCarouselPhotos(user.images.gallery);
                      setCurrentPhotoIndex(0);
                      setShowPhotoCarousel(true);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                      </div>
                      <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#9f1239', margin: 0 }}>Clinic Gallery</h3>
                    </div>
                    <div style={{
                      padding: '0.375rem 0.75rem',
                      background: '#ec4899',
                      color: 'white',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '600'
                    }}>
                      {user.images.gallery.length} {user.images.gallery.length === 1 ? 'Photo' : 'Photos'}
                    </div>
                  </div>
                  <div style={{ padding: '1.25rem' }}>
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', 
                      gap: '1rem' 
                    }}>
                      {user.images.gallery.map((img: any, index: number) => (
                        <div key={index} style={{
                          position: 'relative',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
                        }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-8px)';
                            e.currentTarget.style.boxShadow = '0 12px 24px rgba(236, 72, 153, 0.15)';
                            e.currentTarget.style.borderColor = '#ec4899';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.05)';
                            e.currentTarget.style.borderColor = '#e2e8f0';
                          }}
                          onClick={() => {
                            setCarouselPhotos(user.images.gallery);
                            setCurrentPhotoIndex(index);
                            setShowPhotoCarousel(true);
                          }}
                        >
                          <div style={{ 
                            position: 'relative', 
                            paddingTop: '75%',
                            overflow: 'hidden',
                            background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)'
                          }}>
                            <img 
                              src={getImageUrl(img.url)} 
                              alt={img.caption || `Gallery ${index + 1}`}
                              style={{
                                position: 'absolute',
                                top: '0',
                                left: '0',
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                transition: 'transform 0.3s ease'
                              }}
                              onMouseEnter={(e) => {
                                (e.target as HTMLElement).style.transform = 'scale(1.1)';
                              }}
                              onMouseLeave={(e) => {
                                (e.target as HTMLElement).style.transform = 'scale(1)';
                              }}
                            />
                          </div>
                          {img.caption && (
                            <div style={{ 
                              padding: '0.75rem',
                              background: 'white'
                            }}>
                              <p style={{ 
                                margin: 0,
                                fontSize: '0.8125rem',
                                color: '#64748b',
                                fontWeight: '500',
                                lineHeight: '1.5'
                              }}>
                                {img.caption}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div style={{ fontFamily: 'Inter, sans-serif', padding: '1rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.5rem' }}>Analytics</h2>
            {/* Analytics content here */}
          </div>
        )}

        {activeTab === 'doctors' && (
          <div style={{ fontFamily: 'Inter, sans-serif', padding: '1rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '1.5rem' }}>Doctors Management</h2>
            {/* Doctors content here */}
          </div>
        )}

        {activeTab === 'settings' && (
          <div style={{ fontFamily: 'Inter, sans-serif', padding: '1rem' }}>
            {/* Settings Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              {/* Terms & Conditions Link */}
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
                  background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: '1rem' }}>📋</span>
                  </div>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#6d28d9', margin: 0 }}>Legal & Policies</h3>
                </div>
                <div style={{ padding: '1.25rem' }}>
                  <button
                    onClick={() => setShowTermsModal(true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      width: '100%',
                      padding: '1rem 1.25rem',
                      background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
                      border: '1px solid #ddd6fe',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      textAlign: 'left'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#8b5cf6';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#ddd6fe';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <span style={{ fontSize: '1.25rem' }}>📜</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#1e1b4b', marginBottom: '0.25rem' }}>
                        Terms & Conditions
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>
                        View our platform policies and guidelines
                      </div>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>



          </div>
        )}

        {/* Add Doctor Modal - Moved outside profile tab for proper z-index stacking */}
        {showAddDoctor && (
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'rgba(0, 0, 0, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 1000
                }}
                onClick={() => {
                  setShowAddDoctor(false);
                  setDoctorServiceDiscounts([]);
                  setNewDoctorServiceName('');
                  setNewDoctorDiscountPercentage(0);
                  setNewDoctorServiceDescription('');
                  setDoctorCertificates([]);
                  setNewCertificateName('');
                  setNewCertificateType('certificate');
                }}
              >
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    width: '90%',
                    maxWidth: '700px',
                    maxHeight: '90vh',
                    overflow: 'auto',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{
                    padding: '1.25rem 1.5rem',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
                  }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#ffffff', margin: 0 }}>➕ Add New Doctor</h2>
                    <button
                      onClick={() => {
                        setShowAddDoctor(false);
                        setDoctorServiceDiscounts([]);
                        setNewDoctorServiceName('');
                        setNewDoctorDiscountPercentage(0);
                        setNewDoctorServiceDescription('');
                        setDoctorCertificates([]);
                        setNewCertificateName('');
                        setNewCertificateType('certificate');
                      }}
                      style={{
                        background: 'rgba(255, 255, 255, 0.2)',
                        border: 'none',
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        color: '#ffffff',
                        fontSize: '1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >✕</button>
                  </div>
                  <form onSubmit={handleAddDoctor} style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      
                      {/* ====== PHOTO GALLERY SECTION ====== */}
                      <div style={{ gridColumn: 'span 2', marginBottom: '0.5rem' }}>
                        <div style={{
                          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                          padding: '1.25rem',
                          borderRadius: '12px',
                          border: '1px solid #93c5fd'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '1rem'
                          }}>
                            <h4 style={{
                              margin: 0,
                              color: '#1d4ed8',
                              fontSize: '1rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}>
                              📷 Main Profile Photo & Gallery
                              <span style={{
                                background: '#3b82f6',
                                color: 'white',
                                padding: '0.125rem 0.5rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600'
                              }}>
                                {doctorPhotos.length}/10
                              </span>
                            </h4>
                          </div>
                          
                          {/* Main Profile Photo */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                            padding: '1rem',
                            border: '2px dashed #93c5fd',
                            borderRadius: '12px',
                            background: '#f0f9ff',
                            marginBottom: '1rem'
                          }}>
                            <div id="addDoctorPhotoPreviewContainer" style={{
                              width: '80px',
                              height: '80px',
                              borderRadius: '50%',
                              background: '#e0f2fe',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              overflow: 'hidden',
                              flexShrink: 0
                            }}>
                              <span id="addDoctorPhotoPlaceholder" style={{ fontSize: '2rem' }}>👤</span>
                              <img id="addDoctorPhotoPreview" alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'none' }} />
                            </div>
                            <div style={{ flex: 1 }}>
                              <input
                                type="file"
                                id="addDoctorPhoto"
                                name="photo"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  const preview = document.getElementById('addDoctorPhotoPreview') as HTMLImageElement;
                                  const placeholder = document.getElementById('addDoctorPhotoPlaceholder');
                                  if (file && preview && placeholder) {
                                    const reader = new FileReader();
                                    reader.onload = (ev) => {
                                      preview.src = ev.target?.result as string;
                                      preview.style.display = 'block';
                                      placeholder.style.display = 'none';
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                              <label htmlFor="addDoctorPhoto" style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.5rem 1rem',
                                background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                                color: 'white',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.875rem',
                                fontWeight: '500'
                              }}>
                                📸 Upload Profile Photo
                              </label>
                              <p style={{ fontSize: '0.75rem', color: '#1e40af', margin: '0.5rem 0 0 0' }}>
                                Main profile photo (JPG, PNG - Max 5MB)
                              </p>
                            </div>
                          </div>
                          
                          {/* Additional Gallery Photos */}
                          <div>
                            <label style={{
                              display: 'block',
                              fontWeight: '500',
                              color: '#1e40af',
                              marginBottom: '0.5rem',
                              fontSize: '0.875rem'
                            }}>
                              Additional Gallery Photos (up to 10 total)
                            </label>
                            
                            <div style={{
                              border: '2px dashed #93c5fd',
                              borderRadius: '12px',
                              padding: '1rem',
                              background: '#f0f9ff',
                              marginBottom: '1rem'
                            }}>
                              <input
                                type="file"
                                id="addDoctorGalleryPhotos"
                                name="galleryPhotos"
                                accept="image/*"
                                multiple
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  const files = e.target.files;
                                  if (files && files.length > 0) {
                                    const remainingSlots = Math.min(10 - doctorPhotos.length, files.length);
                                    for (let i = 0; i < remainingSlots; i++) {
                                      const file = files[i];
                                      const reader = new FileReader();
                                      reader.onload = (ev) => {
                                        const newPhoto = {
                                          url: ev.target?.result as string,
                                          caption: '',
                                          uploadedAt: new Date().toISOString(),
                                          file: file
                                        };
                                        setDoctorPhotos(prev => [...prev, newPhoto]);
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                    
                                    if (files.length > (10 - doctorPhotos.length)) {
                                      alert(`Maximum 10 photos allowed. Only ${remainingSlots} of ${files.length} photos were added.`);
                                    }
                                  }
                                }}
                              />
                              <label
                                htmlFor="addDoctorGalleryPhotos"
                                style={{
                                  display: 'block',
                                  textAlign: 'center',
                                  padding: '1rem',
                                  background: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)',
                                  color: 'white',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.875rem',
                                  fontWeight: '500',
                                  margin: '0'
                                }}
                              >
                                🖼️ Add Multiple Gallery Photos
                              </label>
                              <p style={{
                                fontSize: '0.75rem',
                                color: '#1e40af',
                                margin: '0.5rem 0 0 0',
                                textAlign: 'center'
                              }}>
                                Select multiple images (JPG, PNG - Max 5MB each)
                              </p>
                            </div>
                            
                            {/* Gallery Preview */}
                            {doctorPhotos.length > 0 && (
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                                gap: '0.5rem',
                                marginTop: '0.5rem'
                              }}>
                                {doctorPhotos.map((photo, index) => (
                                  <div key={index} style={{ position: 'relative' }}>
                                    <img
                                      src={photo.url}
                                      alt={`Gallery ${index + 1}`}
                                      style={{
                                        width: '100%',
                                        height: '100px',
                                        objectFit: 'cover',
                                        borderRadius: '8px',
                                        border: '1px solid #93c5fd'
                                      }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDoctorPhotos(prev => prev.filter((_, i) => i !== index));
                                      }}
                                      style={{
                                        position: 'absolute',
                                        top: '4px',
                                        right: '4px',
                                        background: '#ef4444',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '50%',
                                        width: '20px',
                                        height: '20px',
                                        fontSize: '0.75rem',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                      }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Doctor Name *</label>
                        <input
                          type="text"
                          name="name"
                          required
                          placeholder="e.g., Dr. Rajesh Kumar"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Phone Number *</label>
                        <input
                          type="tel"
                          name="phone"
                          required
                          placeholder="e.g., 9876543210"
                          pattern="[0-9]{10}"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Designation *</label>
                        <input
                          type="text"
                          name="designation"
                          required
                          placeholder="e.g., Senior Consultant"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Specialization *</label>
                        <select
                          name="specialization"
                          required
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box',
                            background: '#ffffff'
                          }}
                        >
                          <option value="">Select Specialization</option>
                          {specializations.map((spec: any) => (
                            <option key={spec._id} value={spec._id}>{spec.name}</option>
                          ))}
                        </select>
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Degrees *</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {degreeOptions.map((degree) => (
                            <label key={degree} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.375rem',
                              color: '#374151',
                              padding: '0.5rem 0.75rem',
                              background: '#f8fafc',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              cursor: 'pointer',
                              fontSize: '0.8125rem'
                            }}>
                              <input
                                type="checkbox"
                                name={`degree_${degree}`}
                                value={degree}
                                onChange={(e) => {
                                  if (degree === 'OTHER') {
                                    setShowOtherDegree(e.target.checked);
                                    if (!e.target.checked) setOtherDegreeValue('');
                                  }
                                }}
                              />
                              <span>{degree}</span>
                            </label>
                          ))}
                        </div>
                        {showOtherDegree && (
                          <input
                            type="text"
                            placeholder="Enter other degree"
                            style={{
                              width: '100%',
                              padding: '0.75rem 1rem',
                              borderRadius: '10px',
                              border: '1px solid #e2e8f0',
                              fontSize: '0.9375rem',
                              outline: 'none',
                              boxSizing: 'border-box',
                              marginTop: '0.75rem'
                            }}
                            value={otherDegreeValue}
                            onChange={(e) => setOtherDegreeValue(e.target.value)}
                          />
                        )}
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Experience (Years)</label>
                        <input
                          type="number"
                          name="experience"
                          placeholder="e.g., 10"
                          min="0"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Consultation Fee (₹)</label>
                        <input
                          type="number"
                          name="consultationFee"
                          placeholder="e.g., 500"
                          min="0"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Available Days</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {daysOptions.map(day => (
                            <label key={day} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.375rem',
                              color: '#374151',
                              padding: '0.5rem 0.75rem',
                              background: '#f8fafc',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              cursor: 'pointer',
                              fontSize: '0.8125rem'
                            }}>
                              <input
                                type="checkbox"
                                name={`day_${day}`}
                              />
                              <span>{day}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Available From</label>
                        <input
                          type="time"
                          name="timingsFrom"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Available To</label>
                        <input
                          type="time"
                          name="timingsTo"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      {/* ====== SERVICE DISCOUNTS SECTION ====== */}
                      <div style={{ gridColumn: 'span 2', marginTop: '0.5rem' }}>
                        <div style={{
                          background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                          borderRadius: '16px',
                          padding: '1.5rem',
                          border: '1px solid #86efac'
                        }}>
                          <h4 style={{
                            margin: '0 0 1rem 0',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            color: '#166534',
                            fontSize: '1rem',
                            fontWeight: '600'
                          }}>
                            💰 Service Discounts
                            <span style={{
                              background: '#22c55e',
                              color: 'white',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '0.75rem'
                            }}>
                              {doctorServiceDiscounts.length}
                            </span>
                          </h4>
                          <p style={{ fontSize: '0.8125rem', color: '#15803d', margin: '0 0 1rem 0' }}>
                            Add special discounts this doctor offers on various services
                          </p>

                          {/* Quick Add Buttons */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                            {commonDoctorServices
                              .filter((s: any) => !doctorServiceDiscounts.some((d: any) => d.serviceName.toLowerCase() === s.name.toLowerCase()))
                              .slice(0, 6)
                              .map((service: any, idx: number) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setNewDoctorServiceName(service.name);
                                    setNewDoctorServiceDescription(service.description);
                                  }}
                                  style={{
                                    padding: '0.375rem 0.75rem',
                                    fontSize: '0.75rem',
                                    background: '#fff',
                                    border: '1px solid #22c55e',
                                    borderRadius: '20px',
                                    color: '#16a34a',
                                    cursor: 'pointer'
                                  }}
                                >
                                  + {service.name}
                                </button>
                              ))}
                          </div>

                          {/* Add New Discount Form */}
                          <div style={{
                            background: '#ffffff',
                            padding: '1rem',
                            borderRadius: '12px',
                            marginBottom: '1rem',
                            border: '1px solid #e2e8f0'
                          }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px', gap: '0.75rem', marginBottom: '0.75rem' }}>
                              <input
                                type="text"
                                value={newDoctorServiceName}
                                onChange={(e) => setNewDoctorServiceName(e.target.value)}
                                placeholder="Service name (e.g., OPD, X-ray)"
                                style={{
                                  padding: '0.625rem',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '8px',
                                  fontSize: '0.875rem'
                                }}
                              />
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <input
                                  type="number"
                                  value={newDoctorDiscountPercentage}
                                  onChange={(e) => setNewDoctorDiscountPercentage(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                                  placeholder="0"
                                  min="0"
                                  max="100"
                                  style={{
                                    padding: '0.625rem',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '8px',
                                    fontSize: '0.875rem',
                                    width: '60px',
                                    textAlign: 'center'
                                  }}
                                />
                                <span style={{ fontWeight: '600', color: '#22c55e' }}>%</span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                              <input
                                type="text"
                                value={newDoctorServiceDescription}
                                onChange={(e) => setNewDoctorServiceDescription(e.target.value)}
                                placeholder="Description (optional)"
                                style={{
                                  flex: 1,
                                  padding: '0.625rem',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '8px',
                                  fontSize: '0.875rem'
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newDoctorServiceName.trim() && newDoctorDiscountPercentage >= 0) {
                                    setDoctorServiceDiscounts([...doctorServiceDiscounts, {
                                      serviceName: newDoctorServiceName.trim(),
                                      discountPercentage: newDoctorDiscountPercentage,
                                      description: newDoctorServiceDescription.trim(),
                                      isActive: true
                                    }]);
                                    setNewDoctorServiceName('');
                                    setNewDoctorDiscountPercentage(0);
                                    setNewDoctorServiceDescription('');
                                  }
                                }}
                                disabled={!newDoctorServiceName.trim()}
                                style={{
                                  padding: '0.625rem 1rem',
                                  background: newDoctorServiceName.trim() ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' : '#d1d5db',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '8px',
                                  cursor: newDoctorServiceName.trim() ? 'pointer' : 'not-allowed',
                                  fontWeight: '600',
                                  fontSize: '0.875rem'
                                }}
                              >
                                ➕ Add
                              </button>
                            </div>
                          </div>

                          {/* Added Discounts List */}
                          {doctorServiceDiscounts.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {doctorServiceDiscounts.map((discount: any, idx: number) => (
                                <div
                                  key={idx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    background: '#fff',
                                    padding: '0.75rem 1rem',
                                    borderRadius: '10px',
                                    border: '1px solid #e2e8f0'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{
                                      background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                                      color: 'white',
                                      padding: '0.375rem 0.75rem',
                                      borderRadius: '8px',
                                      fontWeight: '700',
                                      fontSize: '0.875rem',
                                      minWidth: '55px',
                                      textAlign: 'center'
                                    }}>
                                      {discount.discountPercentage}%
                                    </div>
                                    <div>
                                      <div style={{ fontWeight: '600', color: '#1e293b', fontSize: '0.875rem' }}>
                                        {discount.serviceName}
                                      </div>
                                      {discount.description && (
                                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                          {discount.description}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDoctorServiceDiscounts(doctorServiceDiscounts.filter((_: any, i: number) => i !== idx));
                                    }}
                                    style={{
                                      background: '#fee2e2',
                                      border: 'none',
                                      padding: '0.5rem',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      fontSize: '0.875rem'
                                    }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {doctorServiceDiscounts.length === 0 && (
                            <div style={{
                              textAlign: 'center',
                              padding: '1.5rem',
                              background: '#f8fafc',
                              borderRadius: '10px',
                              border: '2px dashed #d1d5db'
                            }}>
                              <span style={{ fontSize: '2rem' }}>💰</span>
                              <p style={{ margin: '0.5rem 0 0 0', color: '#64748b', fontSize: '0.8125rem' }}>
                                No service discounts added yet
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* ====== CERTIFICATES SECTION ====== */}
                      <div style={{ gridColumn: 'span 2', marginTop: '0.5rem' }}>
                        <div style={{
                          background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                          padding: '1.25rem',
                          borderRadius: '12px',
                          border: '1px solid #86efac'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '1rem'
                          }}>
                            <h4 style={{
                              margin: 0,
                              color: '#166534',
                              fontSize: '1rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}>
                              📜 Certificates & Degrees
                              <span style={{
                                background: '#22c55e',
                                color: 'white',
                                padding: '0.125rem 0.5rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600'
                              }}>
                                {doctorCertificates.length}
                              </span>
                            </h4>
                          </div>

                          {/* Certificate Upload Form */}
                          <div style={{
                            background: 'white',
                            padding: '1rem',
                            borderRadius: '10px',
                            marginBottom: '1rem',
                            border: '1px solid #d1fae5'
                          }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                              <input
                                type="text"
                                placeholder="Certificate/Degree Name"
                                value={newCertificateName}
                                onChange={(e) => setNewCertificateName(e.target.value)}
                                style={{
                                  padding: '0.625rem 0.875rem',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '8px',
                                  fontSize: '0.875rem'
                                }}
                              />
                              <select
                                value={newCertificateType}
                                onChange={(e) => setNewCertificateType(e.target.value as 'degree' | 'certificate' | 'license' | 'other')}
                                style={{
                                  padding: '0.625rem 0.875rem',
                                  border: '1px solid #d1d5db',
                                  borderRadius: '8px',
                                  fontSize: '0.875rem',
                                  background: 'white'
                                }}
                              >
                                <option value="degree">🎓 Degree</option>
                                <option value="certificate">📜 Certificate</option>
                                <option value="license">🪪 License</option>
                                <option value="other">📄 Other</option>
                              </select>
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                              <input
                                type="file"
                                id="addDoctorCertificate"
                                accept=".pdf,.jpg,.jpeg,.png"
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file && newCertificateName.trim()) {
                                    const preview = file.type.startsWith('image/')
                                      ? URL.createObjectURL(file)
                                      : undefined;
                                    setDoctorCertificates([...doctorCertificates, {
                                      name: newCertificateName.trim(),
                                      file: file,
                                      type: newCertificateType,
                                      preview: preview
                                    }]);
                                    setNewCertificateName('');
                                    setNewCertificateType('certificate');
                                    e.target.value = '';
                                  } else if (!newCertificateName.trim()) {
                                    alert('Please enter certificate name first');
                                  }
                                }}
                              />
                              <label
                                htmlFor="addDoctorCertificate"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  padding: '0.625rem 1rem',
                                  background: newCertificateName.trim() ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' : '#94a3b8',
                                  color: 'white',
                                  borderRadius: '8px',
                                  cursor: newCertificateName.trim() ? 'pointer' : 'not-allowed',
                                  fontSize: '0.875rem',
                                  fontWeight: '500',
                                  flex: 1,
                                  justifyContent: 'center'
                                }}
                              >
                                📎 Select File & Add Certificate
                              </label>
                            </div>
                            <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.5rem 0 0 0' }}>
                              Supported: PDF, JPG, PNG (Max 10MB each)
                            </p>
                          </div>

                          {/* Certificates List */}
                          {doctorCertificates.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {doctorCertificates.map((cert: any, idx: number) => (
                                <div
                                  key={idx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '0.75rem',
                                    background: 'white',
                                    borderRadius: '8px',
                                    border: '1px solid #d1fae5'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    {cert.preview ? (
                                      <img
                                        src={cert.preview}
                                        alt={cert.name}
                                        style={{
                                          width: '40px',
                                          height: '40px',
                                          objectFit: 'cover',
                                          borderRadius: '6px',
                                          border: '1px solid #e2e8f0'
                                        }}
                                      />
                                    ) : (
                                      <div style={{
                                        width: '40px',
                                        height: '40px',
                                        background: '#fee2e2',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '1.25rem'
                                      }}>
                                        📄
                                      </div>
                                    )}
                                    <div>
                                      <div style={{ fontWeight: '600', color: '#1e293b', fontSize: '0.875rem' }}>
                                        {cert.name}
                                      </div>
                                      <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span style={{
                                          background: cert.type === 'degree' ? '#dbeafe' : cert.type === 'license' ? '#fef3c7' : '#f3e8ff',
                                          color: cert.type === 'degree' ? '#1d4ed8' : cert.type === 'license' ? '#b45309' : '#7c3aed',
                                          padding: '0.125rem 0.5rem',
                                          borderRadius: '4px',
                                          fontSize: '0.6875rem',
                                          fontWeight: '500',
                                          textTransform: 'capitalize'
                                        }}>
                                          {cert.type}
                                        </span>
                                        <span>{cert.file?.name}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (cert.preview) URL.revokeObjectURL(cert.preview);
                                      setDoctorCertificates(doctorCertificates.filter((_: any, i: number) => i !== idx));
                                    }}
                                    style={{
                                      background: '#fee2e2',
                                      border: 'none',
                                      padding: '0.5rem',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      fontSize: '0.875rem'
                                    }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {doctorCertificates.length === 0 && (
                            <div style={{
                              textAlign: 'center',
                              padding: '1.5rem',
                              background: '#f8fafc',
                              borderRadius: '10px',
                              border: '2px dashed #86efac'
                            }}>
                              <span style={{ fontSize: '2rem' }}>📜</span>
                              <p style={{ margin: '0.5rem 0 0 0', color: '#64748b', fontSize: '0.8125rem' }}>
                                No certificates uploaded yet
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                          </div>
                          <div style={{ flex: 1 }}>
                            <input
                              type="file"
                              id="addDoctorPhoto"
                              name="photo"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                const preview = document.getElementById('addDoctorPhotoPreview') as HTMLImageElement;
                                const placeholder = document.getElementById('addDoctorPhotoPlaceholder');
                                if (file && preview && placeholder) {
                                  const reader = new FileReader();
                                  reader.onload = (ev) => {
                                    preview.src = ev.target?.result as string;
                                    preview.style.display = 'block';
                                    placeholder.style.display = 'none';
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                            <label htmlFor="addDoctorPhoto" style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              padding: '0.5rem 1rem',
                              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                              color: 'white',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontSize: '0.875rem',
                              fontWeight: '500'
                            }}>
                              📸 Upload Photo
                            </label>
                            <p style={{ fontSize: '0.75rem', color: '#1e40af', margin: '0.5rem 0 0 0' }}>
                              JPG, PNG - Max 5MB
                            </p>
                    </div>

                    <div style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '0.75rem',
                      marginTop: '1.5rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid #e2e8f0'
                    }}>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddDoctor(false);
                          setDoctorServiceDiscounts([]);
                          setNewDoctorServiceName('');
                          setNewDoctorDiscountPercentage(0);
                          setNewDoctorServiceDescription('');
                          setDoctorCertificates([]);
                          setNewCertificateName('');
                          setNewCertificateType('certificate');
                        }}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: '#f1f5f9',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#64748b',
                          fontSize: '0.9375rem',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#ffffff',
                          fontSize: '0.9375rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        <span>➕</span>
                        Add Doctor
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

        {/* Edit Doctor Modal - Moved outside profile tab for proper z-index stacking */}
        {showEditDoctor && selectedDoctor && (
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'rgba(0, 0, 0, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 1000
                }}
                onClick={() => setShowEditDoctor(false)}
              >
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    width: '90%',
                    maxWidth: '600px',
                    maxHeight: '90vh',
                    overflow: 'auto',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{
                    padding: '1.25rem 1.5rem',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                  }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#ffffff', margin: 0 }}>✏️ Edit Doctor</h2>
                    <button
                      onClick={() => setShowEditDoctor(false)}
                      style={{
                        background: 'rgba(255, 255, 255, 0.2)',
                        border: 'none',
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        color: '#ffffff',
                        fontSize: '1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >✕</button>
                  </div>
                  <form onSubmit={handleEditDoctor} style={{ padding: '1.5rem' }}>
                    {/* Doctor Photo Upload Section */}
                    <div style={{
                      marginBottom: '1.5rem',
                      padding: '1rem',
                      border: '2px dashed #e2e8f0',
                      borderRadius: '12px',
                      background: '#f8fafc'
                    }}>
                      <label style={{
                        display: 'block',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        color: '#374151',
                        marginBottom: '0.75rem'
                      }}>
                        Doctor Photo
                      </label>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem'
                      }}>
                        {/* Photo Preview */}
                        <div style={{
                          width: '80px',
                          height: '80px',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          border: '2px solid #e2e8f0',
                          background: '#ffffff'
                        }}>
                          {editDoctorPhotoPreview ? (
                            <img
                              src={editDoctorPhotoPreview.startsWith('http') ? editDoctorPhotoPreview : `https://nk4.soarasf.com${editDoctorPhotoPreview}`}
                              alt="Doctor preview"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <div style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: '#f1f5f9',
                              color: '#94a3b8',
                              fontSize: '2rem'
                            }}>
                              👨‍⚕️
                            </div>
                          )}
                        </div>
                        
                        {/* Upload Controls */}
                        <div>
                          <input
                            type="file"
                            id="editDoctorPhoto"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setEditDoctorPhoto(file);
                                const reader = new FileReader();
                                reader.onload = (ev) => {
                                  setEditDoctorPhotoPreview(ev.target?.result as string);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                          <label
                            htmlFor="editDoctorPhoto"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              padding: '0.5rem 1rem',
                              background: '#3b82f6',
                              color: 'white',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontSize: '0.875rem',
                              fontWeight: '500'
                            }}
                          >
                            📷 {editDoctorPhotoPreview ? 'Change Photo' : 'Upload Photo'}
                          </label>
                          <p style={{
                            fontSize: '0.75rem',
                            color: '#64748b',
                            margin: '0.5rem 0 0 0'
                          }}>
                            JPG, PNG (Max 5MB)
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Doctor Name *</label>
                        <input
                          type="text"
                          name="name"
                          required
                          defaultValue={selectedDoctor.name}
                          placeholder="e.g., Dr. Rajesh Kumar"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Phone Number *</label>
                        <input
                          type="tel"
                          name="phone"
                          required
                          defaultValue={selectedDoctor.phone}
                          placeholder="e.g., 9876543210"
                          pattern="[0-9]{10}"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Designation *</label>
                        <input
                          type="text"
                          name="designation"
                          required
                          defaultValue={selectedDoctor.designation}
                          placeholder="e.g., Senior Consultant"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Specialization *</label>
                        <select
                          name="specialization"
                          required
                          defaultValue={selectedDoctor.specialization}
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box',
                            background: '#ffffff'
                          }}
                        >
                          <option value="">Select Specialization</option>
                          {specializations.map((spec: any) => (
                            <option key={spec._id} value={spec._id}>{spec.name}</option>
                          ))}
                        </select>
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Degrees *</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {degreeOptions.map((degree) => (
                            <label key={degree} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.375rem',
                              padding: '0.5rem 0.75rem',
                              background: '#f8fafc',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              cursor: 'pointer',
                              fontSize: '0.8125rem'
                            }}>
                              <input
                                type="checkbox"
                                name={`degree_${degree}`}
                                value={degree}
                                defaultChecked={selectedDoctor.degrees?.includes(degree)}
                                onChange={(e) => {
                                  if (degree === 'OTHER') {
                                    setShowOtherDegree(e.target.checked);
                                    if (!e.target.checked) setOtherDegreeValue('');
                                  }
                                }}
                              />
                              <span>{degree}</span>
                            </label>
                          ))}
                        </div>
                        {showOtherDegree && (
                          <input
                            type="text"
                            placeholder="Enter other degree"
                            style={{
                              width: '100%',
                              padding: '0.75rem 1rem',
                              borderRadius: '10px',
                              border: '1px solid #e2e8f0',
                              fontSize: '0.9375rem',
                              outline: 'none',
                              boxSizing: 'border-box',
                              marginTop: '0.75rem'
                            }}
                            value={otherDegreeValue}
                            onChange={(e) => setOtherDegreeValue(e.target.value)}
                          />
                        )}
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Experience (Years)</label>
                        <input
                          type="number"
                          name="experience"
                          defaultValue={selectedDoctor.experience}
                          placeholder="e.g., 10"
                          min="0"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Consultation Fee (₹)</label>
                        <input
                          type="number"
                          name="consultationFee"
                          defaultValue={selectedDoctor.consultationFee}
                          placeholder="e.g., 500"
                          min="0"
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Available Days</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {daysOptions.map(day => (
                            <label key={day} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.375rem',
                              padding: '0.5rem 0.75rem',
                              background: '#f8fafc',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              cursor: 'pointer',
                              fontSize: '0.8125rem'
                            }}>
                              <input
                                type="checkbox"
                                name={`day_${day}`}
                                defaultChecked={selectedDoctor.availableDays?.includes(day)}
                              />
                              <span>{day}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Available From</label>
                        <input
                          type="time"
                          name="timingsFrom"
                          defaultValue={selectedDoctor.timings?.from}
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>Available To</label>
                        <input
                          type="time"
                          name="timingsTo"
                          defaultValue={selectedDoctor.timings?.to}
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    <div style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '0.75rem',
                      marginTop: '1.5rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid #e2e8f0'
                    }}>
                      <button
                        type="button"
                        onClick={() => setShowEditDoctor(false)}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: '#f1f5f9',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#64748b',
                          fontSize: '0.9375rem',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#ffffff',
                          fontSize: '0.9375rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        <span>✏️</span>
                        Update Doctor
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

        {/* Terms Modal */}
        <DoctorHospitalTerms
          isOpen={showTermsModal}
          onClose={() => setShowTermsModal(false)}
          userType="clinic"
        />

        {/* Profile Edit Modal */}
        {showProfileEdit && (
          <ProfileEditModal
            user={user}
            onClose={() => setShowProfileEdit(false)}
            onSuccess={async () => {
              await refreshUser();
              setShowProfileEdit(false);
            }}
          />
        )}

        {/* Doctor Photo Gallery Modal */}
        {showPhotoGallery && selectedDoctorForGallery && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '1rem'
            }}
            onClick={closePhotoGallery}
          >
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                width: '90%',
                maxWidth: '800px',
                maxHeight: '90vh',
                overflow: 'hidden',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
              }}>
                <div>
                  <h2 style={{
                    fontSize: '1.25rem',
                    fontWeight: '600',
                    color: '#ffffff',
                    margin: 0
                  }}>
                    📷 {selectedDoctorForGallery.name}'s Photo Gallery
                  </h2>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#fde68a',
                    margin: '0.25rem 0 0 0'
                  }}>
                    Manage up to 10 photos for this doctor
                  </p>
                </div>
                <button
                  onClick={closePhotoGallery}
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: 'none',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    color: '#ffffff',
                    fontSize: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >✕</button>
              </div>
              
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                height: 'calc(90vh - 120px)'
              }}>
                {/* Photo Upload Section */}
                <div style={{
                  padding: '1.5rem',
                  borderBottom: '1px solid #e2e8f0',
                  background: '#f8fafc'
                }}>
                  <h3 style={{
                    fontSize: '1rem',
                    fontWeight: '600',
                    color: '#0f172a',
                    margin: '0 0 1rem 0'
                  }}>
                    📤 Upload New Photo
                  </h3>
                  
                  <form onSubmit={handlePhotoUpload}>
                    <div style={{
                      display: 'flex',
                      gap: '1rem',
                      alignItems: 'flex-end',
                      marginBottom: '1rem'
                    }}>
                      <div style={{ flex: 1 }}>
                        <label style={{
                          display: 'block',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          color: '#374151',
                          marginBottom: '0.5rem'
                        }}>
                          Photo Caption (Optional)
                        </label>
                        <input
                          type="text"
                          value={photoCaption}
                          onChange={(e) => setPhotoCaption(e.target.value)}
                          placeholder="Add a caption for this photo..."
                          style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.9375rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      
                      <div>
                        <input
                          type="file"
                          id="photoUploadInput"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setSelectedPhotoFile(file);
                            }
                          }}
                          style={{ display: 'none' }}
                        />
                        <label
                          htmlFor="photoUploadInput"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.75rem 1.5rem',
                            background: '#3b82f6',
                            color: 'white',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontSize: '0.9375rem',
                            fontWeight: '600',
                            border: 'none'
                          }}
                        >
                          📷 Choose Photo
                        </label>
                      </div>
                    </div>
                    
                    <div style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '0.75rem'
                    }}>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoCaption('');
                          setSelectedPhotoFile(null);
                          (document.getElementById('photoUploadInput') as HTMLInputElement).value = '';
                        }}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: '#f1f5f9',
                          border: 'none',
                          borderRadius: '10px',
                          color: '#64748b',
                          fontSize: '0.9375rem',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Clear
                      </button>
                      <button
                        type="submit"
                        disabled={!selectedPhotoFile || photoUploadLoading}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: selectedPhotoFile ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#9ca3af',
                          border: 'none',
                          borderRadius: '10px',
                          color: 'white',
                          fontSize: '0.9375rem',
                          fontWeight: '600',
                          cursor: selectedPhotoFile ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        {photoUploadLoading ? (
                          <>
                            <div style={{
                              width: '16px',
                              height: '16px',
                              border: '2px solid #ffffff',
                              borderTopColor: 'transparent',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite'
                            }}></div>
                            Uploading...
                          </>
                        ) : (
                          <>
                            <span>📤</span>
                            Upload Photo
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
                
                {/* Photos Grid */}
                <div style={{
                  flex: 1,
                  overflow: 'auto',
                  padding: '1.5rem'
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1rem'
                  }}>
                    <h3 style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#0f172a',
                      margin: 0
                    }}>
                      🖼️ Gallery Photos ({doctorPhotos.length}/10)
                    </h3>
                    {doctorPhotos.length >= 10 && (
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        background: '#fee2e2',
                        color: '#dc2626',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}>
                        Maximum reached
                      </span>
                    )}
                  </div>
                  
                  {doctorPhotos.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '3rem',
                      color: '#9ca3af'
                    }}>
                      <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        background: '#f5f3ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1rem',
                        fontSize: '1.75rem'
                      }}>
                        📷
                      </div>
                      <p style={{
                        fontSize: '0.9375rem',
                        fontWeight: '500',
                        marginBottom: '0.5rem',
                        color: '#475569'
                      }}>
                        No photos added yet
                      </p>
                      <p style={{
                        fontSize: '0.8125rem',
                        color: '#94a3b8',
                        margin: 0
                      }}>
                        Upload photos using the form above
                      </p>
                    </div>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                      gap: '1rem'
                    }}>
                      {doctorPhotos.map((photo: any) => (
                        <div key={photo._id} style={{
                          position: 'relative',
                          background: '#ffffff',
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          overflow: 'hidden',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}>
                          <div style={{
                            position: 'relative',
                            paddingTop: '100%', // 1:1 aspect ratio
                            overflow: 'hidden'
                          }}>
                            <img
                              src={`https://nk4.soarasf.com${photo.url}`}
                              alt={photo.caption || 'Doctor photo'}
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          </div>
                          
                          {photo.caption && (
                            <div style={{
                              padding: '0.75rem',
                              background: 'rgba(0, 0, 0, 0.7)',
                              color: 'white',
                              fontSize: '0.75rem',
                              minHeight: '2.5rem',
                              display: 'flex',
                              alignItems: 'center'
                            }}>
                              {photo.caption}
                            </div>
                          )}
                          
                          <button
                            onClick={() => handlePhotoDelete(photo._id)}
                            style={{
                              position: 'absolute',
                              top: '0.5rem',
                              right: '0.5rem',
                              padding: '0.375rem',
                              background: 'rgba(239, 68, 68, 0.9)',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              width: '28px',
                              height: '28px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            title="Delete Photo"
                          >
                            🗑️
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'wallet' && (
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            {walletLoading ? (
              <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
                <div style={{ width: '48px', height: '48px', border: '3px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
                <p style={{ fontSize: '1rem', margin: 0 }}>Loading wallet data...</p>
              </div>
            ) : walletData ? (
              <>
                {/* Professional Header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.5rem'
                }}>
                  <div>
                    <h1 style={{
                      fontSize: '1.75rem',
                      fontWeight: '700',
                      color: '#0f172a',
                      margin: 0,
                      letterSpacing: '-0.025em'
                    }}>Rupees Wallet</h1>
                    <p style={{
                      fontSize: '0.9375rem',
                      color: '#64748b',
                      margin: '0.25rem 0 0 0'
                    }}>Manage your earnings and transactions</p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => setShowQRGenerator(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 1rem',
                        background: '#10b981',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#ffffff',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        cursor: 'pointer'
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                      </svg>
                      Generate QR
                    </button>
                    <button
                      onClick={() => setShowCardPayment(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 1rem',
                        background: '#3b82f6',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#ffffff',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        cursor: 'pointer'
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                        <line x1="1" y1="10" x2="23" y2="10" />
                      </svg>
                      Card Payment
                    </button>
                    <button
                      onClick={() => { fetchWalletData(); fetchTransactions(); }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 1rem',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        color: '#475569',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        cursor: 'pointer'
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="23 4 23 10 17 10" />
                        <polyline points="1 20 1 14 7 14" />
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                      </svg>
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Stats Cards - Settlement & Wallet Info */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1rem',
                  marginBottom: '2rem'
                }}>
                  {/* Today Rupees Card */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
                    border: '1px solid #e2e8f0',
                    borderLeft: '4px solid #3b82f6',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem'
                  }}>
                    <div style={{ fontSize: '2.5rem' }}>📅</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Today Settlement</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a' }}>₹{walletData?.balances?.coins || 0}</div>
                      <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>Auto-settles tonight</div>
                    </div>
                  </div>

                  {/* Monthly Rupees Card */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
                    border: '1px solid #e2e8f0',
                    borderLeft: '4px solid #8b5cf6',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem'
                  }}>
                    <div style={{ fontSize: '2.5rem' }}>📊</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Monthly Settlement</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a' }}>₹{settlementSummary?.currentMonth?.totalCoins || 0}</div>
                      <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>{settlementSummary?.currentMonth?.daysSettled || 0} settlements</div>
                    </div>
                  </div>

                  {/* Total Rupees Card */}
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
                    border: '1px solid #e2e8f0',
                    borderLeft: '4px solid #10b981',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem'
                  }}>
                    <div style={{ fontSize: '2.5rem' }}>🏆</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Total Settlement</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: '700', color: '#0f172a' }}>₹{earningSummary.totalRupees || walletData?.lifetime?.rupeesEarned || walletData?.lifetime?.coinsEarned || 0}</div>
                      <div style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>Lifetime Earnings</div>
                    </div>
                  </div>
                </div>

                {/* Settlement Reports Section */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                  border: '1px solid #e2e8f0',
                  marginBottom: '2rem',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    padding: '1.5rem',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Admin Settlement Report</h2>
                      <div style={{ display: 'flex', gap: '0.5rem', background: '#f1f5f9', padding: '0.25rem', borderRadius: '8px' }}>
                        <button
                          onClick={() => setReportViewMode('daywise')}
                          style={{
                            padding: '0.5rem 1rem',
                            border: 'none',
                            background: reportViewMode === 'daywise' ? '#ffffff' : 'transparent',
                            color: reportViewMode === 'daywise' ? '#0f172a' : '#64748b',
                            boxShadow: reportViewMode === 'daywise' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                            borderRadius: '6px',
                            fontSize: '0.875rem',
                            fontWeight: '500',
                            cursor: 'pointer'
                          }}
                        >Day-wise</button>
                        <button
                          onClick={() => setReportViewMode('monthwise')}
                          style={{
                            padding: '0.5rem 1rem',
                            border: 'none',
                            background: reportViewMode === 'monthwise' ? '#ffffff' : 'transparent',
                            color: reportViewMode === 'monthwise' ? '#0f172a' : '#64748b',
                            boxShadow: reportViewMode === 'monthwise' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                            borderRadius: '6px',
                            fontSize: '0.875rem',
                            fontWeight: '500',
                            cursor: 'pointer'
                          }}
                        >Month-wise</button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <select
                        value={reportYear}
                        onChange={(e) => setReportYear(parseInt(e.target.value))}
                        style={{
                          padding: '0.625rem 1rem',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          fontSize: '0.875rem',
                          color: '#0f172a',
                          cursor: 'pointer'
                        }}
                      >
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>

                      {reportViewMode === 'daywise' && (
                        <select
                          value={reportMonth}
                          onChange={(e) => setReportMonth(parseInt(e.target.value))}
                          style={{
                            padding: '0.625rem 1rem',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            fontSize: '0.875rem',
                            color: '#0f172a',
                            cursor: 'pointer'
                          }}
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                            <option key={month} value={month}>
                              {new Date(2000, month - 1).toLocaleDateString('en-IN', { month: 'long' })}
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        onClick={fetchSettlementData}
                        style={{
                          padding: '0.625rem 1rem',
                          background: '#f1f5f9',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          cursor: 'pointer'
                        }}
                      >
                        🔄
                      </button>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    {settlementLoading ? (
                      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                        <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
                        Loading reports...
                      </div>
                    ) : (
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                              {reportViewMode === 'daywise' ? 'Date' : 'Month'}
                            </th>
                            <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                              Amount (₹)
                            </th>
                            <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                              {reportViewMode === 'daywise' ? 'Status' : 'Days Active'}
                            </th>
                            {reportViewMode === 'monthwise' && (
                              <>
                                <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                                  Daily Avg
                                </th>
                                <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                                  Actions
                                </th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {reportViewMode === 'daywise' ? (
                            dayWiseSettlements.length > 0 ? dayWiseSettlements.map((record: any) => (
                              <tr key={record._id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#0f172a' }}>
                                  {new Date(record.settlementDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'right', fontWeight: '600', color: '#10b981' }}>
                                  ₹{record.coinsTransferred?.toLocaleString('en-IN')}
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'center' }}>
                                  <span style={{
                                    padding: '0.25rem 0.75rem',
                                    borderRadius: '9999px',
                                    fontSize: '0.75rem',
                                    fontWeight: '600',
                                    background: record.status === 'completed' ? '#dcfce7' : '#fee2e2',
                                    color: record.status === 'completed' ? '#166534' : '#991b1b',
                                    textTransform: 'uppercase'
                                  }}>
                                    {record.status}
                                  </span>
                                </td>
                              </tr>
                            )) : (
                              <tr><td colSpan={3} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No records found for this month</td></tr>
                            )
                          ) : (
                            monthWiseSettlements.length > 0 ? monthWiseSettlements.map((record: any, idx: number) => (
                              <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#0f172a' }}>
                                  {record.monthName} {reportYear}
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'right', fontWeight: '600', color: '#10b981' }}>
                                  ₹{record.totalCoins?.toLocaleString('en-IN')}
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'center' }}>
                                  <span style={{ padding: '0.25rem 0.75rem', background: '#f1f5f9', borderRadius: '20px', fontSize: '0.75rem' }}>
                                    {record.totalDays} days
                                  </span>
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'right', color: '#64748b' }}>
                                  ₹{record.dailyAverage?.toLocaleString('en-IN')}
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'center' }}>
                                  <button
                                    onClick={() => fetchMonthDetails(record)}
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
                            )) : (
                              <tr><td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No records found for this year</td></tr>
                            )
                          )}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {/* Quick Actions */}


                {/* Transaction History */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    borderBottom: '1px solid #e2e8f0'
                  }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Transaction History</h3>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        onClick={() => setTransactionFilter('all')}
                        style={{
                          padding: '0.375rem 0.75rem',
                          border: transactionFilter === 'all' ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                          borderRadius: '6px',
                          background: transactionFilter === 'all' ? '#eff6ff' : '#ffffff',
                          color: transactionFilter === 'all' ? '#3b82f6' : '#64748b',
                          fontSize: '0.75rem',
                          fontWeight: transactionFilter === 'all' ? '600' : '500',
                          cursor: 'pointer'
                        }}
                      >All</button>
                      <button
                        onClick={() => setTransactionFilter('credit')}
                        style={{
                          padding: '0.375rem 0.75rem',
                          border: transactionFilter === 'credit' ? '2px solid #10b981' : '1px solid #e2e8f0',
                          borderRadius: '6px',
                          background: transactionFilter === 'credit' ? '#dcfce7' : '#ffffff',
                          color: transactionFilter === 'credit' ? '#10b981' : '#64748b',
                          fontSize: '0.75rem',
                          fontWeight: transactionFilter === 'credit' ? '600' : '500',
                          cursor: 'pointer'
                        }}
                      >Credit</button>
                      <button
                        onClick={() => setTransactionFilter('debit')}
                        style={{
                          padding: '0.375rem 0.75rem',
                          border: transactionFilter === 'debit' ? '2px solid #dc2626' : '1px solid #e2e8f0',
                          borderRadius: '6px',
                          background: transactionFilter === 'debit' ? '#fee2e2' : '#ffffff',
                          color: transactionFilter === 'debit' ? '#dc2626' : '#64748b',
                          fontSize: '0.75rem',
                          fontWeight: transactionFilter === 'debit' ? '600' : '500',
                          cursor: 'pointer'
                        }}
                      >Debit</button>
                    </div>
                  </div>

                  {transactionsLoading ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 0.5rem' }}></div>
                      Loading transactions...
                    </div>
                  ) : transactions.length > 0 ? (
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                      {transactions
                        .filter(t => transactionFilter === 'all' ? true : t.type === transactionFilter)
                        .slice(0, 10)
                        .map((transaction, index) => (
                          <div
                            key={transaction._id || index}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '0.875rem 1rem',
                              borderBottom: '1px solid #f1f5f9'
                            }}
                          >
                            <div style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '10px',
                              background: transaction.type === 'credit' ? '#dcfce7' : '#fee2e2',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '1.125rem'
                            }}>
                              {transaction.type === 'credit' ? '⬇️' : '⬆️'}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{transaction.description}</div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.125rem' }}>
                                {new Date(transaction.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} • {transaction.source}
                              </div>
                            </div>
                            <div style={{
                              fontSize: '0.9375rem',
                              fontWeight: '700',
                              color: transaction.type === 'credit' ? '#10b981' : '#dc2626'
                            }}>
                              {transaction.type === 'credit' ? '+' : '-'}₹{transaction.amount}
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      <div style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: '0.5' }}>📭</div>
                      <p style={{ fontSize: '0.875rem', margin: 0 }}>No transactions found</p>
                    </div>
                  )}
                </div>

                {/* Payment History Section */}
                {paymentHistory.length > 0 && (
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                    border: '1px solid #e2e8f0',
                    marginTop: '0.5rem',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '1rem',
                      borderBottom: '1px solid #e2e8f0'
                    }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Clinic Payment History</h3>
                      <button
                        onClick={fetchPaymentHistory}
                        style={{
                          padding: '0.375rem 0.75rem',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          background: '#ffffff',
                          color: '#475569',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="23 4 23 10 17 10" />
                          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                        </svg>
                        Refresh
                      </button>
                    </div>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {paymentHistory.map((payment: any, index: number) => (
                        <div
                          key={payment._id || index}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            padding: '0.875rem 1rem',
                            borderBottom: '1px solid #f1f5f9'
                          }}
                        >
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            background: '#dbeafe',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.125rem'
                          }}>
                            💳
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{payment.description}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.125rem' }}>
                              {new Date(payment.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} • {payment.source}
                            </div>
                          </div>
                          <div style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#10b981' }}>
                            +₹{payment.amount}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <style>{`
                @keyframes spin {
                  from { transform: rotate(0deg); }
                  to { transform: rotate(360deg); }
                }
              `}</style>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '4rem', background: '#fef2f2', borderRadius: '12px', border: '1px solid #fecaca' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💳</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#dc2626', margin: '0 0 0.5rem 0' }}>Failed to Load Wallet</h3>
                <p style={{ fontSize: '0.875rem', color: '#991b1b', margin: '0 0 1rem 0' }}>Unable to retrieve wallet data</p>
                <button
                  onClick={fetchWalletData}
                  style={{
                    padding: '0.625rem 1.25rem',
                    background: '#dc2626',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '0.9375rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'support' && (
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
                }}>Support Center</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Get help and manage your support queries</p>
              </div>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              padding: '1.25rem'
            }}>
              <SupportQueries />
            </div>
          </div>
        )}

        {activeTab === 'withdrawals' && (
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
                }}>Withdrawal Management</h1>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0'
                }}>Manage your withdrawal requests and transactions</p>
              </div>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden'
            }}>
              <ProviderWithdrawalManagement />
            </div>
          </div>
        )}

        {activeTab === 'freecamps' && (
          <div className="overview-content" style={{ fontFamily: 'Inter, sans-serif' }}>
            {/* Professional Header - Marvellous Style */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.375rem'
            }}>
              <div>
                <h1 style={{
                  fontSize: '1.5rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                  fontFamily: 'Inter, sans-serif',
                  letterSpacing: '-0.025em'
                }}>Free Medical Camps</h1>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#64748b',
                  margin: '0.25rem 0 0 0',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: '400'
                }}>Organize and manage community health camps</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  onClick={fetchCamps}
                  disabled={campsLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.5rem 0.75rem',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '0.8125rem',
                    fontWeight: '500',
                    fontFamily: 'Inter, sans-serif',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: campsLoading ? 'spin 1s linear infinite' : 'none' }}>
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <polyline points="1 20 1 14 7 14"></polyline>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                  </svg>
                  {campsLoading ? 'Refreshing...' : 'Refresh'}
                </button>
                <button
                  onClick={() => setShowCreateCamp(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.5rem 1rem',
                    background: '#f97316',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '0.8125rem',
                    fontWeight: '500',
                    fontFamily: 'Inter, sans-serif',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14"></path>
                  </svg>
                  Create Camp
                </button>
              </div>
            </div>

            {/* Stats Cards - Professional Design */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '0.375rem',
              marginBottom: '0.375rem'
            }}>
              {/* Active Camps Card - Today's camps */}
              <div style={{
                background: '#ffffff',
                borderRadius: '10px',
                padding: '0.75rem',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: '0.02em' }}>Active Today</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#10b981', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>
                    {camps.filter(camp => new Date(camp.date).toDateString() === new Date().toDateString()).length}
                  </div>
                  <div style={{ fontSize: '0.625rem', fontWeight: '500', color: '#64748b', marginTop: '0.125rem', fontFamily: 'Inter, sans-serif' }}>
                    Running now
                  </div>
                </div>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#ecfdf5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </div>
              </div>

              {/* Upcoming Camps Card - Future camps */}
              <div style={{
                background: '#ffffff',
                borderRadius: '10px',
                padding: '0.75rem',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: '0.02em' }}>Upcoming</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#f59e0b', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>
                    {camps.filter(camp => {
                      const campDate = new Date(camp.date);
                      const today = new Date();
                      campDate.setHours(0, 0, 0, 0);
                      today.setHours(0, 0, 0, 0);
                      return campDate > today;
                    }).length}
                  </div>
                  <div style={{ fontSize: '0.625rem', fontWeight: '500', color: '#64748b', marginTop: '0.125rem', fontFamily: 'Inter, sans-serif' }}>
                    Scheduled
                  </div>
                </div>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#fffbeb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                </div>
              </div>

              {/* People Served Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '10px',
                padding: '0.75rem',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: '0.02em' }}>Patients</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>
                    {camps.reduce((total, camp) => total + (camp.registrations?.length || 0), 0)}
                  </div>
                  <div style={{ fontSize: '0.625rem', fontWeight: '500', color: '#64748b', marginTop: '0.125rem', fontFamily: 'Inter, sans-serif' }}>
                    Registered
                  </div>
                </div>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                  </svg>
                </div>
              </div>

              {/* Locations Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '10px',
                padding: '0.75rem',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: '0.02em' }}>Locations</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#8b5cf6', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>
                    {[...new Set(camps.map(camp => camp.location?.district))].filter(Boolean).length}
                  </div>
                  <div style={{ fontSize: '0.625rem', fontWeight: '500', color: '#64748b', marginTop: '0.125rem', fontFamily: 'Inter, sans-serif' }}>
                    Areas covered
                  </div>
                </div>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#f5f3ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                </div>
              </div>

              {/* Total Camps Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '10px',
                padding: '0.75rem',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: '0.02em' }}>Total Camps</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#f97316', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>
                    {camps.length}
                  </div>
                  <div style={{ fontSize: '0.625rem', fontWeight: '500', color: '#64748b', marginTop: '0.125rem', fontFamily: 'Inter, sans-serif' }}>
                    All time
                  </div>
                </div>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#fff7ed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                </div>
              </div>
            </div>

            {/* Search Bar - Professional Design */}
            <div style={{
              background: '#ffffff',
              borderRadius: '10px',
              padding: '0.5rem 0.75rem',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
              border: '1px solid #e2e8f0',
              marginBottom: '0.375rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {/* Search Input */}
                <div style={{
                  position: 'relative',
                  flex: '1',
                  minWidth: '280px',
                  maxWidth: '450px'
                }}>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none'
                    }}
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by camp name, location, district, pincode..."
                    value={campSearchQuery}
                    onChange={(e) => setCampSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem 0.75rem 2.75rem',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      fontSize: '0.9375rem',
                      fontFamily: 'Inter, sans-serif',
                      color: '#0f172a',
                      background: '#f8fafc',
                      transition: 'all 0.2s ease',
                      outline: 'none'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#f97316';
                      e.target.style.background = '#ffffff';
                      e.target.style.boxShadow = '0 0 0 3px rgba(249, 115, 22, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e2e8f0';
                      e.target.style.background = '#f8fafc';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                  {campSearchQuery && (
                    <button
                      onClick={() => setCampSearchQuery('')}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: '#e2e8f0',
                        border: 'none',
                        borderRadius: '50%',
                        width: '22px',
                        height: '22px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#64748b',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Results Count */}
                <div style={{
                  padding: '0.5rem 1rem',
                  background: '#f0f9ff',
                  borderRadius: '8px',
                  fontSize: '0.8125rem',
                  fontWeight: '600',
                  color: '#0369a1',
                  fontFamily: 'Inter, sans-serif',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem'
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                  {getFilteredCamps().length} {getFilteredCamps().length === 1 ? 'Camp' : 'Camps'} Found
                </div>
              </div>
            </div>

            {/* Filter Row */}
            <div style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '0.375rem 0.5rem',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
              border: '1px solid #e2e8f0',
              marginBottom: '0.375rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <label style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#64748b', fontFamily: 'Inter, sans-serif' }}>Status:</label>
                <select
                  value={campFilters.status}
                  onChange={(e) => setCampFilters(prev => ({ ...prev, status: e.target.value }))}
                  style={{
                    padding: '0.5rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontFamily: 'Inter, sans-serif',
                    color: '#334155',
                    background: '#ffffff',
                    cursor: 'pointer',
                    minWidth: '140px'
                  }}
                >
                  <option value="all">All Camps</option>
                  <option value="active">Active</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b', fontFamily: 'Inter, sans-serif' }}>Location:</label>
                <select
                  value={campFilters.location}
                  onChange={(e) => setCampFilters(prev => ({ ...prev, location: e.target.value }))}
                  style={{
                    padding: '0.5rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontFamily: 'Inter, sans-serif',
                    color: '#334155',
                    background: '#ffffff',
                    cursor: 'pointer',
                    minWidth: '140px'
                  }}
                >
                  <option value="all">All Locations</option>
                  {[...new Set(camps.map(c => c.location?.district).filter(Boolean))].map((loc: any) => (
                    <option key={loc} value={loc.toLowerCase()}>{loc}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b', fontFamily: 'Inter, sans-serif' }}>From:</label>
                <input
                  type="date"
                  value={campFilters.dateFrom}
                  onChange={(e) => setCampFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                  style={{
                    padding: '0.5rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontFamily: 'Inter, sans-serif',
                    color: '#334155',
                    background: '#ffffff'
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: '#64748b', fontFamily: 'Inter, sans-serif' }}>To:</label>
                <input
                  type="date"
                  value={campFilters.dateTo}
                  onChange={(e) => setCampFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                  style={{
                    padding: '0.5rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontFamily: 'Inter, sans-serif',
                    color: '#334155',
                    background: '#ffffff'
                  }}
                />
              </div>

              {(campFilters.status !== 'all' || campFilters.location !== 'all' || campFilters.dateFrom || campFilters.dateTo || campSearchQuery) && (
                <button
                  onClick={() => {
                    setCampFilters({ status: 'all', location: 'all', dateFrom: '', dateTo: '' });
                    setCampSearchQuery('');
                  }}
                  style={{
                    padding: '0.5rem 0.75rem',
                    background: '#fee2e2',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.8125rem',
                    fontWeight: '500',
                    fontFamily: 'Inter, sans-serif',
                    color: '#dc2626',
                    cursor: 'pointer',
                    marginLeft: 'auto'
                  }}
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Camps Table */}
            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden'
            }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Inter, sans-serif' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '0.875rem 0.75rem', textAlign: 'center', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0', width: '60px' }}>S.No</th>
                      <th style={{ padding: '0.875rem 0.75rem', textAlign: 'center', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0', width: '70px' }}>Image</th>
                      <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Camp Name</th>
                      <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Location</th>
                      <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Date & Time</th>
                      <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0', width: '50px' }}>Patients</th>
                      <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0', width: '140px' }}>Status</th>
                      <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '600', fontSize: '0.8125rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '150px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campsLoading ? (
                      <tr>
                        <td colSpan={8} style={{ padding: '3rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                              width: '40px',
                              height: '40px',
                              border: '3px solid #e2e8f0',
                              borderTopColor: '#f97316',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite'
                            }}></div>
                            <span style={{ color: '#64748b', fontSize: '0.9375rem' }}>Loading camps...</span>
                          </div>
                        </td>
                      </tr>
                    ) : getFilteredCamps().length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>🏕️</div>
                          <p style={{ fontSize: '0.9375rem', fontWeight: '500', margin: 0 }}>
                            {camps.length === 0 ? 'No camps found. Create your first camp!' : campSearchQuery ? `No camps found for "${campSearchQuery}"` : 'No camps match your filters'}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      getFilteredCamps().map((camp, campIndex) => {
                        const campDate = new Date(camp.date);
                        const now = new Date();
                        const isUpcoming = campDate > now;
                        const isToday = campDate.toDateString() === now.toDateString();
                        const status = isToday ? 'active' : isUpcoming ? 'upcoming' : 'completed';

                        return (
                          <tr
                            key={camp._id}
                            style={{
                              borderBottom: '1px solid #f1f5f9',
                              transition: 'background 0.15s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                          >
                            {/* S.No Column */}
                            <td style={{ padding: '1rem 0.75rem', textAlign: 'center', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '28px',
                                height: '28px',
                                borderRadius: '6px',
                                background: '#f1f5f9',
                                fontWeight: '600',
                                color: '#475569',
                                fontSize: '0.8125rem',
                                fontFamily: 'Inter, sans-serif'
                              }}>
                                {camp.originalIndex}
                              </span>
                            </td>
                            {/* Image Column */}
                            <td style={{ padding: '0.5rem', textAlign: 'center', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              {camp.images && camp.images.length > 0 ? (
                                (() => {
                                  const baseUrl = (import.meta.env.VITE_API_URL || 'https://nk4.soarasf.com/api').replace('/api', '');
                                  const img = camp.images[0];
                                  const imageUrl = img.startsWith('http') ? img : `${baseUrl}/${img.startsWith('/') ? img.slice(1) : img}`;
                                  return (
                                    <img
                                      src={imageUrl}
                                      alt="Camp"
                                      style={{
                                        width: '50px',
                                        height: '50px',
                                        objectFit: 'cover',
                                        borderRadius: '8px',
                                        border: '2px solid #e2e8f0',
                                        cursor: 'pointer'
                                      }}
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiM5NGEzYjgiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIzIiB5PSIzIiB3aWR0aD0iMTgiIGhlaWdodD0iMTgiIHJ4PSIyIiByeT0iMiI+PC9yZWN0PjxjaXJjbGUgY3g9IjguNSIgY3k9IjguNSIgcj0iMS41Ij48L2NpcmNsZT48cG9seWxpbmUgcG9pbnRzPSIyMSAxNSAxNiAxMCA1IDIxIj48L3BvbHlsaW5lPjwvc3ZnPg==';
                                      }}
                                      onClick={() => window.open(imageUrl, '_blank')}
                                    />
                                  );
                                })()
                              ) : (
                                <div style={{
                                  width: '50px',
                                  height: '50px',
                                  borderRadius: '8px',
                                  background: '#f1f5f9',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  margin: '0 auto'
                                }}>
                                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                    <polyline points="21 15 16 10 5 21"></polyline>
                                  </svg>
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '1rem', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                <span style={{ fontWeight: '600', color: '#0f172a', fontSize: '0.9375rem' }}>
                                  {camp.title || camp.name || 'Untitled Camp'}
                                </span>
                                <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                                  {camp.specializations?.map((s: any) => typeof s === 'object' ? s.name : s).join(', ') || 'General Health Camp'}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '1rem', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                  <circle cx="12" cy="10" r="3"></circle>
                                </svg>
                                <span style={{ color: '#475569', fontSize: '0.9375rem' }}>
                                  {camp.location?.area || camp.location?.address || 'N/A'}{camp.location?.district ? `, ${camp.location.district}` : ''}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '1rem', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                <span style={{ color: '#0f172a', fontWeight: '500', fontSize: '0.9375rem' }}>
                                  {campDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </span>
                                <span style={{ color: '#64748b', fontSize: '0.8125rem' }}>
                                  {camp.time || campDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) || 'Time TBD'}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '1rem', textAlign: 'center', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.375rem',
                                  padding: '0.375rem 0.75rem',
                                  background: (camp.registrations?.length || 0) > 0 ? '#f0fdf4' : '#f8fafc',
                                  borderRadius: '8px',
                                  cursor: (camp.registrations?.length || 0) > 0 ? 'pointer' : 'default'
                                }}
                                onClick={() => {
                                  if ((camp.registrations?.length || 0) > 0) {
                                    handleViewPatients(camp);
                                  }
                                }}
                                title={(camp.registrations?.length || 0) > 0 ? 'Click to view patients' : 'No patients registered'}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={(camp.registrations?.length || 0) > 0 ? '#15803d' : '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                  <circle cx="9" cy="7" r="4"></circle>
                                </svg>
                                <span style={{ fontWeight: '600', color: (camp.registrations?.length || 0) > 0 ? '#15803d' : '#94a3b8', fontSize: '0.9375rem' }}>
                                  {camp.registrations?.length || 0}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '1rem', textAlign: 'center', verticalAlign: 'middle', borderRight: '1px solid #f1f5f9' }}>
                              <span style={{
                                padding: '0.375rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                background: status === 'active' ? '#dcfce7' :
                                  status === 'upcoming' ? '#fef3c7' : '#e0f2fe',
                                color: status === 'active' ? '#166534' :
                                  status === 'upcoming' ? '#ca8a04' : '#0369a1'
                              }}>
                                {status === 'active' ? '● Active' :
                                  status === 'upcoming' ? '◐ Upcoming' : '✓ Completed'}
                              </span>
                            </td>
                            <td style={{ padding: '0.75rem', textAlign: 'center', verticalAlign: 'middle', minWidth: '220px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                                {/* Top Row: View, Edit, Delete */}
                                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px' }}>
                                  {/* View Button */}
                                  <button
                                    onClick={() => handleViewCamp(camp)}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '5px',
                                      border: '1px solid #3b82f6',
                                      background: 'transparent',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: '4px',
                                      color: '#3b82f6',
                                      fontSize: '12px',
                                      fontWeight: '500',
                                      fontFamily: 'Inter, sans-serif'
                                    }}
                                    title="View Camp Details"
                                  >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                      <circle cx="12" cy="12" r="3"></circle>
                                    </svg>
                                    View
                                  </button>
                                  {/* Edit Button - Only show if not completed */}
                                  {status !== 'completed' && (
                                    <button
                                      onClick={() => handleEditCamp(camp)}
                                      style={{
                                        padding: '5px 10px',
                                        borderRadius: '5px',
                                        border: '1px solid #f97316',
                                        background: 'transparent',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '4px',
                                        color: '#f97316',
                                        fontSize: '12px',
                                        fontWeight: '500',
                                        fontFamily: 'Inter, sans-serif'
                                      }}
                                      title="Edit Camp"
                                    >
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                      </svg>
                                      Edit
                                    </button>
                                  )}
                                  {/* Delete Button */}
                                  <button
                                    onClick={() => handleDeleteCamp(camp._id)}
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '5px',
                                      border: '1px solid #dc2626',
                                      background: 'transparent',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: '4px',
                                      color: '#dc2626',
                                      fontSize: '12px',
                                      fontWeight: '500',
                                      fontFamily: 'Inter, sans-serif'
                                    }}
                                    title="Delete Camp"
                                  >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="3 6 5 6 21 6"></polyline>
                                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    </svg>
                                    Delete
                                  </button>
                                </div>
                                {/* Bottom Row: Patients Button */}
                                <button
                                  onClick={() => handleViewPatients(camp)}
                                  style={{
                                    padding: '5px 10px',
                                    borderRadius: '5px',
                                    border: '1px solid #10b981',
                                    background: (camp.registrations?.length || 0) > 0 ? 'transparent' : '#f8fafc',
                                    cursor: (camp.registrations?.length || 0) > 0 ? 'pointer' : 'not-allowed',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '4px',
                                    color: (camp.registrations?.length || 0) > 0 ? '#10b981' : '#94a3b8',
                                    fontSize: '12px',
                                    fontWeight: '500',
                                    fontFamily: 'Inter, sans-serif',
                                    opacity: (camp.registrations?.length || 0) > 0 ? 1 : 0.6
                                  }}
                                  title={(camp.registrations?.length || 0) > 0 ? `View ${camp.registrations?.length} Patients` : 'No patients registered'}
                                  disabled={(camp.registrations?.length || 0) === 0}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                    <circle cx="9" cy="7" r="4"></circle>
                                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                                  </svg>
                                  Patients ({camp.registrations?.length || 0})
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <SettingsPage entityType="clinic" userRole="Clinic" />
        )}
      </main>

      {/* Legacy post creator modal - replaced by content creator */}

      {/* Real-time Events Panel */}
      {showPanel && (
        <div className="realtime-panel-overlay" onClick={togglePanel}>
          <div className="realtime-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h3>Live Updates</h3>
              <div className="panel-actions">
                <button className="clear-btn" onClick={clearAllEvents}>
                  Clear All
                </button>
                <button className="cancel-btn" onClick={togglePanel}>
                  ✕
                </button>
              </div>
            </div>
            <div className="panel-content">
              {events.length === 0 ? (
                <div className="no-events">
                  <div className="no-events-icon">📭</div>
                  <p>No recent events</p>
                  <small>Live updates will appear here</small>
                </div>
              ) : (
                <div className="events-list">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className={`event-item ${event.read ? '' : 'unread'} priority-${event.priority}`}
                    >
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
                      <div className={`priority-indicator priority-${event.priority}`}></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Content Creator Modal */}
      {showContentCreator && (
        <ContentCreator
          userType="clinic"
          onClose={() => setShowContentCreator(false)}
          onContentCreated={handleCreateContent}
        />
      )}

      {/* Payment Modal */}
      {showPaymentModal && paymentService && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          serviceProvider={paymentService}
          onPaymentComplete={handlePaymentComplete}
        />
      )}

      {/* Patient History Modal */}
      {showPatientHistory && selectedPatientId && (
        <PatientHistory
          patientId={selectedPatientId}
          onClose={() => {
            setShowPatientHistory(false);
            setSelectedPatientId(null);
          }}
          onScheduleFollowup={(_patientId) => {
            // Switch to appointments tab and pre-fill patient info
            setActiveTab('appointments');
            setShowPatientHistory(false);
            setSelectedPatientId(null);
          }}
          onAddRecord={(_patientId) => {
            // Could open a new record form here
            console.log('Add new record for patient:', _patientId);
          }}
        />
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
            fetchWalletData();
          }}
        />
      )}

      {/* Card Payment Modal */}
      <CardPaymentModal
        isOpen={showCardPayment}
        onClose={() => setShowCardPayment(false)}
        onPaymentComplete={(data) => {
          console.log('✅ Card Payment Received:', data);
          fetchWalletData(); // Refresh wallet data
          fetchTransactions(); // Refresh transactions
        }}
        providerName={user?.name || 'Clinic'}
        providerType="clinic"
      />

      {/* View Appointment Modal */}
      {showViewModal && selectedAppointment && (
        <div
          onClick={() => setShowViewModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            fontFamily: 'Inter, sans-serif',
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '90vh',
              overflow: 'auto'
            }}
          >
            <div style={{
              padding: '1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: '#ffffff',
              zIndex: 1
            }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600', color: '#0f172a' }}>Appointment Details</h2>
              <button
                onClick={() => setShowViewModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  padding: 0,
                  border: 'none',
                  background: '#f1f5f9',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {/* Status Badge */}
              <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '500' }}>Status:</span>
                <span style={{
                  display: 'inline-block',
                  padding: '0.375rem 0.875rem',
                  background: selectedAppointment.status === 'completed' ? '#dcfce7' :
                    selectedAppointment.status === 'confirmed' ? '#dbeafe' :
                      selectedAppointment.status === 'pending' ? '#fef3c7' :
                        selectedAppointment.status === 'rescheduled' ? '#ffedd5' : '#fee2e2',
                  color: selectedAppointment.status === 'completed' ? '#166534' :
                    selectedAppointment.status === 'confirmed' ? '#1d4ed8' :
                      selectedAppointment.status === 'pending' ? '#92400e' :
                        selectedAppointment.status === 'rescheduled' ? '#ea580c' : '#991b1b',
                  borderRadius: '20px',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em'
                }}>{selectedAppointment.status || 'pending'}</span>
              </div>

              {/* Patient Information */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                  Patient Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.patientName || selectedAppointment.patient?.name || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Phone</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.patientPhone || selectedAppointment.patient?.phone || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Age</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.patientAge || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gender</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a', textTransform: 'capitalize' }}>{selectedAppointment.patientGender || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* Appointment Information */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  Appointment Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>
                      {selectedAppointment.appointmentDate ? new Date(selectedAppointment.appointmentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time Slot</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.timeSlot || selectedAppointment.appointmentTime || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Doctor</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.doctorName || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Department</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.department || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Consultation Fee</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>₹{selectedAppointment.consultationFee || 0}</div>
                  </div>
                </div>
              </div>

              {/* Medical Information */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                  </svg>
                  Medical Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Symptoms</div>
                    <div style={{ fontSize: '0.9375rem', color: '#0f172a', lineHeight: '1.5' }}>{selectedAppointment.symptoms || 'Not specified'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Problem</div>
                    <div style={{ fontSize: '0.9375rem', color: '#0f172a', lineHeight: '1.5' }}>{selectedAppointment.problem || 'Not specified'}</div>
                  </div>
                  {selectedAppointment.notes && (
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Notes</div>
                      <div style={{ fontSize: '0.9375rem', color: '#0f172a', lineHeight: '1.5' }}>{selectedAppointment.notes}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  onClick={() => setShowViewModal(false)}
                  style={{
                    padding: '0.625rem 1.25rem',
                    background: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif'
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patients List Modal - Full Professional View */}
      {showPatientsListModal && selectedCamp && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
          onClick={() => { setShowPatientsListModal(false); setPatientSearchQuery(''); }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '1100px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              fontFamily: 'Inter, sans-serif'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                  </svg>
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#ffffff', margin: 0 }}>
                    Registered Patients
                  </h2>
                  <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.8)', margin: '0.25rem 0 0 0' }}>
                    {selectedCamp.title || selectedCamp.campName || selectedCamp.name} • {selectedCamp.registrations?.length || 0} patients
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowPatientsListModal(false); setPatientSearchQuery(''); }}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'rgba(255,255,255,0.2)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Camp Info Bar */}
            <div style={{
              padding: '1rem 1.5rem',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              gap: '2rem',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span style={{ fontSize: '0.875rem', color: '#475569' }}>
                  {new Date(selectedCamp.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span style={{ fontSize: '0.875rem', color: '#475569' }}>
                  {selectedCamp.location?.area || selectedCamp.location?.address || 'N/A'}, {selectedCamp.location?.district || ''}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span style={{ fontSize: '0.875rem', color: '#475569' }}>{selectedCamp.time || 'TBD'}</span>
              </div>
            </div>

            {/* Search Bar */}
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ position: 'relative', maxWidth: '400px' }}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                >
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="text"
                  placeholder="Search by name, number, age or city..."
                  value={patientSearchQuery}
                  onChange={(e) => setPatientSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem 0.75rem 2.75rem',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.875rem',
                    fontFamily: 'Inter, sans-serif',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#10b981'}
                  onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                />
                {patientSearchQuery && (
                  <button
                    onClick={() => setPatientSearchQuery('')}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Patients Table */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(90vh - 290px)' }}>
              {(() => {
                const filteredPatients = selectedCamp.registrations?.filter((reg: any) => {
                  if (!patientSearchQuery.trim()) return true;
                  const query = patientSearchQuery.toLowerCase().trim();
                  // Check all possible field names for name
                  const name = (reg.name || reg.user?.name || reg.patientName || '').toLowerCase();
                  // Check all possible field names for phone/number
                  const phone = (reg.number || reg.phone || reg.mobileNumber || reg.user?.mobileNumber || reg.user?.phone || reg.user?.number || '').toString().toLowerCase();
                  // Check age
                  const age = (reg.age || reg.user?.age || '').toString();
                  // Check city
                  const city = (reg.city || reg.user?.city || '').toLowerCase();
                  return name.includes(query) || phone.includes(query) || age.includes(query) || city.includes(query);
                }) || [];

                return filteredPatients.length > 0 ? (
                  <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Inter, sans-serif', minWidth: '950px' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc' }}>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'left', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>S.No</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'left', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>Patient Name</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'left', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>Mobile Number</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'center', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>Age</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'center', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>Gender</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'left', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>Disease</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'left', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>City</th>
                          <th style={{ padding: '0.875rem 0.75rem', textAlign: 'left', fontWeight: '600', fontSize: '0.75rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid #e2e8f0', whiteSpace: 'nowrap' }}>Pincode</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPatients.map((reg: any, idx: number) => {
                          return (
                            <tr
                              key={reg._id || idx}
                              style={{
                                background: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                                borderBottom: '1px solid #e2e8f0',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <td style={{ padding: '0.75rem', fontSize: '0.875rem', color: '#64748b', fontWeight: '600' }}>{idx + 1}</td>
                              <td style={{ padding: '0.75rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                  <div style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '50%',
                                    background: `linear-gradient(135deg, ${['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][idx % 5]} 0%, ${['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed'][idx % 5]} 100%)`,
                                    color: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.875rem',
                                    fontWeight: '600',
                                    flexShrink: 0
                                  }}>
                                    {reg.name?.charAt(0)?.toUpperCase() || 'U'}
                                  </div>
                                  <span style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a' }}>{reg.name || 'N/A'}</span>
                                </div>
                              </td>
                              <td style={{ padding: '0.75rem' }}>
                                <a
                                  href={`tel:${reg.number}`}
                                  style={{
                                    fontSize: '0.875rem',
                                    color: '#3b82f6',
                                    fontWeight: '500',
                                    textDecoration: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.25rem'
                                  }}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                                  </svg>
                                  {reg.number || 'N/A'}
                                </a>
                              </td>
                              <td style={{ padding: '0.75rem', fontSize: '0.875rem', color: '#475569', textAlign: 'center', fontWeight: '500' }}>
                                {reg.age ? `${reg.age} yrs` : 'N/A'}
                              </td>
                              <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                                <span style={{
                                  padding: '0.25rem 0.625rem',
                                  borderRadius: '9999px',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  textTransform: 'capitalize',
                                  background: reg.gender === 'male' ? '#dbeafe' : reg.gender === 'female' ? '#fce7f3' : '#e2e8f0',
                                  color: reg.gender === 'male' ? '#1d4ed8' : reg.gender === 'female' ? '#be185d' : '#475569'
                                }}>
                                  {reg.gender === 'male' ? '♂ Male' : reg.gender === 'female' ? '♀ Female' : reg.gender || 'N/A'}
                                </span>
                              </td>
                              <td style={{ padding: '0.75rem' }}>
                                <span style={{
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '4px',
                                  fontSize: '0.8125rem',
                                  fontWeight: '500',
                                  background: '#fef2f2',
                                  color: '#dc2626'
                                }}>
                                  {reg.disease || 'N/A'}
                                </span>
                              </td>
                              <td style={{ padding: '0.75rem', fontSize: '0.875rem', color: '#475569', fontWeight: '500' }}>
                                {reg.city || 'N/A'}
                              </td>
                              <td style={{ padding: '0.75rem', fontSize: '0.875rem', color: '#64748b', fontWeight: '500' }}>
                                {reg.pincode || 'N/A'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{
                    textAlign: 'center',
                    padding: '3rem 2rem',
                    color: '#94a3b8',
                    fontSize: '0.9375rem',
                    background: '#f8fafc',
                    borderRadius: '12px',
                    fontFamily: 'Inter, sans-serif'
                  }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.75rem', opacity: 0.5 }}>
                      {patientSearchQuery ? '🔍' : '👥'}
                    </div>
                    <div style={{ fontWeight: '500', color: '#64748b' }}>
                      {patientSearchQuery ? `No patients found matching "${patientSearchQuery}"` : 'No patients registered yet'}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                      {patientSearchQuery ? 'Try a different search term' : 'Patients will appear here once they register'}
                    </div>
                    {patientSearchQuery && (
                      <button
                        onClick={() => setPatientSearchQuery('')}
                        style={{
                          marginTop: '1rem',
                          padding: '0.5rem 1rem',
                          background: '#10b981',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.8125rem',
                          fontWeight: '500',
                          color: '#ffffff',
                          cursor: 'pointer',
                          fontFamily: 'Inter, sans-serif'
                        }}
                      >
                        Clear Search
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.5rem',
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                {patientSearchQuery ? (
                  <>Showing results for "<strong>{patientSearchQuery}</strong>" • Total: <strong style={{ color: '#0f172a' }}>{selectedCamp.registrations?.length || 0}</strong> patients</>
                ) : (
                  <>Total: <strong style={{ color: '#0f172a' }}>{selectedCamp.registrations?.length || 0}</strong> patients registered</>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => {
                    setShowPatientsListModal(false);
                    setPatientSearchQuery('');
                  }}
                  style={{
                    padding: '0.625rem 1.25rem',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#475569',
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Camp Modal - Professional Design */}
      {(showCreateCamp || showEditCamp) && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
          onClick={() => setShowCreateCamp(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '700px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              fontFamily: 'Inter, sans-serif'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>{showEditCamp ? 'Edit Camp' : 'Create New Camp'}</h2>
                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>{showEditCamp ? 'Update camp details' : 'Organize a free medical camp'}</p>
              </div>
              <button
                onClick={() => {
                  setShowCreateCamp(false);
                  setShowEditCamp(false);
                  setSelectedCamp(null);
                  // Reset form
                  setCampFormData({
                    name: '',
                    description: '',
                    campType: '',
                    maxParticipants: '',
                    address: '',
                    district: '',
                    state: '',
                    pincode: '',
                    country: 'India',
                    date: '',
                    time: '',
                    phone: '',
                    isActive: true
                  });
                  setSelectedSpecializations([]);
                  setCampImages([]);
                  setCampImagePreviews([]);
                }}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(90vh - 140px)' }}>
              <form onSubmit={handleCreateCamp}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  {/* Camp Name */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Camp Name *</label>
                    <input
                      type="text"
                      value={campFormData.name}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, name: e.target.value }))}
                      required
                      placeholder="e.g., Free Eye Checkup Camp"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        transition: 'border-color 0.15s ease',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Camp Type */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Camp Type *</label>
                    <select
                      value={campFormData.campType}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, campType: e.target.value }))}
                      required
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        background: '#ffffff',
                        cursor: 'pointer',
                        boxSizing: 'border-box'
                      }}
                    >
                      <option value="">Select Type</option>
                      <option value="General">General Health</option>
                      <option value="Eye Care">Eye Care</option>
                      <option value="Cardiology">Cardiology</option>
                      <option value="Dental">Dental Care</option>
                      <option value="Orthopedic">Orthopedic</option>
                      <option value="Gynecology">Gynecology</option>
                      <option value="Pediatric">Pediatric</option>
                      <option value="Diabetes">Diabetes Screening</option>
                    </select>
                  </div>

                  {/* Max Participants */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Max Participants</label>
                    <input
                      type="number"
                      value={campFormData.maxParticipants}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, maxParticipants: e.target.value }))}
                      min="10"
                      max="1000"
                      placeholder="e.g., 150"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Specializations Multi-Select */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>
                      Specializations {selectedSpecializations.length > 0 && <span style={{ color: '#f97316', fontWeight: '600' }}>({selectedSpecializations.length} selected)</span>}
                    </label>
                    <div style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      maxHeight: '150px',
                      overflowY: 'auto',
                      background: '#fafafa'
                    }}>
                      {specializations.length === 0 ? (
                        <p style={{ fontSize: '0.875rem', color: '#94a3b8', padding: '0.5rem', margin: 0 }}>Loading specializations...</p>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {specializations.map((spec: any) => (
                            <button
                              key={spec._id}
                              type="button"
                              onClick={() => toggleSpecialization(spec._id)}
                              style={{
                                padding: '0.375rem 0.75rem',
                                borderRadius: '20px',
                                fontSize: '0.8125rem',
                                fontFamily: 'Inter, sans-serif',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                border: selectedSpecializations.includes(spec._id) ? '1px solid #f97316' : '1px solid #e2e8f0',
                                background: selectedSpecializations.includes(spec._id) ? '#fff7ed' : '#ffffff',
                                color: selectedSpecializations.includes(spec._id) ? '#ea580c' : '#475569',
                                fontWeight: selectedSpecializations.includes(spec._id) ? '500' : '400'
                              }}
                            >
                              {selectedSpecializations.includes(spec._id) && (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px', verticalAlign: 'middle' }}>
                                  <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                              )}
                              {spec.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Address */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Address *</label>
                    <input
                      type="text"
                      value={campFormData.address}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, address: e.target.value }))}
                      required
                      placeholder="e.g., Community Center, Near Railway Station"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* District */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>District *</label>
                    <input
                      type="text"
                      value={campFormData.district}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, district: e.target.value }))}
                      required
                      placeholder="e.g., Mumbai"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* State */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>State *</label>
                    <select
                      value={campFormData.state}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, state: e.target.value }))}
                      required
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        background: '#ffffff',
                        cursor: 'pointer',
                        boxSizing: 'border-box'
                      }}
                    >
                      <option value="">Select State</option>
                      <option value="Andhra Pradesh">Andhra Pradesh</option>
                      <option value="Arunachal Pradesh">Arunachal Pradesh</option>
                      <option value="Assam">Assam</option>
                      <option value="Bihar">Bihar</option>
                      <option value="Chhattisgarh">Chhattisgarh</option>
                      <option value="Goa">Goa</option>
                      <option value="Gujarat">Gujarat</option>
                      <option value="Haryana">Haryana</option>
                      <option value="Himachal Pradesh">Himachal Pradesh</option>
                      <option value="Jharkhand">Jharkhand</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Kerala">Kerala</option>
                      <option value="Madhya Pradesh">Madhya Pradesh</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Manipur">Manipur</option>
                      <option value="Meghalaya">Meghalaya</option>
                      <option value="Mizoram">Mizoram</option>
                      <option value="Nagaland">Nagaland</option>
                      <option value="Odisha">Odisha</option>
                      <option value="Punjab">Punjab</option>
                      <option value="Rajasthan">Rajasthan</option>
                      <option value="Sikkim">Sikkim</option>
                      <option value="Tamil Nadu">Tamil Nadu</option>
                      <option value="Telangana">Telangana</option>
                      <option value="Tripura">Tripura</option>
                      <option value="Uttar Pradesh">Uttar Pradesh</option>
                      <option value="Uttarakhand">Uttarakhand</option>
                      <option value="West Bengal">West Bengal</option>
                      <option value="Delhi">Delhi</option>
                    </select>
                  </div>

                  {/* Pincode */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Pincode *</label>
                    <input
                      type="text"
                      value={campFormData.pincode}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                      required
                      maxLength={6}
                      placeholder="e.g., 400001"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Country */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Country</label>
                    <input
                      type="text"
                      value={campFormData.country}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, country: e.target.value }))}
                      placeholder="India"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Date */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Camp Date *</label>
                    <input
                      type="date"
                      value={campFormData.date}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, date: e.target.value }))}
                      required
                      min={new Date().toISOString().split('T')[0]}
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Time */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Time *</label>
                    <input
                      type="text"
                      value={campFormData.time}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, time: e.target.value }))}
                      required
                      placeholder="e.g., 9:00 AM - 5:00 PM"
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Contact Phone */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Contact Phone *</label>
                    <input
                      type="tel"
                      value={campFormData.phone}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                      required
                      placeholder="e.g., 9876543210"
                      maxLength={10}
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Is Active */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={campFormData.isActive}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                      style={{
                        width: '18px',
                        height: '18px',
                        cursor: 'pointer',
                        accentColor: '#f97316'
                      }}
                    />
                    <label htmlFor="isActive" style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151', cursor: 'pointer' }}>Camp is Active</label>
                  </div>

                  {/* Description */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Description</label>
                    <textarea
                      value={campFormData.description}
                      onChange={(e) => setCampFormData(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                      placeholder="Brief description about the camp, services provided..."
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '0.9375rem',
                        fontFamily: 'Inter, sans-serif',
                        resize: 'vertical',
                        boxSizing: 'border-box'
                      }}
                    ></textarea>
                  </div>

                  {/* Images Upload */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>
                      Camp Images <span style={{ color: '#94a3b8', fontWeight: '400' }}>(Max 5 images)</span>
                    </label>
                    <div style={{
                      border: '2px dashed #e2e8f0',
                      borderRadius: '8px',
                      padding: '1rem',
                      background: '#fafafa',
                      textAlign: 'center'
                    }}>
                      <input
                        type="file"
                        id="campImages"
                        accept="image/*"
                        multiple
                        onChange={handleCampImageChange}
                        style={{ display: 'none' }}
                      />
                      <label
                        htmlFor="campImages"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.5rem 1rem',
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          fontSize: '0.875rem',
                          color: '#475569',
                          cursor: campImages.length >= 5 ? 'not-allowed' : 'pointer',
                          opacity: campImages.length >= 5 ? 0.5 : 1
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                          <circle cx="8.5" cy="8.5" r="1.5"></circle>
                          <polyline points="21 15 16 10 5 21"></polyline>
                        </svg>
                        {campImages.length >= 5 ? 'Max images reached' : 'Upload Images'}
                      </label>
                      <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '0.5rem 0 0 0' }}>
                        {campImages.length}/5 images selected
                      </p>
                    </div>

                    {/* Image Previews */}
                    {campImagePreviews.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.75rem' }}>
                        {campImagePreviews.map((preview, index) => (
                          <div key={index} style={{ position: 'relative' }}>
                            <img
                              src={preview}
                              alt={`Preview ${index + 1}`}
                              style={{
                                width: '80px',
                                height: '80px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid #e2e8f0'
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => removeCampImage(index)}
                              style={{
                                position: 'absolute',
                                top: '-8px',
                                right: '-8px',
                                width: '22px',
                                height: '22px',
                                borderRadius: '50%',
                                background: '#ef4444',
                                border: 'none',
                                color: '#ffffff',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '12px',
                                fontWeight: 'bold'
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateCamp(false);
                      setCampFormData({
                        name: '',
                        description: '',
                        date: '',
                        time: '',
                        campType: '',
                        maxParticipants: '',
                        phone: '',
                        address: '',
                        district: '',
                        state: '',
                        pincode: '',
                        country: 'India',
                        isActive: true
                      });
                      setSelectedSpecializations([]);
                      setCampImages([]);
                      setCampImagePreviews([]);
                    }}
                    disabled={isSubmittingCamp}
                    style={{
                      padding: '0.625rem 1.25rem',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      color: '#475569',
                      cursor: isSubmittingCamp ? 'not-allowed' : 'pointer',
                      fontFamily: 'Inter, sans-serif',
                      opacity: isSubmittingCamp ? 0.7 : 1
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingCamp}
                    style={{
                      padding: '0.625rem 1.25rem',
                      background: isSubmittingCamp ? '#fdba74' : '#f97316',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      color: '#ffffff',
                      cursor: isSubmittingCamp ? 'not-allowed' : 'pointer',
                      fontFamily: 'Inter, sans-serif',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {isSubmittingCamp ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
                          <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
                        </svg>
                        {showEditCamp ? 'Updating...' : 'Creating...'}
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        {showEditCamp ? 'Update Camp' : 'Create Camp'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Camp Modal - Professional Design */}
      {showViewCamp && selectedCamp && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
          onClick={() => setShowViewCamp(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '650px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              fontFamily: 'Inter, sans-serif'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Camp Details</h2>
                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>{selectedCamp.title || selectedCamp.name || 'View camp information'}</p>
              </div>
              <button
                onClick={() => setShowViewCamp(false)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(90vh - 160px)' }}>
              {/* Camp Name Card */}
              <div style={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'rgba(255,255,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Camp Name</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#ffffff' }}>{selectedCamp.campName || selectedCamp.title || selectedCamp.name || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* Camp Images */}
              {selectedCamp.images && selectedCamp.images.length > 0 && (
                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                    Camp Images ({selectedCamp.images.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {selectedCamp.images.map((img: string, idx: number) => {
                      const baseUrl = (import.meta.env.VITE_API_URL || 'https://nk4.soarasf.com/api').replace('/api', '');
                      const imageUrl = img.startsWith('http') ? img : `${baseUrl}/${img.startsWith('/') ? img.slice(1) : img}`;
                      return (
                        <img
                          key={idx}
                          src={imageUrl}
                          alt={`Camp image ${idx + 1}`}
                          style={{
                            width: '100px',
                            height: '100px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            border: '2px solid #e2e8f0',
                            cursor: 'pointer'
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                          onClick={() => window.open(imageUrl, '_blank')}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Basic Information Card */}
              <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  Basic Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{new Date(selectedCamp.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.time || selectedCamp.startTime || 'Full Day'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Max Participants</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.maxParticipants || 'Unlimited'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Registered</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.registrations?.length || 0} participants</div>
                  </div>
                </div>
                {selectedCamp.description && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Description</div>
                    <div style={{ fontSize: '0.9375rem', color: '#475569', lineHeight: '1.6' }}>{selectedCamp.description}</div>
                  </div>
                )}
              </div>

              {/* Specializations Card */}
              {selectedCamp.specializations && selectedCamp.specializations.length > 0 && (
                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                    </svg>
                    Specializations ({selectedCamp.specializations.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {selectedCamp.specializations.map((spec: any, idx: number) => {
                      const specName = typeof spec === 'object' ? spec.name :
                        specializations.find((s: any) => s._id === spec)?.name || spec;
                      return (
                        <span
                          key={idx}
                          style={{
                            padding: '0.375rem 0.75rem',
                            borderRadius: '20px',
                            fontSize: '0.8125rem',
                            fontWeight: '500',
                            background: '#ecfeff',
                            color: '#0891b2',
                            border: '1px solid #cffafe'
                          }}
                        >
                          {specName}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Location Card */}
              <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  Location Details
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Address</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>
                      {selectedCamp.location?.address || selectedCamp.location?.area || (typeof selectedCamp.location === 'string' ? selectedCamp.location : 'N/A')}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>District</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.location?.district || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>State</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.location?.state || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pincode</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.location?.pincode || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Country</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedCamp.location?.country || 'India'}</div>
                  </div>
                </div>
              </div>

              {/* Contact Information Card */}
              <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                  Contact Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact Phone</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>
                      {selectedCamp.phone || selectedCamp.contactInfo?.phone || 'N/A'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Participants Summary Card */}
              <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Registered Patients</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a' }}>{selectedCamp.registrations?.length || 0}</div>
                    </div>
                  </div>
                  {(selectedCamp.registrations?.length || 0) > 0 && (
                    <button
                      onClick={() => {
                        setShowViewCamp(false);
                        setShowPatientsListModal(true);
                      }}
                      style={{
                        padding: '0.625rem 1rem',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        color: '#ffffff',
                        cursor: 'pointer',
                        fontFamily: 'Inter, sans-serif',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                      View Patients
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', padding: '1rem 1.5rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <button
                onClick={() => {
                  if ((selectedCamp.registrations?.length || 0) > 0) {
                    setShowViewCamp(false);
                    setShowPatientsListModal(true);
                  }
                }}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: (selectedCamp.registrations?.length || 0) > 0 ? '#10b981' : '#e2e8f0',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: (selectedCamp.registrations?.length || 0) > 0 ? '#ffffff' : '#94a3b8',
                  cursor: (selectedCamp.registrations?.length || 0) > 0 ? 'pointer' : 'not-allowed',
                  fontFamily: 'Inter, sans-serif',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
                disabled={(selectedCamp.registrations?.length || 0) === 0}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                </svg>
                View Patients ({selectedCamp.registrations?.length || 0})
              </button>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => setShowViewCamp(false)}
                  style={{
                    padding: '0.625rem 1.25rem',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#475569',
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif'
                  }}
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowViewCamp(false);
                    handleEditCamp(selectedCamp);
                  }}
                  style={{
                    padding: '0.625rem 1.25rem',
                    background: '#f97316',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#ffffff',
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                  </svg>
                  Edit Camp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
            {/* Modal Header */}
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
                  Days: {selectedMonthDetails?.totalDays} | 
                  Avg: ₹{selectedMonthDetails?.dailyAverage?.toLocaleString('en-IN')}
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

            {/* Modal Body */}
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

export default ClinicDashboard;