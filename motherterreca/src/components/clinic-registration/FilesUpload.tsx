import React from 'react';
import type { ClinicFiles, ValidationErrors } from '../../types/clinicRegistration';

interface FilesUploadProps {
  files: ClinicFiles;
  setFiles: React.Dispatch<React.SetStateAction<ClinicFiles>>;
  errors: ValidationErrors;
  termsAccepted: boolean;
  setTermsAccepted: React.Dispatch<React.SetStateAction<boolean>>;
  setShowTermsModal: React.Dispatch<React.SetStateAction<boolean>>;
}

const FilesUpload: React.FC<FilesUploadProps> = ({
  files,
  setFiles,
  errors,
  termsAccepted,
  setTermsAccepted,
  setShowTermsModal
}) => {
  // Single file upload handlers
  const handleSingleFileUpload = (field: 'logo' | 'banner', file: File | null) => {
    setFiles(prev => ({ ...prev, [field]: file || undefined }));
  };

  // Multiple files upload handlers
  const handleMultipleFilesUpload = (field: 'gallery' | 'certificates', newFiles: FileList | null) => {
    if (newFiles) {
      const fileArray = Array.from(newFiles);
      setFiles(prev => ({
        ...prev,
        [field]: [...prev[field], ...fileArray]
      }));
    }
  };

  // Remove file from multiple files
  const removeMultipleFile = (field: 'gallery' | 'certificates', index: number) => {
    setFiles(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  // Doctor photo upload
  const handleDoctorPhotoUpload = (doctorIndex: number, file: File | null) => {
    setFiles(prev => ({
      ...prev,
      doctorPhotos: file 
        ? { ...prev.doctorPhotos, [doctorIndex]: file }
        : Object.fromEntries(Object.entries(prev.doctorPhotos).filter(([key]) => key !== doctorIndex.toString()))
    }));
  };

  // File validation
  const validateFile = (file: File, maxSize: number = 5): boolean => {
    if (file.size > maxSize * 1024 * 1024) {
      alert(`File size should be less than ${maxSize}MB`);
      return false;
    }
    return true;
  };

  // Image preview
  const getImagePreview = (file: File): string => {
    return URL.createObjectURL(file);
  };

  return (
    <div className="form-section">
      <h2>Files Upload</h2>

      {/* Logo Upload */}
      <div className="file-upload-section">
        <h3>Clinic Logo</h3>
        <div className="upload-area">
          <input
            type="file"
            id="logo"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && validateFile(file, 2)) {
                handleSingleFileUpload('logo', file);
              }
            }}
          />
          <label htmlFor="logo" className="upload-label">
            {files.logo ? (
              <div className="file-preview" style={{ position: 'relative', display: 'inline-block' }}>
                <img src={getImagePreview(files.logo)} alt="Logo preview" style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSingleFileUpload('logo', null);
                  }}
                  className="remove-file"
                  style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  ×
                </button>
                <span style={{ display: 'block', marginTop: '5px', fontSize: '12px', wordBreak: 'break-all' }}>{files.logo.name}</span>
              </div>
            ) : (
              <div className="upload-placeholder">
                <i className="upload-icon">📷</i>
                <span>Click to upload logo</span>
                <small>Max size: 2MB</small>
              </div>
            )}
          </label>
        </div>
      </div>

      {/* Banner Upload */}
      <div className="file-upload-section">
        <h3>Clinic Banner</h3>
        <div className="upload-area">
          <input
            type="file"
            id="banner"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && validateFile(file, 5)) {
                handleSingleFileUpload('banner', file);
              }
            }}
          />
          <label htmlFor="banner" className="upload-label">
            {files.banner ? (
              <div className="file-preview" style={{ position: 'relative', display: 'inline-block' }}>
                <img src={getImagePreview(files.banner)} alt="Banner preview" style={{ width: '200px', height: '120px', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSingleFileUpload('banner', null);
                  }}
                  className="remove-file"
                  style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  ×
                </button>
                <span style={{ display: 'block', marginTop: '5px', fontSize: '12px', wordBreak: 'break-all' }}>{files.banner.name}</span>
              </div>
            ) : (
              <div className="upload-placeholder">
                <i className="upload-icon">🖼️</i>
                <span>Click to upload banner</span>
                <small>Max size: 5MB</small>
              </div>
            )}
          </label>
        </div>
      </div>

      {/* Gallery Upload */}
      <div className="file-upload-section">
        <h3>Gallery Images</h3>
        <div className="upload-area">
          <input
            type="file"
            id="gallery"
            accept="image/*"
            multiple
            onChange={(e) => {
              const selectedFiles = e.target.files;
              if (selectedFiles) {
                const validFiles: File[] = [];
                Array.from(selectedFiles).forEach(file => {
                  if (validateFile(file, 5)) {
                    validFiles.push(file);
                  }
                });
                if (validFiles.length > 0) {
                  const fileList = new DataTransfer();
                  validFiles.forEach(file => fileList.items.add(file));
                  handleMultipleFilesUpload('gallery', fileList.files);
                }
              }
            }}
          />
          <label htmlFor="gallery" className="upload-label">
            <div className="upload-placeholder">
              <i className="upload-icon">🖼️</i>
              <span>Click to upload gallery images</span>
              <small>Multiple files allowed, Max size: 5MB each</small>
            </div>
          </label>

          {files.gallery.length > 0 && (
            <div className="files-preview">
              <h4>Selected Images ({files.gallery.length})</h4>
              <div className="preview-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px' }}>
                {files.gallery.map((file, index) => (
                  <div key={index} className="preview-item" style={{ position: 'relative' }}>
                    <img src={getImagePreview(file)} alt={`Gallery ${index + 1}`} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                    <button
                      type="button"
                      onClick={() => removeMultipleFile('gallery', index)}
                      className="remove-file"
                      style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      ×
                    </button>
                    <span style={{ display: 'block', marginTop: '5px', fontSize: '11px', wordBreak: 'break-all' }}>{file.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Certificates Upload */}
      <div className="file-upload-section">
        <h3>Certificates & Documents</h3>
        <div className="upload-area">
          <input
            type="file"
            id="certificates"
            accept="image/*,.pdf,.doc,.docx"
            multiple
            onChange={(e) => {
              const selectedFiles = e.target.files;
              if (selectedFiles) {
                const validFiles: File[] = [];
                Array.from(selectedFiles).forEach(file => {
                  if (validateFile(file, 10)) {
                    validFiles.push(file);
                  }
                });
                if (validFiles.length > 0) {
                  const fileList = new DataTransfer();
                  validFiles.forEach(file => fileList.items.add(file));
                  handleMultipleFilesUpload('certificates', fileList.files);
                }
              }
            }}
          />
          <label htmlFor="certificates" className="upload-label">
            <div className="upload-placeholder">
              <i className="upload-icon">📄</i>
              <span>Click to upload certificates</span>
              <small>PDF, DOC, DOCX, Images allowed, Max size: 10MB each</small>
            </div>
          </label>

          {files.certificates.length > 0 && (
            <div className="files-preview">
              <h4>Selected Documents ({files.certificates.length})</h4>
              <div className="document-list" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {files.certificates.map((file, index) => (
                  <div key={index} className="document-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', border: '1px solid #ddd', borderRadius: '8px' }}>
                    <div className="file-info" style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                      <i className="file-icon">📄</i>
                      <div style={{ flex: 1 }}>
                        <span style={{ display: 'block', fontSize: '14px', fontWeight: 'bold' }}>{file.name}</span>
                        <small style={{ color: '#666' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMultipleFile('certificates', index)}
                      className="remove-file"
                      style={{ background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Terms and Conditions */}
      <div className="terms-section">
        <div className="form-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className={errors.terms ? 'error' : ''}
            />
            <span>
              I have read and agree to the <button 
                type="button" 
                onClick={() => setShowTermsModal(true)}
                className="link-button"
              >
                Terms & Conditions
              </button>
            </span>
          </label>
          {errors.terms && <span className="error-text">{errors.terms}</span>}
        </div>
      </div>
    </div>
  );
};

export default FilesUpload;