import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/NotificationContext';
import './ClinicRegistration.css';
import { getSpecializations } from '../services/specializationAPI';
import { apiPost, classifyNetworkError } from '../utils/networkUtils';
import type {
  ClinicRegistrationData,
  ClinicFiles,
  ValidationErrors,
  ContactNumber,
  Doctor,
  Service
} from '../types/clinicRegistration';

// Individual Step Components
interface BasicInformationProps {
  formData: ClinicRegistrationData;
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
          <label htmlFor="name">Clinic Name *</label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => updateFormData('name', e.target.value)}
            className={errors.name ? 'error' : ''}
            placeholder="Enter clinic name"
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
            placeholder="Brief description of your clinic"
            rows={3}
          />
        </div>
      </div>
    </div>
  );
};

// Sub-components
import BasicInformation from '../components/clinic-registration/BasicInformation';
import AddressDetails from '../components/clinic-registration/AddressDetails';
import ContactAndHours from '../components/clinic-registration/ContactAndHours';
import ClinicDetails from '../components/clinic-registration/ClinicDetails';
import DoctorsAndServices from '../components/clinic-registration/DoctorsAndServices';
import FilesUpload from '../components/clinic-registration/FilesUpload';
import AccountDetails from '../components/clinic-registration/AccountDetails';

