import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/NotificationContext';
import './MedicalStoreRegistration.css';
import { getSpecializations } from '../services/specializationAPI';
import { apiPost, classifyNetworkError } from '../utils/networkUtils';
import NetworkStatusIndicator from '../components/NetworkStatusIndicator';
import OfflineNotice from '../components/OfflineNotice';
import DoctorHospitalTerms from '../components/shared/DoctorHospitalTerms';
import type {
  MedicalStoreRegistrationData,
  MedicalFiles,
  ValidationErrors,
  ContactNumber,
  MedicalService,
  Pharmacist
} from '../types/medicalStoreRegistration';
import {
  STORE_TYPES,
  MEDICAL_SERVICES,
  PHARMACEUTICAL_BRANDS,
  PHARMACIST_DEGREES,
  PAYMENT_MODES,
  INDIAN_STATES
} from '../types/medicalStoreRegistration';

// Individual Step Components
interface BasicInformationProps {
  formData: MedicalStoreRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const BasicInformation: React.FC<BasicInformationProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  return (
    <div className="form-section">
      <h2>Basic Information</h2>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="name">Medical Store Name *</label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => updateFormData('name', e.target.value)}
            className={errors.name ? 'error' : ''}
            placeholder="Enter store name"
          />
          {errors.name && <span className="error-text">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email Address *</label>
          <input
            type="email"
            id="email"
            value={formData.email}
            onChange={(e) => updateFormData('email', e.target.value)}
            className={errors.email ? 'error' : ''}
            placeholder="Enter email address"
          />
          {errors.email && <span className="error-text">{errors.email}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="phone">Phone Number *</label>
          <input
            type="tel"
            id="phone"
            value={formData.phone}
            onChange={(e) => updateFormData('phone', e.target.value)}
            className={errors.phone ? 'error' : ''}
            placeholder="Enter phone number"
          />
          {errors.phone && <span className="error-text">{errors.phone}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="whatsappNumber">WhatsApp Number</label>
          <input
            type="tel"
            id="whatsappNumber"
            value={formData.whatsappNumber || ''}
            onChange={(e) => updateFormData('whatsappNumber', e.target.value)}
            placeholder="WhatsApp number (optional)"
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="password">Password *</label>
          <input
            type="password"
            id="password"
            value={formData.password}
            onChange={(e) => updateFormData('password', e.target.value)}
            className={errors.password ? 'error' : ''}
            placeholder="Enter password"
          />
          {errors.password && <span className="error-text">{errors.password}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group full-width">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={formData.description || ''}
            onChange={(e) => updateFormData('description', e.target.value)}
            placeholder="Brief description of your medical store"
            rows={3}
          />
        </div>
      </div>
    </div>
  );
};

interface AddressDetailsProps {
  formData: MedicalStoreRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const AddressDetails: React.FC<AddressDetailsProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  return (
    <div className="form-section">
      <h2>Address Details</h2>
      
      <div className="form-row">
        <div className="form-group full-width">
          <label htmlFor="street">Street Address *</label>
          <input
            type="text"
            id="street"
            value={formData.address.street}
            onChange={(e) => updateFormData('address.street', e.target.value)}
            className={errors['address.street'] ? 'error' : ''}
            placeholder="Enter street address"
          />
          {errors['address.street'] && <span className="error-text">{errors['address.street']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="landmark">Landmark</label>
          <input
            type="text"
            id="landmark"
            value={formData.address.landmark || ''}
            onChange={(e) => updateFormData('address.landmark', e.target.value)}
            placeholder="Near landmark"
          />
        </div>

        <div className="form-group">
          <label htmlFor="district">District *</label>
          <input
            type="text"
            id="district"
            value={formData.address.district}
            onChange={(e) => updateFormData('address.district', e.target.value)}
            className={errors['address.district'] ? 'error' : ''}
            placeholder="Enter district"
          />
          {errors['address.district'] && <span className="error-text">{errors['address.district']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="state">State *</label>
          <select
            id="state"
            value={formData.address.state}
            onChange={(e) => updateFormData('address.state', e.target.value)}
            className={errors['address.state'] ? 'error' : ''}
          >
            <option value="">Select State</option>
            {INDIAN_STATES.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
          {errors['address.state'] && <span className="error-text">{errors['address.state']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pincode">Pincode *</label>
          <input
            type="text"
            id="pincode"
            value={formData.address.pincode}
            onChange={(e) => updateFormData('address.pincode', e.target.value)}
            className={errors['address.pincode'] ? 'error' : ''}
            placeholder="Enter pincode"
            maxLength={6}
          />
          {errors['address.pincode'] && <span className="error-text">{errors['address.pincode']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="country">Country</label>
          <input
            type="text"
            id="country"
            value={formData.address.country}
            onChange={(e) => updateFormData('address.country', e.target.value)}
            placeholder="Country"
            readOnly
          />
        </div>
      </div>
    </div>
  );
};

const MedicalStoreRegistration: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [message, setMessage] = useState('');
  
  // Terms and Conditions Modal
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Form Data State
  const [formData, setFormData] = useState<MedicalStoreRegistrationData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    whatsappNumber: '',
    role: 'medical',
    description: '',
    website: '',
    address: {
      street: '',
      landmark: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India'
    },
    geoLocation: {
      type: 'Point',
      coordinates: [0, 0],
      formattedAddress: ''
    },
    contactNumbers: [
      { type: 'primary', number: '', isActive: true }
    ],
    businessHours: {
      monday: { open: '09:00', close: '21:00', isClosed: false },
      tuesday: { open: '09:00', close: '21:00', isClosed: false },
      wednesday: { open: '09:00', close: '21:00', isClosed: false },
      thursday: { open: '09:00', close: '21:00', isClosed: false },
      friday: { open: '09:00', close: '21:00', isClosed: false },
      saturday: { open: '09:00', close: '21:00', isClosed: false },
      sunday: { open: '10:00', close: '20:00', isClosed: false },
      is24Hours: false,
      timezone: 'Asia/Kolkata'
    },
    socialLinks: {
      facebook: '',
      instagram: '',
      twitter: '',
      linkedin: '',
      youtube: ''
    },
    medicalDetails: {
      licenseNumber: '',
      drugLicenseNumber: '',
      gstNumber: '',
      establishedYear: new Date().getFullYear(),
      storeType: 'retail',
      pharmacist: {
        name: '',
        registrationNumber: '',
        degrees: []
      },
      services: [],
      deliveryAvailable: false,
      deliveryRadius: 0,
      freeDeliveryAbove: 0,
      deliveryCharges: 0,
      specialties: [],
      brandsAvailable: [],
      paymentModes: ['Cash'],
      genericMedicinesAvailable: false,
      discountPercentage: 0
    },
    coinAcceptancePercentage: 0,
    accountDetails: {
      bankName: '',
      accountHolderName: '',
      accountNumber: '',
      ifscCode: '',
      upiId: ''
    }
  });

  // Files State
  const [files, setFiles] = useState<MedicalFiles>({
    logo: undefined,
    banner: undefined,
    gallery: [],
    certificates: [],
    pharmacistPhoto: undefined,
    pharmacistGallery: []
  });

  // Step Configuration
  const steps = [
    { id: 'basic', title: 'Basic Information', description: 'Store Name, Email, Phone' },
    { id: 'address', title: 'Address Details', description: 'Location & Address' },
    { id: 'medical', title: 'Medical Store Details', description: 'License & Store Info' },
    { id: 'media', title: 'Media & Documents', description: 'Logo & Gallery' }
  ];

  // Fetch Specializations
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        const data = await getSpecializations();
        setSpecializations(data || []);
        
        // Check if we're using fallback data (offline mode)
        // Fallback data has exactly 9 items with specific IDs
        const isUsingFallback = data && data.length === 9 && 
          data.some(item => item._id === "674c36d4ab97b08f1bcdb402");
        
        setIsOfflineMode(isUsingFallback);
      } catch (error) {
        console.error('Error fetching specializations:', error);
        setIsOfflineMode(true);
      }
    };

    fetchSpecializations();
  }, []);

  // Update Form Data
  const updateFormData = (field: string, value: any) => {
    setFormData(prev => {
      if (field.includes('.')) {
        const keys = field.split('.');
        const updated = { ...prev };
        let current: any = updated;
        
        for (let i = 0; i < keys.length - 1; i++) {
          current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
        
        return updated;
      }
      return { ...prev, [field]: value };
    });
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // Validate Current Step
  const validateStep = (step: number): boolean => {
    const newErrors: ValidationErrors = {};

    switch (step) {
      case 0: // Basic Information
        if (!formData.name.trim()) newErrors.name = 'Store name is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        if (!/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = 'Invalid email format';
        if (!formData.password || formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
        if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
        if (!/^[6-9]\d{9}$/.test(formData.phone)) newErrors.phone = 'Invalid phone number';
        break;

      case 1: // Address Details
        if (!formData.address.street.trim()) newErrors['address.street'] = 'Street address is required';
        if (!formData.address.district.trim()) newErrors['address.district'] = 'District is required';
        if (!formData.address.state.trim()) newErrors['address.state'] = 'State is required';
        if (!formData.address.pincode.trim()) newErrors['address.pincode'] = 'Pincode is required';
        if (!/^\d{6}$/.test(formData.address.pincode)) newErrors['address.pincode'] = 'Invalid pincode';
        break;

      case 2: // Medical Details
        if (!formData.medicalDetails.licenseNumber.trim()) newErrors.licenseNumber = 'License number is required';
        if (!formData.medicalDetails.drugLicenseNumber.trim()) newErrors.drugLicenseNumber = 'Drug license number is required';
        if (!formData.medicalDetails.pharmacist.name.trim()) newErrors.pharmacistName = 'Pharmacist name is required';
        if (!formData.medicalDetails.pharmacist.registrationNumber.trim()) newErrors.pharmacistRegistration = 'Pharmacist registration number is required';
        break;

      default:
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle Next Step
  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  // Handle Previous Step
  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  // Submit Form
  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    // Validate Terms and Conditions acceptance
    if (!termsAccepted) {
      setErrors(prev => ({ ...prev, terms: 'You must accept the Terms & Conditions to register' }));
      toast?.error('Terms Required', 'Please read and accept the Terms & Conditions to continue');
      return;
    }

    setLoading(true);
    try {
      // Create FormData
      const submitData = new FormData();
      
      // Add text fields
      submitData.append('name', formData.name);
      submitData.append('email', formData.email);
      submitData.append('password', formData.password);
      submitData.append('phone', formData.phone);
      submitData.append('role', formData.role);
      
      if (formData.whatsappNumber) submitData.append('whatsappNumber', formData.whatsappNumber);
      if (formData.description) submitData.append('description', formData.description);
      if (formData.website) submitData.append('website', formData.website);

      // Add address
      Object.entries(formData.address).forEach(([key, value]) => {
        if (value) submitData.append(`address[${key}]`, value);
      });

      // Add geo location
      if (formData.geoLocation) {
        submitData.append('geoLocation[type]', formData.geoLocation.type);
        submitData.append('geoLocation[coordinates][0]', formData.geoLocation.coordinates[0].toString());
        submitData.append('geoLocation[coordinates][1]', formData.geoLocation.coordinates[1].toString());
        if (formData.geoLocation.formattedAddress) {
          submitData.append('geoLocation[formattedAddress]', formData.geoLocation.formattedAddress);
        }
      }

      // Add contact numbers
      formData.contactNumbers.forEach((contact, index) => {
        submitData.append(`contactNumbers[${index}][type]`, contact.type);
        submitData.append(`contactNumbers[${index}][number]`, contact.number);
        submitData.append(`contactNumbers[${index}][isActive]`, contact.isActive.toString());
      });

      // Add business hours
      Object.entries(formData.businessHours).forEach(([key, value]) => {
        if (key === 'is24Hours' || key === 'timezone') {
          submitData.append(`businessHours[${key}]`, value.toString());
        } else if (typeof value === 'object') {
          Object.entries(value).forEach(([dayKey, dayValue]) => {
            submitData.append(`businessHours[${key}][${dayKey}]`, dayValue.toString());
          });
        }
      });

      // Add social links
      if (formData.socialLinks) {
        Object.entries(formData.socialLinks).forEach(([key, value]) => {
          if (value) submitData.append(`socialLinks[${key}]`, value);
        });
      }

      // Add medical details
      const medicalDetails = formData.medicalDetails;
      submitData.append('medicalDetails[licenseNumber]', medicalDetails.licenseNumber);
      submitData.append('medicalDetails[drugLicenseNumber]', medicalDetails.drugLicenseNumber);
      if (medicalDetails.gstNumber) submitData.append('medicalDetails[gstNumber]', medicalDetails.gstNumber);
      submitData.append('medicalDetails[establishedYear]', medicalDetails.establishedYear.toString());
      submitData.append('medicalDetails[storeType]', medicalDetails.storeType);

      // Add pharmacist details
      submitData.append('medicalDetails[pharmacist][name]', medicalDetails.pharmacist.name);
      submitData.append('medicalDetails[pharmacist][registrationNumber]', medicalDetails.pharmacist.registrationNumber);
      medicalDetails.pharmacist.degrees.forEach((degree, index) => {
        submitData.append(`medicalDetails[pharmacist][degrees][${index}]`, degree);
      });

      // Add services
      medicalDetails.services.forEach((service, index) => {
        submitData.append(`medicalDetails[services][${index}][name]`, service.name);
        submitData.append(`medicalDetails[services][${index}][isAvailable]`, service.isAvailable.toString());
      });

      // Add delivery details
      submitData.append('medicalDetails[deliveryAvailable]', medicalDetails.deliveryAvailable.toString());
      if (medicalDetails.deliveryRadius) submitData.append('medicalDetails[deliveryRadius]', medicalDetails.deliveryRadius.toString());
      if (medicalDetails.freeDeliveryAbove) submitData.append('medicalDetails[freeDeliveryAbove]', medicalDetails.freeDeliveryAbove.toString());
      if (medicalDetails.deliveryCharges) submitData.append('medicalDetails[deliveryCharges]', medicalDetails.deliveryCharges.toString());

      // Add specialties
      medicalDetails.specialties.forEach((specialty, index) => {
        submitData.append(`medicalDetails[specialties][${index}]`, specialty);
      });

      // Add brands
      medicalDetails.brandsAvailable.forEach((brand, index) => {
        submitData.append(`medicalDetails[brandsAvailable][${index}]`, brand);
      });

      // Add payment modes
      medicalDetails.paymentModes.forEach((mode, index) => {
        submitData.append(`medicalDetails[paymentModes][${index}]`, mode);
      });

      // Add other medical details
      submitData.append('medicalDetails[genericMedicinesAvailable]', medicalDetails.genericMedicinesAvailable.toString());
      if (medicalDetails.discountPercentage) submitData.append('medicalDetails[discountPercentage]', medicalDetails.discountPercentage.toString());

      // Add financial details
      if (formData.coinAcceptancePercentage) {
        submitData.append('coinAcceptancePercentage', formData.coinAcceptancePercentage.toString());
      }

      if (formData.accountDetails) {
        Object.entries(formData.accountDetails).forEach(([key, value]) => {
          if (value) submitData.append(`accountDetails[${key}]`, value);
        });
      }

      // Add files
      if (files.logo) submitData.append('logo', files.logo);
      if (files.pharmacistPhoto) submitData.append('pharmacistPhoto', files.pharmacistPhoto);
      
      files.gallery.forEach((file) => {
        submitData.append('gallery', file);
      });
      
      files.certificates.forEach((file) => {
        submitData.append('certificates', file);
      });

      // Add pharmacist gallery photos
      files.pharmacistGallery.forEach((file, index) => {
        submitData.append('pharmacistGallery', file);
        console.log(`📷 Adding pharmacist gallery photo ${index + 1}:`, file.name);
      });

      // Submit using robust network utility
      try {
        console.log('🚀 Starting medical store registration...');
        console.log('📦 FormData fields being sent:');
        for (let pair of submitData.entries()) {
          if (pair[1] instanceof File) {
            console.log(`  ${pair[0]}: [File] ${pair[1].name} (${pair[1].size} bytes)`);
          } else {
            console.log(`  ${pair[0]}: ${pair[1]}`);
          }
        }
        
        const response = await apiPost('/auth/signup', submitData, {
          timeout: 60000, // 60 second timeout for file uploads
          retries: 1 // Retry once on each endpoint
        });

        const result = await response.json();
        
        console.log('✅ Registration successful:', result);
        
        // Show success toast and redirect to login page
        toast?.success(
          'Medical Store Registration Successful! 🎉', 
          'Your medical store has been registered successfully. Please login to access your dashboard.'
        );
        
        // Redirect to login page after successful registration
        setTimeout(() => {
          navigate('/login');
        }, 2000);
        
      } catch (error: any) {
        console.error('❌ Registration failed:', error);
        
        // Try to get error details from response
        if (error.response) {
          try {
            const errorData = await error.response.json();
            console.error('🔴 Backend Error Details:', errorData);
            
            if (errorData.errors && Array.isArray(errorData.errors)) {
              const validationErrors: ValidationErrors = {};
              errorData.errors.forEach((err: any) => {
                validationErrors[err.field] = err.message;
              });
              setErrors(validationErrors);
              
              const errorMessages = errorData.errors.map((e: any) => `${e.field}: ${e.message}`).join(', ');
              toast?.error('Validation Error', errorMessages);
              return;
            } else if (errorData.message) {
              // Handle specific error messages
              const message = errorData.message;
              
              if (message.includes('email already exists')) {
                setErrors({ email: 'This email is already registered. Please use a different email or login.' });
                toast?.error('Email Already Exists', 'This email is already registered');
              } else if (message.includes('phone number already exists')) {
                setErrors({ phone: 'This phone number is already registered. Please use a different number.' });
                toast?.error('Phone Already Exists', 'This phone number is already registered');
              } else {
                toast?.error('Registration Failed', message);
              }
              return;
            }
          } catch (jsonError) {
            console.error('Failed to parse error response:', jsonError);
          }
        }
        
        const errorInfo = classifyNetworkError(error);
        console.log(`Error type: ${errorInfo.type}, Action: ${errorInfo.suggestedAction}`);
        
        let userMessage = 'Registration failed. ';
        
        switch (errorInfo.type) {
          case 'ssl':
            userMessage += 'SSL certificate issue detected. We tried alternative secure connections.';
            break;
          case 'timeout':
            userMessage += 'Request timed out. Please check your internet connection and try again.';
            break;
          case 'network':
            userMessage += 'Network connectivity issue. Please check your internet connection.';
            break;
          case 'server':
            userMessage += 'Server is temporarily unavailable. Please try again in a few moments.';
            break;
          default:
            userMessage += error.message || 'Please check your information and try again.';
        }
        
        toast?.error('Registration Failed', userMessage);
      }

    } catch (error: any) {
      console.error('💥 Unexpected registration error:', error);
      toast?.error('Registration Error', 'An unexpected error occurred during registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Render Current Step Component
  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <BasicInformation
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );
      case 1:
        return (
          <AddressDetails
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );
      case 2:
        return (
          <MedicalDetails
            formData={formData}
            errors={errors}
            specializations={specializations}
            updateFormData={updateFormData}
            files={files}
            setFiles={setFiles}
          />
        );
      case 3:
        return (
          <MediaUpload
            files={files}
            setFiles={setFiles}
            errors={errors}
            termsAccepted={termsAccepted}
            setTermsAccepted={setTermsAccepted}
            setShowTermsModal={setShowTermsModal}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="medical-store-registration">
      <div className="medical-store-registration-container">
        {/* Header */}
        <div className="registration-header">
          <div className="header-content">
            <h1>Medical Store Registration</h1>
            <p>Complete all steps to register your medical store</p>
          </div>
          
          <div className="header-tools" style={{ position: 'relative' }}>
            {/* Temporarily disabled auto-testing to reduce console spam */}
            {/* <NetworkStatusIndicator enableAutoTest={false} /> */}
          </div>
        </div>

        {/* Offline Mode Notice */}
        {isOfflineMode && (
          <OfflineNotice
            message="Currently operating in offline mode. Using cached specialization data."
            type="info"
          />
        )}

        {/* Progress Steps */}
        <div className="steps-progress">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`step ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
            >
              <div className="step-number">{index + 1}</div>
              <div className="step-info">
                <div className="step-title">{step.title}</div>
                <div className="step-description">{step.description}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Form Content */}
        <div className="form-content">
          {renderStep()}
        </div>

        {/* Message Display */}
        {message && (
          <div className={`message ${message.includes('successful') || message.includes('🎉') ? 'success' : 'error'}`}>
            {message}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="form-navigation">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handlePrevious}
            disabled={currentStep === 0}
          >
            Previous
          </button>
          
          {currentStep === steps.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Submit Registration'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
            >
              Next
            </button>
          )}
        </div>
        
        {/* Login Link */}
        <div className="login-link" style={{ 
          textAlign: 'center', 
          marginTop: '20px', 
          paddingTop: '20px', 
          borderTop: '1px solid #eee' 
        }}>
          <p>Already have an account? <button 
            onClick={() => navigate('/login')} 
            className="link-button" 
            style={{ 
              background: 'none', 
              border: 'none', 
              color: '#007bff', 
              textDecoration: 'underline', 
              cursor: 'pointer' 
            }}
          >Login Here</button></p>
        </div>
      </div>

      {/* Terms and Conditions Modal */}
      <DoctorHospitalTerms
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        onAccept={() => {
          setTermsAccepted(true);
          setShowTermsModal(false);
        }}
        userType="medical"
      />
    </div>
  );
};

// Additional Component Implementations

interface MedicalDetailsProps {
  formData: MedicalStoreRegistrationData;
  errors: ValidationErrors;
  specializations: any[];
  updateFormData: (field: string, value: any) => void;
  files: MedicalFiles;
  setFiles: React.Dispatch<React.SetStateAction<MedicalFiles>>;
}

const MedicalDetails: React.FC<MedicalDetailsProps> = ({
  formData,
  errors,
  specializations,
  updateFormData,
  files,
  setFiles
}) => {
  const toggleService = (serviceName: string) => {
    const currentServices = formData.medicalDetails.services;
    const existingService = currentServices.find(s => s.name === serviceName);
    
    if (existingService) {
      const updatedServices = currentServices.map(s => 
        s.name === serviceName ? { ...s, isAvailable: !s.isAvailable } : s
      );
      updateFormData('medicalDetails.services', updatedServices);
    } else {
      const newServices = [...currentServices, { name: serviceName, isAvailable: true }];
      updateFormData('medicalDetails.services', newServices);
    }
  };

  const toggleBrand = (brand: string) => {
    const currentBrands = formData.medicalDetails.brandsAvailable;
    const updatedBrands = currentBrands.includes(brand)
      ? currentBrands.filter(b => b !== brand)
      : [...currentBrands, brand];
    
    updateFormData('medicalDetails.brandsAvailable', updatedBrands);
  };

  const togglePaymentMode = (mode: string) => {
    const currentModes = formData.medicalDetails.paymentModes;
    const updatedModes = currentModes.includes(mode)
      ? currentModes.filter(m => m !== mode)
      : [...currentModes, mode];
    
    updateFormData('medicalDetails.paymentModes', updatedModes);
  };

  const toggleSpecialty = (specialtyId: string) => {
    const currentSpecialties = formData.medicalDetails.specialties;
    const updatedSpecialties = currentSpecialties.includes(specialtyId)
      ? currentSpecialties.filter(id => id !== specialtyId)
      : [...currentSpecialties, specialtyId];
    
    updateFormData('medicalDetails.specialties', updatedSpecialties);
  };

  const addDegree = () => {
    const currentDegrees = formData.medicalDetails.pharmacist.degrees;
    const updatedDegrees = [...currentDegrees, ''];
    updateFormData('medicalDetails.pharmacist.degrees', updatedDegrees);
  };

  const updateDegree = (index: number, value: string) => {
    const currentDegrees = formData.medicalDetails.pharmacist.degrees;
    const updatedDegrees = currentDegrees.map((degree, i) => 
      i === index ? value : degree
    );
    updateFormData('medicalDetails.pharmacist.degrees', updatedDegrees);
  };

  const removeDegree = (index: number) => {
    const currentDegrees = formData.medicalDetails.pharmacist.degrees;
    const updatedDegrees = currentDegrees.filter((_, i) => i !== index);
    updateFormData('medicalDetails.pharmacist.degrees', updatedDegrees);
  };

  return (
    <div className="form-section">
      <h2>Medical Store Details</h2>

      {/* License Information */}
      <div className="medical-details-section">
        <h3>License Information</h3>
        <div className="license-info">
          <h4>📜 Required Licenses</h4>
          <p>Please ensure you have valid medical store and drug licenses before registration.</p>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="licenseNumber">Medical Store License Number *</label>
            <input
              type="text"
              id="licenseNumber"
              value={formData.medicalDetails.licenseNumber}
              onChange={(e) => updateFormData('medicalDetails.licenseNumber', e.target.value)}
              className={errors.licenseNumber ? 'error' : ''}
              placeholder="e.g., TS/MED/2019/67890"
            />
            {errors.licenseNumber && <span className="error-text">{errors.licenseNumber}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="drugLicenseNumber">Drug License Number *</label>
            <input
              type="text"
              id="drugLicenseNumber"
              value={formData.medicalDetails.drugLicenseNumber}
              onChange={(e) => updateFormData('medicalDetails.drugLicenseNumber', e.target.value)}
              className={errors.drugLicenseNumber ? 'error' : ''}
              placeholder="e.g., DL-TS-20C-67890"
            />
            {errors.drugLicenseNumber && <span className="error-text">{errors.drugLicenseNumber}</span>}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="gstNumber">GST Number</label>
            <input
              type="text"
              id="gstNumber"
              value={formData.medicalDetails.gstNumber || ''}
              onChange={(e) => updateFormData('medicalDetails.gstNumber', e.target.value)}
              placeholder="e.g., 36ABCDE1234F1Z5"
            />
          </div>

          <div className="form-group">
            <label htmlFor="storeType">Store Type</label>
            <select
              id="storeType"
              value={formData.medicalDetails.storeType}
              onChange={(e) => updateFormData('medicalDetails.storeType', e.target.value)}
            >
              {STORE_TYPES.map(type => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="establishedYear">Established Year</label>
            <input
              type="number"
              id="establishedYear"
              min="1900"
              max={new Date().getFullYear()}
              value={formData.medicalDetails.establishedYear}
              onChange={(e) => updateFormData('medicalDetails.establishedYear', parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Pharmacist Information */}
      <div className="pharmacist-section">
        <h3>Pharmacist Information</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="pharmacistName">Pharmacist Name *</label>
            <input
              type="text"
              id="pharmacistName"
              value={formData.medicalDetails.pharmacist.name}
              onChange={(e) => updateFormData('medicalDetails.pharmacist.name', e.target.value)}
              className={errors.pharmacistName ? 'error' : ''}
              placeholder="Enter pharmacist name"
            />
            {errors.pharmacistName && <span className="error-text">{errors.pharmacistName}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="pharmacistRegistration">Registration Number *</label>
            <input
              type="text"
              id="pharmacistRegistration"
              value={formData.medicalDetails.pharmacist.registrationNumber}
              onChange={(e) => updateFormData('medicalDetails.pharmacist.registrationNumber', e.target.value)}
              className={errors.pharmacistRegistration ? 'error' : ''}
              placeholder="e.g., PHM/TS/2019/12345"
            />
            {errors.pharmacistRegistration && <span className="error-text">{errors.pharmacistRegistration}</span>}
          </div>
        </div>

        <div className="degrees-section">
          <div className="section-header">
            <label>Degrees/Qualifications</label>
            <button type="button" onClick={addDegree} className="btn btn-sm">Add Degree</button>
          </div>
          
          {formData.medicalDetails.pharmacist.degrees.map((degree, index) => (
            <div key={index} className="degree-row">
              <select
                value={degree}
                onChange={(e) => updateDegree(index, e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="">Select Degree</option>
                {PHARMACIST_DEGREES.map(deg => (
                  <option key={deg} value={deg}>{deg}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => removeDegree(index)}
                className="btn btn-danger btn-xs"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {/* Pharmacist Photo Upload */}
        <div className="form-group">
          <label htmlFor="pharmacistPhoto">Pharmacist Profile Photo</label>
          <input
            type="file"
            id="pharmacistPhoto"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setFiles(prev => ({ ...prev, pharmacistPhoto: file }));
            }}
          />
          {files.pharmacistPhoto && (
            <p style={{ marginTop: '5px', color: '#28a745', fontSize: '0.9rem' }}>
              ✓ {files.pharmacistPhoto.name}
            </p>
          )}
        </div>

        {/* Pharmacist Photos Gallery */}
        <div className="form-group" style={{ marginTop: '1.5rem' }}>
          <label>📷 Pharmacist Photos Gallery</label>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.75rem' }}>
            Upload multiple photos for the pharmacist (max 10 photos)
          </p>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const newFiles = e.target.files;
              if (newFiles) {
                const filesArray = Array.from(newFiles).slice(0, 10);
                setFiles(prev => ({ 
                  ...prev, 
                  pharmacistGallery: [...prev.pharmacistGallery, ...filesArray].slice(0, 10)
                }));
              }
            }}
          />
          {files.pharmacistGallery.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
              gap: '0.5rem',
              marginTop: '0.75rem'
            }}>
              {files.pharmacistGallery.map((file, index) => (
                <div key={index} style={{ position: 'relative' }}>
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Pharmacist Gallery ${index + 1}`}
                    style={{
                      width: '80px',
                      height: '80px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '2px solid #e5e7eb'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFiles(prev => ({
                        ...prev,
                        pharmacistGallery: prev.pharmacistGallery.filter((_, i) => i !== index)
                      }));
                    }}
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: '#ef4444',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ✕
                  </button>
                  <span style={{
                    position: 'absolute',
                    bottom: '4px',
                    right: '4px',
                    background: '#3b82f6',
                    color: 'white',
                    fontSize: '0.625rem',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontWeight: '600'
                  }}>
                    {index + 1}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Specializations */}
      <div className="specializations-section">
        <h3>Medical Specializations</h3>
        <div className="services-grid">
          {specializations.map((specialty) => (
            <div key={specialty._id} className="service-item">
              <input
                type="checkbox"
                checked={formData.medicalDetails.specialties.includes(specialty._id)}
                onChange={() => toggleSpecialty(specialty._id)}
              />
              <label>{specialty.name}</label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface MediaUploadProps {
  files: MedicalFiles;
  setFiles: React.Dispatch<React.SetStateAction<MedicalFiles>>;
  errors: ValidationErrors;
  termsAccepted: boolean;
  setTermsAccepted: (value: boolean) => void;
  setShowTermsModal: (value: boolean) => void;
}

const MediaUpload: React.FC<MediaUploadProps> = ({
  files,
  setFiles,
  errors,
  termsAccepted,
  setTermsAccepted,
  setShowTermsModal
}) => {
  const handleFileChange = (field: keyof MedicalFiles, fileList: FileList | null) => {
    if (!fileList) return;
    
    if (field === 'gallery' || field === 'certificates') {
      setFiles(prev => ({
        ...prev,
        [field]: [...prev[field], ...Array.from(fileList)]
      }));
    } else {
      setFiles(prev => ({
        ...prev,
        [field]: fileList[0]
      }));
    }
  };

  const removeGalleryImage = (index: number) => {
    setFiles(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="form-section">
      <h2>📸 Media & Documents</h2>
      <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>Upload your store's logo and gallery images</p>

      {/* Logo Upload */}
      <div className="upload-section" style={{ marginBottom: '2rem' }}>
        <h3 style={{ color: '#374151', marginBottom: '1rem' }}>🏪 Store Logo</h3>
        <input
          type="file"
          id="logo-upload"
          accept="image/*"
          onChange={(e) => handleFileChange('logo', e.target.files)}
          style={{ display: 'none' }}
        />
        <label htmlFor="logo-upload" className="file-upload-area" style={{
          border: '2px dashed #d1d5db',
          borderRadius: '12px',
          padding: '2rem',
          textAlign: 'center',
          background: '#f9fafb',
          cursor: 'pointer',
          display: 'block'
        }}>
          {files.logo ? (
            <div>
              <img
                src={URL.createObjectURL(files.logo)}
                alt="Logo Preview"
                style={{ width: '150px', height: '150px', objectFit: 'contain', borderRadius: '8px' }}
              />
              <p style={{ color: '#10b981', marginTop: '0.5rem' }}>✓ {files.logo.name}</p>
            </div>
          ) : (
            <div>
              <span style={{ fontSize: '3rem' }}>🖼️</span>
              <p style={{ color: '#6b7280', marginTop: '0.5rem' }}>Click to upload logo</p>
              <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Recommended: 200x200px</p>
            </div>
          )}
        </label>
      </div>

      {/* Gallery Upload */}
      <div className="upload-section" style={{ marginBottom: '2rem' }}>
        <h3 style={{ color: '#374151', marginBottom: '1rem' }}>📷 Store Gallery</h3>
        <input
          type="file"
          id="gallery-upload"
          accept="image/*"
          multiple
          onChange={(e) => handleFileChange('gallery', e.target.files)}
          style={{ display: 'none' }}
        />
        <label htmlFor="gallery-upload" className="file-upload-area" style={{
          border: '2px dashed #d1d5db',
          borderRadius: '12px',
          padding: '2rem',
          textAlign: 'center',
          background: '#f9fafb',
          cursor: 'pointer',
          display: 'block'
        }}>
          <span style={{ fontSize: '3rem' }}>📸</span>
          <p style={{ color: '#6b7280', marginTop: '0.5rem' }}>Click to upload gallery images</p>
          <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>You can select multiple images</p>
        </label>
        {files.gallery.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
            gap: '1rem',
            marginTop: '1rem'
          }}>
            {files.gallery.map((file, index) => (
              <div key={index} style={{ position: 'relative' }}>
                <img
                  src={URL.createObjectURL(file)}
                  alt={`Gallery ${index + 1}`}
                  style={{
                    width: '100px',
                    height: '100px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '2px solid #e5e7eb'
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeGalleryImage(index)}
                  style={{
                    position: 'absolute',
                    top: '-8px',
                    right: '-8px',
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: '#ef4444',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Terms and Conditions */}
      <div className="terms-section" style={{ marginTop: '2rem' }}>
        <h3 style={{ color: '#374151', marginBottom: '1rem' }}>📋 Terms and Conditions</h3>
        <label className="checkbox-item terms-checkbox" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '1rem',
          border: errors.terms ? '2px solid #ef4444' : '2px solid #10b981',
          borderRadius: '12px',
          background: '#f0fdf4',
          cursor: 'pointer'
        }}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => {
              if (!termsAccepted) {
                setShowTermsModal(true);
              } else {
                setTermsAccepted(e.target.checked);
              }
            }}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <span style={{ color: '#374151' }}>
            I have read and agree to the{' '}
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
                color: '#059669',
                fontWeight: '600',
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0
              }}
            >
              Terms and Conditions and Privacy Policy
            </button>
          </span>
        </label>
        {errors.terms && <span className="error-message" style={{ color: '#ef4444', marginTop: '0.5rem', display: 'block' }}>{errors.terms}</span>}
      </div>
    </div>
  );
};

export default MedicalStoreRegistration;