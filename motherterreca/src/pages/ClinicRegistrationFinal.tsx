import React, { useState } from 'react';
import type {
  ClinicRegistrationData,
  ClinicFiles,
  ValidationErrors
} from '../types/clinicRegistration';

// Account Details Component
interface AccountDetailsProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const AccountDetails: React.FC<AccountDetailsProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  const updateAccountDetails = (field: string, value: any) => {
    updateFormData('accountDetails', {
      ...formData.accountDetails,
      [field]: value
    });
  };

  return (
    <div className="form-section">
      <h2>Account Details</h2>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="bankName">Bank Name *</label>
          <input
            type="text"
            id="bankName"
            value={formData.accountDetails.bankName}
            onChange={(e) => updateAccountDetails('bankName', e.target.value)}
            className={errors['accountDetails.bankName'] ? 'error' : ''}
            placeholder="e.g., HDFC Bank"
            required
          />
          {errors['accountDetails.bankName'] && <span className="error-text">{errors['accountDetails.bankName']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="accountHolderName">Account Holder Name *</label>
          <input
            type="text"
            id="accountHolderName"
            value={formData.accountDetails.accountHolderName}
            onChange={(e) => updateAccountDetails('accountHolderName', e.target.value)}
            className={errors['accountDetails.accountHolderName'] ? 'error' : ''}
            placeholder="As per bank records"
            required
          />
          {errors['accountDetails.accountHolderName'] && <span className="error-text">{errors['accountDetails.accountHolderName']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="accountNumber">Account Number *</label>
          <input
            type="text"
            id="accountNumber"
            value={formData.accountDetails.accountNumber}
            onChange={(e) => updateAccountDetails('accountNumber', e.target.value)}
            className={errors['accountDetails.accountNumber'] ? 'error' : ''}
            placeholder="Enter account number"
            required
          />
          {errors['accountDetails.accountNumber'] && <span className="error-text">{errors['accountDetails.accountNumber']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="ifscCode">IFSC Code *</label>
          <input
            type="text"
            id="ifscCode"
            value={formData.accountDetails.ifscCode}
            onChange={(e) => updateAccountDetails('ifscCode', e.target.value.toUpperCase())}
            className={errors['accountDetails.ifscCode'] ? 'error' : ''}
            placeholder="e.g., HDFC0001234"
            required
          />
          {errors['accountDetails.ifscCode'] && <span className="error-text">{errors['accountDetails.ifscCode']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="branchName">Branch Name</label>
          <input
            type="text"
            id="branchName"
            value={formData.accountDetails.branchName || ''}
            onChange={(e) => updateAccountDetails('branchName', e.target.value)}
            placeholder="e.g., Mumbai MG Road"
          />
        </div>

        <div className="form-group">
          <label htmlFor="accountType">Account Type</label>
          <select
            id="accountType"
            value={formData.accountDetails.accountType || 'Current'}
            onChange={(e) => updateAccountDetails('accountType', e.target.value)}
          >
            <option value="Current">Current</option>
            <option value="Savings">Savings</option>
            <option value="Business">Business</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="panNumber">PAN Number</label>
          <input
            type="text"
            id="panNumber"
            value={formData.accountDetails.panNumber || ''}
            onChange={(e) => updateAccountDetails('panNumber', e.target.value.toUpperCase())}
            placeholder="e.g., ABCDE1234F"
            maxLength={10}
          />
        </div>

        <div className="form-group">
          <label htmlFor="gstNumber">GST Number</label>
          <input
            type="text"
            id="gstNumber"
            value={formData.accountDetails.gstNumber || ''}
            onChange={(e) => updateAccountDetails('gstNumber', e.target.value.toUpperCase())}
            placeholder="e.g., 27ABCDE1234F1Z5"
            maxLength={15}
          />
        </div>
      </div>
    </div>
  );
};

// Media Upload Component
interface MediaUploadProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  files: ClinicFiles;
  setFiles: React.Dispatch<React.SetStateAction<ClinicFiles>>;
}

const MediaUpload: React.FC<MediaUploadProps> = ({
  formData,
  errors,
  files,
  setFiles
}) => {
  const [previewUrls, setPreviewUrls] = useState<{[key: string]: string}>({});

  const handleFileUpload = (fileType: 'logo' | 'banner', file: File | null) => {
    if (file) {
      setFiles(prev => ({ ...prev, [fileType]: file }));
      
      // Create preview URL
      const url = URL.createObjectURL(file);
      setPreviewUrls(prev => ({ ...prev, [fileType]: url }));
    }
  };

  const handleGalleryUpload = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setFiles(prev => ({ 
        ...prev, 
        gallery: [...prev.gallery, ...fileArray]
      }));

      // Create preview URLs for gallery images
      fileArray.forEach((file, index) => {
        const url = URL.createObjectURL(file);
        setPreviewUrls(prev => ({
          ...prev,
          [`gallery-${prev.gallery?.length + index}`]: url
        }));
      });
    }
  };

  const handleCertificateUpload = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setFiles(prev => ({ 
        ...prev, 
        certificates: [...prev.certificates, ...fileArray]
      }));
    }
  };

  const removeGalleryImage = (index: number) => {
    setFiles(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index)
    }));
    
    // Remove preview URL
    setPreviewUrls(prev => {
      const { [`gallery-${index}`]: removed, ...remaining } = prev;
      return remaining;
    });
  };

  const removeCertificate = (index: number) => {
    setFiles(prev => ({
      ...prev,
      certificates: prev.certificates.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="form-section">
      <h2>Media & Documents</h2>
      
      {/* Logo Upload */}
      <div className="upload-section">
        <h3>Clinic Logo</h3>
        <div className="file-upload-area">
          <input
            type="file"
            id="logo"
            accept="image/*"
            onChange={(e) => handleFileUpload('logo', e.target.files?.[0] || null)}
          />
          <label htmlFor="logo" className="upload-label">
            <div className="upload-content">
              {previewUrls.logo ? (
                <img src={previewUrls.logo} alt="Logo preview" className="image-preview" />
              ) : (
                <>
                  <div className="upload-icon">📷</div>
                  <p>Click to upload clinic logo</p>
                  <small>Recommended: 400x400px, PNG/JPG</small>
                </>
              )}
            </div>
          </label>
        </div>
      </div>

      {/* Banner Upload */}
      <div className="upload-section">
        <h3>Clinic Banner</h3>
        <div className="file-upload-area banner-upload">
          <input
            type="file"
            id="banner"
            accept="image/*"
            onChange={(e) => handleFileUpload('banner', e.target.files?.[0] || null)}
          />
          <label htmlFor="banner" className="upload-label">
            <div className="upload-content">
              {previewUrls.banner ? (
                <img src={previewUrls.banner} alt="Banner preview" className="banner-preview" />
              ) : (
                <>
                  <div className="upload-icon">🖼️</div>
                  <p>Click to upload clinic banner</p>
                  <small>Recommended: 1200x400px, PNG/JPG</small>
                </>
              )}
            </div>
          </label>
        </div>
      </div>

      {/* Gallery Upload */}
      <div className="upload-section">
        <h3>Gallery Images</h3>
        <div className="file-upload-area">
          <input
            type="file"
            id="gallery"
            accept="image/*"
            multiple
            onChange={(e) => handleGalleryUpload(e.target.files)}
          />
          <label htmlFor="gallery" className="upload-label">
            <div className="upload-content">
              <div className="upload-icon">📸</div>
              <p>Click to upload gallery images</p>
              <small>Multiple images allowed, PNG/JPG</small>
            </div>
          </label>
        </div>

        {files.gallery.length > 0 && (
          <div className="gallery-preview">
            <h4>Gallery Images ({files.gallery.length})</h4>
            <div className="gallery-grid">
              {files.gallery.map((file, index) => (
                <div key={index} className="gallery-item">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Gallery ${index + 1}`}
                    className="gallery-thumbnail"
                  />
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => removeGalleryImage(index)}
                  >
                    ×
                  </button>
                  <small>{file.name}</small>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Certificates Upload */}
      <div className="upload-section">
        <h3>Certificates & Documents</h3>
        <div className="file-upload-area">
          <input
            type="file"
            id="certificates"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            multiple
            onChange={(e) => handleCertificateUpload(e.target.files)}
          />
          <label htmlFor="certificates" className="upload-label">
            <div className="upload-content">
              <div className="upload-icon">📄</div>
              <p>Click to upload certificates</p>
              <small>PDF, DOC, DOCX, JPG, PNG files allowed</small>
            </div>
          </label>
        </div>

        {files.certificates.length > 0 && (
          <div className="certificates-list">
            <h4>Uploaded Certificates ({files.certificates.length})</h4>
            <div className="certificate-items">
              {files.certificates.map((file, index) => (
                <div key={index} className="certificate-item">
                  <div className="file-info">
                    <span className="file-icon">
                      {file.type.includes('pdf') ? '📄' : 
                       file.type.includes('image') ? '🖼️' : '📝'}
                    </span>
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeCertificate(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Doctor Photos Summary */}
      {Object.keys(files.doctorPhotos).length > 0 && (
        <div className="upload-section">
          <h3>Doctor Photos</h3>
          <div className="doctor-photos-summary">
            {Object.entries(files.doctorPhotos).map(([index, file]) => (
              <div key={index} className="doctor-photo-item">
                <img
                  src={URL.createObjectURL(file)}
                  alt={`Doctor ${parseInt(index) + 1}`}
                  className="doctor-photo-thumbnail"
                />
                <small>Doctor {parseInt(index) + 1}: {file.name}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="upload-notes">
        <h4>Upload Guidelines</h4>
        <ul>
          <li>Logo: Square format (400x400px) recommended for best results</li>
          <li>Banner: Wide format (1200x400px) for clinic header display</li>
          <li>Gallery: Multiple images showcasing clinic facilities and equipment</li>
          <li>Certificates: Registration certificates, licenses, accreditations</li>
          <li>Maximum file size: 5MB per image, 10MB per document</li>
          <li>Supported formats: JPG, PNG for images; PDF, DOC, DOCX for documents</li>
        </ul>
      </div>
    </div>
  );
};

export { AccountDetails, MediaUpload };