import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/NotificationContext';
import { getSpecializations } from '../services/specializationAPI';
import type { Specialization } from '../services/specializationAPI';
import DoctorHospitalTerms from './shared/DoctorHospitalTerms';
import './Signup.css';

interface HospitalDetails {
  registrationNumber: string;
  established: string;
  type: string;
  bedCapacity: string;
  departments?: string[];
  facilities?: string[];
  emergencyServices: boolean;
}

interface ClinicDetails {
  registrationNumber: string;
  specialization: string;
  doctorName: string;
  qualification: string;
  experience: string;
}

interface MedicalDetails {
  registrationNumber: string;
  type: string;
  services?: string[];
  homeCollection: boolean;
}

interface SignupData {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  hospitalDetails?: HospitalDetails;
  clinicDetails?: ClinicDetails;
  medicalDetails?: MedicalDetails;
}

const Signup = () => {
  const navigate = useNavigate();
  const { user, signup, isLoading, error } = useAuth();
  const toast = useToast();

  // Specializations data
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [loadingSpecializations, setLoadingSpecializations] = useState(false);

  // Redirect to dashboard if already logged in
  useEffect(() => {
    if (user && !isLoading) {
      navigate('/', { replace: true });
    }
  }, [user, isLoading, navigate]);

  // Load specializations on component mount
  useEffect(() => {
    const loadSpecializations = async () => {
      setLoadingSpecializations(true);
      try {
        console.log('Loading specializations in Signup component...');
        const data = await getSpecializations();
        console.log('Specializations loaded successfully:', data);
        setSpecializations(data);
      } catch (error) {
        console.error('Error loading specializations in Signup:', error);
        toast?.error?.('Failed to load specializations');
      } finally {
        setLoadingSpecializations(false);
      }
    };

    loadSpecializations();
  }, [toast]);

  // Common fields
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    whatsappNumber: '',
    role: 'hospital',
    // Address
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });

  // Hospital specific
  const [hospitalDetails, setHospitalDetails] = useState({
    registrationNumber: '',
    established: '',
    type: 'General',
    bedCapacity: '',
    departments: [] as string[],
    facilities: [] as string[],
    emergencyServices: false,
  });

  // Clinic specific
  const [clinicDetails, setClinicDetails] = useState({
    registrationNumber: '',
    specialization: '',
    doctorName: '',
    qualification: '',
    experience: '',
  });

  // Medical/Lab specific
  const [medicalDetails, setMedicalDetails] = useState({
    registrationNumber: '',
    type: 'Diagnostic Center',
    services: [] as string[],
    homeCollection: false,
  });

  // Gallery photos for medical store
  const [medicalGalleryPhotos, setMedicalGalleryPhotos] = useState<File[]>([]);
  const [medicalGalleryPreviews, setMedicalGalleryPreviews] = useState<string[]>([]);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});
  const [currentStep, setCurrentStep] = useState(1);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    if (error) {
      const errorMessage = typeof error === 'string' ? error : 'Signup failed. Please try again.';
      toast.error('Signup Failed', errorMessage);
    }
  }, [error, toast]);

  const validateStep1 = () => {
    const errors: {[key: string]: string} = {};
    
    if (!formData.name) errors.name = 'Name is required';
    if (!formData.email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }
    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    if (!formData.phone) {
      errors.phone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.phone)) {
      errors.phone = 'Please enter a valid 10-digit phone number';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep2 = () => {
    const errors: {[key: string]: string} = {};
    
    if (!formData.city) errors.city = 'City is required';
    if (!formData.state) errors.state = 'State is required';
    if (!formData.pincode) {
      errors.pincode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      errors.pincode = 'Please enter a valid 6-digit pincode';
    }
    if (!formData.country) errors.country = 'Country is required';
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep3 = () => {
    const errors: {[key: string]: string} = {};
    
    // Check terms acceptance
    if (!termsAccepted) {
      errors.terms = 'You must accept the Terms & Conditions to proceed';
    }
    
    switch (formData.role) {
      case 'hospital':
        if (!hospitalDetails.registrationNumber) 
          errors.registrationNumber = 'Registration number is required';
        if (!hospitalDetails.established) 
          errors.established = 'Establishment year is required';
        break;
      case 'clinic':
        if (!clinicDetails.registrationNumber) 
          errors.registrationNumber = 'Registration number is required';
        if (!clinicDetails.doctorName) 
          errors.doctorName = 'Doctor name is required';
        if (!clinicDetails.specialization) 
          errors.specialization = 'Specialization is required';
        break;
      case 'medical':
        if (!medicalDetails.registrationNumber) 
          errors.registrationNumber = 'Registration number is required';
        break;
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    let isValid = false;
    
    switch (currentStep) {
      case 1:
        isValid = validateStep1();
        break;
      case 2:
        isValid = validateStep2();
        break;
    }
    
    if (isValid) {
      setCurrentStep(currentStep + 1);
    } else {
      toast.warning('Validation Error', 'Please fix the errors before proceeding');
    }
  };

  const handleBack = () => {
    setCurrentStep(currentStep - 1);
    setValidationErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep3()) {
      toast.warning('Validation Error', 'Please complete all required fields');
      return;
    }

    const signupData: SignupData = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      phone: formData.phone,
      role: formData.role,
      address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        country: formData.country,
      },
    };

    // Add whatsappNumber if provided
    if (formData.whatsappNumber) {
      (signupData as any).whatsappNumber = formData.whatsappNumber;
    }

    // Add role-specific details
    switch (formData.role) {
      case 'hospital':
        signupData.hospitalDetails = hospitalDetails;
        break;
      case 'clinic':
        signupData.clinicDetails = clinicDetails;
        break;
      case 'medical':
        signupData.medicalDetails = medicalDetails;
        break;
    }

    // If there are gallery photos for medical stores, convert to FormData
    if (formData.role === 'medical' && medicalGalleryPhotos.length > 0) {
      const formDataWithFiles = new FormData();
      
      // Add basic fields
      formDataWithFiles.append('name', signupData.name);
      formDataWithFiles.append('email', signupData.email);
      formDataWithFiles.append('password', signupData.password);
      formDataWithFiles.append('phone', signupData.phone);
      formDataWithFiles.append('role', signupData.role);
      
      // Add whatsappNumber if provided
      if (formData.whatsappNumber) {
        formDataWithFiles.append('whatsappNumber', formData.whatsappNumber);
      }
      
      // Add address
      formDataWithFiles.append('address', JSON.stringify(signupData.address));
      
      // Add medical details
      formDataWithFiles.append('medicalDetails', JSON.stringify(signupData.medicalDetails));
      
      // Add gallery photos
      medicalGalleryPhotos.forEach((photo, index) => {
        formDataWithFiles.append(`gallery${index}`, photo);
      });
      
      const success = await signup(formDataWithFiles);
      if (success) {
        toast.success('Signup Successful', `Welcome to Mother Terecca! Redirecting to ${formData.role} dashboard...`);
        setTimeout(() => navigate('/'), 1500);
      }
    } else {
      const success = await signup(signupData);
      if (success) {
        toast.success('Signup Successful', `Welcome to Mother Terecca! Redirecting to ${formData.role} dashboard...`);
        setTimeout(() => navigate('/'), 1500);
      }
    }
  };

  const roles = [
    { id: 'hospital', name: 'Hospital', icon: '🏥', description: 'Multi-specialty hospital with comprehensive healthcare services' },
    { id: 'clinic', name: 'Clinic', icon: '🩺', description: 'Medical clinic or doctor\'s practice' },
    { id: 'medical', name: 'Medical Lab', icon: '🔬', description: 'Diagnostic center or pathology lab' },
  ];

  const renderStep1 = () => (
    <div className="signup-step">
      <h3>Basic Information</h3>
      
      <div className="role-selection">
        <label>Select Your Role *</label>
        <div className="role-grid">
          {roles.map(role => (
            <div
              key={role.id}
              className={`role-card ${formData.role === role.id ? 'active' : ''}`}
              onClick={() => setFormData({ ...formData, role: role.id })}
            >
              <div className="role-icon">{role.icon}</div>
              <div className="role-name">{role.name}</div>
              <div className="role-description">{role.description}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="name">{formData.role === 'hospital' ? 'Hospital Name' : formData.role === 'clinic' ? 'Clinic Name' : 'Lab Name'} *</label>
        <input
          type="text"
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder={`Enter ${formData.role} name`}
          className={validationErrors.name ? 'error' : ''}
          required
        />
        {validationErrors.name && <div className="validation-error">{validationErrors.name}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="email">Email Address *</label>
        <input
          type="email"
          id="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="Enter email address"
          className={validationErrors.email ? 'error' : ''}
          required
        />
        {validationErrors.email && <div className="validation-error">{validationErrors.email}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="phone">Phone Number *</label>
        <input
          type="tel"
          id="phone"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
          placeholder="10-digit phone number"
          className={validationErrors.phone ? 'error' : ''}
          maxLength={10}
          required
        />
        {validationErrors.phone && <div className="validation-error">{validationErrors.phone}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="whatsappNumber">WhatsApp Number</label>
        <input
          type="tel"
          id="whatsappNumber"
          value={formData.whatsappNumber}
          onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })}
          placeholder="10-digit WhatsApp number (optional)"
          maxLength={10}
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="password">Password *</label>
          <div className="password-container">
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className={validationErrors.password ? 'error' : ''}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? '👁️' : '👁️‍🗨️'}
            </button>
          </div>
          {validationErrors.password && <div className="validation-error">{validationErrors.password}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm Password *</label>
          <div className="password-container">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="confirmPassword"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              className={validationErrors.confirmPassword ? 'error' : ''}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
            </button>
          </div>
          {validationErrors.confirmPassword && <div className="validation-error">{validationErrors.confirmPassword}</div>}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="signup-step">
      <h3>Address Information</h3>
      
      <div className="form-group">
        <label htmlFor="street">Street Address</label>
        <input
          type="text"
          id="street"
          value={formData.street}
          onChange={(e) => setFormData({ ...formData, street: e.target.value })}
          placeholder="Building, Street Name"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="city">City *</label>
          <input
            type="text"
            id="city"
            value={formData.city}
            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            placeholder="City"
            className={validationErrors.city ? 'error' : ''}
            required
          />
          {validationErrors.city && <div className="validation-error">{validationErrors.city}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="state">State *</label>
          <input
            type="text"
            id="state"
            value={formData.state}
            onChange={(e) => setFormData({ ...formData, state: e.target.value })}
            placeholder="State"
            className={validationErrors.state ? 'error' : ''}
            required
          />
          {validationErrors.state && <div className="validation-error">{validationErrors.state}</div>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="pincode">Pincode *</label>
          <input
            type="text"
            id="pincode"
            value={formData.pincode}
            onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            placeholder="6-digit pincode"
            className={validationErrors.pincode ? 'error' : ''}
            maxLength={6}
            required
          />
          {validationErrors.pincode && <div className="validation-error">{validationErrors.pincode}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="country">Country *</label>
          <input
            type="text"
            id="country"
            value={formData.country}
            onChange={(e) => setFormData({ ...formData, country: e.target.value })}
            placeholder="Country"
            className={validationErrors.country ? 'error' : ''}
            required
          />
          {validationErrors.country && <div className="validation-error">{validationErrors.country}</div>}
        </div>
      </div>
    </div>
  );

  const renderStep3Hospital = () => (
    <div className="signup-step">
      <h3>Hospital Details</h3>
      
      <div className="form-group">
        <label htmlFor="regNumber">Registration Number *</label>
        <input
          type="text"
          id="regNumber"
          value={hospitalDetails.registrationNumber}
          onChange={(e) => setHospitalDetails({ ...hospitalDetails, registrationNumber: e.target.value })}
          placeholder="Hospital registration number"
          className={validationErrors.registrationNumber ? 'error' : ''}
          required
        />
        {validationErrors.registrationNumber && <div className="validation-error">{validationErrors.registrationNumber}</div>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="established">Established Year *</label>
          <input
            type="number"
            id="established"
            value={hospitalDetails.established}
            onChange={(e) => setHospitalDetails({ ...hospitalDetails, established: e.target.value })}
            placeholder="YYYY"
            className={validationErrors.established ? 'error' : ''}
            min="1900"
            max={new Date().getFullYear()}
            required
          />
          {validationErrors.established && <div className="validation-error">{validationErrors.established}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="type">Hospital Type</label>
          <select
            id="type"
            value={hospitalDetails.type}
            onChange={(e) => setHospitalDetails({ ...hospitalDetails, type: e.target.value })}
          >
            <option value="General">General Hospital</option>
            <option value="Specialty">Specialty Hospital</option>
            <option value="Teaching">Teaching Hospital</option>
            <option value="Multi-Specialty">Multi-Specialty Hospital</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="bedCapacity">Bed Capacity</label>
        <input
          type="number"
          id="bedCapacity"
          value={hospitalDetails.bedCapacity}
          onChange={(e) => setHospitalDetails({ ...hospitalDetails, bedCapacity: e.target.value })}
          placeholder="Number of beds"
          min="1"
        />
      </div>

      <div className="form-group checkbox-group">
        <label>
          <input
            type="checkbox"
            checked={hospitalDetails.emergencyServices}
            onChange={(e) => setHospitalDetails({ ...hospitalDetails, emergencyServices: e.target.checked })}
          />
          <span>24/7 Emergency Services Available</span>
        </label>
      </div>

      <div className="form-group checkbox-group terms-checkbox">
        <label>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className={validationErrors.terms ? 'error' : ''}
          />
          <span>
            I agree to the{' '}
            <button
              type="button"
              className="terms-link"
              onClick={(e) => {
                e.preventDefault();
                setShowTermsModal(true);
              }}
            >
              Terms & Conditions
            </button>
            {' '}*
          </span>
        </label>
        {validationErrors.terms && <div className="validation-error">{validationErrors.terms}</div>}
      </div>
    </div>
  );

  const renderStep3Clinic = () => (
    <div className="signup-step">
      <h3>Clinic Details</h3>
      
      <div className="form-group">
        <label htmlFor="regNumber">Registration Number *</label>
        <input
          type="text"
          id="regNumber"
          value={clinicDetails.registrationNumber}
          onChange={(e) => setClinicDetails({ ...clinicDetails, registrationNumber: e.target.value })}
          placeholder="Clinic registration number"
          className={validationErrors.registrationNumber ? 'error' : ''}
          required
        />
        {validationErrors.registrationNumber && <div className="validation-error">{validationErrors.registrationNumber}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="doctorName">Doctor Name *</label>
        <input
          type="text"
          id="doctorName"
          value={clinicDetails.doctorName}
          onChange={(e) => setClinicDetails({ ...clinicDetails, doctorName: e.target.value })}
          placeholder="Dr. Name"
          className={validationErrors.doctorName ? 'error' : ''}
          required
        />
        {validationErrors.doctorName && <div className="validation-error">{validationErrors.doctorName}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="specialization">Specialization *</label>
        <select
          id="specialization"
          value={clinicDetails.specialization}
          onChange={(e) => setClinicDetails({ ...clinicDetails, specialization: e.target.value })}
          className={validationErrors.specialization ? 'error' : ''}
          required
          disabled={loadingSpecializations}
        >
          <option value="">
            {loadingSpecializations ? 'Loading specializations...' : 'Select Specialization'}
          </option>
          {specializations.map((spec) => (
            <option key={spec._id} value={spec._id}>
              {spec.name}
            </option>
          ))}
        </select>
        {validationErrors.specialization && <div className="validation-error">{validationErrors.specialization}</div>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="qualification">Qualification</label>
          <input
            type="text"
            id="qualification"
            value={clinicDetails.qualification}
            onChange={(e) => setClinicDetails({ ...clinicDetails, qualification: e.target.value })}
            placeholder="e.g., MBBS, MD"
          />
        </div>

        <div className="form-group">
          <label htmlFor="experience">Experience (Years)</label>
          <input
            type="number"
            id="experience"
            value={clinicDetails.experience}
            onChange={(e) => setClinicDetails({ ...clinicDetails, experience: e.target.value })}
            placeholder="Years of experience"
            min="0"
          />
        </div>
      </div>

      <div className="form-group checkbox-group terms-checkbox">
        <label>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className={validationErrors.terms ? 'error' : ''}
          />
          <span>
            I agree to the{' '}
            <button
              type="button"
              className="terms-link"
              onClick={(e) => {
                e.preventDefault();
                setShowTermsModal(true);
              }}
            >
              Terms & Conditions
            </button>
            {' '}*
          </span>
        </label>
        {validationErrors.terms && <div className="validation-error">{validationErrors.terms}</div>}
      </div>
    </div>
  );

  const renderStep3Medical = () => (
    <div className="signup-step">
      <h3>Medical Lab Details</h3>
      
      <div className="form-group">
        <label htmlFor="regNumber">Registration Number *</label>
        <input
          type="text"
          id="regNumber"
          value={medicalDetails.registrationNumber}
          onChange={(e) => setMedicalDetails({ ...medicalDetails, registrationNumber: e.target.value })}
          placeholder="Lab registration number"
          className={validationErrors.registrationNumber ? 'error' : ''}
          required
        />
        {validationErrors.registrationNumber && <div className="validation-error">{validationErrors.registrationNumber}</div>}
      </div>

      <div className="form-group">
        <label htmlFor="type">Lab Type</label>
        <select
          id="type"
          value={medicalDetails.type}
          onChange={(e) => setMedicalDetails({ ...medicalDetails, type: e.target.value })}
        >
          <option value="Diagnostic Center">Diagnostic Center</option>
          <option value="Pathology Lab">Pathology Lab</option>
          <option value="Radiology Center">Radiology Center</option>
          <option value="Multi-Diagnostic">Multi-Diagnostic Center</option>
        </select>
      </div>

      <div className="form-group checkbox-group">
        <label>
          <input
            type="checkbox"
            checked={medicalDetails.homeCollection}
            onChange={(e) => setMedicalDetails({ ...medicalDetails, homeCollection: e.target.checked })}
          />
          <span>Home Sample Collection Available</span>
        </label>
      </div>

      <div className="form-group">
        <label htmlFor="galleryPhotos">Medical Store Gallery Photos (Max 5)</label>
        <input
          type="file"
          id="galleryPhotos"
          multiple
          accept="image/*,.jfif,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic
          onChange={(e) => {
            if (e.target.files) {
              const files = Array.from(e.target.files);
              if (files.length + medicalGalleryPhotos.length > 5) {
                toast.warning('Limit Exceeded', 'Maximum 5 photos allowed');
                return;
              }
              setMedicalGalleryPhotos([...medicalGalleryPhotos, ...files]);
              const previews = files.map(file => URL.createObjectURL(file));
              setMedicalGalleryPreviews([...medicalGalleryPreviews, ...previews]);
            }
          }}
          disabled={medicalGalleryPhotos.length >= 5}
        />
        <p style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>
          {medicalGalleryPhotos.length} / 5 photos
        </p>
      </div>

      {medicalGalleryPreviews.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginTop: '10px' }}>
          {medicalGalleryPreviews.map((preview, index) => (
            <div key={index} style={{ position: 'relative' }}>
              <img
                src={preview}
                alt={`Gallery ${index + 1}`}
                style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px' }}
              />
              <button
                type="button"
                onClick={() => {
                  setMedicalGalleryPhotos(medicalGalleryPhotos.filter((_, i) => i !== index));
                  setMedicalGalleryPreviews(medicalGalleryPreviews.filter((_, i) => i !== index));
                }}
                style={{
                  position: 'absolute',
                  top: '5px',
                  right: '5px',
                  background: 'red',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50%',
                  width: '25px',
                  height: '25px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  lineHeight: '25px',
                  padding: '0'
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="form-group checkbox-group terms-checkbox">
        <label>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className={validationErrors.terms ? 'error' : ''}
          />
          <span>
            I agree to the{' '}
            <button
              type="button"
              className="terms-link"
              onClick={(e) => {
                e.preventDefault();
                setShowTermsModal(true);
              }}
            >
              Terms & Conditions
            </button>
            {' '}*
          </span>
        </label>
        {validationErrors.terms && <div className="validation-error">{validationErrors.terms}</div>}
      </div>
    </div>
  );

  const renderStep3 = () => {
    switch (formData.role) {
      case 'hospital':
        return renderStep3Hospital();
      case 'clinic':
        return renderStep3Clinic();
      case 'medical':
        return renderStep3Medical();
      default:
        return null;
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-header">
        <div className="logo-animation">
          <div className="logo-pulse">⚕️</div>
        </div>
        <h1>Mother Terecca</h1>
        <p>Healthcare Management Platform</p>
      </div>

      <div className="signup-card card-enhanced">
        <div className="signup-progress">
          <div className="progress-steps">
            {[1, 2, 3].map(step => (
              <div key={step} className={`progress-step ${currentStep >= step ? 'active' : ''} ${currentStep > step ? 'completed' : ''}`}>
                <div className="step-number">{step}</div>
                <div className="step-label">
                  {step === 1 && 'Basic Info'}
                  {step === 2 && 'Address'}
                  {step === 3 && 'Details'}
                </div>
              </div>
            ))}
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(currentStep / 3) * 100}%` }}></div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="signup-form" noValidate>
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}

          <div className="form-actions">
            {currentStep > 1 && (
              <button 
                type="button" 
                className="btn-secondary btn-enhanced" 
                onClick={handleBack}
                disabled={isLoading}
              >
                ← Back
              </button>
            )}
            
            {currentStep < 3 ? (
              <button 
                type="button" 
                className="btn-primary btn-enhanced" 
                onClick={handleNext}
                disabled={isLoading}
              >
                Next →
              </button>
            ) : (
              <button 
                type="submit" 
                className={`btn-primary btn-enhanced ${isLoading ? 'loading' : ''}`}
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="btn-loading">
                    <div className="btn-spinner"></div>
                    <span>Creating Account...</span>
                  </div>
                ) : (
                  'Create Account'
                )}
              </button>
            )}
          </div>
        </form>

        <div className="signup-footer">
          <p>Already have an account? <button onClick={() => navigate('/login')} className="link-button">Sign In</button></p>
          {formData.role === 'hospital' && (
            <p>Need complete hospital registration? <button onClick={() => navigate('/hospital-register')} className="link-button">Advanced Hospital Registration</button></p>
          )}
        </div>
      </div>

      <div className="company-info">
        <h3>Powered by BHOOMI TECHZONE</h3>
        <p>Creating beautiful digital experiences for healthcare</p>
      </div>

      {/* Terms & Conditions Modal */}
      <DoctorHospitalTerms 
        isOpen={showTermsModal} 
        onClose={() => setShowTermsModal(false)}
        userType={formData.role as 'hospital' | 'clinic' | 'medical'}
        onAccept={() => {
          setTermsAccepted(true);
          setShowTermsModal(false);
          // Clear terms error if exists
          if (validationErrors.terms) {
            const newErrors = { ...validationErrors };
            delete newErrors.terms;
            setValidationErrors(newErrors);
          }
        }}
      />
    </div>
  );
};

export default Signup;
