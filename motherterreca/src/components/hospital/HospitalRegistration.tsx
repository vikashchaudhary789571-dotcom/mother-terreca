import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/NotificationContext';
import type {
  HospitalRegistrationData,
  FormStep,
  ValidationErrors
} from '../../types/hospitalRegistration';
import { AddressLocationStep, ContactDetailsStep, HospitalDetailsStep } from './RegistrationSteps';
import { DoctorsStep, MediaDocumentsStep } from './RegistrationStepsAdvanced';
import { getSpecializations } from '../../services/specializationAPI';
import type { Specialization } from '../../services/specializationAPI';
import DoctorHospitalTerms from '../shared/DoctorHospitalTerms';
import './HospitalRegistration.css';

const HospitalRegistration = () => {
  const navigate = useNavigate();
  const { register, isLoading } = useAuth();
  const toast = useToast();

  // Form Steps
  const [currentStep, setCurrentStep] = useState(0);
  const [steps] = useState<FormStep[]>([
    { id: 'basic', title: 'Basic Information', description: 'Hospital name, email, password', isCompleted: false, isActive: true },
    { id: 'address', title: 'Address & Location', description: 'Hospital address and geo-location', isCompleted: false, isActive: false },
    { id: 'hospital', title: 'Hospital Details', description: 'Registration, beds, facilities', isCompleted: false, isActive: false },
    { id: 'doctors', title: 'Doctors Information', description: 'Add doctors and their details', isCompleted: false, isActive: false },
    { id: 'media', title: 'Media & Documents', description: 'Logo, certificates and terms', isCompleted: false, isActive: false },
  ]);

  // Form Data
  const [formData, setFormData] = useState<HospitalRegistrationData>({
    // Basic Info
    name: '',
    email: '',
    password: '',
    phone: '',
    whatsappNumber: '',
    role: 'hospital',
    description: '',
    website: '',

    // Address
    address: {
      street: '',
      landmark: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India'
    },

    // Contact Numbers
    contactNumbers: [
      { type: 'primary', number: '', isActive: true },
      { type: 'emergency', number: '', isActive: true },
      { type: 'whatsapp', number: '', isActive: true }
    ],

    // Business Hours
    businessHours: {
      monday: { open: '09:00', close: '20:00', isClosed: false },
      tuesday: { open: '09:00', close: '20:00', isClosed: false },
      wednesday: { open: '09:00', close: '20:00', isClosed: false },
      thursday: { open: '09:00', close: '20:00', isClosed: false },
      friday: { open: '09:00', close: '20:00', isClosed: false },
      saturday: { open: '09:00', close: '18:00', isClosed: false },
      sunday: { open: '10:00', close: '14:00', isClosed: false },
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

    // Hospital Details
    hospitalDetails: {
      registrationNumber: '',
      establishedYear: new Date().getFullYear(),
      totalBeds: 1,
      icuBeds: 0,
      specializations: [],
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
      facilities: [],
      emergencyServices: true,
      ambulanceService: true,
      ambulanceNumber: '108',
      insuranceAccepted: [],
      paymentModes: ['Cash', 'Card', 'UPI'],
      accreditations: []
    },

    // Account Details
    accountDetails: {
      bankName: '',
      accountHolderName: '',
      accountNumber: '',
      ifscCode: '',
      upiId: ''
    },

    // Coin System
    coinAcceptancePercentage: 20
  });

  // Files
  const [files, setFiles] = useState({
    logo: null as File | null,
    banner: null as File | null,
    gallery: [] as File[],
    certificates: [] as File[],
    doctorPhotos: {} as { [key: string]: File },
    doctorGallery: {} as { [key: string]: File[] }
  });

  // Validation
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [confirmPassword, setConfirmPassword] = useState('');
  // Terms and Conditions Modal
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  // Available options
  const [availableSpecializations, setAvailableSpecializations] = useState<Specialization[]>([]);

  // Fetch specializations from API
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        console.log('🔄 Fetching specializations from API...');
        const response = await getSpecializations();
        console.log('📥 Specializations response:', response);
        
        if (response && response.length > 0) {
          setAvailableSpecializations(response);
          console.log('✅ Specializations loaded successfully:', response.length, 'items');
          console.log('📋 Available specializations:', response.map((s) => `${s.name} (${s._id})`).join(', '));
        } else {
          console.log('⚠️ API returned no specializations, keeping fallback data');
        }
      } catch (error) {
        console.error('❌ Error loading specializations:', error);
        // Using fallback specializations data silently
      }
    };
    
    fetchSpecializations();
  }, []);

  const insuranceOptions = ['Star Health', 'ICICI Lombard', 'HDFC Ergo', 'Max Bupa', 'Care Health', 'Bajaj Allianz'];
  const paymentOptions = ['Cash', 'Card', 'UPI', 'Insurance', 'EMI', 'Cheque'];
  const dayOptions = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Handle input changes
  const handleInputChange = (field: string, value: any, section?: string, index?: number) => {
    if (section && index !== undefined) {
      // Handle arrays within hospitalDetails (doctors, facilities)
      if (section === 'doctors') {
        setFormData(prev => ({
          ...prev,
          hospitalDetails: {
            ...prev.hospitalDetails,
            doctors: prev.hospitalDetails.doctors.map((item: any, i: number) =>
              i === index ? { ...item, [field]: value } : item
            )
          }
        }));
      } else if (section === 'facilities') {
        setFormData(prev => ({
          ...prev,
          hospitalDetails: {
            ...prev.hospitalDetails,
            facilities: prev.hospitalDetails.facilities.map((item: any, i: number) =>
              i === index ? { ...item, [field]: value } : item
            )
          }
        }));
      } else {
        // Handle other arrays at root level
        setFormData(prev => {
          const sectionData = prev[section as keyof typeof prev];
          if (Array.isArray(sectionData)) {
            return {
              ...prev,
              [section]: sectionData.map((item: any, i: number) =>
                i === index ? { ...item, [field]: value } : item
              )
            };
          }
          return prev;
        });
      }
    } else if (section) {
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...(prev[section as keyof typeof prev] as object),
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  // Add new items to arrays
  const addArrayItem = (section: string, newItem: any) => {
    if (section === 'doctors') {
      setFormData(prev => ({
        ...prev,
        hospitalDetails: {
          ...prev.hospitalDetails,
          doctors: [...prev.hospitalDetails.doctors, newItem]
        }
      }));
    } else if (section === 'facilities') {
      setFormData(prev => ({
        ...prev,
        hospitalDetails: {
          ...prev.hospitalDetails,
          facilities: [...prev.hospitalDetails.facilities, newItem]
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [section]: [...(prev[section as keyof typeof prev] as any[]), newItem]
      }));
    }
  };

  // Remove items from arrays
  const removeArrayItem = (section: string, index: number) => {
    if (section === 'doctors') {
      setFormData(prev => ({
        ...prev,
        hospitalDetails: {
          ...prev.hospitalDetails,
          doctors: prev.hospitalDetails.doctors.filter((_, i) => i !== index)
        }
      }));
    } else if (section === 'facilities') {
      setFormData(prev => ({
        ...prev,
        hospitalDetails: {
          ...prev.hospitalDetails,
          facilities: prev.hospitalDetails.facilities.filter((_, i) => i !== index)
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [section]: (prev[section as keyof typeof prev] as any[]).filter((_, i) => i !== index)
      }));
    }
  };

  // File handling
  const handleFileChange = (field: string, files: FileList | null, index?: number) => {
    if (!files || files.length === 0) return;

    if (field === 'gallery' || field === 'certificates') {
      setFiles(prev => ({
        ...prev,
        [field]: [...prev[field as keyof typeof prev] as File[], ...Array.from(files)]
      }));
    } else if (field === 'doctorPhotos' && index !== undefined) {
      setFiles(prev => ({
        ...prev,
        doctorPhotos: {
          ...prev.doctorPhotos,
          [`doctorPhoto${index}`]: files[0]
        }
      }));
    } else if (field === 'doctorGallery' && index !== undefined) {
      // Handle multiple gallery photos for each doctor
      const newPhotos = Array.from(files).slice(0, 10); // Max 10 photos
      setFiles(prev => ({
        ...prev,
        doctorGallery: {
          ...prev.doctorGallery,
          [`doctorGallery${index}`]: newPhotos
        }
      }));
    } else {
      setFiles(prev => ({
        ...prev,
        [field]: files[0]
      }));
    }
  };

  // Validation functions
  const validateStep = (stepIndex: number): boolean => {
    const newErrors: ValidationErrors = {};

    switch (stepIndex) {
      case 0: // Basic Information
        if (!formData.name.trim()) newErrors.name = 'Hospital name is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
        if (!formData.password) newErrors.password = 'Password is required';
        if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
        if (formData.password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
        if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
        // Clean phone and check for 10 digits
        const cleanedPhone = formData.phone.replace(/\D/g, '');
        if (cleanedPhone.length < 10) newErrors.phone = 'Phone number must have at least 10 digits';
        break;

      case 1: // Address & Location
        if (!formData.address.street.trim()) newErrors.street = 'Street address is required';
        if (!formData.address.district.trim()) newErrors.district = 'District is required';
        if (!formData.address.state.trim()) newErrors.state = 'State is required';
        if (!formData.address.pincode.trim()) newErrors.pincode = 'Pincode is required';
        if (!/^\d{6}$/.test(formData.address.pincode)) newErrors.pincode = 'Pincode must be 6 digits';
        break;

      case 2: // Contact Details
        const validContacts = formData.contactNumbers.filter(contact => contact.number.trim());
        if (validContacts.length === 0) newErrors.contactNumbers = 'At least one contact number is required';
        break;

      case 3: // Hospital Details
        if (!formData.hospitalDetails.registrationNumber.trim()) {
          newErrors.registrationNumber = 'Registration number is required';
        }
        if (!formData.hospitalDetails.totalBeds || formData.hospitalDetails.totalBeds <= 0) {
          newErrors.totalBeds = 'Please enter the total number of beds (must be at least 1)';
        }
        break;

      case 4: // Doctors Information
        // Doctors validation is handled by the DoctorsStep component
        break;

      case 5: // Media & Documents
        // File validation is handled by the MediaDocumentsStep component
        // Validate Terms and Conditions acceptance
        if (!termsAccepted) {
          newErrors.terms = 'You must accept the Terms & Conditions to register';
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Navigation between steps
  const nextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < steps.length - 1) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const goToStep = (stepIndex: number) => {
    setCurrentStep(stepIndex);
  };

  // Form submission
  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    // Validate Terms and Conditions acceptance
    if (!termsAccepted) {
      setErrors(prev => ({ ...prev, terms: 'You must accept the Terms & Conditions to register' }));
      toast?.error('Terms Required', 'Please read and accept the Terms & Conditions to continue');
      return;
    }

    try {
      // Clean phone number - only digits, last 10 digits
      const cleanPhone = (phone: string) => {
        const digits = phone.replace(/\D/g, '');
        return digits.length >= 10 ? digits.slice(-10) : digits;
      };

      const cleanedPhone = cleanPhone(formData.phone || '');
      
      // Validate phone before sending
      if (cleanedPhone.length !== 10) {
        toast?.error('Invalid Phone', 'Phone number must be exactly 10 digits');
        return;
      }

      // Create MINIMAL registration data - only required fields
      const registrationData: any = {
        name: formData.name?.trim(),
        email: formData.email?.trim().toLowerCase(),
        password: formData.password?.trim(),
        phone: cleanedPhone,
        role: 'hospital',
        address: {
          street: formData.address.street?.trim() || '',
          city: formData.address.district?.trim() || '',
          state: formData.address.state?.trim() || '',
          pincode: formData.address.pincode?.trim() || '',
          country: 'India'
        }
      };

      console.log('📤 Sending MINIMAL registration data:', JSON.stringify(registrationData, null, 2));
      
      // Add optional fields only if they have values
      if (formData.description?.trim()) {
        registrationData.description = formData.description.trim();
      }
      
      if (formData.website?.trim()) {
        registrationData.website = formData.website.trim();
      }

      // Skip hospital details and account details for now - test with minimal data first
      // These can be added later via profile update

      // Validate required fields
      if (!registrationData.name || !registrationData.email || !registrationData.password || !registrationData.phone) {
        toast?.error('Missing Fields', 'Please fill all required fields: name, email, password, and phone');
        return;
      }
      
      if (!registrationData.address.city || !registrationData.address.state || !registrationData.address.pincode) {
        toast?.error('Missing Address', 'Please fill all required address fields: district, state, and pincode');
        return;
      }

      console.log('📤 Sending hospital registration data:', JSON.stringify(registrationData, null, 2));

      // FIXED: Rewrite FormData to match backend parseNestedObject expectations
      // Backend expects flat FormData with nested bracket notation, NOT JSON in 'data' field
      const formDataToSend = new FormData();
      
      // Basic fields
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('password', formData.password);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('role', 'hospital');
      if (formData.description) formDataToSend.append('description', formData.description);
      if (formData.website) formDataToSend.append('website', formData.website);
      if (formData.whatsappNumber) formDataToSend.append('whatsappNumber', formData.whatsappNumber);

      // Address fields
      formDataToSend.append('address[street]', formData.address.street);
      if (formData.address.landmark) formDataToSend.append('address[landmark]', formData.address.landmark);
      formDataToSend.append('address[district]', formData.address.district);
      formDataToSend.append('address[state]', formData.address.state);
      formDataToSend.append('address[pincode]', formData.address.pincode);
      formDataToSend.append('address[country]', formData.address.country);

      // GeoLocation (if provided)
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

      // Hospital details
      const hd = formData.hospitalDetails;
      formDataToSend.append('hospitalDetails[registrationNumber]', hd.registrationNumber);
      formDataToSend.append('hospitalDetails[establishedYear]', hd.establishedYear.toString());
      formDataToSend.append('hospitalDetails[totalBeds]', hd.totalBeds.toString());
      formDataToSend.append('hospitalDetails[icuBeds]', hd.icuBeds.toString());
      formDataToSend.append('hospitalDetails[emergencyServices]', hd.emergencyServices.toString());
      formDataToSend.append('hospitalDetails[ambulanceService]', hd.ambulanceService.toString());
      if (hd.ambulanceNumber) formDataToSend.append('hospitalDetails[ambulanceNumber]', hd.ambulanceNumber);

      // Specializations (ObjectId array)
      hd.specializations.forEach((specializationId, index) => {
        formDataToSend.append(`hospitalDetails[specializations][${index}]`, specializationId);
      });

      // Doctors
      hd.doctors.forEach((doctor, index) => {
        formDataToSend.append(`hospitalDetails[doctors][${index}][name]`, doctor.name);
        formDataToSend.append(`hospitalDetails[doctors][${index}][phone]`, doctor.phone);
        formDataToSend.append(`hospitalDetails[doctors][${index}][designation]`, doctor.designation);
        if (doctor.specialization) {
          formDataToSend.append(`hospitalDetails[doctors][${index}][specialization]`, doctor.specialization);
        }
        doctor.degrees.forEach((degree, degreeIndex) => {
          formDataToSend.append(`hospitalDetails[doctors][${index}][degrees][${degreeIndex}]`, degree);
        });
        formDataToSend.append(`hospitalDetails[doctors][${index}][experience]`, doctor.experience.toString());
        formDataToSend.append(`hospitalDetails[doctors][${index}][consultationFee]`, doctor.consultationFee.toString());
        doctor.availableDays.forEach((day, dayIndex) => {
          formDataToSend.append(`hospitalDetails[doctors][${index}][availableDays][${dayIndex}]`, day);
        });
        formDataToSend.append(`hospitalDetails[doctors][${index}][timings][from]`, doctor.timings.from);
        formDataToSend.append(`hospitalDetails[doctors][${index}][timings][to]`, doctor.timings.to);
        formDataToSend.append(`hospitalDetails[doctors][${index}][isActive]`, doctor.isActive.toString());
      });

      // Facilities
      hd.facilities.forEach((facility, index) => {
        if (typeof facility === 'string') {
          formDataToSend.append(`hospitalDetails[facilities][${index}]`, facility);
        } else {
          formDataToSend.append(`hospitalDetails[facilities][${index}][name]`, facility.name);
          if (facility.description) formDataToSend.append(`hospitalDetails[facilities][${index}][description]`, facility.description);
          if (facility.icon) formDataToSend.append(`hospitalDetails[facilities][${index}][icon]`, facility.icon);
        }
      });

      // Insurance and payment modes
      hd.insuranceAccepted.forEach((insurance, index) => {
        formDataToSend.append(`hospitalDetails[insuranceAccepted][${index}]`, insurance);
      });
      hd.paymentModes.forEach((mode, index) => {
        formDataToSend.append(`hospitalDetails[paymentModes][${index}]`, mode);
      });

      // Accreditations
      hd.accreditations.forEach((accred, index) => {
        formDataToSend.append(`hospitalDetails[accreditations][${index}][name]`, accred.name);
        if (accred.certificateUrl) formDataToSend.append(`hospitalDetails[accreditations][${index}][certificateUrl]`, accred.certificateUrl);
        if (accred.validTill) formDataToSend.append(`hospitalDetails[accreditations][${index}][validTill]`, accred.validTill);
      });

      // Coin acceptance percentage
      if (formData.coinAcceptancePercentage !== undefined) {
        formDataToSend.append('coinAcceptancePercentage', formData.coinAcceptancePercentage.toString());
      }

      // Account details
      Object.entries(formData.accountDetails).forEach(([key, value]) => {
        if (value) formDataToSend.append(`accountDetails[${key}]`, value);
      });

      // File uploads
      if (files.logo) formDataToSend.append('logo', files.logo);
      if (files.banner) formDataToSend.append('banner', files.banner);
      
      files.gallery.forEach((file) => {
        formDataToSend.append('gallery', file);
      });
      
      files.certificates.forEach((file) => {
        formDataToSend.append('certificates', file);
      });

      // Doctor photos with proper indexing (doctorPhoto0, doctorPhoto1, etc.)
      Object.entries(files.doctorPhotos).forEach(([key, file]) => {
        // Key is already in format "doctorPhoto0", extract just the number for FormData
        const match = key.match(/doctorPhoto(\d+)/);
        if (match) {
          const index = match[1];
          console.log(`📸 Adding doctor photo: doctorPhoto${index}`, file.name);
          formDataToSend.append(`doctorPhoto${index}`, file);
        }
      });

      // Doctor gallery photos with proper indexing
      Object.entries(files.doctorGallery).forEach(([key, galleryFiles]) => {
        const match = key.match(/doctorGallery(\d+)/);
        if (match) {
          const index = match[1];
          galleryFiles.forEach((file, photoIdx) => {
            console.log(`📷 Adding doctor gallery photo: doctorGallery${index}_${photoIdx}`, file.name);
            formDataToSend.append(`doctorGallery${index}`, file);
          });
        }
      });

      console.log('📤 Sending FormData with proper nested bracket notation');
      console.log('🩺 Total doctors in form:', formData.hospitalDetails.doctors.length);
      console.log('📸 Total doctor photos:', Object.keys(files.doctorPhotos).length);
      console.log('📷 Total doctor galleries:', Object.keys(files.doctorGallery).length);

      // Submit directly to signup endpoint
      const response = await fetch('https://nk4.soarasf.com/api/auth/signup', {
        method: 'POST',
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Registration failed');
      }

      const success = result.success;
      
      if (success) {
        toast?.success('Hospital Registration Successful! 🎉', 'Your hospital has been registered successfully. Please login to access your dashboard.');
        // Redirect to login page instead of dashboard
        navigate('/login');
      } else {
        // Get error from AuthContext
        const errorMsg = 'Registration failed - please check console for details';
        toast?.error('Registration Failed', errorMsg);
      }
    } catch (error: any) {
      console.error('❌ Registration error details:', error);
      
      // Handle backend validation errors
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const validationErrors: ValidationErrors = {};
        error.response.data.errors.forEach((err: any) => {
          validationErrors[err.field] = err.message;
        });
        setErrors(validationErrors);
        toast?.error('Validation Error', 'Please check the highlighted fields');
      } else if (error.response?.data?.message) {
        // Handle specific error messages like "User with this email already exists"
        const message = error.response.data.message;
        
        if (message.includes('email already exists')) {
          setErrors({ email: 'This email is already registered. Please use a different email or login.' });
          toast?.error('Email Already Exists', 'This email is already registered');
        } else if (message.includes('phone number already exists')) {
          setErrors({ phone: 'This phone number is already registered. Please use a different number.' });
          toast?.error('Phone Already Exists', 'This phone number is already registered');
        } else {
          toast?.error('Registration Failed', message);
        }
      } else {
        const errorMessage = error.message || 'Registration failed. Please check your details and try again.';
        toast?.error('Registration Failed', errorMessage);
      }
    }
  };

  return (
    <div className="hospital-registration">
      <div className="registration-container">
        {/* Progress Steps */}
        <div className="steps-header">
          <h1>Hospital Registration</h1>
          <div className="steps-navigation">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`step ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
                onClick={() => goToStep(index)}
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
          {currentStep === 0 && (
            <BasicInformationStep
              data={formData}
              confirmPassword={confirmPassword}
              errors={errors}
              onChange={handleInputChange}
              onConfirmPasswordChange={setConfirmPassword}
            />
          )}

          {currentStep === 1 && (
            <AddressLocationStep
              data={formData.address}
              errors={errors}
              onChange={handleInputChange}
            />
          )}

          {currentStep === 2 && (
            <HospitalDetailsStep
              data={formData.hospitalDetails}
              socialLinks={formData.socialLinks!}
              availableSpecializations={availableSpecializations}
              insuranceOptions={insuranceOptions}
              paymentOptions={paymentOptions}
              errors={errors}
              onChange={handleInputChange}
              onAddFacility={() => addArrayItem('facilities', { name: '', description: '', icon: '' })}
              onRemoveFacility={(index) => removeArrayItem('facilities', index)}
            />
          )}

          {currentStep === 3 && (
            <DoctorsStep
              doctors={formData.hospitalDetails.doctors}
              availableSpecializations={availableSpecializations}
              dayOptions={dayOptions}
              files={{...files.doctorPhotos, ...files.doctorGallery}}
              errors={errors}
              onChange={handleInputChange}
              onFileChange={handleFileChange}
              onAddDoctor={() => addArrayItem('doctors', {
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
              })}
              onRemoveDoctor={(index) => removeArrayItem('doctors', index)}
            />
          )}

          {currentStep === 4 && (
            <MediaDocumentsStep
              files={files}
              errors={errors}
              onFileChange={handleFileChange}
              termsAccepted={termsAccepted}
              setTermsAccepted={setTermsAccepted}
              setShowTermsModal={setShowTermsModal}
            />
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="form-navigation">
          {currentStep > 0 && (
            <button type="button" className="btn btn-secondary" onClick={prevStep}>
              Previous
            </button>
          )}
          
          {currentStep < steps.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={nextStep}>
              Next Step
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-success"
              onClick={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? 'Registering...' : 'Complete Registration'}
            </button>
          )}
        </div>
        
        {/* Login Link */}
        <div className="login-link" style={{ textAlign: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #eee' }}>
          <p>Already have an account? <button onClick={() => navigate('/login')} className="link-button" style={{ background: 'none', border: 'none', color: '#007bff', textDecoration: 'underline', cursor: 'pointer' }}>Login Here</button></p>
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
        userType={formData.role as 'hospital' | 'clinic' | 'medical'}
      />
    </div>
  );
};

// Step Components (to be implemented separately for better organization)
const BasicInformationStep = ({ data, confirmPassword, errors, onChange, onConfirmPasswordChange }: any) => (
  <div className="step-content basic-info">
    <h2>Basic Information</h2>
    <p>Enter your hospital's basic information to get started.</p>
    
    <div className="form-grid">
      <div className="form-group">
        <label>Hospital Name *</label>
        <input
          type="text"
          value={data.name}
          onChange={(e) => onChange('name', e.target.value)}
          className={errors.name ? 'error' : ''}
          placeholder="Enter hospital name"
        />
        {errors.name && <span className="error-message">{errors.name}</span>}
      </div>

      <div className="form-group">
        <label>Email Address *</label>
        <input
          type="email"
          value={data.email}
          onChange={(e) => onChange('email', e.target.value)}
          className={errors.email ? 'error' : ''}
          placeholder="hospital@example.com"
        />
        {errors.email && <span className="error-message">{errors.email}</span>}
      </div>

      <div className="form-group">
        <label>Phone Number *</label>
        <input
          type="tel"
          value={data.phone}
          onChange={(e) => onChange('phone', e.target.value)}
          className={errors.phone ? 'error' : ''}
          placeholder="10-digit phone number"
        />
        {errors.phone && <span className="error-message">{errors.phone}</span>}
      </div>

      <div className="form-group">
        <label>WhatsApp Number</label>
        <input
          type="tel"
          value={data.whatsappNumber || ''}
          onChange={(e) => onChange('whatsappNumber', e.target.value)}
          placeholder="10-digit WhatsApp number (optional)"
        />
      </div>

      <div className="form-group full-width">
        <label>Description</label>
        <textarea
          value={data.description}
          onChange={(e) => onChange('description', e.target.value)}
          placeholder="Brief description of your hospital"
          rows={3}
        />
      </div>

      <div className="form-group">
        <label>Password *</label>
        <input
          type="password"
          value={data.password}
          onChange={(e) => onChange('password', e.target.value)}
          className={errors.password ? 'error' : ''}
          placeholder="Minimum 6 characters"
        />
        {errors.password && <span className="error-message">{errors.password}</span>}
      </div>

      <div className="form-group">
        <label>Confirm Password *</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
          className={errors.confirmPassword ? 'error' : ''}
          placeholder="Repeat password"
        />
        {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
      </div>
    </div>
  </div>
);

// Additional step components would be implemented similarly...

export default HospitalRegistration;