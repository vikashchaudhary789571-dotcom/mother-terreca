import api from '../config/api';

// Get all withdrawal requests
export const getAllWithdrawals = async (status = '', page = 1, limit = 20) => {
  const params = { page, limit };
  if (status) params.status = status;
  
  const response = await api.get('/referrals/admin/withdrawals', { params });
  return response.data;
};

// Approve withdrawal request
export const approveWithdrawal = async (withdrawalId, data) => {
  const response = await api.put(
    `/referrals/wallet/withdrawal/${withdrawalId}/approve`,
    data
  );
  return response.data;
};

// Reject withdrawal request
export const rejectWithdrawal = async (withdrawalId, remarks) => {
  const response = await api.put(
    `/referrals/wallet/withdrawal/${withdrawalId}/reject`,
    { remarks }
  );
  return response.data;
};

export default {
  getAllWithdrawals,
  approveWithdrawal,
  rejectWithdrawal
};
