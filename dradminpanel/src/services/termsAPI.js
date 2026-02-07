import api from '../config/api';

export const termsAPI = {
  // Admin APIs
  getAllTerms: () => 
    api.get('/terms/admin/all'),
  
  getTermsHistory: (entityType) => 
    api.get(`/terms/admin/history/${entityType}`),
  
  updateTerms: (entityType, data) => 
    api.put(`/terms/admin/update/${entityType}`, data),
  
  toggleTermsStatus: (entityType) => 
    api.put(`/terms/admin/toggle/${entityType}`),
  
  deleteTermsVersion: (entityType, version) => 
    api.delete(`/terms/admin/history/${entityType}/${version}`),
  
  // Public APIs
  getAppUserTerms: () => 
    api.get('/terms/app-user'),
  
  getHospitalTerms: (type = 'hospital') => 
    api.get(`/terms/hospital?type=${type}`),
  
  // Specific role APIs
  getMedicalTerms: () => 
    api.get('/terms/medical'),
  
  getClinicTerms: () => 
    api.get('/terms/clinic'),
};
