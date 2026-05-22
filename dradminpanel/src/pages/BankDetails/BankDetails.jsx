import { useState, useEffect } from 'react';
import { 
  FiCreditCard, FiPlus, FiEdit, FiTrash2, FiEye, FiEyeOff, 
  FiCheckCircle, FiXCircle, FiUpload, FiX, FiImage
} from 'react-icons/fi';
import { bankDetailsAPI, BASE_IMAGE_URL } from '../../config/api';
import './BankDetails.css';
import toast from 'react-hot-toast';

const BankDetails = () => {
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);

  const [formData, setFormData] = useState({
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branch: '',
    accountType: 'current',
    upiId: '',
    isActive: true,
    qrCodeImage: null
  });

  useEffect(() => {
    fetchBankDetails();
  }, []);

  const fetchBankDetails = async () => {
    try {
      setLoading(true);
      const response = await bankDetailsAPI.getAll();
      setBankAccounts(response.data.data || []);
    } catch (error) {
      console.error('Error fetching bank details:', error);
      toast.error('Failed to fetch bank details');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size should be less than 5MB');
        return;
      }

      setFormData(prev => ({ ...prev, qrCodeImage: file }));
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setQrPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setFormData({
      accountHolderName: '',
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      branch: '',
      accountType: 'current',
      upiId: '',
      isActive: true,
      qrCodeImage: null
    });
    setQrPreview(null);
    setSelectedAccount(null);
    setIsEditing(false);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (account) => {
    setFormData({
      accountHolderName: account.accountHolderName,
      bankName: account.bankName,
      accountNumber: account.accountNumber,
      ifscCode: account.ifscCode,
      branch: account.branch || '',
      accountType: account.accountType,
      upiId: account.upiId || '',
      displayOrder: account.displayOrder,
      qrCodeImage: null
    });
    
    if (account.qrCodeImage) {
      setQrPreview(`${BASE_IMAGE_URL}/${account.qrCodeImage}`);
    }
    
    setSelectedAccount(account);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = new FormData();
      data.append('accountHolderName', formData.accountHolderName);
      data.append('bankName', formData.bankName);
      data.append('accountNumber', formData.accountNumber);
      data.append('ifscCode', formData.ifscCode);
      data.append('branch', formData.branch);
      data.append('accountType', formData.accountType);
      data.append('upiId', formData.upiId);
      data.append('isActive', formData.isActive);
      
      if (formData.qrCodeImage) {
        data.append('qrCodeImage', formData.qrCodeImage);
      }

      if (isEditing) {
        await bankDetailsAPI.update(selectedAccount._id, data);
        toast.success('Bank details updated successfully!');
      } else {
        await bankDetailsAPI.create(data);
        toast.success('Bank details added successfully!');
      }

      setShowModal(false);
      resetForm();
      fetchBankDetails();
    } catch (error) {
      console.error('Error saving bank details:', error);
      toast.error(error.response?.data?.message || 'Failed to save bank details');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this bank account?')) return;

    try {
      await bankDetailsAPI.delete(id);
      toast.success('Bank details deleted successfully!');
      fetchBankDetails();
    } catch (error) {
      console.error('Error deleting bank details:', error);
      toast.error(error.response?.data?.message || 'Failed to delete bank details');
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await bankDetailsAPI.toggleStatus(id);
      toast.success('Status updated successfully!');
      fetchBankDetails();
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  return (
    <div className="container-fluid bank-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Bank Details Management</h2>
          <p className="text-muted mb-0">Manage bank accounts shown to app users for payments</p>
        </div>
        <button 
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={openCreateModal}
        >
          <FiPlus /> Add Bank Account
        </button>
      </div>

      {/* Bank Accounts Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : bankAccounts.length === 0 ? (
            <div className="text-center py-5">
              <FiCreditCard size={48} className="text-muted mb-3" />
              <p className="text-muted">No bank accounts added yet</p>
            </div>
          ) : (
            <div className="table-responsive bank-table-wrap">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th className="border text-center" style={{ width: '60px' }}>S.No</th>
                    <th className="border">Account Holder</th>
                    <th className="border">Bank Name</th>
                    <th className="border">Account Number</th>
                    <th className="border">IFSC Code</th>
                    <th className="border">UPI ID</th>
                    <th className="border">QR Code</th>
                    <th className="border">Status</th>
                    <th className="border text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bankAccounts.map((account, index) => (
                    <tr key={account._id}>
                      <td className="text-center border">
                        <span className="badge bg-light text-dark border fw-bold">{index + 1}</span>
                      </td>
                      <td className="border">
                        <div className="fw-semibold">{account.accountHolderName}</div>
                        <small className="text-muted">{account.accountType}</small>
                      </td>
                      <td>
                        <div className="fw-semibold">{account.bankName}</div>
                        {account.branch && <small className="text-muted">{account.branch}</small>}
                      </td>
                      <td>
                        <span className="badge bg-secondary">{account.accountNumber}</span>
                      </td>
                      <td>{account.ifscCode}</td>
                      <td>{account.upiId || '-'}</td>
                      <td>
                        {account.qrCodeImage ? (
                          <img 
                            src={`${BASE_IMAGE_URL}/uploads/${account.qrCodeImage}`} 
                            alt="QR Code"
                            style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px', cursor: 'pointer', border: '1px solid #ddd' }}
                            onClick={() => window.open(`${BASE_IMAGE_URL}/uploads/${account.qrCodeImage}`, '_blank')}
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'inline';
                            }}
                          />
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                        <span className="text-danger" style={{ display: 'none' }}>Failed to load</span>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${account.isActive ? 'btn-success' : 'btn-secondary'}`}
                          onClick={() => handleToggleStatus(account._id)}
                          title={account.isActive ? 'Active - Click to deactivate' : 'Inactive - Click to activate'}
                        >
                          {account.isActive ? <FiEye size={14} /> : <FiEyeOff size={14} />}
                          {' '}
                          {account.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="d-flex gap-2 justify-content-end">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => openEditModal(account)}
                            title="Edit"
                          >
                            <FiEdit size={16} />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(account._id)}
                            title="Delete"
                          >
                            <FiTrash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {isEditing ? 'Edit Bank Account' : 'Add New Bank Account'}
                </h5>
                <button 
                  type="button" 
                  onClick={() => { setShowModal(false); resetForm(); }}
                  style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}
                >×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Account Holder Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="accountHolderName"
                        value={formData.accountHolderName}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Bank Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="bankName"
                        value={formData.bankName}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Account Number *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="accountNumber"
                        value={formData.accountNumber}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">IFSC Code *</label>
                      <input
                        type="text"
                        className="form-control"
                        name="ifscCode"
                        value={formData.ifscCode}
                        onChange={handleInputChange}
                        style={{ textTransform: 'uppercase' }}
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Branch</label>
                      <input
                        type="text"
                        className="form-control"
                        name="branch"
                        value={formData.branch}
                        onChange={handleInputChange}
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Account Type *</label>
                      <select
                        className="form-select"
                        name="accountType"
                        value={formData.accountType}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="savings">Savings</option>
                        <option value="current">Current</option>
                      </select>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">UPI ID</label>
                      <input
                        type="text"
                        className="form-control"
                        name="upiId"
                        value={formData.upiId}
                        onChange={handleInputChange}
                        placeholder="example@upi"
                      />
                    </div>

                    <div className="col-12 mb-3">
                      <label className="form-label">QR Code Image</label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                      <small className="text-muted">Upload QR code for payments (Max 5MB)</small>
                      
                      {/* Show existing QR code when editing */}
                      {isEditing && selectedAccount?.qrCodeImage && !qrPreview && (
                        <div className="mt-3">
                          <p className="text-muted mb-2">Current QR Code:</p>
                          <img 
                            src={`${BASE_IMAGE_URL}/uploads/${selectedAccount.qrCodeImage}`}
                            alt="Current QR Code" 
                            className="img-fluid rounded border"
                            style={{ maxWidth: '200px', cursor: 'pointer' }}
                            onClick={() => window.open(`${BASE_IMAGE_URL}/uploads/${selectedAccount.qrCodeImage}`, '_blank')}
                          />
                        </div>
                      )}
                      
                      {/* Show preview of new upload */}
                      {qrPreview && (
                        <div className="mt-3">
                          <p className="text-muted mb-2">New QR Code Preview:</p>
                          <div className="position-relative" style={{ maxWidth: '200px' }}>
                            <img 
                              src={qrPreview} 
                              alt="QR Preview" 
                              className="img-fluid rounded border"
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                              onClick={() => {
                                setQrPreview(null);
                                setFormData(prev => ({ ...prev, qrCodeImage: null }));
                              }}
                              title="Remove"
                            >
                              <FiX size={14} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="col-12">
                      <div className="form-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          id="isActive"
                          name="isActive"
                          checked={formData.isActive}
                          onChange={handleInputChange}
                        />
                        <label className="form-check-label" htmlFor="isActive">
                          Active (Visible to app users)
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => { setShowModal(false); resetForm(); }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {isEditing ? 'Update' : 'Add'} Bank Account
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BankDetails;
