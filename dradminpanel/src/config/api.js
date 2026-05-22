import axios from 'axios';

// Base API URL
const BASE_URL = import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api';

// Base Image URL (for accessing uploaded images)
export const BASE_IMAGE_URL = import.meta.env.VITE_BASE_URL || 'https://motherbackend.bhoomi.cloud';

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
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminData');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  login: (data) => api.post('/admin/login', data),
  signup: (data) => api.post('/admin/signup', data),
  logout: () => api.post('/admin/logout'),
  getMe: () => api.get('/admin/me'),
  updateProfile: (data) => api.put('/admin/update-profile', data),
  changePassword: (data) => api.put('/admin/change-password', data),
};

export const dashboardAPI = {
  getStats: () => api.get('/admin/dashboard-stats'),
  getAdminStats: () => api.get('/admin/stats'),
};

export const appUserAPI = {
  getAll: (params) => api.get('/app-users', { params }),
  getById: (id) => api.get(`/app-users/${id}`),
  update: (id, data) => api.put(`/app-users/${id}`, data),
  delete: (id) => api.delete(`/app-users/${id}`),
  getStats: () => api.get('/app-users/stats'),
  
  // Block/Unblock functionality
  toggleStatus: (id, data) => api.put(`/app-users/${id}/toggle-status`, data),
  blockUser: (id, data) => api.put(`/app-users/${id}/block`, data),
  unblockUser: (id) => api.put(`/app-users/${id}/unblock`),
};

export const appointmentAPI = {
  // Admin routes
  getAll: (params) => api.get('/admin/appointments', { params }),
  getById: (id) => api.get(`/admin/appointments/${id}`),
  update: (id, data) => api.put(`/admin/appointments/${id}`, data),
  delete: (id) => api.delete(`/admin/appointments/${id}`),
  getStats: () => api.get('/admin/appointments/stats'),
};

