import axios from 'axios';

// Base API URL
const BASE_URL = import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api';

// Base URL for images and videos
export const MEDIA_BASE_URL = import.meta.env.VITE_BASE_URL || 'https://motherbackend.bhoomi.cloud';

// Silent API configuration

// Create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // If sending FormData, let browser set Content-Type with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    // Don't block requests even if no token - let backend handle auth
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling - FIXED VERSION
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      const requestUrl = error.config?.url || '';

      // Don't redirect for admin-only endpoints that hospital users shouldn't access
      // Hospital users should just get empty/mock data for these
      const adminOnlyEndpoints = [
        '/subscriptions/admin/stats',
        '/subscriptions/all',
        '/admin/',
        '/app-users/stats'
      ];

      const isAdminOnlyEndpoint = adminOnlyEndpoints.some(endpoint => requestUrl.includes(endpoint));

      if (isAdminOnlyEndpoint) {
        console.log('⚠️ Admin-only endpoint accessed - using fallback data:', requestUrl);
        return Promise.reject(error);
      }

      console.warn('🔒 401 Unauthorized - Clearing session and redirecting to login');

      // Clear all auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.clear();

      // Always redirect to login on 401, but avoid infinite loops
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/signup')) {
        console.log('🔄 Redirecting to login from:', currentPath);
        // Use setTimeout to avoid blocking the current execution
        setTimeout(() => {
          window.location.href = '/login';
        }, 100);
      }
    }
    return Promise.reject(error);
  }
);