const ClinicRegistration: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Form Data State
  const [formData, setFormData] = useState<ClinicRegistrationData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'clinic',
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
      monday: { open: '09:00', close: '18:00', isClosed: false },
      tuesday: { open: '09:00', close: '18:00', isClosed: false },
      wednesday: { open: '09:00', close: '18:00', isClosed: false },
      thursday: { open: '09:00', close: '18:00', isClosed: false },
      friday: { open: '09:00', close: '18:00', isClosed: false },
      saturday: { open: '09:00', close: '14:00', isClosed: false },
      sunday: { open: '10:00', close: '14:00', isClosed: false },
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
    clinicDetails: {
      clinicType: '',
      registrationNumber: '',
      establishedYear: new Date().getFullYear(),
      specialties: [],
      doctors: [],
      services: [],
      facilities: [],
      homeVisitAvailable: false,
      homeVisitCharges: 0,
      onlineConsultation: false,
      onlineConsultationFee: 0,
      insuranceAccepted: [],
      paymentModes: ['Cash']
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
  const [files, setFiles] = useState<ClinicFiles>({
    logo: undefined,
    banner: undefined,
    gallery: [],
    certificates: [],
    doctorPhotos: {}
  });

  // Step Configuration
  const steps = [
    { id: 'basic', title: 'Basic Information', description: 'Name, Email, Phone' },
    { id: 'address', title: 'Address Details', description: 'Location & Address' },
    { id: 'contact', title: 'Contact & Hours', description: 'Business Hours & Contacts' },
    { id: 'clinic', title: 'Clinic Details', description: 'Clinic Type & Facilities' },
    { id: 'doctors', title: 'Doctors & Services', description: 'Staff & Services' },
    { id: 'files', title: 'Files Upload', description: 'Images & Certificates' },
    { id: 'account', title: 'Account Details', description: 'Payment & Bank Details' }
  ];

  // Fetch Specializations
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        const data = await getSpecializations();
        setSpecializations(data || []);
      } catch (error) {
        console.error('Error fetching specializations:', error);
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
        if (!formData.name.trim()) newErrors.name = 'Clinic name is required';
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

      case 2: // Contact & Hours
        if (formData.contactNumbers.length === 0) newErrors.contactNumbers = 'At least one contact number is required';
        formData.contactNumbers.forEach((contact, index) => {
          if (!contact.number.trim()) newErrors[`contact_${index}`] = 'Contact number is required';
        });
        break;

      case 3: // Clinic Details
        if (!formData.clinicDetails.clinicType) newErrors.clinicType = 'Clinic type is required';
        if (!formData.clinicDetails.registrationNumber.trim()) newErrors.registrationNumber = 'Registration number is required';
        if (formData.clinicDetails.specialties.length === 0) newErrors.specialties = 'At least one specialty is required';
        break;

      case 4: // Doctors & Services
        if (formData.clinicDetails.doctors.length === 0) newErrors.doctors = 'At least one doctor is required';
        if (formData.clinicDetails.services.length === 0) newErrors.services = 'At least one service is required';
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
      
      if (formData.description) submitData.append('description', formData.description);
      if (formData.website) submitData.append('website', formData.website);

      // Add address
      Object.entries(formData.address).forEach(([key, value]) => {
        if (value) submitData.append(`address.${key}`, value);
      });

      // Add geo location
      if (formData.geoLocation) {
        submitData.append('geoLocation.type', formData.geoLocation.type);
        submitData.append('geoLocation.coordinates', JSON.stringify(formData.geoLocation.coordinates));
        if (formData.geoLocation.formattedAddress) {
          submitData.append('geoLocation.formattedAddress', formData.geoLocation.formattedAddress);
        }
      }

      // Add contact numbers
      submitData.append('contactNumbers', JSON.stringify(formData.contactNumbers));

      // Add business hours
      submitData.append('businessHours', JSON.stringify(formData.businessHours));

      // Add social links
      if (formData.socialLinks) {
        Object.entries(formData.socialLinks).forEach(([key, value]) => {
          if (value) submitData.append(`socialLinks.${key}`, value);
        });
      }

      // Add clinic details
      Object.entries(formData.clinicDetails).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          submitData.append(`clinicDetails.${key}`, JSON.stringify(value));
        } else if (typeof value === 'boolean' || typeof value === 'number') {
          submitData.append(`clinicDetails.${key}`, value.toString());
        } else if (value) {
          submitData.append(`clinicDetails.${key}`, value);
        }
      });

      // Add financial details
      if (formData.coinAcceptancePercentage) {
        submitData.append('coinAcceptancePercentage', formData.coinAcceptancePercentage.toString());
      }

      if (formData.accountDetails) {
        Object.entries(formData.accountDetails).forEach(([key, value]) => {
          if (value) submitData.append(`accountDetails.${key}`, value);
        });
      }

      // Add files
      if (files.logo) submitData.append('logo', files.logo);
      if (files.banner) submitData.append('banner', files.banner);
      
      files.gallery.forEach((file) => {
        submitData.append(`gallery`, file);
      });
      
      files.certificates.forEach((file) => {
        submitData.append(`certificates`, file);
      });

      Object.entries(files.doctorPhotos).forEach(([doctorIndex, file]) => {
        submitData.append(`doctorPhotos.${doctorIndex}`, file);
      });

      // Submit using robust network utility
      try {
        console.log('🚀 Starting clinic registration...');
        
        const response = await apiPost('/auth/signup', submitData, {
          timeout: 20000, // 20 second timeout
          retries: 2 // Retry twice on each endpoint
        });

        const result = await response.json();
        
        console.log('✅ Registration successful:', result);
        
        // Show success toast and redirect to login page
        toast?.success(
          'Clinic Registration Successful! 🎉', 
          'Your clinic has been registered successfully. Please login to access your dashboard.'
        );
        
        // Redirect to login page after successful registration
        setTimeout(() => {
          navigate('/login');
        }, 2000);
        
      } catch (error: any) {
        console.error('❌ Registration failed:', error);
        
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
          <ContactAndHours
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );
      case 3:
        return (
          <ClinicDetails
            formData={formData}
            errors={errors}
            specializations={specializations}
            updateFormData={updateFormData}
          />
        );
      case 4:
        return (
          <DoctorsAndServices
            formData={formData}
            errors={errors}
            specializations={specializations}
            updateFormData={updateFormData}
          />
        );
      case 5:
        return (
          <FilesUpload
            files={files}
            setFiles={setFiles}
            errors={errors}
          />
        );
      case 6:
        return (
          <AccountDetails
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="clinic-registration">
      <div className="clinic-registration-container">
        {/* Header */}
        <div className="registration-header">
          <h1>Clinic Registration</h1>
          <p>Complete all steps to register your clinic</p>
        </div>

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
      </div>
    </div>
  );
};

export default ClinicRegistration;