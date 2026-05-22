import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api';

// Create axios instance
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
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Agreement API endpoints
export const agreementAPI = {
  // Upload agreement document (PDF only)
  uploadAgreement: (file: File) => {
    const formData = new FormData();
    formData.append('agreement', file);
    return api.post('/agreements/upload', formData);
  },

  // Get my agreements (for providers)
  getMyAgreements: () => api.get('/agreements/my-agreements'),

  // Get latest agreement status
  getLatestStatus: () => api.get('/agreements/latest-status'),

  // Get all agreements (Admin only)
  getAllAgreements: (params?: {
    status?: string;
    role?: string;
    page?: number;
    limit?: number;
  }) => api.get('/agreements', { params }),

  // Get agreement by ID
  getAgreementById: (id: string) => api.get(`/agreements/${id}`),

  // Approve agreement (Admin only)
  approveAgreement: (id: string, remarks?: string) =>
    api.put(`/agreements/${id}/approve`, { remarks }),

  // Reject agreement (Admin only)
  rejectAgreement: (id: string, rejectionReason: string, remarks?: string) =>
    api.put(`/agreements/${id}/reject`, { rejectionReason, remarks }),

  // Delete agreement
  deleteAgreement: (id: string) => api.delete(`/agreements/${id}`),

  // Get agreement statistics (Admin only)
  getStats: () => api.get('/agreements/stats'),
};

export default agreementAPI;