// ==================== VIDEO API ====================
export const videoAPI = {
  // Upload video (supports onUploadProgress for progress tracking)
  upload: (formData: FormData, config?: any) => api.post('/videos/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000, // 5 minutes timeout for large video uploads
    ...config
  }),

  // Get video by ID
  getById: (id: string) => api.get(`/videos/${id}`),

  // Update video (text data only)
  update: (id: string, data: any) => api.put(`/videos/${id}`, data),

  // Update video with files (video/thumbnail)
  updateWithFiles: (id: string, formData: FormData, config?: any) => api.put(`/videos/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000, // 5 minutes timeout
    ...config
  }),

  // Delete video
  delete: (id: string) => api.delete(`/videos/${id}`),

  // Get all videos for hospital (requires hospitalId)
  getAll: (hospitalId: string, params?: any) => api.get(`/videos/hospital/${hospitalId}`, { params }),

  // Get hospital videos (alternative method)
  getHospitalVideos: (hospitalId?: string, params?: any) => {
    if (!hospitalId) {
      console.error('❌ getHospitalVideos: hospitalId is required');
      return Promise.reject(new Error('Hospital ID is required'));
    }
    return api.get(`/videos/hospital/${hospitalId}`, { params });
  },

  // Get video analytics
  getAnalytics: (videoId: string) => api.get(`/videos/analytics/${videoId}`),

  // Video interactions
  like: (videoId: string) => api.post(`/videos/${videoId}/like`),
  unlike: (videoId: string) => api.delete(`/videos/${videoId}/like`),
  comment: (videoId: string, text: string) => api.post(`/videos/${videoId}/comment`, { text }),
  share: (videoId: string) => api.post(`/videos/${videoId}/share`),
  bookmark: (videoId: string) => api.post(`/videos/${videoId}/bookmark`),

  // Get video list for users
  getUserVideos: (params?: any) => api.get('/videos', { params }),

  // Get single video details
  getVideoDetails: (videoId: string) => api.get(`/videos/${videoId}`),

  // Video views
  recordView: (videoId: string) => api.post(`/videos/${videoId}/view`),
};

// ==================== WALLET API ====================
export const walletAPI = {
  // Get user's wallet
  getMyWallet: async () => {
    try {
      return await api.get('/wallet/my-wallet');
    } catch (error) {
      // Provider dashboards may be served by provider-specific wallet endpoint
      if (axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 500)) {
        return api.get('/wallet/provider/my-wallet');
      }
      throw error;
    }
  },

  // Get wallet transactions
  getTransactions: async (params?: any) => {
    try {
      return await api.get('/wallet/transactions', { params });
    } catch (error) {
      // Hospital/clinic/medical dashboards may expose transactions under /users
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        try {
          return await api.get('/users/wallet-transactions', { params });
        } catch (fallbackError) {
          if (axios.isAxiosError(fallbackError) && fallbackError.response?.status === 404) {
            return api.get('/wallet/wallet-transactions', { params });
          }
          throw fallbackError;
        }
      }
      throw error;
    }
  },

  // Get hospital payment history
  getHospitalPaymentHistory: async () => {
    try {
      return await api.get('/wallet/hospital-payments');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return api.get('/wallet/hospital-payment-history');
      }
      throw error;
    }
  },

  // Transfer coins
  transferCoins: (data: { recipientId: string; amount: number; description?: string }) =>
    api.post('/wallet/transfer', data),

  // Exchange coins for money
  exchangeCoins: (data: { amount: number; paymentMethod: string }) =>
    api.post('/wallet/exchange', data),

  // Get exchange rates
  getExchangeRates: () => api.get('/wallet/exchange-rates'),

  // Generate payment QR
  generatePaymentQR: (data: any) => api.post('/wallet/generate-payment-qr', data),

  // Get payment requests
  getPaymentRequests: (params?: any) => api.get('/wallet/payment-requests', { params }),

  // Cancel payment request
  cancelPaymentRequest: (requestId: string) => api.put(`/wallet/cancel-payment-request/${requestId}`),

  // Get received payments
  getReceivedPayments: (params?: any) => api.get('/wallet/received-payments', { params }),

  // Get wallet transactions
  getWalletTransactions: (params?: any) => api.get('/wallet/wallet-transactions', { params }),

  // Provider Withdrawal APIs
  getMyProviderWallet: () => api.get('/wallet/provider/my-wallet'),
  requestProviderWithdrawal: (data: any) =>
    api.post('/wallet/provider/request-withdrawal', data),
  getMyProviderWithdrawals: (params?: any) => api.get('/wallet/provider/my-withdrawals', { params }),
};

// ==================== HOSPITAL OVERVIEW API ====================
export const hospitalOverviewAPI = {
  // Get total patients count
  getTotalPatients: () => api.get('/users/hospital-total-patients'),

  // Get today's appointments
  getTodayAppointments: () => api.get('/users/hospital-today-appointments'),

  // Get monthly revenue
  getMonthlyRevenue: () => api.get('/users/hospital-monthly-revenue'),

  // Get membership sales
  getMembershipSales: () => api.get('/users/hospital-membership-sales'),

  // Get video views
  getVideoViews: () => api.get('/users/hospital-video-views'),

  // Get followers count
  getFollowers: () => api.get('/users/hospital-followers'),

  // Get recent admissions
  getRecentAdmissions: () => api.get('/users/hospital-recent-admissions'),

  // Get department status
  getDepartmentStatus: () => api.get('/users/hospital-department-status'),

  // Get overview dashboard data
  getOverviewData: () => api.get('/users/hospital-overview'),
};

// ==================== APPOINTMENT API ====================
export const appointmentAPI = {
  // Get provider appointments
  getProviderAppointments: (params?: any) => api.get('/appointments/provider-appointments', { params }),

  // Get provider stats
  getProviderStats: () => api.get('/appointments/provider-stats'),

  // Create appointment by provider
  createByProvider: (data: any) => api.post('/appointments/provider-book', data),

  // Update appointment status
  updateStatus: (id: string, data: { status: string; notes?: string }) =>
    api.put(`/appointments/${id}/status`, data),

  // Delete appointment
  delete: (id: string) => api.delete(`/appointments/${id}`),

  // Get appointment by ID
  getById: (id: string) => api.get(`/appointments/${id}`),

  // Get all appointments
  getAll: (params?: any) => api.get('/appointments', { params }),

  // Create new appointment
  create: (data: any) => api.post('/appointments', data),

  // Update appointment
  update: (id: string, data: any) => api.put(`/appointments/${id}`, data),

  // Get user appointments
  getUserAppointments: (params?: any) => api.get('/appointments/my-appointments', { params }),

  // Cancel appointment
  cancel: (id: string, reason?: string) => api.put(`/appointments/${id}/cancel`, { reason }),

  // Reschedule appointment
  reschedule: (id: string, data: { appointmentDate: string; timeSlot: string }) =>
    api.put(`/appointments/${id}/reschedule`, data),

  // Get available slots
  getAvailableSlots: (providerId: string, date: string) =>
    api.get(`/appointments/available-slots/${providerId}`, { params: { date } }),

  // Get appointment history
  getHistory: (params?: any) => api.get('/appointments/history', { params }),
};

// ==================== USER WALLET API (Hospital/Clinic/Medical) ====================
export const userWalletAPI = {
  // Generate QR code for receiving payments (for all roles: Hospital/Clinic/Medical)
  generateQR: (
    data: { amount?: number | null; purpose?: string; expiryHours?: number | null; maxUsage?: number | null },
    config?: { timeout?: number; signal?: AbortSignal }
  ) =>
    api
      .post('/users/generate-payment-qr', data, { timeout: 15000, ...config })
      .catch((error) => {
        const status = error?.response?.status;
        const code = error?.code;
        const hasNoResponse = !error?.response;

        // Fallback for deployments where QR generation is mounted under /wallet.
        if (status === 404 || code === 'ECONNABORTED' || hasNoResponse) {
          return api.post('/wallet/generate-payment-qr', data, { timeout: 15000, ...config });
        }

        return Promise.reject(error);
      }),

  // Get user's wallet details
  getWallet: () => api.get('/users/wallet'),

  // Get wallet transactions
  getTransactions: (params?: any) => api.get('/users/wallet-transactions', { params }),

  // Get received payments history
  getReceivedPayments: (params?: any) => api.get('/users/received-payments', { params }),

  // Get all payment requests (QR codes) created by user
  getPaymentRequests: (params?: any) => api.get('/users/payment-requests', { params }),

  // Cancel a payment request
  cancelPaymentRequest: (requestId: string) => api.put(`/users/cancel-payment-request/${requestId}`),
};

// ==================== AUTH API ====================
// ==================== SPECIALIZATION API ====================
export const specializationAPI = {
  getAllSpecializations: () => api.get('/specializations'),
  getSpecializationById: (id: string) => api.get(`/specializations/${id}`),
};

export const authAPI = {
  // Update profile
  updateProfile: (data: any) => api.put('/auth/update-profile', data),

  // Upload profile image
  uploadProfileImage: (formData: FormData) => api.post('/auth/profile/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // Change password
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/change-password', data),

  // Get profile
  getProfile: () => api.get('/auth/profile'),

  // Update hospital details
  updateHospitalDetails: (data: any) => api.put('/auth/hospital-details', data),

  // Verify account
  verifyAccount: (token: string) => api.post('/auth/verify', { token }),

  // Resend verification
  resendVerification: () => api.post('/auth/resend-verification'),

  // Forgot password
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),

  // Reset password
  resetPassword: (data: { token: string; password: string }) =>
    api.post('/auth/reset-password', data),

  // Get user details
  getMe: () => api.get('/auth/me'),

  // Delete account
  deleteAccount: (password: string) => api.delete('/auth/account', { data: { password } }),

  // Doctor Management
  getDoctors: () => api.get('/auth/doctors'),
  addDoctor: (data: any) => api.post('/auth/doctors', data),
  updateDoctor: (doctorId: string, data: any) => api.put(`/auth/doctors/${doctorId}`, data),
  removeDoctor: (doctorId: string) => api.delete(`/auth/doctors/${doctorId}`),

  // Doctor Photo Management
  addDoctorPhoto: (doctorId: string, formData: FormData) => api.post(`/auth/doctors/${doctorId}/photos`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  removeDoctorPhoto: (doctorId: string, photoId: string) => api.delete(`/auth/doctors/${doctorId}/photos/${photoId}`),

  getDoctorPhotos: (doctorId: string) => api.get(`/auth/doctors/${doctorId}/photos`),

  // Service Discounts Management
  getServiceDiscounts: () => api.get('/auth/service-discounts'),
  addServiceDiscount: (data: { serviceName: string; discountPercentage: number; description?: string; isActive?: boolean }) =>
    api.post('/auth/service-discounts', data),
  addBulkServiceDiscounts: (serviceDiscounts: Array<{ serviceName: string; discountPercentage: number; description?: string; isActive?: boolean }>) =>
    api.post('/auth/service-discounts/bulk', { serviceDiscounts }),
  updateServiceDiscount: (discountId: string, data: { serviceName?: string; discountPercentage?: number; description?: string; isActive?: boolean }) =>
    api.put(`/auth/service-discounts/${discountId}`, data),
  removeServiceDiscount: (discountId: string) => api.delete(`/auth/service-discounts/${discountId}`),
  replaceAllServiceDiscounts: (serviceDiscounts: Array<{ serviceName: string; discountPercentage: number; description?: string; isActive?: boolean }>) =>
    api.put('/auth/service-discounts', { serviceDiscounts }),

  // Gallery Image Management
  addGalleryImage: (formData: FormData) => api.post('/auth/gallery', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  removeGalleryImage: (imageId: string) => api.delete(`/auth/gallery/${imageId}`),

  // Update images (logo, banner, gallery, certificates)
  updateImages: (data: any) => api.put('/auth/update-images', data),
};

// ==================== PATIENTS API (AppUsers) ====================
export const patientsAPI = {
  // Get all patients
  getAllPatients: (params?: any) => api.get('/app-users', { params }),

  // Get patient by ID
  getPatientById: (id: string) => api.get(`/app-users/${id}`),

  // Get patient statistics
  getPatientStats: () => api.get('/app-users/stats'),

  // Update patient status
  updatePatientStatus: (id: string, data: { isActive: boolean }) =>
    api.put(`/app-users/${id}/status`, data),

  // Delete patient
  deletePatient: (id: string) => api.delete(`/app-users/${id}`),
};

// ==================== SETTLEMENT API (Provider - Hospital/Clinic/Medical) ====================
export const settlementAPI = {
  // Get day-wise settlement records for logged-in provider
  getDaywiseSummary: (params?: { year?: number; month?: number }) =>
    api.get('/settlements/daywise', { params }),

  // Get month-wise settlement records for logged-in provider
  getMonthwiseSummary: (params?: { year?: number }) =>
    api.get('/settlements/monthwise', { params }),

  // Get settlement summary for logged-in provider
  getSettlementSummary: () =>
    api.get('/settlements/summary'),
};

// ==================== TERMS & CONDITIONS API ====================
export const termsAPI = {
  // Get terms for Hospital/Clinic/Medical
  getHospitalTerms: (type: 'hospital' | 'clinic' | 'medical' = 'hospital') =>
    api.get(`/terms/hospital?type=${type}`),

  // Get terms for App Users
  getAppUserTerms: () => api.get('/terms/app-user'),
};

// ==================== PAYMENT CARD API (Hospital/Clinic/Medical) ====================
export const paymentCardAPI = {
  // Transfer coins from app user to provider using card payment
  transferCoins: (data: { cardId: string; pin: string; amount: number }) =>
    api.post('/payment-cards/transfer', data),

  // Verify card details (optional - for validation before transfer)
  verifyCard: (cardId: string) =>
    api.get(`/payment-cards/verify/${cardId}`),
};

export default api;
export { api };