export const videoAPI = {
  // Admin routes
  getAllForAdmin: (params) => api.get('/videos/admin/videos', { params }),
  getById: (id) => api.get(`/videos/${id}`),
  deleteByAdmin: (id) => api.delete(`/videos/admin/${id}`),
  updateStatus: (id, data) => api.put(`/videos/admin/${id}/status`, data),
  getStats: () => api.get('/videos/admin/stats'),
  
  // Comments
  getAllComments: (params) => api.get('/videos/admin/comments', { params }),
  getComments: (videoId, params) => api.get(`/videos/${videoId}/comments`, { params }),
  addComment: (data) => api.post('/videos/comments/add', data),
  deleteComment: (id) => api.delete(`/videos/comments/${id}`),
  updateCommentStatus: (id, data) => api.put(`/videos/admin/comments/${id}/status`, data),
  
  // Likes
  toggleLike: (videoId) => api.post(`/videos/${videoId}/like`),
  getVideoLikes: (videoId, params) => api.get(`/videos/${videoId}/likes`, { params }),
  
  // Share
  share: (data) => api.post('/videos/share', data),
  
  // Upload (if admin can upload)
  upload: (formData) => api.post('/videos/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/videos/${id}`, data),
};

export const referralAPI = {
  getAll: (params) => api.get('/referrals/all', { params }),
  getById: (id) => api.get(`/referrals/${id}`),
  update: (id, data) => api.put(`/referrals/${id}`, data),
  delete: (id) => api.delete(`/referrals/${id}`),
  getSystemStats: () => api.get('/referrals/admin/stats'),
  getAnalytics: (params) => api.get('/referrals/admin/analytics', { params }),
  creditCommission: (id) => api.post(`/referrals/${id}/credit`),
  reverseCommission: (id) => api.post(`/referrals/${id}/reverse`),
  bulkProcess: (data) => api.post('/referrals/admin/bulk-process', data),
  getSettings: () => api.get('/referrals/settings'),
  updateSettings: (data) => api.put('/referrals/settings', data),
  
  // Referral Wallet APIs
  getAllWallets: (params) => api.get('/referrals/admin/wallets', { params }),
  getWalletStats: () => api.get('/referrals/admin/wallet-stats'),
  getWalletByUserId: (userId) => api.get(`/referrals/admin/wallet/${userId}`),
  getAllWithdrawals: (params) => api.get('/referrals/admin/withdrawals', { params }),
  approveWithdrawal: (withdrawalId, data) => api.put(`/referrals/wallet/withdrawal/${withdrawalId}/approve`, data),
  rejectWithdrawal: (withdrawalId, data) => api.put(`/referrals/wallet/withdrawal/${withdrawalId}/reject`, data),
  
  // Referral Wallet coins Management
  addcoins: (data) => api.post('/referrals/admin/add-coins', data),
  deductcoins: (data) => api.post('/referrals/admin/deduct-coins', data),
};

export const walletAPI = {
  getAll: (params) => api.get('/wallet/admin/all', { params }),
  getByUserId: (userId) => api.get(`/wallet/admin/${userId}`),
  addcoins: (data) => api.post('/wallet/admin/add-coins', data),
  deductcoins: (data) => api.post('/wallet/admin/deduct-coins', data),
  bulkCreditcoins: (data) => api.post('/wallet/admin/bulk-credit-coins', data),
  getStats: () => api.get('/wallet/admin/stats'),
  getTransactions: (params) => api.get('/wallet/admin/transactions', { params }),
  getSummary: () => api.get('/wallet/admin/summary'),
  
  // Exchange APIs
  exchangecoins: (data) => api.post('/wallet/admin/exchange-coins', data),
  getExchangeHistory: (params) => api.get('/wallet/admin/exchange-history', { params }),
  getExchangeStats: () => api.get('/wallet/admin/exchange-stats'),
  searchUsers: (params) => api.get('/wallet/admin/search-users', { params }),
  
  // Withdrawal Management (App Users)
  getWithdrawals: (params) => api.get('/wallet/admin/withdrawals', { params }),
  approveWithdrawal: (walletId, withdrawalId) => api.put(`/wallet/admin/withdrawal/${walletId}/${withdrawalId}/approve`),
  rejectWithdrawal: (walletId, withdrawalId, data) => api.put(`/wallet/admin/withdrawal/${walletId}/${withdrawalId}/reject`, data),
  
  // Provider Withdrawal Management (Hospital/Clinic/Medical)
  getProviderWithdrawals: (params) => api.get('/wallet/admin/provider-withdrawals', { params }),
  approveProviderWithdrawal: (walletId, withdrawalId, data) => {
    // Check if data is FormData (for file upload)
    const config = data instanceof FormData 
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : {};
    return api.put(`/wallet/admin/provider-withdrawal/${walletId}/${withdrawalId}/approve`, data, config);
  },
  rejectProviderWithdrawal: (walletId, withdrawalId, data) => api.put(`/wallet/admin/provider-withdrawal/${walletId}/${withdrawalId}/reject`, data),
  
  // coin Exchange Requests
  getcoinExchangeRequests: (params) => api.get('/wallet/admin/coin-exchange-requests', { params }),
  approvecoinExchange: (walletId, requestId) => api.put(`/wallet/admin/coin-exchange-requests/${walletId}/${requestId}/approve`),
  rejectcoinExchange: (walletId, requestId, data) => api.put(`/wallet/admin/coin-exchange-requests/${walletId}/${requestId}/reject`, data),
  
  // Audit Trail
  getAuditTrail: (userId) => api.get(`/wallet/admin/audit-trail/${userId}`),
  exportTransactions: (userId) => api.get(`/wallet/admin/export/${userId}`),
};

export const subscriptionAPI = {
  // New subscription plan APIs
  getPlans: () => api.get('/subscription-plans?showAll=true'),
  getPlanById: (id) => api.get(`/subscription-plans/${id}`),
  createPlan: (data) => api.post('/subscription-plans', data),
  updatePlan: (id, data) => api.put(`/subscription-plans/${id}`, data),
  deletePlan: (id) => api.delete(`/subscription-plans/${id}`),
  
  // New user subscription APIs
  getAllSubscriptions: (params) => api.get('/subscription-plans/all-subscriptions', { params }),
  getUserSubscriptions: (userId) => api.get(`/subscription-plans/my-subscriptions?userId=${userId}`),
  getSubscriptionStats: () => api.get('/subscription-plans/stats'),
  
  // Old APIs (deprecated but kept for backward compatibility)
  getAllSubscriptionsLegacy: (params) => api.get('/subscriptions/all', { params }),
  getStatsLegacy: () => api.get('/subscriptions/admin/stats'),
  creditMonthlycoins: () => api.post('/subscriptions/credit-monthly-coins'),
  addPartnerHospital: (planId, data) => api.post(`/subscriptions/plans/${planId}/partner-hospitals`, data),
  removePartnerHospital: (planId, hospitalId) => api.delete(`/subscriptions/plans/${planId}/partner-hospitals/${hospitalId}`),
  
  // Subscription Wallet APIs
  getAllWallets: (params) => api.get('/subscriptions/admin/wallets', { params }),
  getWalletStats: () => api.get('/subscriptions/admin/wallet-stats'),
  getWalletByUserId: (userId) => api.get(`/subscriptions/admin/wallet/${userId}`),
  
  // Admin coins Management
  addcoinsToUser: (data) => api.post('/subscriptions/admin/add-coins', data),
  deductcoinsFromUser: (data) => api.post('/subscriptions/admin/deduct-coins', data),
  getAdmincoinHistory: (params) => api.get('/subscriptions/admin/coin-history', { params }),
  
  // Legacy coins Management (for backward compatibility)
  addcoins: (data) => api.post('/wallet/add-coins', data),
  deductcoins: (data) => api.post('/wallet/deduct-coins', data),
};

export const adminAPI = {
  getAll: () => api.get('/admin'),
  getById: (id) => api.get(`/admin/${id}`),
  update: (id, data) => api.put(`/admin/${id}`, data),
  delete: (id) => api.delete(`/admin/${id}`),
};

export const userAPI = {
  getAllHospitals: () => api.get('/admin/users/hospital'),
  getAllClinics: () => api.get('/admin/users/clinic'),
  getAllMedicals: () => api.get('/admin/users/medical'),
  getByRole: (role) => api.get(`/admin/users/${role}`),
  getById: (id) => api.get(`/auth/public/hospital/${id}`),
  blockUser: (id, data) => api.put(`/users/${id}/block`, data),
  unblockUser: (id) => api.put(`/users/${id}/unblock`),
};

export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getById: (id) => api.get(`/notifications/${id}`),
  create: (data) => api.post('/notifications', data),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

export const freeCampAPI = {
  getAll: () => api.get('/free-camps'),
  getById: (id) => api.get(`/free-camps/${id}`),
  create: (data) => api.post('/free-camps', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/free-camps/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  delete: (id) => api.delete(`/free-camps/${id}`),
  getBySpecialization: (specializationId) => api.get(`/free-camps/specialization/${specializationId}`),
  getRegistrations: (id) => api.get(`/free-camps/${id}/registrations`),
};

export const advertisementAPI = {
  // App Advertisements
  getAllAppAds: () => api.get('/app-advertisements'),
  getAppAdById: (id) => api.get(`/app-advertisements/${id}`),
  createAppAd: (data) => api.post('/app-advertisements', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateAppAd: (id, data) => api.put(`/app-advertisements/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteAppAd: (id) => api.delete(`/app-advertisements/${id}`),
  getActiveAppAds: () => api.get('/app-advertisements/active'),

  // Hospital Advertisements
  getAllHospitalAds: () => api.get('/hospital-advertisements'),
  getHospitalAdById: (id) => api.get(`/hospital-advertisements/${id}`),
  createHospitalAd: (data) => api.post('/hospital-advertisements', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateHospitalAd: (id, data) => api.put(`/hospital-advertisements/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteHospitalAd: (id) => api.delete(`/hospital-advertisements/${id}`),
  getActiveHospitalAds: () => api.get('/hospital-advertisements/active'),
};

export const specializationAPI = {
  getAll: () => api.get('/specializations'),
  getById: (id) => api.get(`/specializations/${id}`),
  create: (data) => api.post('/specializations', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/specializations/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  delete: (id) => api.delete(`/specializations/${id}`),
  getHospitals: (id) => api.get(`/specializations/${id}/hospitals`),
  getClinics: (id) => api.get(`/specializations/${id}/clinics`),
  getDoctors: (id) => api.get(`/specializations/${id}/doctors`),
};

export const diseaseAPI = {
  getAll: (params) => api.get('/diseases', { params }),
  getActive: (params) => api.get('/diseases/active', { params }),
  getById: (id) => api.get(`/diseases/${id}`),
  create: (data) => api.post('/diseases', data),
  update: (id, data) => api.put(`/diseases/${id}`, data),
  delete: (id) => api.delete(`/diseases/${id}`),
  toggleStatus: (id) => api.patch(`/diseases/${id}/toggle-status`),
  getStats: () => api.get('/diseases/stats/overview'),
  bulkCreate: (data) => api.post('/diseases/bulk', data),
};

// App User Support API (Admin side)
export const appUserSupportAPI = {
  // Get all app user support messages
  getAll: (params) => api.get('/app-support/admin/all', { params }),
  
  // Get support statistics
  getStats: () => api.get('/app-support/admin/stats'),
  
  // Respond to support message
  respond: (id, data) => api.post(`/app-support/admin/respond/${id}`, data),
  
  // Update support status/priority/notes
  updateStatus: (id, data) => api.put(`/app-support/admin/status/${id}`, data),
  
  // Delete support message
  delete: (id) => api.delete(`/app-support/admin/message/${id}`),
};

// Settlement API (Admin side)
export const settlementAPI = {
  // Get admin daily settlement records
  getAdminDailyRecords: (params) => api.get('/settlements/admin/daily', { params }),
  
  // Get admin settlement stats
  getAdminSettlementStats: () => api.get('/settlements/admin/stats'),
  
  // Get admin month-wise records
  getAdminMonthwiseRecords: (params) => api.get('/settlements/admin/monthwise', { params }),
  
  // Get all providers with settlement summaries
  getAdminAllProviders: (params) => api.get('/settlements/admin/providers', { params }),
  
  // Get specific provider's settlement history
  getAdminProviderHistory: (providerId, params) => api.get(`/settlements/admin/provider/${providerId}`, { params }),
  
  // Manually trigger settlement
  triggerManualSettlement: (data) => api.post('/settlements/admin/trigger', data),
};

export const bankDetailsAPI = {
  // Get all bank details (Admin)
  getAll: () => api.get('/bank-details/admin/all'),
  
  // Get single bank detail (Admin)
  getById: (id) => api.get(`/bank-details/admin/${id}`),
  
  // Create bank detail (Admin)
  create: (data) => api.post('/bank-details/admin', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Update bank detail (Admin)
  update: (id, data) => api.put(`/bank-details/admin/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Delete bank detail (Admin)
  delete: (id) => api.delete(`/bank-details/admin/${id}`),
  
  // Toggle status (Admin)
  toggleStatus: (id) => api.patch(`/bank-details/admin/${id}/toggle-status`),
  
  // Get active bank details (Public - for app users)
  getActive: () => api.get('/bank-details/active'),
};

// Agreement API
export const agreementAPI = {
  // Get all agreements (Admin)
  getAll: (params) => api.get('/agreements', { params }),
  
  // Get agreement by ID
  getById: (id) => api.get(`/agreements/${id}`),
  
  // Approve agreement (Admin)
  approve: (id, data) => api.put(`/agreements/${id}/approve`, data),
  
  // Reject agreement (Admin)
  reject: (id, data) => api.put(`/agreements/${id}/reject`, data),
  
  // Delete agreement
  delete: (id) => api.delete(`/agreements/${id}`),
  
  // Get stats
  getStats: () => api.get('/agreements/stats'),
};

// Payment Card API (Admin)
export const paymentCardAPI = {
  // Get all payment cards with search and pagination
  getAll: (params) => api.get('/payment-cards/admin/all', { params }),
  
  // Get specific card by ID
  getById: (id) => api.get(`/payment-cards/admin/${id}`),
  
  // Update card images (front and/or back)
  updateImages: (id, data) => api.put(`/payment-cards/admin/${id}/images`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Update images for all cards
  updateAllImages: (data) => api.put('/payment-cards/admin/all/images', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Delete card image (front or back)
  deleteImage: (id, imageType) => api.delete(`/payment-cards/admin/${id}/images/${imageType}`),
  
  // Toggle card status
  toggleStatus: (id) => api.put(`/payment-cards/admin/${id}/toggle-status`),
};

export default api;
