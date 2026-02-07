import api from '../config/api';

export const paymentProofAPI = {
  // Admin APIs
  getAllPaymentProofs: (params) => 
    api.get('/payment-proofs/admin/all', { params }),
  
  approvePaymentProof: (id, data) => 
    api.put(`/payment-proofs/admin/${id}/approve`, data),
  
  rejectPaymentProof: (id, data) => 
    api.put(`/payment-proofs/admin/${id}/reject`, data),
  
  deletePaymentProof: (id) => 
    api.delete(`/payment-proofs/admin/${id}`),
  
  // App User APIs
  submitPaymentProof: (formData) => 
    api.post('/payment-proofs/submit', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  
  getMyPaymentProofs: (params) => 
    api.get('/payment-proofs/my-proofs', { params }),
};
