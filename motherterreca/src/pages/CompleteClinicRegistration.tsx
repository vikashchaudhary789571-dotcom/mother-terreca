import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/NotificationContext';
import './ClinicRegistration.css';
import { getSpecializations } from '../services/specializationAPI';
import type {
  ClinicRegistrationData,
  ClinicFiles,
  ValidationErrors,
  ContactNumber,
  Doctor,
  Service
} from '../types/clinicRegistration';

// Complete Clinic Registration Component matching CURL API
const CompleteClinicRegistration: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Complete form data structure matching CURL API exactly
  const [formData, setFormData] = useState<ClinicRegistrationData>({
    // Basic Information
    name: '',
    email: '',
    password: '',
    phone: '',
    whatsappNumber: '',
    role: 'clinic',
    description: '',
    website: '',

    // Address Information
    address: {
      street: '',
      landmark: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India'
    },

    // Geo Location
    geoLocation: {
      type: 'Point',
      coordinates: [0, 0],
      formattedAddress: ''
    },

    // Contact Numbers
    contactNumbers: [
      { type: 'primary', number: '', isActive: true }
    ],

    // Business Hours
    businessHours: {
      monday: { open: '09:00 AM', close: '08:00 PM', isClosed: false },
      tuesday: { open: '09:00 AM', close: '08:00 PM', isClosed: false },
      wednesday: { open: '09:00 AM', close: '08:00 PM', isClosed: false },
      thursday: { open: '09:00 AM', close: '08:00 PM', isClosed: false },
      friday: { open: '09:00 AM', close: '08:00 PM', isClosed: false },
      saturday: { open: '09:00 AM', close: '05:00 PM', isClosed: false },
      sunday: { open: '10:00 AM', close: '02:00 PM', isClosed: false },
      is24Hours: false,
      timezone: 'Asia/Kolkata'
    },

    // Social Links
    socialLinks: {
      facebook: '',
      instagram: '',
      twitter: '',
      linkedin: '',
      youtube: ''
    },

    // Clinic Details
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

    // Account Details
    accountDetails: {
      bankName: '',
      accountNumber: '',
      accountHolderName: '',
      ifscCode: '',
      branchName: '',
      accountType: '',
      panNumber: '',
      gstNumber: ''
    },

    coinAcceptancePercentage: 0
  });

  // Files state for uploads
  const [files, setFiles] = useState<ClinicFiles>({
    logo: undefined,
    banner: undefined,
    gallery: [],
    certificates: [],
    doctorPhotos: {}
  });

  // Steps configuration
  const steps = [
    { id: 0, title: 'Basic Information', description: 'Clinic name, email, phone' },
    { id: 1, title: 'Address Details', description: 'Location and geo-coordinates' },
    { id: 2, title: 'Contact & Hours', description: 'Business hours and contact numbers' },
    { id: 3, title: 'Clinic Information', description: 'Type, registration, specialties' },
    { id: 4, title: 'Doctors Management', description: 'Add doctors with details' },
    { id: 5, title: 'Services & Facilities', description: 'Services offered and facilities' },
    { id: 6, title: 'Account Details', description: 'Banking and payment information' },
    { id: 7, title: 'Media & Documents', description: 'Upload photos and certificates' }
  ];

  // Load specializations on component mount
  useEffect(() => {
    const loadSpecializations = async () => {
      try {
        const data = await getSpecializations();
        setSpecializations(data);
      } catch (error) {
        console.error('Error loading specializations:', error);
      }
    };
    loadSpecializations();
  }, []);

  // Update form data helper
  const updateFormData = (field: string, value: any) => {
    setFormData(prev => {
      const keys = field.split('.');
      if (keys.length === 1) {
        return { ...prev, [field]: value };
      } else if (keys.length === 2) {
        return {
          ...prev,
          [keys[0]]: {
            ...prev[keys[0] as keyof ClinicRegistrationData],
            [keys[1]]: value
          }
        };
      } else if (keys.length === 3) {
        return {
          ...prev,
          [keys[0]]: {
            ...prev[keys[0] as keyof ClinicRegistrationData],
            [keys[1]]: {
              ...(prev[keys[0] as keyof ClinicRegistrationData] as any)[keys[1]],
              [keys[2]]: value
            }
          }
        };
      }
      return prev;
    });
  };

  // Validation function
  const validateCurrentStep = (): boolean => {
    const newErrors: ValidationErrors = {};

    switch (currentStep) {
      case 0: // Basic Information
        if (!formData.name.trim()) newErrors.name = 'Clinic name is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        if (!formData.password.trim()) newErrors.password = 'Password is required';
        if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
        break;
      
      case 1: // Address Details
        if (!formData.address.street.trim()) newErrors.street = 'Street address is required';
        if (!formData.address.district.trim()) newErrors.district = 'District is required';
        if (!formData.address.state.trim()) newErrors.state = 'State is required';
        if (!formData.address.pincode.trim()) newErrors.pincode = 'Pincode is required';
        break;
      
      case 3: // Clinic Information
        if (!formData.clinicDetails.clinicType) newErrors.clinicType = 'Clinic type is required';
        if (!formData.clinicDetails.registrationNumber.trim()) newErrors.registrationNumber = 'Registration number is required';
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Navigation handlers
  const handleNext = () => {
    if (validateCurrentStep()) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  // Submit function matching CURL API exactly
  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;

    setLoading(true);
    
    try {
      // Create FormData for multipart upload matching CURL exactly
      const formDataToSend = new FormData();
      
      // Basic fields (matching CURL order)
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('password', formData.password);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('role', 'clinic');
      if (formData.description) formDataToSend.append('description', formData.description);
      if (formData.website) formDataToSend.append('website', formData.website);

      // Address fields
      formDataToSend.append('address[street]', formData.address.street);
      if (formData.address.landmark) formDataToSend.append('address[landmark]', formData.address.landmark);
      formDataToSend.append('address[district]', formData.address.district);
      formDataToSend.append('address[state]', formData.address.state);
      formDataToSend.append('address[pincode]', formData.address.pincode);
      formDataToSend.append('address[country]', formData.address.country);

      // GeoLocation fields
      if (formData.geoLocation && (formData.geoLocation.coordinates[0] !== 0 || formData.geoLocation.coordinates[1] !== 0)) {
        formDataToSend.append('geoLocation[type]', 'Point');
        formDataToSend.append('geoLocation[coordinates][0]', formData.geoLocation.coordinates[0].toString());
        formDataToSend.append('geoLocation[coordinates][1]', formData.geoLocation.coordinates[1].toString());
        if (formData.geoLocation.formattedAddress) {
          formDataToSend.append('geoLocation[formattedAddress]', formData.geoLocation.formattedAddress);
        }
      }

      // Contact numbers
      formData.contactNumbers.forEach((contact, index) => {
        formDataToSend.append(`contactNumbers[${index}][type]`, contact.type);
        formDataToSend.append(`contactNumbers[${index}][number]`, contact.number);
        formDataToSend.append(`contactNumbers[${index}][isActive]`, contact.isActive.toString());
      });

      // Business hours
      Object.entries(formData.businessHours).forEach(([day, schedule]) => {
        if (typeof schedule === 'object' && schedule !== null && 'open' in schedule) {
          formDataToSend.append(`businessHours[${day}][open]`, schedule.open);
          formDataToSend.append(`businessHours[${day}][close]`, schedule.close);
          formDataToSend.append(`businessHours[${day}][isClosed]`, schedule.isClosed.toString());
        }
      });
      formDataToSend.append('businessHours[is24Hours]', formData.businessHours.is24Hours.toString());
      formDataToSend.append('businessHours[timezone]', formData.businessHours.timezone);

      // Social links
      if (formData.socialLinks) {
        Object.entries(formData.socialLinks).forEach(([platform, url]) => {
          if (url) formDataToSend.append(`socialLinks[${platform}]`, url);
        });
      }

      // Clinic details
      formDataToSend.append('clinicDetails[clinicType]', formData.clinicDetails.clinicType);
      formDataToSend.append('clinicDetails[registrationNumber]', formData.clinicDetails.registrationNumber);
      formDataToSend.append('clinicDetails[establishedYear]', formData.clinicDetails.establishedYear.toString());
      formDataToSend.append('clinicDetails[homeVisitAvailable]', formData.clinicDetails.homeVisitAvailable.toString());
      if (formData.clinicDetails.homeVisitCharges) {
        formDataToSend.append('clinicDetails[homeVisitCharges]', formData.clinicDetails.homeVisitCharges.toString());
      }
      formDataToSend.append('clinicDetails[onlineConsultation]', formData.clinicDetails.onlineConsultation.toString());
      if (formData.clinicDetails.onlineConsultationFee) {
        formDataToSend.append('clinicDetails[onlineConsultationFee]', formData.clinicDetails.onlineConsultationFee.toString());
      }

      // Specialties (CRITICAL: Was missing - backend expects ObjectId array)
      formData.clinicDetails.specialties.forEach((specialtyId, index) => {
        formDataToSend.append(`clinicDetails[specialties][${index}]`, specialtyId);
      });

      // Doctors
      formData.clinicDetails.doctors.forEach((doctor, index) => {
        formDataToSend.append(`clinicDetails[doctors][${index}][name]`, doctor.name);
        formDataToSend.append(`clinicDetails[doctors][${index}][phone]`, doctor.phone);
        formDataToSend.append(`clinicDetails[doctors][${index}][designation]`, doctor.designation);
        // CRITICAL: Add doctor specialization (was missing - backend expects ObjectId ref)
        if (doctor.specialization) {
          formDataToSend.append(`clinicDetails[doctors][${index}][specialization]`, doctor.specialization);
        }
        doctor.degrees.forEach((degree, degreeIndex) => {
          formDataToSend.append(`clinicDetails[doctors][${index}][degrees][${degreeIndex}]`, degree);
        });
        formDataToSend.append(`clinicDetails[doctors][${index}][experience]`, doctor.experience.toString());
        formDataToSend.append(`clinicDetails[doctors][${index}][consultationFee]`, doctor.consultationFee.toString());
        doctor.availableDays.forEach((day, dayIndex) => {
          formDataToSend.append(`clinicDetails[doctors][${index}][availableDays][${dayIndex}]`, day);
        });
        formDataToSend.append(`clinicDetails[doctors][${index}][timings][from]`, doctor.timings.from);
        formDataToSend.append(`clinicDetails[doctors][${index}][timings][to]`, doctor.timings.to);
        formDataToSend.append(`clinicDetails[doctors][${index}][isActive]`, doctor.isActive.toString());
      });

      // Services
      formData.clinicDetails.services.forEach((service, index) => {
        formDataToSend.append(`clinicDetails[services][${index}][name]`, service.name);
        formDataToSend.append(`clinicDetails[services][${index}][description]`, service.description);
        formDataToSend.append(`clinicDetails[services][${index}][price]`, service.price.toString());
      });

      // Facilities, insurance, payment modes
      formData.clinicDetails.facilities.forEach((facility, index) => {
        formDataToSend.append(`clinicDetails[facilities][${index}]`, facility);
      });
      formData.clinicDetails.insuranceAccepted.forEach((insurance, index) => {
        formDataToSend.append(`clinicDetails[insuranceAccepted][${index}]`, insurance);
      });
      formData.clinicDetails.paymentModes.forEach((mode, index) => {
        formDataToSend.append(`clinicDetails[paymentModes][${index}]`, mode);
      });

      // Account details
      Object.entries(formData.accountDetails).forEach(([key, value]) => {
        if (value) formDataToSend.append(`accountDetails[${key}]`, value);
      });

      // Coin acceptance percentage (CRITICAL: Was missing - field exists in state but not sent)
      if (formData.coinAcceptancePercentage !== undefined) {
        formDataToSend.append('coinAcceptancePercentage', formData.coinAcceptancePercentage.toString());
      }

      // File uploads
      if (files.logo) formDataToSend.append('logo', files.logo);
      if (files.banner) formDataToSend.append('banner', files.banner);
      
      files.gallery.forEach((file) => {
        formDataToSend.append('gallery', file);
      });
      
      files.certificates.forEach((file) => {
        formDataToSend.append('certificates', file);
      });

      Object.entries(files.doctorPhotos).forEach(([index, file]) => {
        formDataToSend.append(`doctorPhoto${index}`, file);
      });

      // Submit to API endpoint
      console.log('🚀 Submitting clinic registration...');
      const response = await fetch('https://nk4.soarasf.com/api/auth/signup', {
        method: 'POST',
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Registration failed');
      }

      toast?.success('Registration Successful!', 'Your clinic has been registered successfully!');
      
      // Navigate to login after successful registration
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (error: any) {
      console.error('Registration error:', error);
      toast?.error('Registration Failed', error.message || 'Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Render step content
  const renderStep = () => {
    // This will be implemented with individual step components
    return (
      <div className="step-placeholder">
        <h3>Step {currentStep + 1}: {steps[currentStep].title}</h3>
        <p>{steps[currentStep].description}</p>
        <p>Step content will be implemented...</p>
      </div>
    );
  };

  return (
    <div className="clinic-registration">
      <div className="clinic-registration-container">
        {/* Header */}
        <div className="registration-header">
          <h1>Complete Clinic Registration</h1>
          <p>Register your clinic with comprehensive details</p>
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
              {loading ? 'Registering...' : 'Complete Registration'}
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

export default CompleteClinicRegistration;