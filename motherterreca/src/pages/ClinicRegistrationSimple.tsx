import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/NotificationContext';
import './ClinicRegistration.css';
import { getSpecializations } from '../services/specializationAPI';
import { apiPost, classifyNetworkError } from '../utils/networkUtils';
import DoctorHospitalTerms from '../components/shared/DoctorHospitalTerms';
import type {
  ClinicRegistrationData,
  ClinicFiles,
  ValidationErrors
} from '../types/clinicRegistration';

const ClinicRegistration: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Terms and Conditions Modal
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Constants
  const CLINIC_TYPES = [
    { id: 'dental', name: 'Dental Clinic' },
    { id: 'eye', name: 'Eye Clinic' },
    { id: 'skin', name: 'Dermatology Clinic' },
    { id: 'pediatric', name: 'Pediatric Clinic' },
    { id: 'gynecology', name: 'Gynecology Clinic' },
    { id: 'orthopedic', name: 'Orthopedic Clinic' },
    { id: 'general', name: 'General Clinic' },
    { id: 'cardiac', name: 'Cardiac Clinic' },
    { id: 'neuro', name: 'Neuro Clinic' },
    { id: 'oncology', name: 'Oncology Clinic' }
  ];

  const CLINIC_FACILITIES = [
    'Digital X-Ray', 'Ultrasound', 'ECG Machine', 'Laboratory', 'Pharmacy',
    'Sterilization Equipment', 'Emergency Services', 'Waiting Area', 
    'Parking Facility', 'Wi-Fi', 'Air Conditioning', 'Wheelchair Access',
    'Online Booking', 'Home Visit Service'
  ];

  const PAYMENT_MODES = [
    'Cash', 'Card', 'UPI', 'Net Banking', 'EMI', 'Insurance',
    'Paytm', 'PhonePe', 'Google Pay', 'Cheque'
  ];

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
      { type: 'primary', number: '', isActive: true },
      { type: 'whatsapp', number: '', isActive: true },
      { type: 'landline', number: '', isActive: true }
    ],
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
      branchName: '',
      accountType: 'Current',
      panNumber: '',
      gstNumber: ''
    }
  });

  const INSURANCE_COMPANIES = [
    'Bajaj Allianz', 'HDFC ERGO', 'Star Health', 'ICICI Lombard', 
    'New India Assurance', 'Oriental Insurance', 'United India Insurance',
    'National Insurance', 'Reliance General', 'Tata AIG', 'SBI General'
  ];

  const ACCOUNT_TYPES = ['Savings', 'Current'];

  const CONTACT_TYPES = ['primary', 'whatsapp', 'landline', 'emergency'];

  const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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
    { id: 'contact', title: 'Contact & Hours', description: 'Contact Numbers & Business Hours' },
    { id: 'social', title: 'Social Links', description: 'Social Media Links' },
    { id: 'clinic', title: 'Clinic Details', description: 'Type & Specializations' },
    { id: 'doctors', title: 'Doctors Management', description: 'Add Clinic Doctors' },
    { id: 'services', title: 'Services & Facilities', description: 'Services & Facilities' },
    { id: 'account', title: 'Account Details', description: 'Banking & Financial Info' },
    { id: 'files', title: 'Upload Files', description: 'Logo, Banner & Documents' },
    { id: 'submit', title: 'Submit', description: 'Review & Submit' }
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
    console.log('🔧 Updating field:', field, 'with value:', value);
    
    setFormData(prev => {
      if (field.includes('.')) {
        const keys = field.split('.');
        const updated = { ...prev };
        
        // Handle nested objects properly
        if (keys[0] === 'address') {
          updated.address = { ...prev.address, [keys[1]]: value };
        } else if (keys[0] === 'geoLocation') {
          if (keys[1] === 'coordinates') {
            updated.geoLocation = { 
              type: 'Point',
              coordinates: value as [number, number],
              formattedAddress: prev.geoLocation?.formattedAddress || ''
            };
          } else {
            updated.geoLocation = { 
              type: 'Point',
              coordinates: prev.geoLocation?.coordinates || [0, 0],
              formattedAddress: prev.geoLocation?.formattedAddress || '',
              [keys[1]]: value 
            };
          }
        } else if (keys[0] === 'socialLinks') {
          updated.socialLinks = { ...prev.socialLinks, [keys[1]]: value };
        } else if (keys[0] === 'clinicDetails') {
          updated.clinicDetails = { ...prev.clinicDetails, [keys[1]]: value };
        } else if (keys[0] === 'accountDetails') {
          updated.accountDetails = { ...prev.accountDetails, [keys[1]]: value };
        } else if (keys[0] === 'businessHours') {
          if (keys.length === 3) {
            // For nested business hours like businessHours.monday.open
            const daySchedule = prev.businessHours[keys[1] as keyof typeof prev.businessHours];
            if (typeof daySchedule === 'object' && daySchedule !== null && !Array.isArray(daySchedule)) {
              updated.businessHours = {
                ...prev.businessHours,
                [keys[1]]: { ...daySchedule, [keys[2]]: value }
              };
            }
          } else {
            updated.businessHours = { ...prev.businessHours, [keys[1]]: value };
          }
        }
        
        return updated;
      }
      
      return { ...prev, [field]: value };
    });
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // Toggle functions
  const toggleSpecialty = (specialtyId: string) => {
    const currentSpecialties = formData.clinicDetails.specialties;
    const updatedSpecialties = currentSpecialties.includes(specialtyId)
      ? currentSpecialties.filter(id => id !== specialtyId)
      : [...currentSpecialties, specialtyId];
    
    updateFormData('clinicDetails.specialties', updatedSpecialties);
  };

  const toggleFacility = (facility: string) => {
    const currentFacilities = formData.clinicDetails.facilities;
    const updatedFacilities = currentFacilities.includes(facility)
      ? currentFacilities.filter(f => f !== facility)
      : [...currentFacilities, facility];
    
    updateFormData('clinicDetails.facilities', updatedFacilities);
  };

  const toggleInsurance = (insurance: string) => {
    const currentInsurance = formData.clinicDetails.insuranceAccepted;
    const updatedInsurance = currentInsurance.includes(insurance)
      ? currentInsurance.filter(ins => ins !== insurance)
      : [...currentInsurance, insurance];
    
    updateFormData('clinicDetails.insuranceAccepted', updatedInsurance);
  };

  const togglePaymentMode = (mode: string) => {
    const currentModes = formData.clinicDetails.paymentModes;
    const updatedModes = currentModes.includes(mode)
      ? currentModes.filter(m => m !== mode)
      : [...currentModes, mode];
    
    updateFormData('clinicDetails.paymentModes', updatedModes);
  };

  // Doctor Management Functions
  const addDoctor = () => {
    const newDoctor = {
      name: '',
      phone: '',
      designation: '',
      degrees: [],
      experience: 0,
      consultationFee: 0,
      availableDays: [],
      timings: { from: '09:00 AM', to: '05:00 PM' },
      isActive: true
    };
    
    const updatedDoctors = [...formData.clinicDetails.doctors, newDoctor];
    updateFormData('clinicDetails.doctors', updatedDoctors);
  };

  const updateDoctor = (index: number, field: string, value: any) => {
    const updatedDoctors = [...formData.clinicDetails.doctors];
    if (field.includes('.')) {
      const keys = field.split('.');
      updatedDoctors[index] = { 
        ...updatedDoctors[index], 
        [keys[0]]: { ...updatedDoctors[index][keys[0] as keyof typeof updatedDoctors[index]], [keys[1]]: value }
      };
    } else {
      updatedDoctors[index] = { ...updatedDoctors[index], [field]: value };
    }
    updateFormData('clinicDetails.doctors', updatedDoctors);
  };

  const removeDoctor = (index: number) => {
    const updatedDoctors = formData.clinicDetails.doctors.filter((_, i) => i !== index);
    updateFormData('clinicDetails.doctors', updatedDoctors);
  };

  // Service Management Functions
  const addService = () => {
    const newService = {
      name: '',
      description: '',
      price: 0
    };
    
    const updatedServices = [...formData.clinicDetails.services, newService];
    updateFormData('clinicDetails.services', updatedServices);
  };

  const updateService = (index: number, field: string, value: any) => {
    const updatedServices = [...formData.clinicDetails.services];
    updatedServices[index] = { ...updatedServices[index], [field]: value };
    updateFormData('clinicDetails.services', updatedServices);
  };

  const removeService = (index: number) => {
    const updatedServices = formData.clinicDetails.services.filter((_, i) => i !== index);
    updateFormData('clinicDetails.services', updatedServices);
  };

  // Contact Number Management
  const addContactNumber = () => {
    const newContact = { type: 'primary', number: '', isActive: true };
    const updatedContacts = [...formData.contactNumbers, newContact];
    updateFormData('contactNumbers', updatedContacts);
  };

  const updateContactNumber = (index: number, field: string, value: any) => {
    const updatedContacts = [...formData.contactNumbers];
    updatedContacts[index] = { ...updatedContacts[index], [field]: value };
    updateFormData('contactNumbers', updatedContacts);
  };

  const removeContactNumber = (index: number) => {
    if (formData.contactNumbers.length > 1) {
      const updatedContacts = formData.contactNumbers.filter((_, i) => i !== index);
      updateFormData('contactNumbers', updatedContacts);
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

      case 2: // Contact & Hours - No mandatory validation, optional step
        break;

      case 3: // Social Links - No mandatory validation, optional step
        break;

      case 4: // Clinic Details
        if (!formData.clinicDetails.clinicType) newErrors.clinicType = 'Clinic type is required';
        if (!formData.clinicDetails.registrationNumber.trim()) newErrors.registrationNumber = 'Registration number is required';
        if (formData.clinicDetails.specialties.length === 0) newErrors.specialties = 'At least one specialty is required';
        break;

      case 5: // Doctors - At least one doctor required
        if (formData.clinicDetails.doctors.length === 0) {
          newErrors.doctors = 'At least one doctor is required';
        } else {
          formData.clinicDetails.doctors.forEach((doctor, index) => {
            if (!doctor.name.trim()) newErrors[`doctor${index}Name`] = 'Doctor name is required';
            if (!doctor.phone.trim()) newErrors[`doctor${index}Phone`] = 'Doctor phone is required';
            if (!doctor.designation.trim()) newErrors[`doctor${index}Designation`] = 'Doctor designation is required';
          });
        }
        break;

      case 6: // Services & Facilities - Optional but validate if added
        formData.clinicDetails.services.forEach((service, index) => {
          if (service.name.trim() && !service.price) {
            newErrors[`service${index}Price`] = 'Service price is required';
          }
        });
        break;

      case 7: // Account Details
        if (!formData.accountDetails.bankName.trim()) newErrors['account.bankName'] = 'Bank name is required';
        if (!formData.accountDetails.accountNumber.trim()) newErrors['account.accountNumber'] = 'Account number is required';
        if (!formData.accountDetails.accountHolderName.trim()) newErrors['account.accountHolderName'] = 'Account holder name is required';
        if (!formData.accountDetails.ifscCode.trim()) newErrors['account.ifscCode'] = 'IFSC code is required';
        break;

      case 8: // File Uploads - Optional step
        break;

      case 9: // Final Submit - No additional validation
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
      // Create FormData according to API structure
      const submitData = new FormData();
      
      // Basic Information
      submitData.append('name', formData.name);
      submitData.append('email', formData.email);
      submitData.append('password', formData.password);
      submitData.append('phone', formData.phone);
      submitData.append('role', formData.role);
      
      if (formData.description) submitData.append('description', formData.description);
      if (formData.website) submitData.append('website', formData.website);

      // Address - using bracket notation as in API
      Object.entries(formData.address).forEach(([key, value]) => {
        if (value) submitData.append(`address[${key}]`, value);
      });

      // GeoLocation
      submitData.append('geoLocation[type]', formData.geoLocation.type);
      submitData.append('geoLocation[coordinates][0]', formData.geoLocation.coordinates[0].toString());
      submitData.append('geoLocation[coordinates][1]', formData.geoLocation.coordinates[1].toString());
      if (formData.geoLocation.formattedAddress) {
        submitData.append('geoLocation[formattedAddress]', formData.geoLocation.formattedAddress);
      }

      // Contact Numbers
      formData.contactNumbers.forEach((contact, index) => {
        submitData.append(`contactNumbers[${index}][type]`, contact.type);
        submitData.append(`contactNumbers[${index}][number]`, contact.number);
        submitData.append(`contactNumbers[${index}][isActive]`, contact.isActive.toString());
      });

      // Business Hours
      Object.entries(formData.businessHours).forEach(([key, value]) => {
        if (key === 'is24Hours' || key === 'timezone') {
          submitData.append(`businessHours[${key}]`, value.toString());
        } else if (typeof value === 'object' && value !== null) {
          Object.entries(value).forEach(([timeKey, timeValue]) => {
            submitData.append(`businessHours[${key}][${timeKey}]`, timeValue.toString());
          });
        }
      });

      // Social Links
      Object.entries(formData.socialLinks).forEach(([key, value]) => {
        if (value) submitData.append(`socialLinks[${key}]`, value);
      });

      // Clinic Details
      submitData.append('clinicDetails[clinicType]', formData.clinicDetails.clinicType);
      submitData.append('clinicDetails[registrationNumber]', formData.clinicDetails.registrationNumber);
      submitData.append('clinicDetails[establishedYear]', formData.clinicDetails.establishedYear.toString());
      submitData.append('clinicDetails[homeVisitAvailable]', formData.clinicDetails.homeVisitAvailable.toString());
      submitData.append('clinicDetails[homeVisitCharges]', formData.clinicDetails.homeVisitCharges.toString());
      submitData.append('clinicDetails[onlineConsultation]', formData.clinicDetails.onlineConsultation.toString());
      submitData.append('clinicDetails[onlineConsultationFee]', formData.clinicDetails.onlineConsultationFee.toString());

      // Doctors
      formData.clinicDetails.doctors.forEach((doctor, index) => {
        submitData.append(`clinicDetails[doctors][${index}][name]`, doctor.name);
        submitData.append(`clinicDetails[doctors][${index}][phone]`, doctor.phone);
        submitData.append(`clinicDetails[doctors][${index}][designation]`, doctor.designation);
        
        doctor.degrees.forEach((degree, degreeIndex) => {
          submitData.append(`clinicDetails[doctors][${index}][degrees][${degreeIndex}]`, degree);
        });
        
        submitData.append(`clinicDetails[doctors][${index}][experience]`, doctor.experience.toString());
        submitData.append(`clinicDetails[doctors][${index}][consultationFee]`, doctor.consultationFee.toString());
        
        doctor.availableDays.forEach((day, dayIndex) => {
          submitData.append(`clinicDetails[doctors][${index}][availableDays][${dayIndex}]`, day);
        });
        
        submitData.append(`clinicDetails[doctors][${index}][timings][from]`, doctor.timings.from);
        submitData.append(`clinicDetails[doctors][${index}][timings][to]`, doctor.timings.to);
        submitData.append(`clinicDetails[doctors][${index}][isActive]`, doctor.isActive.toString());
      });

      // Services
      formData.clinicDetails.services.forEach((service, index) => {
        submitData.append(`clinicDetails[services][${index}][name]`, service.name);
        submitData.append(`clinicDetails[services][${index}][description]`, service.description);
        submitData.append(`clinicDetails[services][${index}][price]`, service.price.toString());
      });

      // Facilities
      formData.clinicDetails.facilities.forEach((facility, index) => {
        submitData.append(`clinicDetails[facilities][${index}]`, facility);
      });

      // Insurance Accepted
      formData.clinicDetails.insuranceAccepted.forEach((insurance, index) => {
        submitData.append(`clinicDetails[insuranceAccepted][${index}]`, insurance);
      });

      // Payment Modes
      formData.clinicDetails.paymentModes.forEach((mode, index) => {
        submitData.append(`clinicDetails[paymentModes][${index}]`, mode);
      });

      // Account Details
      Object.entries(formData.accountDetails).forEach(([key, value]) => {
        if (value) submitData.append(`accountDetails[${key}]`, value);
      });

      // File Uploads
      if (files.logo) {
        submitData.append('logo', files.logo);
      }
      if (files.banner) {
        submitData.append('banner', files.banner);
      }
      
      // Gallery images
      files.gallery.forEach((image) => {
        submitData.append('gallery', image);
      });

      // Certificates
      files.certificates.forEach((cert) => {
        submitData.append('certificates', cert);
      });

      // Doctor photos
      Object.entries(files.doctorPhotos).forEach(([index, photo]) => {
        submitData.append(`doctorPhoto${index}`, photo);
      });

      // Submit using robust network utility
      try {
        console.log('🚀 Starting comprehensive clinic registration...');
        
        const response = await apiPost('/auth/signup', submitData, {
          timeout: 30000, // 30 second timeout for larger uploads
          retries: 2
        });

        const result = await response.json();
        
        console.log('✅ Registration successful:', result);
        
        toast?.success(
          'Clinic Registration Successful! 🎉', 
          'Your comprehensive clinic profile has been registered successfully. Please login to access your dashboard.'
        );
        
        setTimeout(() => {
          navigate('/login');
        }, 2000);
        
      } catch (error: any) {
        console.error('❌ Registration failed:', error);
        
        const errorInfo = classifyNetworkError(error);
        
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

      case 1:
        return (
          <div className="form-section">
            <h2>Address Details</h2>
            
            {/* EMERGENCY SIMPLE TEST */}
            <div style={{ backgroundColor: 'red', padding: '10px', margin: '10px 0' }}>
              <h4 style={{ color: 'white' }}>🆘 EMERGENCY TEST - सबसे Simple Input</h4>
              <input type="text" placeholder="यहाँ type करें - Simple Test" />
            </div>
            
            {/* CRITICAL TEST - Multiple Input Types */}
            <div style={{ 
              backgroundColor: '#ff9800', 
              padding: '20px', 
              margin: '20px 0',
              border: '5px solid red',
              borderRadius: '8px'
            }}>
              <h3 style={{ color: 'white', margin: '0 0 15px 0' }}>🚨 CRITICAL TYPING TEST 🚨</h3>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', color: 'white', fontWeight: 'bold', marginBottom: '5px' }}>
                  Test 1: Basic HTML Input
                </label>
                <input 
                  type="text" 
                  placeholder="Type here - Test 1" 
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: 'none',
                    borderRadius: '4px'
                  }}
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', color: 'white', fontWeight: 'bold', marginBottom: '5px' }}>
                  Test 2: React Uncontrolled Input
                </label>
                <input 
                  type="text" 
                  placeholder="Type here - Test 2"
                  defaultValue=""
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: 'none',
                    borderRadius: '4px'
                  }}
                  onInput={(e) => console.log('Uncontrolled input:', (e.target as HTMLInputElement).value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'white', fontWeight: 'bold', marginBottom: '5px' }}>
                  Test 3: Textarea
                </label>
                <textarea 
                  placeholder="Type here - Test 3"
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: 'none',
                    borderRadius: '4px',
                    minHeight: '50px'
                  }}
                />
              </div>
            </div>
            
            {/* UNCONTROLLED ADDRESS FIELDS */}
            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="street">Street Address * (Uncontrolled)</label>
                <input
                  type="text"
                  id="street"
                  placeholder="Enter street address"
                  defaultValue={formData.address.street}
                  onBlur={(e) => {
                    console.log('Street onBlur:', e.target.value);
                    updateFormData('address.street', e.target.value);
                  }}
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: '1px solid #ccc',
                    borderRadius: '4px'
                  }}
                />
                {errors['address.street'] && <span className="error-text">{errors['address.street']}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="landmark">Landmark (Uncontrolled)</label>
                <input
                  type="text"
                  id="landmark"
                  placeholder="Near landmark"
                  defaultValue={formData.address.landmark}
                  onBlur={(e) => {
                    console.log('Landmark onBlur:', e.target.value);
                    updateFormData('address.landmark', e.target.value);
                  }}
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: '1px solid #ccc',
                    borderRadius: '4px'
                  }}
                />
              </div>

              <div className="form-group">
                <label htmlFor="district">District * (Uncontrolled)</label>
                <input
                  type="text"
                  id="district"
                  placeholder="Enter district"
                  defaultValue={formData.address.district}
                  onBlur={(e) => {
                    console.log('District onBlur:', e.target.value);
                    updateFormData('address.district', e.target.value);
                  }}
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: '1px solid #ccc',
                    borderRadius: '4px'
                  }}
                />
                {errors['address.district'] && <span className="error-text">{errors['address.district']}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="state">State * (Dropdown)</label>
                <select
                  id="state"
                  defaultValue={formData.address.state}
                  onChange={(e) => {
                    console.log('State change:', e.target.value);
                    updateFormData('address.state', e.target.value);
                  }}
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: '1px solid #ccc',
                    borderRadius: '4px'
                  }}
                >
                  <option value="">Select State</option>
                  <option value="Andhra Pradesh">Andhra Pradesh</option>
                  <option value="Arunachal Pradesh">Arunachal Pradesh</option>
                  <option value="Assam">Assam</option>
                  <option value="Bihar">Bihar</option>
                  <option value="Chhattisgarh">Chhattisgarh</option>
                  <option value="Goa">Goa</option>
                  <option value="Gujarat">Gujarat</option>
                  <option value="Haryana">Haryana</option>
                  <option value="Himachal Pradesh">Himachal Pradesh</option>
                  <option value="Jharkhand">Jharkhand</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Kerala">Kerala</option>
                  <option value="Madhya Pradesh">Madhya Pradesh</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Manipur">Manipur</option>
                  <option value="Meghalaya">Meghalaya</option>
                  <option value="Mizoram">Mizoram</option>
                  <option value="Nagaland">Nagaland</option>
                  <option value="Odisha">Odisha</option>
                  <option value="Punjab">Punjab</option>
                  <option value="Rajasthan">Rajasthan</option>
                  <option value="Sikkim">Sikkim</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Telangana">Telangana</option>
                  <option value="Tripura">Tripura</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Uttarakhand">Uttarakhand</option>
                  <option value="West Bengal">West Bengal</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Chandigarh">Chandigarh</option>
                  <option value="Jammu and Kashmir">Jammu and Kashmir</option>
                  <option value="Ladakh">Ladakh</option>
                </select>
                {errors['address.state'] && <span className="error-text">{errors['address.state']}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="pincode">Pincode * (Uncontrolled)</label>
                <input
                  type="text"
                  id="pincode"
                  placeholder="Enter pincode"
                  defaultValue={formData.address.pincode}
                  maxLength={6}
                  onBlur={(e) => {
                    console.log('Pincode onBlur:', e.target.value);
                    updateFormData('address.pincode', e.target.value);
                  }}
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: '1px solid #ccc',
                    borderRadius: '4px'
                  }}
                />
                {errors['address.pincode'] && <span className="error-text">{errors['address.pincode']}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="country">Country (Uncontrolled)</label>
                <input
                  type="text"
                  id="country"
                  placeholder="Country"
                  defaultValue={formData.address.country || 'India'}
                  onBlur={(e) => {
                    console.log('Country onBlur:', e.target.value);
                    updateFormData('address.country', e.target.value);
                  }}
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    fontSize: '16px',
                    border: '1px solid #ccc',
                    borderRadius: '4px'
                  }}
                />
              </div>
            </div>

            {/* Location Coordinates Section */}
            <div className="location-section">
              <h3>Location Coordinates (Optional)</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="latitude">Latitude</label>
                  <input
                    type="number"
                    id="latitude"
                    step="any"
                    value={formData.geoLocation?.coordinates[1] || ''}
                    onChange={(e) => {
                      const lat = parseFloat(e.target.value) || 0;
                      const currentCoords = formData.geoLocation?.coordinates || [0, 0];
                      updateFormData('geoLocation.coordinates', [currentCoords[0], lat]);
                    }}
                    placeholder="Enter latitude"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="longitude">Longitude</label>
                  <input
                    type="number"
                    id="longitude"
                    step="any"
                    value={formData.geoLocation?.coordinates[0] || ''}
                    onChange={(e) => {
                      const lng = parseFloat(e.target.value) || 0;
                      const currentCoords = formData.geoLocation?.coordinates || [0, 0];
                      updateFormData('geoLocation.coordinates', [lng, currentCoords[1]]);
                    }}
                    placeholder="Enter longitude"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="form-section">
            <h2>Contact Numbers & Business Hours</h2>

            {/* Contact Numbers Section */}
            <div className="contact-numbers-section">
              <h3>Contact Numbers</h3>
              {formData.contactNumbers.map((contact, index) => (
                <div key={index} className="contact-item">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Contact Type</label>
                      <select
                        value={contact.type}
                        onChange={(e) => updateContactNumber(index, 'type', e.target.value)}
                      >
                        {CONTACT_TYPES.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        value={contact.number}
                        onChange={(e) => updateContactNumber(index, 'number', e.target.value)}
                        placeholder="Enter phone number"
                      />
                    </div>
                    <div className="form-group">
                      <label>Active</label>
                      <input
                        type="checkbox"
                        checked={contact.isActive}
                        onChange={(e) => updateContactNumber(index, 'isActive', e.target.checked)}
                      />
                    </div>
                    {formData.contactNumbers.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeContactNumber(index)}
                        className="btn btn-danger btn-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button 
                type="button" 
                onClick={addContactNumber}
                className="btn btn-secondary"
              >
                Add Contact Number
              </button>
            </div>

            {/* Business Hours Section */}
            <div className="business-hours-section">
              <h3>Business Hours</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={formData.businessHours.is24Hours}
                      onChange={(e) => updateFormData('businessHours.is24Hours', e.target.checked)}
                    />
                    Open 24 Hours
                  </label>
                </div>
              </div>

              {!formData.businessHours.is24Hours && (
                <div className="hours-grid">
                  {DAYS_OF_WEEK.map(day => {
                    const dayKey = day.toLowerCase() as keyof typeof formData.businessHours;
                    const daySchedule = formData.businessHours[dayKey];
                    
                    if (typeof daySchedule === 'object' && daySchedule !== null && !Array.isArray(daySchedule)) {
                      return (
                        <div key={day} className="day-schedule">
                          <div className="day-name">{day}</div>
                          <div className="schedule-controls">
                            <input
                              type="checkbox"
                              checked={!daySchedule.isClosed}
                              onChange={(e) => updateFormData(`businessHours.${dayKey}.isClosed`, !e.target.checked)}
                            />
                            <label>Open</label>
                            
                            {!daySchedule.isClosed && (
                              <>
                                <input
                                  type="time"
                                  value={daySchedule.open?.replace(' AM', '').replace(' PM', '') || '09:00'}
                                  onChange={(e) => updateFormData(`businessHours.${dayKey}.open`, e.target.value + ' AM')}
                                />
                                <span>to</span>
                                <input
                                  type="time"
                                  value={daySchedule.close?.replace(' AM', '').replace(' PM', '') || '18:00'}
                                  onChange={(e) => updateFormData(`businessHours.${dayKey}.close`, e.target.value + ' PM')}
                                />
                              </>
                            )}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              )}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="form-section">
            <h2>Social Media Links</h2>
            <p className="section-description">Add your social media links to increase visibility (Optional)</p>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="facebook">Facebook Page</label>
                <input
                  type="url"
                  id="facebook"
                  value={formData.socialLinks.facebook || ''}
                  onChange={(e) => updateFormData('socialLinks.facebook', e.target.value)}
                  placeholder="https://facebook.com/your-clinic"
                />
              </div>

              <div className="form-group">
                <label htmlFor="instagram">Instagram Profile</label>
                <input
                  type="url"
                  id="instagram"
                  value={formData.socialLinks.instagram || ''}
                  onChange={(e) => updateFormData('socialLinks.instagram', e.target.value)}
                  placeholder="https://instagram.com/your-clinic"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="twitter">Twitter Profile</label>
                <input
                  type="url"
                  id="twitter"
                  value={formData.socialLinks.twitter || ''}
                  onChange={(e) => updateFormData('socialLinks.twitter', e.target.value)}
                  placeholder="https://twitter.com/your-clinic"
                />
              </div>

              <div className="form-group">
                <label htmlFor="linkedin">LinkedIn Company</label>
                <input
                  type="url"
                  id="linkedin"
                  value={formData.socialLinks.linkedin || ''}
                  onChange={(e) => updateFormData('socialLinks.linkedin', e.target.value)}
                  placeholder="https://linkedin.com/company/your-clinic"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="youtube">YouTube Channel</label>
                <input
                  type="url"
                  id="youtube"
                  value={formData.socialLinks.youtube || ''}
                  onChange={(e) => updateFormData('socialLinks.youtube', e.target.value)}
                  placeholder="https://youtube.com/channel/your-clinic"
                />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="form-section">
            <h2>Clinic Details</h2>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="clinicType">Clinic Type *</label>
                <select
                  id="clinicType"
                  value={formData.clinicDetails.clinicType}
                  onChange={(e) => updateFormData('clinicDetails.clinicType', e.target.value)}
                  className={errors.clinicType ? 'error' : ''}
                >
                  <option value="">Select Clinic Type</option>
                  {CLINIC_TYPES.map(type => (
                    <option key={type.id} value={type.id}>{type.name}</option>
                  ))}
                </select>
                {errors.clinicType && <span className="error-text">{errors.clinicType}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="registrationNumber">Registration Number *</label>
                <input
                  type="text"
                  id="registrationNumber"
                  value={formData.clinicDetails.registrationNumber}
                  onChange={(e) => updateFormData('clinicDetails.registrationNumber', e.target.value)}
                  className={errors.registrationNumber ? 'error' : ''}
                  placeholder="Enter registration number"
                />
                {errors.registrationNumber && <span className="error-text">{errors.registrationNumber}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="establishedYear">Established Year</label>
                <input
                  type="number"
                  id="establishedYear"
                  value={formData.clinicDetails.establishedYear}
                  onChange={(e) => updateFormData('clinicDetails.establishedYear', parseInt(e.target.value))}
                  placeholder="Enter establishment year"
                  min="1900"
                  max={new Date().getFullYear()}
                />
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.clinicDetails.homeVisitAvailable}
                    onChange={(e) => updateFormData('clinicDetails.homeVisitAvailable', e.target.checked)}
                  />
                  Home Visit Available
                </label>
                {formData.clinicDetails.homeVisitAvailable && (
                  <input
                    type="number"
                    value={formData.clinicDetails.homeVisitCharges}
                    onChange={(e) => updateFormData('clinicDetails.homeVisitCharges', parseInt(e.target.value))}
                    placeholder="Home visit charges"
                    min="0"
                  />
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.clinicDetails.onlineConsultation}
                    onChange={(e) => updateFormData('clinicDetails.onlineConsultation', e.target.checked)}
                  />
                  Online Consultation Available
                </label>
                {formData.clinicDetails.onlineConsultation && (
                  <input
                    type="number"
                    value={formData.clinicDetails.onlineConsultationFee}
                    onChange={(e) => updateFormData('clinicDetails.onlineConsultationFee', parseInt(e.target.value))}
                    placeholder="Online consultation fee"
                    min="0"
                  />
                )}
              </div>
            </div>

            {/* Specializations */}
            <div className="specializations-section">
              <h3>Specializations *</h3>
              <div className="checkbox-grid">
                {specializations.map((specialty) => (
                  <label key={specialty._id} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.clinicDetails.specialties.includes(specialty._id)}
                      onChange={() => toggleSpecialty(specialty._id)}
                    />
                    <span>{specialty.name}</span>
                  </label>
                ))}
              </div>
              {errors.specialties && <span className="error-text">{errors.specialties}</span>}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="form-section">
            <h2>Doctors Management</h2>
            <p className="section-description">Add doctors working at your clinic</p>

            {formData.clinicDetails.doctors.map((doctor, index) => (
              <div key={index} className="doctor-card">
                <div className="doctor-header">
                  <h4>Doctor {index + 1}</h4>
                  <button 
                    type="button" 
                    onClick={() => removeDoctor(index)}
                    className="btn btn-danger btn-sm"
                  >
                    Remove
                  </button>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Doctor Name *</label>
                    <input
                      type="text"
                      value={doctor.name}
                      onChange={(e) => updateDoctor(index, 'name', e.target.value)}
                      placeholder="Enter doctor name"
                      className={errors[`doctor${index}Name`] ? 'error' : ''}
                    />
                    {errors[`doctor${index}Name`] && <span className="error-text">{errors[`doctor${index}Name`]}</span>}
                  </div>

                  <div className="form-group">
                    <label>Phone Number *</label>
                    <input
                      type="tel"
                      value={doctor.phone}
                      onChange={(e) => updateDoctor(index, 'phone', e.target.value)}
                      placeholder="Enter phone number"
                      className={errors[`doctor${index}Phone`] ? 'error' : ''}
                    />
                    {errors[`doctor${index}Phone`] && <span className="error-text">{errors[`doctor${index}Phone`]}</span>}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Designation *</label>
                    <input
                      type="text"
                      value={doctor.designation}
                      onChange={(e) => updateDoctor(index, 'designation', e.target.value)}
                      placeholder="e.g., Senior Physician"
                      className={errors[`doctor${index}Designation`] ? 'error' : ''}
                    />
                    {errors[`doctor${index}Designation`] && <span className="error-text">{errors[`doctor${index}Designation`]}</span>}
                  </div>

                  <div className="form-group">
                    <label>Experience (Years)</label>
                    <input
                      type="number"
                      value={doctor.experience}
                      onChange={(e) => updateDoctor(index, 'experience', parseInt(e.target.value) || 0)}
                      placeholder="Years of experience"
                      min="0"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Consultation Fee</label>
                    <input
                      type="number"
                      value={doctor.consultationFee}
                      onChange={(e) => updateDoctor(index, 'consultationFee', parseInt(e.target.value) || 0)}
                      placeholder="Consultation fee"
                      min="0"
                    />
                  </div>

                  <div className="form-group">
                    <label>Available Days</label>
                    <div className="checkbox-group">
                      {DAYS_OF_WEEK.map(day => (
                        <label key={day} className="checkbox-item">
                          <input
                            type="checkbox"
                            checked={doctor.availableDays.includes(day)}
                            onChange={(e) => {
                              const updatedDays = e.target.checked
                                ? [...doctor.availableDays, day]
                                : doctor.availableDays.filter(d => d !== day);
                              updateDoctor(index, 'availableDays', updatedDays);
                            }}
                          />
                          <span>{day}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Timings From</label>
                    <input
                      type="time"
                      value={doctor.timings.from?.replace(' AM', '').replace(' PM', '') || '09:00'}
                      onChange={(e) => updateDoctor(index, 'timings.from', e.target.value + ' AM')}
                    />
                  </div>

                  <div className="form-group">
                    <label>Timings To</label>
                    <input
                      type="time"
                      value={doctor.timings.to?.replace(' AM', '').replace(' PM', '') || '17:00'}
                      onChange={(e) => updateDoctor(index, 'timings.to', e.target.value + ' PM')}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={doctor.isActive}
                        onChange={(e) => updateDoctor(index, 'isActive', e.target.checked)}
                      />
                      Currently Active
                    </label>
                  </div>
                </div>
              </div>
            ))}

            <button 
              type="button" 
              onClick={addDoctor}
              className="btn btn-primary"
            >
              Add New Doctor
            </button>
            {errors.doctors && <span className="error-text">{errors.doctors}</span>}
          </div>
        );

      case 6:
        return (
          <div className="form-section">
            <h2>Services & Facilities</h2>

            {/* Services Section */}
            <div className="services-section">
              <h3>Services Offered</h3>
              {formData.clinicDetails.services.map((service, index) => (
                <div key={index} className="service-item">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Service Name</label>
                      <input
                        type="text"
                        value={service.name}
                        onChange={(e) => updateService(index, 'name', e.target.value)}
                        placeholder="e.g., General Consultation"
                      />
                    </div>
                    <div className="form-group">
                      <label>Price</label>
                      <input
                        type="number"
                        value={service.price}
                        onChange={(e) => updateService(index, 'price', parseInt(e.target.value) || 0)}
                        placeholder="Service price"
                        min="0"
                        className={errors[`service${index}Price`] ? 'error' : ''}
                      />
                      {errors[`service${index}Price`] && <span className="error-text">{errors[`service${index}Price`]}</span>}
                    </div>
                    <button 
                      type="button" 
                      onClick={() => removeService(index)}
                      className="btn btn-danger btn-sm"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="form-row">
                    <div className="form-group full-width">
                      <label>Description</label>
                      <textarea
                        value={service.description}
                        onChange={(e) => updateService(index, 'description', e.target.value)}
                        placeholder="Service description"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button 
                type="button" 
                onClick={addService}
                className="btn btn-secondary"
              >
                Add Service
              </button>
            </div>

            {/* Facilities Section */}
            <div className="facilities-section">
              <h3>Facilities Available</h3>
              <div className="checkbox-grid">
                {CLINIC_FACILITIES.map((facility) => (
                  <label key={facility} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.clinicDetails.facilities.includes(facility)}
                      onChange={() => toggleFacility(facility)}
                    />
                    <span>{facility}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Insurance & Payment Section */}
            <div className="insurance-section">
              <h3>Insurance Accepted</h3>
              <div className="checkbox-grid">
                {INSURANCE_COMPANIES.map((insurance) => (
                  <label key={insurance} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.clinicDetails.insuranceAccepted.includes(insurance)}
                      onChange={() => toggleInsurance(insurance)}
                    />
                    <span>{insurance}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="payment-section">
              <h3>Payment Modes Accepted</h3>
              <div className="checkbox-grid">
                {PAYMENT_MODES.map((mode) => (
                  <label key={mode} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.clinicDetails.paymentModes.includes(mode)}
                      onChange={() => togglePaymentMode(mode)}
                    />
                    <span>{mode}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 7:
        return (
          <div className="form-section">
            <h2>Account Details</h2>
            <p className="section-description">Banking and financial information for payments</p>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="bankName">Bank Name *</label>
                <input
                  type="text"
                  id="bankName"
                  value={formData.accountDetails.bankName}
                  onChange={(e) => updateFormData('accountDetails.bankName', e.target.value)}
                  className={errors['account.bankName'] ? 'error' : ''}
                  placeholder="Enter bank name"
                />
                {errors['account.bankName'] && <span className="error-text">{errors['account.bankName']}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="branchName">Branch Name</label>
                <input
                  type="text"
                  id="branchName"
                  value={formData.accountDetails.branchName || ''}
                  onChange={(e) => updateFormData('accountDetails.branchName', e.target.value)}
                  placeholder="Enter branch name"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="accountNumber">Account Number *</label>
                <input
                  type="text"
                  id="accountNumber"
                  value={formData.accountDetails.accountNumber}
                  onChange={(e) => updateFormData('accountDetails.accountNumber', e.target.value)}
                  className={errors['account.accountNumber'] ? 'error' : ''}
                  placeholder="Enter account number"
                />
                {errors['account.accountNumber'] && <span className="error-text">{errors['account.accountNumber']}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="accountHolderName">Account Holder Name *</label>
                <input
                  type="text"
                  id="accountHolderName"
                  value={formData.accountDetails.accountHolderName}
                  onChange={(e) => updateFormData('accountDetails.accountHolderName', e.target.value)}
                  className={errors['account.accountHolderName'] ? 'error' : ''}
                  placeholder="Enter account holder name"
                />
                {errors['account.accountHolderName'] && <span className="error-text">{errors['account.accountHolderName']}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="ifscCode">IFSC Code *</label>
                <input
                  type="text"
                  id="ifscCode"
                  value={formData.accountDetails.ifscCode}
                  onChange={(e) => updateFormData('accountDetails.ifscCode', e.target.value)}
                  className={errors['account.ifscCode'] ? 'error' : ''}
                  placeholder="Enter IFSC code"
                />
                {errors['account.ifscCode'] && <span className="error-text">{errors['account.ifscCode']}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="accountType">Account Type</label>
                <select
                  id="accountType"
                  value={formData.accountDetails.accountType}
                  onChange={(e) => updateFormData('accountDetails.accountType', e.target.value)}
                >
                  {ACCOUNT_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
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
                  onChange={(e) => updateFormData('accountDetails.panNumber', e.target.value)}
                  placeholder="Enter PAN number"
                  maxLength={10}
                />
              </div>

              <div className="form-group">
                <label htmlFor="gstNumber">GST Number</label>
                <input
                  type="text"
                  id="gstNumber"
                  value={formData.accountDetails.gstNumber || ''}
                  onChange={(e) => updateFormData('accountDetails.gstNumber', e.target.value)}
                  placeholder="Enter GST number"
                  maxLength={15}
                />
              </div>
            </div>
          </div>
        );

      case 8:
        return (
          <div className="form-section">
            <h2>Upload Files</h2>
            <p className="section-description">Upload clinic logo, banner, gallery, and certificates</p>

            <div className="file-upload-section">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="logo">Clinic Logo</label>
                  <input
                    type="file"
                    id="logo"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setFiles(prev => ({ ...prev, logo: e.target.files![0] }));
                      }
                    }}
                  />
                  <small>Upload your clinic logo (PNG, JPG, JPEG)</small>
                </div>

                <div className="form-group">
                  <label htmlFor="banner">Clinic Banner</label>
                  <input
                    type="file"
                    id="banner"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setFiles(prev => ({ ...prev, banner: e.target.files![0] }));
                      }
                    }}
                  />
                  <small>Upload clinic banner image</small>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group full-width">
                  <label htmlFor="gallery">Gallery Images</label>
                  <input
                    type="file"
                    id="gallery"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      if (e.target.files) {
                        setFiles(prev => ({ ...prev, gallery: Array.from(e.target.files!) }));
                      }
                    }}
                  />
                  <small>Upload multiple images of your clinic (Reception, Waiting Room, etc.)</small>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group full-width">
                  <label htmlFor="certificates">Certificates</label>
                  <input
                    type="file"
                    id="certificates"
                    accept=".pdf,.jpg,.jpeg,.png"
                    multiple
                    onChange={(e) => {
                      if (e.target.files) {
                        setFiles(prev => ({ ...prev, certificates: Array.from(e.target.files!) }));
                      }
                    }}
                  />
                  <small>Upload registration certificates, trade license, etc.</small>
                </div>
              </div>

              <div className="doctor-photos-section">
                <h3>Doctor Photos</h3>
                {formData.clinicDetails.doctors.map((doctor, index) => (
                  <div key={index} className="form-group">
                    <label htmlFor={`doctorPhoto${index}`}>Photo for {doctor.name || `Doctor ${index + 1}`}</label>
                    <input
                      type="file"
                      id={`doctorPhoto${index}`}
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setFiles(prev => ({ 
                            ...prev, 
                            doctorPhotos: { ...prev.doctorPhotos, [index]: e.target.files![0] }
                          }));
                        }
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 9:
        return (
          <div className="form-section">
            <h2>Review & Submit</h2>
            
            <div className="registration-summary">
              <h3>Registration Summary</h3>
              <div className="summary-grid">
                <div className="summary-item">
                  <label>Clinic Name:</label>
                  <span>{formData.name || 'Not provided'}</span>
                </div>
                <div className="summary-item">
                  <label>Email:</label>
                  <span>{formData.email || 'Not provided'}</span>
                </div>
                <div className="summary-item">
                  <label>Phone:</label>
                  <span>{formData.phone || 'Not provided'}</span>
                </div>
                <div className="summary-item">
                  <label>Clinic Type:</label>
                  <span>{formData.clinicDetails.clinicType || 'Not selected'}</span>
                </div>
                <div className="summary-item">
                  <label>Specializations:</label>
                  <span>{formData.clinicDetails.specialties.length || 0} selected</span>
                </div>
                <div className="summary-item">
                  <label>Address:</label>
                  <span>
                    {formData.address.street ? 
                      `${formData.address.street}, ${formData.address.district}, ${formData.address.state}` : 
                      'Not provided'
                    }
                  </span>
                </div>
              </div>
            </div>

            <div className="terms-section">
              <h3>Terms and Conditions</h3>
              <label className="checkbox-item terms-checkbox" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '1rem',
                border: errors.terms ? '2px solid #ef4444' : '2px solid #3b82f6',
                borderRadius: '12px',
                background: '#eff6ff',
                cursor: 'pointer',
                marginTop: '1rem'
              }}>
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => {
                    if (!termsAccepted) {
                      // Open terms modal first when trying to check
                      setShowTermsModal(true);
                    } else {
                      setTermsAccepted(e.target.checked);
                    }
                  }}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                <span>
                  I agree to the{' '}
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
                      color: '#2563eb',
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

      default:
        return null;
    }
  };

  return (
    <div className="clinic-registration">
      <div className="clinic-registration-container registration-container">
        {/* Progress Steps with Header */}
        <div className="steps-header">
          <h1>Clinic Registration</h1>
          <div className="steps-navigation">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`step ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
                onClick={() => index < currentStep && setCurrentStep(index)}
              >
                <div className="step-number">{index + 1}</div>
                <div className="step-content">
                  <div className="step-title">{step.title}</div>
                  <div className="step-description">{step.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="form-content">
          {renderStep()}
        </div>

        {/* Navigation Buttons */}
        <div className="form-navigation">
          {currentStep > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePrevious}
            >
              Previous
            </button>
          )}
          
          {currentStep < steps.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
            >
              Next Step
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-success"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Complete Registration'}
            </button>
          )}
        </div>

        {/* Login Link */}
        <div className="login-link" style={{ textAlign: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #eee' }}>
          <p>Already have an account? <button onClick={() => navigate('/login')} className="link-button" style={{ background: 'none', border: 'none', color: '#4f46e5', textDecoration: 'underline', cursor: 'pointer' }}>Login Here</button></p>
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
        userType="clinic"
      />
    </div>
  );
};

export default ClinicRegistration;