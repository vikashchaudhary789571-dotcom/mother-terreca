import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ClinicRegistrationData, ValidationErrors, ClinicFiles } from '../../types/clinicRegistration';
import BasicInformation from './BasicInformation';
import AddressDetails from './AddressDetails';
import ClinicDetails from './ClinicDetails';
import DoctorsAndServices from './DoctorsAndServices';
import AccountDetails from './AccountDetails';
import FilesUpload from './FilesUpload';
import { getSpecializations } from '../../services/specializationAPI';
import DoctorHospitalTerms from '../../components/shared/DoctorHospitalTerms';
import './CompleteClinicRegistration.css';

const CompleteClinicRegistration: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [files, setFiles] = useState<ClinicFiles>({
    logo: undefined,
    banner: undefined,
    gallery: [],
    certificates: [],
    doctorPhotos: {},
    doctorGallery: {}
  });
  // Terms and Conditions Modal
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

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
    
    // Address Details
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
    contactNumbers: [{ 
      type: 'primary', 
      number: '', 
      isActive: true 
    }],
    
    // Business Hours
    businessHours: {
      monday: { open: '09:00', close: '18:00', isClosed: false },
      tuesday: { open: '09:00', close: '18:00', isClosed: false },
      wednesday: { open: '09:00', close: '18:00', isClosed: false },
      thursday: { open: '09:00', close: '18:00', isClosed: false },
      friday: { open: '09:00', close: '18:00', isClosed: false },
      saturday: { open: '09:00', close: '16:00', isClosed: false },
      sunday: { open: '', close: '', isClosed: true },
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
    
    // Coin Acceptance
    coinAcceptancePercentage: 0,
    
    // Clinic Details
    clinicDetails: {
      clinicType: '',
      registrationNumber: '',
      establishedYear: new Date().getFullYear(),
      specialties: [],
      doctors: [{
        name: '',
        phone: '',
        designation: '',
        specialization: '',
        degrees: [],
        experience: 0,
        consultationFee: 0,
        availableDays: [],
        timings: { from: '09:00', to: '17:00' },
        isActive: true
      }],
      services: [],
      facilities: [],
      homeVisitAvailable: false,
      homeVisitCharges: 0,
      onlineConsultation: false,
      onlineConsultationFee: 0,
      insuranceAccepted: [],
      paymentModes: []
    }
  });

  // Load specializations on component mount
  useEffect(() => {
    const loadSpecializations = async () => {
      try {
        const response = await getSpecializations();
        setSpecializations(response || []);
      } catch (error) {
        console.error('Failed to load specializations:', error);
      }
    };
    
    loadSpecializations();
  }, []);

  const steps = [
    { id: 1, title: 'Basic Information', component: BasicInformation },
    { id: 2, title: 'Address Details', component: AddressDetails },
    { id: 3, title: 'Clinic Details', component: ClinicDetails },
    { id: 4, title: 'Doctors & Services', component: DoctorsAndServices },
    { id: 5, title: 'File Uploads', component: FilesUpload }
  ];

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => {
      // Handle nested fields like 'address.street', 'clinicDetails.doctors', etc.
      if (field.includes('.')) {
        const keys = field.split('.');
        const updated = { ...prev };
        
        if (keys[0] === 'address') {
          updated.address = { ...prev.address, [keys[1]]: value };
        } else if (keys[0] === 'geoLocation') {
          if (keys[1] === 'coordinates') {
            updated.geoLocation = { 
              ...prev.geoLocation,
              type: 'Point',
              coordinates: value as [number, number]
            };
          } else {
            updated.geoLocation = { 
              ...prev.geoLocation,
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
    
    // Clear error for this field when user starts typing
    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: ValidationErrors = {};

    switch (step) {
      case 1: // Basic Information
        if (!formData.name.trim()) newErrors.name = 'Clinic name is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
        if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
        if (!formData.password) newErrors.password = 'Password is required';
        if (formData.password && formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
        break;

      case 2: // Address Details
        if (!formData.address.street.trim()) newErrors['address.street'] = 'Street address is required';
        if (!formData.address.district.trim()) newErrors['address.district'] = 'District is required';
        if (!formData.address.state.trim()) newErrors['address.state'] = 'State is required';
        if (!formData.address.pincode.trim()) newErrors['address.pincode'] = 'Pincode is required';
        break;

      case 3: // Clinic Details
        if (!formData.clinicDetails.clinicType.trim()) newErrors.clinicType = 'Clinic type is required';
        if (!formData.clinicDetails.registrationNumber.trim()) newErrors.registrationNumber = 'Registration number is required';
        break;

      case 4: // Doctors
        if (formData.clinicDetails.doctors.length === 0 || !formData.clinicDetails.doctors[0].name.trim()) {
          newErrors.doctors = 'At least one doctor is required';
        }
        break;

      case 5: // File Uploads
        // File validation will be handled by the FilesUpload component
        // Validate Terms and Conditions acceptance
        if (!termsAccepted) {
          newErrors.terms = 'You must accept the Terms & Conditions to register';
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Create FormData object for multipart form submission matching the CURL API
      const submitFormData = new FormData();

      // Basic Information - Required fields
      submitFormData.append('name', formData.name);
      submitFormData.append('email', formData.email);
      submitFormData.append('phone', formData.phone);
      submitFormData.append('password', formData.password);
      submitFormData.append('role', 'clinic');
      
      // Optional basic fields
      if (formData.whatsappNumber) {
        submitFormData.append('whatsappNumber', formData.whatsappNumber);
      }
      if (formData.website) {
        submitFormData.append('website', formData.website);
      }
      if (formData.description) {
        submitFormData.append('description', formData.description);
      }

      // Address Details - Send as individual fields to match CURL structure
      submitFormData.append('address[street]', formData.address.street);
      submitFormData.append('address[district]', formData.address.district);
      submitFormData.append('address[state]', formData.address.state);
      submitFormData.append('address[pincode]', formData.address.pincode);
      submitFormData.append('address[country]', formData.address.country);
      if (formData.address.landmark) {
        submitFormData.append('address[landmark]', formData.address.landmark);
      }

      // Geo Location
      if (formData.geoLocation) {
        submitFormData.append('geoLocation[type]', formData.geoLocation.type);
        submitFormData.append('geoLocation[coordinates][0]', formData.geoLocation.coordinates[0].toString());
        submitFormData.append('geoLocation[coordinates][1]', formData.geoLocation.coordinates[1].toString());
        if (formData.geoLocation.formattedAddress) {
          submitFormData.append('geoLocation[formattedAddress]', formData.geoLocation.formattedAddress);
        }
      }

      // Contact Numbers
      formData.contactNumbers.forEach((contact, index) => {
        submitFormData.append(`contactNumbers[${index}][type]`, contact.type);
        submitFormData.append(`contactNumbers[${index}][number]`, contact.number);
        submitFormData.append(`contactNumbers[${index}][isActive]`, contact.isActive.toString());
      });

      // Business Hours
      Object.entries(formData.businessHours).forEach(([day, hours]) => {
        if (day !== 'is24Hours' && day !== 'timezone') {
          const schedule = hours as any;
          submitFormData.append(`businessHours[${day}][open]`, schedule.open);
          submitFormData.append(`businessHours[${day}][close]`, schedule.close);
          submitFormData.append(`businessHours[${day}][isClosed]`, schedule.isClosed.toString());
        }
      });
      submitFormData.append('businessHours[is24Hours]', formData.businessHours.is24Hours.toString());
      submitFormData.append('businessHours[timezone]', formData.businessHours.timezone);

      // Social Links
      if (formData.socialLinks) {
        Object.entries(formData.socialLinks).forEach(([platform, url]) => {
          if (url) {
            submitFormData.append(`socialLinks[${platform}]`, url);
          }
        });
      }

      // Account Details
      Object.entries(formData.accountDetails).forEach(([key, value]) => {
        if (value) {
          submitFormData.append(`accountDetails[${key}]`, value);
        }
      });

      // Coin Acceptance
      if (formData.coinAcceptancePercentage) {
        submitFormData.append('coinAcceptancePercentage', formData.coinAcceptancePercentage.toString());
      }

      // Clinic Details
      const clinicDetails = formData.clinicDetails;
      submitFormData.append('clinicDetails[clinicType]', clinicDetails.clinicType);
      submitFormData.append('clinicDetails[registrationNumber]', clinicDetails.registrationNumber);
      submitFormData.append('clinicDetails[establishedYear]', clinicDetails.establishedYear.toString());

      // Specialties
      clinicDetails.specialties.forEach((specialty, index) => {
        submitFormData.append(`clinicDetails[specialties][${index}]`, specialty);
      });

      // Doctors
      clinicDetails.doctors.forEach((doctor, index) => {
        Object.entries(doctor).forEach(([key, value]) => {
          if (key === 'degrees' && Array.isArray(value)) {
            value.forEach((degree, degreeIndex) => {
              submitFormData.append(`clinicDetails[doctors][${index}][degrees][${degreeIndex}]`, degree);
            });
          } else if (key === 'availableDays' && Array.isArray(value)) {
            value.forEach((day, dayIndex) => {
              submitFormData.append(`clinicDetails[doctors][${index}][availableDays][${dayIndex}]`, day);
            });
          } else if (key === 'timings' && typeof value === 'object') {
            submitFormData.append(`clinicDetails[doctors][${index}][timings][from]`, (value as any).from);
            submitFormData.append(`clinicDetails[doctors][${index}][timings][to]`, (value as any).to);
          } else {
            submitFormData.append(`clinicDetails[doctors][${index}][${key}]`, value.toString());
          }
        });
      });

      // Services
      clinicDetails.services.forEach((service, index) => {
        Object.entries(service).forEach(([key, value]) => {
          submitFormData.append(`clinicDetails[services][${index}][${key}]`, value.toString());
        });
      });

      // Facilities
      clinicDetails.facilities.forEach((facility, index) => {
        submitFormData.append(`clinicDetails[facilities][${index}]`, facility);
      });

      // Additional Services
      submitFormData.append('clinicDetails[homeVisitAvailable]', clinicDetails.homeVisitAvailable.toString());
      if (clinicDetails.homeVisitCharges) {
        submitFormData.append('clinicDetails[homeVisitCharges]', clinicDetails.homeVisitCharges.toString());
      }
      submitFormData.append('clinicDetails[onlineConsultation]', clinicDetails.onlineConsultation.toString());
      if (clinicDetails.onlineConsultationFee) {
        submitFormData.append('clinicDetails[onlineConsultationFee]', clinicDetails.onlineConsultationFee.toString());
      }

      // Insurance and Payment
      clinicDetails.insuranceAccepted.forEach((insurance, index) => {
        submitFormData.append(`clinicDetails[insuranceAccepted][${index}]`, insurance);
      });
      clinicDetails.paymentModes.forEach((mode, index) => {
        submitFormData.append(`clinicDetails[paymentModes][${index}]`, mode);
      });

      // Upload Files - Clinic Logo
      if (files.logo) {
        submitFormData.append('logo', files.logo);
      }



      // Upload Files - Clinic Gallery
      if (files.gallery && files.gallery.length > 0) {
        files.gallery.forEach((file, index) => {
          submitFormData.append('gallery', file);
        });
      }

      // Upload Files - Certificates
      if (files.certificates && files.certificates.length > 0) {
        files.certificates.forEach((file, index) => {
          submitFormData.append('certificates', file);
        });
      }

      // Upload Files - Doctor Photos (single photo per doctor)
      if (files.doctorPhotos && Object.keys(files.doctorPhotos).length > 0) {
        Object.entries(files.doctorPhotos).forEach(([doctorIndex, file]) => {
          submitFormData.append(`doctorPhoto${doctorIndex}`, file);
        });
      }

      // Upload Files - Doctor Gallery Photos (multiple photos per doctor)
      if (files.doctorGallery && Object.keys(files.doctorGallery).length > 0) {
        Object.entries(files.doctorGallery).forEach(([doctorIndex, photoFiles]) => {
          photoFiles.forEach((file, photoIndex) => {
            submitFormData.append(`doctorGallery${doctorIndex}`, file);
          });
        });
      }

      // Submit to API with CORS handling
      const response = await fetch('https://nk4.soarasf.com/api/auth/signup', {
        method: 'POST',
        body: submitFormData,
        mode: 'cors',
        credentials: 'omit',
        headers: {
          'Accept': 'application/json',
        }
      });

      if (response.ok) {
        const result = await response.json();
        alert('Clinic registration successful!');
        console.log('Registration result:', result);
        // Redirect to login or dashboard
        window.location.href = '/login';
      } else {
        const errorResult = await response.json();
        console.error('Backend error:', errorResult);
        
        // Handle validation errors
        if (errorResult.errors && Array.isArray(errorResult.errors)) {
          const validationErrors: any = {};
          errorResult.errors.forEach((err: any) => {
            validationErrors[err.field] = err.message;
          });
          setErrors(validationErrors);
          alert(`Validation Error: ${errorResult.errors.map((e: any) => e.message).join(', ')}`);
        } else if (errorResult.message) {
          // Handle specific error messages
          const message = errorResult.message;
          
          if (message.includes('email already exists')) {
            setErrors({ email: 'This email is already registered. Please use a different email or login.' });
            alert('Email Already Exists: This email is already registered');
          } else if (message.includes('phone number already exists')) {
            setErrors({ phone: 'This phone number is already registered. Please use a different number.' });
            alert('Phone Already Exists: This phone number is already registered');
          } else {
            alert(`Registration failed: ${message}`);
          }
        } else {
          alert(`Registration failed: ${errorResult.message || 'Unknown error'}`);
        }
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      
      // If CORS fails, try alternative approach
      if (error.message === 'Failed to fetch') {
        alert('Server connection issue. Please contact support or try again later.');
      } else {
        alert(`Registration failed: ${error.message || 'Please try again.'}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div className="complete-clinic-registration clinic-registration">
      <div className="registration-container">
        {/* Progress Steps with Header */}
        <div className="steps-header">
          <h1>Complete Clinic Registration</h1>
          <div className="step-progress">
            {steps.map((step) => (
              <div
                key={step.id}
                className={`step ${currentStep >= step.id ? 'active' : ''} ${
                  currentStep === step.id ? 'current' : ''} ${currentStep > step.id ? 'completed' : ''}`}
                onClick={() => currentStep > step.id && setCurrentStep(step.id)}
              >
                <span className="step-number">{step.id}</span>
                <div className="step-content">
                  <span className="step-title">{step.title}</span>
                  <span className="step-description">{step.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="registration-content form-content">
        {currentStep === 1 && (
          <BasicInformation
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        )}
        {currentStep === 2 && (
          <AddressDetails
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        )}
        {currentStep === 3 && (
          <ClinicDetails
            formData={formData}
            errors={errors}
            specializations={specializations}
            updateFormData={updateFormData}
          />
        )}
        {currentStep === 4 && (
          <DoctorsAndServices
            formData={formData}
            errors={errors}
            specializations={specializations}
            updateFormData={updateFormData}
            files={files}
            setFiles={setFiles}
          />
        )}
        {currentStep === 5 && (
          <FilesUpload
            files={files}
            setFiles={setFiles}
            errors={errors}
            termsAccepted={termsAccepted}
            setTermsAccepted={setTermsAccepted}
            setShowTermsModal={setShowTermsModal}
          />
        )}
        </div>

        {/* Navigation Buttons */}
        <div className="registration-actions form-navigation">
          {currentStep > 1 && (
            <button
              type="button"
              onClick={prevStep}
              className="btn btn-secondary"
              disabled={isSubmitting}
            >
              Previous
            </button>
          )}
          
          {currentStep < steps.length ? (
            <button
              type="button"
              onClick={nextStep}
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              Next Step
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="btn btn-success"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Registering...' : 'Complete Registration'}
            </button>
          )}
        </div>
        
        {/* Login Link */}
        {currentStep === 1 && (
          <div className="login-link" style={{ textAlign: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #eee' }}>
            <p>Already have an account? <button onClick={() => navigate('/login')} className="link-button" style={{ background: 'none', border: 'none', color: '#4f46e5', textDecoration: 'underline', cursor: 'pointer' }}>Login Here</button></p>
          </div>
        )}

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
    </div>
  );
};

export default CompleteClinicRegistration;