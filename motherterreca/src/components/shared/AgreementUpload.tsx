import React, { useState, useEffect } from 'react';
import { agreementAPI } from '../../services/agreementAPI';
import { getMediaUrl } from '../../utils/mediaUtils';
import './AgreementUpload.css';

interface AgreementUploadProps {
  userRole: 'hospital' | 'clinic' | 'medical';
}

interface Agreement {
  _id: string;
  documentUrl: string;
  documentName: string;
  fileSize: number;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
  remarks?: string;
  reviewedBy?: {
    name: string;
    email: string;
  };
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return fallback;
};

const AgreementUpload: React.FC<AgreementUploadProps> = ({ userRole }) => {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [latestAgreement, setLatestAgreement] = useState<Agreement | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchAgreements();
    fetchLatestStatus();
  }, []);

  const fetchAgreements = async () => {
    try {
      setLoading(true);
      const response = await agreementAPI.getMyAgreements();
      if (response.data.success) {
        setAgreements(response.data.data);
      }
    } catch (error: unknown) {
      console.error('Error fetching agreements:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLatestStatus = async () => {
    try {
      const response = await agreementAPI.getLatestStatus();
      if (response.data.success && response.data.data) {
        setLatestAgreement(response.data.data);
      }
    } catch (error: unknown) {
      console.error('Error fetching latest status:', error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');
    setSuccess('');

    if (!file) {
      setSelectedFile(null);
      return;
    }

    // Validate file type (only PDF)
    if (file.type !== 'application/pdf') {
      setError('Only PDF documents are allowed');
      setSelectedFile(null);
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setError('File size must be less than 10MB');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a PDF document');
      return;
    }

    try {
      setUploading(true);
      setError('');
      setSuccess('');

      const response = await agreementAPI.uploadAgreement(selectedFile);
      
      if (response.data.success) {
        setSuccess('Agreement uploaded successfully and is under review');
        setSelectedFile(null);
        // Reset file input
        const fileInput = document.getElementById('agreement-file-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        
        // Refresh agreements
        await fetchAgreements();
        await fetchLatestStatus();
      }
    } catch (error: unknown) {
      console.error('Upload error:', error);
      const errorMsg = getErrorMessage(error, 'Failed to upload agreement');
      setError(errorMsg);
    } finally {
      setUploading(false);
    }
  };

  const handleViewAgreement = (documentUrl: string) => {
    const fileUrl = getMediaUrl(documentUrl);

    if (!fileUrl) {
      setError('Agreement file URL is not available');
      return;
    }

    window.open(fileUrl, '_blank', 'noopener,noreferrer');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: { class: 'status-pending', icon: '⏳', text: 'Pending Review' },
      approved: { class: 'status-approved', icon: '✅', text: 'Approved' },
      rejected: { class: 'status-rejected', icon: '❌', text: 'Rejected' }
    };
    const badge = badges[status as keyof typeof badges];
    return (
      <span className={`status-badge ${badge.class}`}>
        {badge.icon} {badge.text}
      </span>
    );
  };

  const getRoleLabel = () => {
    const labels = {
      hospital: 'Hospital',
      clinic: 'Clinic',
      medical: 'Medical Store'
    };
    return labels[userRole];
  };

  return (
    <div className="agr-container">
      {/* Page Header */}
      <div className="agr-page-header">
        <div className="agr-page-header-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        </div>
        <div>
          <h2 className="agr-page-title">Agreement Documents</h2>
          <p className="agr-page-subtitle">Manage your {getRoleLabel()} service agreement for admin verification</p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="agr-alert agr-alert-error">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="agr-alert agr-alert-success">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <span>{success}</span>
        </div>
      )}

      {/* Latest Status Card */}
      {latestAgreement && (
        <div className={`agr-status-card agr-status-card--${latestAgreement.status}`}>
          <div className="agr-status-card-top">
            <div className="agr-status-card-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span>Current Agreement</span>
            </div>
            {getStatusBadge(latestAgreement.status)}
          </div>

          <div className="agr-status-grid">
            <div className="agr-status-item">
              <div className="agr-status-item-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <div>
                <span className="agr-status-label">Document</span>
                <span className="agr-status-value">{latestAgreement.documentName}</span>
              </div>
            </div>
            <div className="agr-status-item">
              <div className="agr-status-item-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div>
                <span className="agr-status-label">Submitted</span>
                <span className="agr-status-value">{formatDate(latestAgreement.submittedAt)}</span>
              </div>
            </div>
            {latestAgreement.status !== 'pending' && (
              <>
                <div className="agr-status-item">
                  <div className="agr-status-item-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  </div>
                  <div>
                    <span className="agr-status-label">Reviewed</span>
                    <span className="agr-status-value">{formatDate(latestAgreement.reviewedAt!)}</span>
                  </div>
                </div>
                {latestAgreement.reviewedBy && (
                  <div className="agr-status-item">
                    <div className="agr-status-item-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </div>
                    <div>
                      <span className="agr-status-label">Reviewed By</span>
                      <span className="agr-status-value">{latestAgreement.reviewedBy.name}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {latestAgreement.status === 'rejected' && latestAgreement.rejectionReason && (
            <div className="agr-notice agr-notice--danger">
              <strong>Rejection Reason</strong>
              <p>{latestAgreement.rejectionReason}</p>
            </div>
          )}
          {latestAgreement.remarks && (
            <div className="agr-notice agr-notice--info">
              <strong>Admin Remarks</strong>
              <p>{latestAgreement.remarks}</p>
            </div>
          )}

          <div className="agr-status-actions">
            <button
              type="button"
              className="agr-btn agr-btn--secondary"
              onClick={() => handleViewAgreement(latestAgreement.documentUrl)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              View PDF
            </button>
          </div>
        </div>
      )}

      {/* Upload Section */}
      {(!latestAgreement || latestAgreement.status !== 'pending') && (
        <div className="agr-upload-card">
          <div className="agr-upload-card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <span>Upload New Agreement</span>
          </div>

          <label htmlFor="agreement-file-input" className="agr-dropzone">
            {selectedFile ? (
              <div className="agr-dropzone-selected">
                <div className="agr-dropzone-file-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </div>
                <span className="agr-dropzone-filename">{selectedFile.name}</span>
                <span className="agr-dropzone-filesize">{formatFileSize(selectedFile.size)}</span>
              </div>
            ) : (
              <div className="agr-dropzone-empty">
                <div className="agr-dropzone-icon-wrap">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
                <span className="agr-dropzone-cta">Click to choose a PDF document</span>
                <span className="agr-dropzone-hint">PDF only &bull; Max 10 MB</span>
              </div>
            )}
          </label>
          <input
            id="agreement-file-input"
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {selectedFile && (
            <div className="agr-upload-actions">
              <button className="agr-btn agr-btn--primary" onClick={handleUpload} disabled={uploading}>
                {uploading ? (
                  <><span className="agr-btn-spinner" /> Uploading...</>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    Upload Document
                  </>
                )}
              </button>
              <button
                className="agr-btn agr-btn--ghost"
                onClick={() => {
                  setSelectedFile(null);
                  const fileInput = document.getElementById('agreement-file-input') as HTMLInputElement;
                  if (fileInput) fileInput.value = '';
                }}
                disabled={uploading}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {/* Agreement History */}
      {agreements.length > 0 && (
        <div className="agr-history-card">
          <div className="agr-history-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>Agreement History</span>
            <span className="agr-history-count">{agreements.length}</span>
          </div>
          <div className="agr-history-list">
            {agreements.map((agreement) => (
              <div key={agreement._id} className="agr-history-item">
                <div className="agr-history-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </div>
                <div className="agr-history-item-info">
                  <span className="agr-history-item-name">{agreement.documentName}</span>
                  <span className="agr-history-item-meta">
                    {formatFileSize(agreement.fileSize)} &bull; {formatDate(agreement.submittedAt)}
                  </span>
                </div>
                <div className="agr-history-item-actions">
                  {getStatusBadge(agreement.status)}
                  <button
                    type="button"
                    className="agr-btn-icon agr-btn-icon--view"
                    style={{ minWidth: 44, minHeight: 34, fontWeight: 700, fontSize: 13 }}
                    onClick={() => handleViewAgreement(agreement.documentUrl)}
                    title="View agreement PDF"
                    aria-label="View agreement PDF"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                    <span style={{ marginLeft: 6, color: 'inherit', fontWeight: 700 }}>View</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="agr-loading">
          <div className="agr-loading-spinner" />
          <p>Loading agreements...</p>
        </div>
      )}
    </div>
  );
};

export default AgreementUpload;
