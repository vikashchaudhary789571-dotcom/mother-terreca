// Advanced Registration Steps

// Local type definitions
interface Doctor {
  name: string;
  phone: string;
  designation: string;
  specialization: string;
  degrees: string[];
  experience: number;
  consultationFee: number;
  availableDays: string[];
  timings: {
    from: string;
    to: string;
  };
  isActive: boolean;
}

interface AccountDetails {
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  upiId?: string;
}

// Doctors Step
export const DoctorsStep = ({ doctors, availableSpecializations, dayOptions, files, errors, onChange, onFileChange, onAddDoctor, onRemoveDoctor }: {
  doctors: Doctor[];
  availableSpecializations: any[];
  dayOptions: string[];
  files: { [key: string]: File | File[] };
  errors: any;
  onChange: (field: string, value: any, section?: string, index?: number) => void;
  onFileChange: (field: string, files: FileList | null, index?: number) => void;
  onAddDoctor: () => void;
  onRemoveDoctor: (index: number) => void;
}) => (
  <div className="step-content doctors-step">
    <h2>Doctors Information</h2>
    <p>Add doctors and their details to your hospital profile.</p>
    
    {doctors.map((doctor, index) => (
      <div key={index} className="doctor-card">
        <div className="card-header">
          <h4>Doctor {index + 1}</h4>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onRemoveDoctor(index)}
          >
            Remove
          </button>
        </div>
        
        <div className="form-grid">
          <div className="form-group">
            <label>Doctor Name *</label>
            <input
              type="text"
              value={doctor.name}
              onChange={(e) => onChange('name', e.target.value, 'doctors', index)}
              placeholder="Dr. Full Name"
            />
          </div>
          
          <div className="form-group">
            <label>Phone Number *</label>
            <input
              type="tel"
              value={doctor.phone}
              onChange={(e) => onChange('phone', e.target.value, 'doctors', index)}
              placeholder="10-digit phone number"
            />
          </div>
          
          <div className="form-group">
            <label>Designation</label>
            <input
              type="text"
              value={doctor.designation}
              onChange={(e) => onChange('designation', e.target.value, 'doctors', index)}
              placeholder="Senior Consultant, Chief of Surgery, etc."
            />
          </div>
          
          <div className="form-group">
            <label>Specialization *</label>
            <select
              value={doctor.specialization}
              onChange={(e) => onChange('specialization', e.target.value, 'doctors', index)}
            >
              <option value="">Select Specialization</option>
              {availableSpecializations.map((spec) => (
                <option key={spec._id} value={spec._id}>{spec.name}</option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label>Experience (Years)</label>
            <input
              type="number"
              value={doctor.experience || ''}
              onChange={(e) => onChange('experience', e.target.value === '' ? 0 : parseInt(e.target.value) || 0, 'doctors', index)}
              min="0"
              max="50"
            />
          </div>
          
          <div className="form-group">
            <label>Consultation Fee (₹)</label>
            <input
              type="number"
              value={doctor.consultationFee || ''}
              onChange={(e) => onChange('consultationFee', e.target.value === '' ? 0 : parseInt(e.target.value) || 0, 'doctors', index)}
              min="0"
            />
          </div>
        </div>
        
        {/* Degrees */}
        <div className="section">
          <h4>Degrees</h4>
          <div className="degrees-input">
            <input
              type="text"
              placeholder="Add degree (e.g., MBBS, MD, MS)"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const input = e.target as HTMLInputElement;
                  const newDegrees = [...doctor.degrees, input.value];
                  onChange('degrees', newDegrees, 'doctors', index);
                  input.value = '';
                }
              }}
            />
            <div className="degrees-list">
              {doctor.degrees.map((degree, degreeIndex) => (
                <span key={degreeIndex} className="degree-tag">
                  {degree}
                  <button
                    type="button"
                    onClick={() => {
                      const newDegrees = doctor.degrees.filter((_, i) => i !== degreeIndex);
                      onChange('degrees', newDegrees, 'doctors', index);
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
        
        {/* Available Days */}
        <div className="section">
          <h4>Available Days</h4>
          <div className="checkbox-grid">
            {dayOptions.map((day) => (
              <label key={day} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={doctor.availableDays.includes(day)}
                  onChange={(e) => {
                    const newDays = e.target.checked
                      ? [...doctor.availableDays, day]
                      : doctor.availableDays.filter(d => d !== day);
                    onChange('availableDays', newDays, 'doctors', index);
                  }}
                />
                {day}
              </label>
            ))}
          </div>
        </div>
        
        {/* Timings */}
        <div className="section">
          <h4>Consultation Timings</h4>
          <div className="form-row">
            <div className="form-group">
              <label>From</label>
              <input
                type="time"
                value={doctor.timings.from}
                onChange={(e) => onChange('timings', { ...doctor.timings, from: e.target.value }, 'doctors', index)}
              />
            </div>
            <div className="form-group">
              <label>To</label>
              <input
                type="time"
                value={doctor.timings.to}
                onChange={(e) => onChange('timings', { ...doctor.timings, to: e.target.value }, 'doctors', index)}
              />
            </div>
          </div>
        </div>
        
        {/* Doctor Profile Photo */}
        <div className="section">
          <h4>Doctor Profile Photo</h4>
          <div className="file-upload">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => onFileChange('doctorPhotos', e.target.files, index)}
            />
            {files[`doctorPhoto${index}`] && !Array.isArray(files[`doctorPhoto${index}`]) && (
              <div className="file-preview" style={{ position: 'relative', display: 'inline-block' }}>
                <img
                  src={URL.createObjectURL(files[`doctorPhoto${index}`] as File)}
                  alt={`Doctor ${index + 1}`}
                  style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px' }}
                />
                <button
                  type="button"
                  onClick={() => onFileChange('doctorPhotos', null, index)}
                  style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', lineHeight: '25px', padding: '0' }}
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Doctor Gallery Photos */}
        <div className="section">
          <h4>📷 Doctor Photos Gallery</h4>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.75rem' }}>
            Upload multiple photos for this doctor (max 10 photos)
          </p>
          <div className="file-upload">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => onFileChange('doctorGallery', e.target.files, index)}
            />
            {files[`doctorGallery${index}`] && Array.isArray(files[`doctorGallery${index}`]) && (files[`doctorGallery${index}`] as File[]).length > 0 && (
              <div className="gallery-preview" style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', 
                gap: '10px', 
                marginTop: '10px' 
              }}>
                {(files[`doctorGallery${index}`] as File[]).map((file: File, photoIndex: number) => (
                  <div key={photoIndex} style={{ position: 'relative' }}>
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Gallery ${photoIndex + 1}`}
                      style={{ 
                        width: '100%', 
                        height: '120px', 
                        objectFit: 'cover', 
                        borderRadius: '8px'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const newFiles = (files[`doctorGallery${index}`] as File[]).filter((_, i) => i !== photoIndex);
                        const dt = new DataTransfer();
                        newFiles.forEach(f => dt.items.add(f));
                        onFileChange('doctorGallery', dt.files, index);
                      }}
                      style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', lineHeight: '25px', padding: '0' }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        {/* Active Status */}
        <div className="section">
          <label className="checkbox-item">
            <input
              type="checkbox"
              checked={doctor.isActive}
              onChange={(e) => onChange('isActive', e.target.checked, 'doctors', index)}
            />
            Doctor is currently active
          </label>
        </div>
      </div>
    ))}
    
    <button type="button" className="btn btn-primary" onClick={onAddDoctor}>
      Add Another Doctor
    </button>
  </div>
);

// Media & Documents Step
export const MediaDocumentsStep = ({ files, errors, onFileChange, termsAccepted, setTermsAccepted, setShowTermsModal }: {
  files: any;
  errors: any;
  onFileChange: (field: string, files: FileList | null) => void;
  termsAccepted: boolean;
  setTermsAccepted: (accepted: boolean) => void;
  setShowTermsModal: (show: boolean) => void;
}) => (
  <div className="step-content media-documents">
    <h2>Media & Documents</h2>
    <p>Upload your hospital's logo, gallery images, and certificates.</p>
    
    {/* Logo */}
    <div className="section">
      <h3>Hospital Logo</h3>
      <div className="file-upload-area">
        <label className="file-upload-label">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              console.log('Logo file selected:', e.target.files);
              onFileChange('logo', e.target.files);
            }}
            style={{ display: 'none' }}
          />
          <div className="file-upload-button">
            📁 Choose Logo File
          </div>
        </label>
        {files?.logo && (
          <div className="file-preview" style={{ position: 'relative', display: 'inline-block', marginTop: '10px' }}>
            <img
              src={URL.createObjectURL(files.logo)}
              alt="Hospital Logo"
              style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px' }}
            />
            <button
              type="button"
              onClick={() => onFileChange('logo', null)}
              style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', lineHeight: '25px', padding: '0' }}
            >
              ×
            </button>
          </div>
        )}
        <p className="file-help">Recommended: Square image, minimum 200x200px</p>
      </div>
    </div>
    
    {/* Gallery */}
    <div className="section">
      <h3>Hospital Gallery</h3>
      <div className="file-upload-area">
        <label className="file-upload-label">
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              console.log('Gallery files selected:', e.target.files);
              onFileChange('gallery', e.target.files);
            }}
            style={{ display: 'none' }}
          />
          <div className="file-upload-button">
            📁 Choose Gallery Files
          </div>
        </label>
        {files?.gallery && files.gallery.length > 0 && (
          <div className="files-preview" style={{ marginTop: '10px' }}>
            <p className="file-count">{files.gallery.length} files selected</p>
            <div className="preview-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginTop: '10px' }}>
              {files.gallery.map((file: File, index: number) => (
                <div key={index} className="file-preview-item" style={{ position: 'relative' }}>
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Gallery ${index + 1}`}
                    style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const newFiles = Array.from(files.gallery).filter((_, i) => i !== index);
                      const dt = new DataTransfer();
                      newFiles.forEach((f: File) => dt.items.add(f));
                      onFileChange('gallery', dt.files);
                    }}
                    style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', lineHeight: '25px', padding: '0' }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="file-help">Upload multiple images of your hospital facilities</p>
      </div>
    </div>
    
    {/* Certificates */}
    <div className="section">
      <h3>Certificates & Documents</h3>
      <div className="file-upload-area">
        <label className="file-upload-label">
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            multiple
            onChange={(e) => {
              console.log('Certificates files selected:', e.target.files);
              onFileChange('certificates', e.target.files);
            }}
            style={{ display: 'none' }}
          />
          <div className="file-upload-button">
            📁 Choose Certificate Files
          </div>
        </label>
        {files?.certificates && files.certificates.length > 0 && (
          <div className="files-list">
            <p className="file-count">{files.certificates.length} files selected</p>
            {files.certificates.map((file: File, index: number) => (
              <div key={index} className="file-item">
                <span>{file.name}</span>
                <span className="file-size">{(file.size / 1024).toFixed(1)} KB</span>
              </div>
            ))}
          </div>
        )}
        <p className="file-help">Upload hospital registration, accreditation certificates, etc.</p>
      </div>
    </div>

    {/* Terms and Conditions */}
    <div className="section">
      <h3>Terms & Conditions</h3>
      <div className="form-group">
        <label className="checkbox-item terms-checkbox" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '1rem',
          border: errors.terms ? '2px solid #ef4444' : '2px solid #fbbf24',
          borderRadius: '12px',
          background: '#fffbeb',
          cursor: 'pointer',
          marginTop: '1rem'
        }}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <span>
            I accept the 
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowTermsModal(true);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#b45309',
                fontWeight: '600',
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0
              }}
            >
              Terms & Conditions and Privacy Policy
            </button>
          </span>
        </label>
        {errors.terms && <span className="error-message" style={{ color: '#ef4444', marginTop: '0.5rem', display: 'block' }}>{errors.terms}</span>}
      </div>
    </div>
  </div>
);

// Account Details Step
export const AccountDetailsStep = ({ data, coinPercentage, errors, onChange, termsAccepted, onTermsClick, onTermsAcceptChange }: {
  data: AccountDetails;
  coinPercentage: number;
  errors: any;
  onChange: (field: string, value: any, section?: string) => void;
  termsAccepted: boolean;
  onTermsClick: () => void;
  onTermsAcceptChange: (accepted: boolean) => void;
}) => (
  <div className="step-content account-details">
    <h2>Account & Payment Details</h2>
    <p>Provide banking information for payment processing.</p>
    
    <div className="form-grid">
      <div className="form-group">
        <label>Bank Name *</label>
        <input
          type="text"
          value={data.bankName}
          onChange={(e) => onChange('bankName', e.target.value, 'accountDetails')}
          className={errors.bankName ? 'error' : ''}
          placeholder="e.g., HDFC Bank, SBI, ICICI Bank"
        />
        {errors.bankName && <span className="error-message">{errors.bankName}</span>}
      </div>
      
      <div className="form-group">
        <label>Account Holder Name *</label>
        <input
          type="text"
          value={data.accountHolderName}
          onChange={(e) => onChange('accountHolderName', e.target.value, 'accountDetails')}
          className={errors.accountHolderName ? 'error' : ''}
          placeholder="As per bank records"
        />
        {errors.accountHolderName && <span className="error-message">{errors.accountHolderName}</span>}
      </div>
      
      <div className="form-group">
        <label>Account Number *</label>
        <input
          type="text"
          value={data.accountNumber}
          onChange={(e) => onChange('accountNumber', e.target.value, 'accountDetails')}
          className={errors.accountNumber ? 'error' : ''}
          placeholder="Bank account number"
        />
        {errors.accountNumber && <span className="error-message">{errors.accountNumber}</span>}
      </div>
      
      <div className="form-group">
        <label>IFSC Code *</label>
        <input
          type="text"
          value={data.ifscCode}
          onChange={(e) => onChange('ifscCode', e.target.value.toUpperCase(), 'accountDetails')}
          className={errors.ifscCode ? 'error' : ''}
          placeholder="e.g., HDFC0001234"
          maxLength={11}
        />
        {errors.ifscCode && <span className="error-message">{errors.ifscCode}</span>}
      </div>
      
      <div className="form-group">
        <label>UPI ID</label>
        <input
          type="text"
          value={data.upiId}
          onChange={(e) => onChange('upiId', e.target.value, 'accountDetails')}
          placeholder="hospital@bankname (optional)"
        />
      </div>
    </div>
    
    {/* Coin System */}
    <div className="section">
      <h3>Rupee Acceptance System</h3>
      <div className="form-group">
        <label>Rupee Acceptance Percentage (%)</label>
        <input
          type="range"
          min="0"
          max="100"
          value={coinPercentage}
          onChange={(e) => onChange('coinAcceptancePercentage', parseInt(e.target.value))}
          className="range-slider"
        />
        <div className="range-value">{coinPercentage}%</div>
        <p className="help-text">
          Percentage of payment that can be accepted in platform rupees (0-100%)
        </p>
      </div>
    </div>
    
    {/* Terms and Conditions */}
    <div className="section">
      <div className="terms-section">
        <h3>Terms & Conditions</h3>
        <label className="checkbox-item terms-checkbox" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '1rem',
          border: errors.terms ? '2px solid #ef4444' : '2px solid #fbbf24',
          borderRadius: '12px',
          background: '#fffbeb',
          cursor: 'pointer',
          marginTop: '1rem'
        }}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => {
              if (!termsAccepted) {
                // Open terms modal first when trying to check
                onTermsClick();
              } else {
                onTermsAcceptChange(e.target.checked);
              }
            }}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <span>
            I accept the{' '}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTermsClick();
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#b45309',
                fontWeight: '600',
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0
              }}
            >
              Terms & Conditions and Privacy Policy
            </button>
          </span>
        </label>
        {errors.terms && <span className="error-message" style={{ color: '#ef4444', marginTop: '0.5rem', display: 'block' }}>{errors.terms}</span>}
      </div>
    </div>
  </div>
);