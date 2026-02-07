import api from '../config/api';

export const privacyPolicyAPI = {
  // Admin APIs
  getAllPolicies: () => 
    api.get('/privacy-policy/admin/all'),
  
  getPolicyHistory: (entityType) => 
    api.get(`/privacy-policy/admin/history/${entityType}`),
  
  updatePolicy: (entityType, data) => 
    api.post(`/privacy-policy/admin/update/${entityType}`, data),
  
  togglePolicyStatus: (entityType) => 
    api.put(`/privacy-policy/admin/toggle/${entityType}`),
  
  deletePolicyVersion: (entityType, version) => 
    api.delete(`/privacy-policy/admin/history/${entityType}/${version}`),
  
  // Public APIs
  getAppUserPolicy: () => 
    api.get('/privacy-policy/app-user'),
  
  getHospitalPolicy: (type = 'hospital') => 
    api.get(`/privacy-policy/hospital?type=${type}`),
  
  // Specific role APIs
  getMedicalPolicy: () => 
    api.get('/privacy-policy/medical'),
  
  getClinicPolicy: () => 
    api.get('/privacy-policy/clinic'),
  
  getPolicyByEntityType: (entityType) =>
    api.get(`/privacy-policy/${entityType}`),
};

// Keep backward compatibility with old exports
export const getAllPrivacyPolicies = async () => {
  const response = await api.get('/privacy-policy/admin/all');
  return response.data;
};

export const getPrivacyPolicyHistory = async (entityType) => {
  const response = await api.get(`/privacy-policy/admin/history/${entityType}`);
  return response.data;
};

export const updatePrivacyPolicy = async (entityType, data) => {
  const response = await api.post(`/privacy-policy/admin/update/${entityType}`, data);
  return response.data;
};

export const togglePrivacyPolicyStatus = async (entityType) => {
  const response = await api.put(`/privacy-policy/admin/toggle/${entityType}`);
  return response.data;
};

export const deletePrivacyPolicyVersion = async (entityType, version) => {
  const response = await api.delete(`/privacy-policy/admin/history/${entityType}/${version}`);
  return response.data;
};

export default {
  privacyPolicyAPI,
  getAllPrivacyPolicies,
  getPrivacyPolicyHistory,
  updatePrivacyPolicy,
  togglePrivacyPolicyStatus,
  deletePrivacyPolicyVersion
};
