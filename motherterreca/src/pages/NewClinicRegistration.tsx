import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/NotificationContext';
import './ClinicRegistration.css';
import { getSpecializations } from '../services/specializationAPI';
import { classifyNetworkError } from '../utils/networkUtils';
import type {
  ClinicRegistrationData,
  ClinicFiles,
  ValidationErrors,
  ContactNumber,
  Doctor,
  Service,
  FormStep
} from '../types/clinicRegistration';

// Import step components
import { ClinicInformation, DoctorsManagement, ServicesAndFacilities } from './ClinicRegistrationSteps';
import { AccountDetails, MediaUpload } from './ClinicRegistrationFinal';

// Define the steps for the registration process
const REGISTRATION_STEPS: FormStep[] = [
  { id: 'basic', title: 'Basic Information', description: 'Clinic name, contact info', isCompleted: false, isActive: true },
  { id: 'address', title: 'Address & Location', description: 'Clinic location details', isCompleted: false, isActive: false },
  { id: 'business', title: 'Business Details', description: 'Hours, social links', isCompleted: false, isActive: false },
  { id: 'clinic', title: 'Clinic Information', description: 'Type, registration details', isCompleted: false, isActive: false },
  { id: 'doctors', title: 'Doctor Management', description: 'Add doctors and specialties', isCompleted: false, isActive: false },
  { id: 'services', title: 'Services & Facilities', description: 'Services and facilities offered', isCompleted: false, isActive: false },
  { id: 'account', title: 'Account Details', description: 'Banking and payment info', isCompleted: false, isActive: false },
  { id: 'media', title: 'Media & Documents', description: 'Upload images and certificates', isCompleted: false, isActive: false },
];

// Basic Information Component (Updated version)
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
  const [contactNumbers, setContactNumbers] = useState<ContactNumber[]>(
    formData.contactNumbers.length > 0 ? formData.contactNumbers : [
      { type: 'primary', number: '', isActive: true }
    ]
  );

  const addContactNumber = () => {
    const newContact: ContactNumber = { type: 'secondary', number: '', isActive: true };
    setContactNumbers([...contactNumbers, newContact]);
  };

  const updateContactNumber = (index: number, field: keyof ContactNumber, value: any) => {
    const updated = contactNumbers.map((contact, i) => 
      i === index ? { ...contact, [field]: value } : contact
    );
    setContactNumbers(updated);
    updateFormData('contactNumbers', updated);
  };

  const removeContactNumber = (index: number) => {
    if (contactNumbers.length > 1) {
      const updated = contactNumbers.filter((_, i) => i !== index);
      setContactNumbers(updated);
      updateFormData('contactNumbers', updated);
    }
  };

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
            placeholder="clinic@example.com"
          />
          {errors.email && <span className="error-text">{errors.email}</span>}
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
            placeholder="Enter password (min 6 characters)"
          />
          {errors.password && <span className="error-text">{errors.password}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="phone">Primary Phone *</label>
          <input
            type="tel"
            id="phone"
            value={formData.phone}
            onChange={(e) => updateFormData('phone', e.target.value)}
            className={errors.phone ? 'error' : ''}
            placeholder="10-digit phone number"
            maxLength={10}
          />
          {errors.phone && <span className="error-text">{errors.phone}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group full-width">
          <label htmlFor="description">Clinic Description</label>
          <textarea
            id="description"
            value={formData.description || ''}
            onChange={(e) => updateFormData('description', e.target.value)}
            placeholder="Brief description of your clinic and services"
            rows={3}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="website">Website URL</label>
          <input
            type="url"
            id="website"
            value={formData.website || ''}
            onChange={(e) => updateFormData('website', e.target.value)}
            placeholder="https://www.yourclinic.com"
          />
        </div>
      </div>

      {/* Contact Numbers Section */}
      <div className="contact-numbers-section">
        <div className="section-header">
          <h3>Contact Numbers</h3>
          <button type="button" className="btn btn-secondary" onClick={addContactNumber}>
            Add Contact
          </button>
        </div>

        {contactNumbers.map((contact, index) => (
          <div key={index} className="contact-number-row">
            <div className="form-group">
              <label>Type</label>
              <select
                value={contact.type}
                onChange={(e) => updateContactNumber(index, 'type', e.target.value)}
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="landline">Landline</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>

            <div className="form-group">
              <label>Number</label>
              <input
                type="tel"
                value={contact.number}
                onChange={(e) => updateContactNumber(index, 'number', e.target.value)}
                placeholder="Enter phone number"
              />
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={contact.isActive}
                  onChange={(e) => updateContactNumber(index, 'isActive', e.target.checked)}
                />
                Active
              </label>
            </div>

            {contactNumbers.length > 1 && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeContactNumber(index)}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Address Information Component
interface AddressInformationProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const AddressInformation: React.FC<AddressInformationProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  const updateAddress = (field: string, value: string) => {
    updateFormData('address', { ...formData.address, [field]: value });
  };

  const updateGeoLocation = () => {
    // Auto-generate formatted address when address fields change
    const { street, district, state, pincode } = formData.address;
    if (street && district && state) {
      const formattedAddress = `${street}, ${district}, ${state} ${pincode}`;
      updateFormData('geoLocation', {
        ...formData.geoLocation,
        formattedAddress
      });
    }
  };

  useEffect(() => {
    updateGeoLocation();
  }, [formData.address]);

  return (
    <div className="form-section">
      <h2>Address & Location Information</h2>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="street">Street Address *</label>
          <input
            type="text"
            id="street"
            value={formData.address.street}
            onChange={(e) => updateAddress('street', e.target.value)}
            className={errors['address.street'] ? 'error' : ''}
            placeholder="Enter street address"
          />
          {errors['address.street'] && <span className="error-text">{errors['address.street']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="landmark">Landmark</label>
          <input
            type="text"
            id="landmark"
            value={formData.address.landmark || ''}
            onChange={(e) => updateAddress('landmark', e.target.value)}
            placeholder="Nearby landmark"
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="district">District *</label>
          <input
            type="text"
            id="district"
            value={formData.address.district}
            onChange={(e) => updateAddress('district', e.target.value)}
            className={errors['address.district'] ? 'error' : ''}
            placeholder="Enter district"
          />
          {errors['address.district'] && <span className="error-text">{errors['address.district']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="state">State *</label>
          <input
            type="text"
            id="state"
            value={formData.address.state}
            onChange={(e) => updateAddress('state', e.target.value)}
            className={errors['address.state'] ? 'error' : ''}
            placeholder="Enter state"
          />
          {errors['address.state'] && <span className="error-text">{errors['address.state']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="pincode">Pincode *</label>
          <input
            type="text"
            id="pincode"
            value={formData.address.pincode}
            onChange={(e) => updateAddress('pincode', e.target.value)}
            className={errors['address.pincode'] ? 'error' : ''}
            placeholder="6-digit pincode"
            maxLength={6}
          />
          {errors['address.pincode'] && <span className="error-text">{errors['address.pincode']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="country">Country *</label>
          <input
            type="text"
            id="country"
            value={formData.address.country}
            onChange={(e) => updateAddress('country', e.target.value)}
            className={errors['address.country'] ? 'error' : ''}
            placeholder="Country"
          />
          {errors['address.country'] && <span className="error-text">{errors['address.country']}</span>}
        </div>
      </div>

      {/* Geo Location Section */}
      <div className="geo-location-section">
        <h3>Geo Location (Optional)</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="longitude">Longitude</label>
            <input
              type="number"
              id="longitude"
              step="any"
              value={formData.geoLocation?.coordinates[0] || ''}
              onChange={(e) => updateFormData('geoLocation', {
                ...formData.geoLocation,
                type: 'Point',
                coordinates: [parseFloat(e.target.value) || 0, formData.geoLocation?.coordinates[1] || 0]
              })}
              placeholder="e.g., 72.8777"
            />
          </div>

          <div className="form-group">
            <label htmlFor="latitude">Latitude</label>
            <input
              type="number"
              id="latitude"
              step="any"
              value={formData.geoLocation?.coordinates[1] || ''}
              onChange={(e) => updateFormData('geoLocation', {
                ...formData.geoLocation,
                type: 'Point',
                coordinates: [formData.geoLocation?.coordinates[0] || 0, parseFloat(e.target.value) || 0]
              })}
              placeholder="e.g., 19.0760"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group full-width">
            <label htmlFor="formattedAddress">Formatted Address</label>
            <input
              type="text"
              id="formattedAddress"
              value={formData.geoLocation?.formattedAddress || ''}
              onChange={(e) => updateFormData('geoLocation', {
                ...formData.geoLocation,
                formattedAddress: e.target.value
              })}
              placeholder="Auto-generated from address fields"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Business Hours Component  
interface BusinessDetailsProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const BusinessDetails: React.FC<BusinessDetailsProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const updateBusinessHours = (day: string, field: string, value: any) => {
    const currentDaySchedule = formData.businessHours[day as keyof typeof formData.businessHours];
    if (typeof currentDaySchedule === 'object' && currentDaySchedule !== null) {
      updateFormData('businessHours', {
        ...formData.businessHours,
        [day]: {
          ...currentDaySchedule,
          [field]: value
        }
      });
    }
  };

  const updateSocialLinks = (platform: string, value: string) => {
    updateFormData('socialLinks', {
      ...formData.socialLinks,
      [platform]: value
    });
  };

  return (
    <div className="form-section">
      <h2>Business Details</h2>
      
      {/* Business Hours Section */}
      <div className="business-hours-section">
        <h3>Business Hours</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={formData.businessHours.is24Hours}
                onChange={(e) => updateFormData('businessHours', {
                  ...formData.businessHours,
                  is24Hours: e.target.checked
                })}
              />
              24 Hours Open
            </label>
          </div>

          <div className="form-group">
            <label htmlFor="timezone">Timezone</label>
            <select
              id="timezone"
              value={formData.businessHours.timezone}
              onChange={(e) => updateFormData('businessHours', {
                ...formData.businessHours,
                timezone: e.target.value
              })}
            >
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="Asia/Mumbai">Asia/Mumbai</option>
              <option value="Asia/Delhi">Asia/Delhi</option>
            </select>
          </div>
        </div>

        {!formData.businessHours.is24Hours && (
          <div className="business-hours-grid">
            {days.map((day, index) => {
              const daySchedule = formData.businessHours[day as keyof typeof formData.businessHours];
              if (typeof daySchedule === 'object' && daySchedule !== null && 'open' in daySchedule) {
                return (
                  <div key={day} className="day-schedule">
                    <div className="day-header">
                      <label>{dayLabels[index]}</label>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={!daySchedule.isClosed}
                          onChange={(e) => updateBusinessHours(day, 'isClosed', !e.target.checked)}
                        />
                        Open
                      </label>
                    </div>

                    {!daySchedule.isClosed && (
                      <div className="time-inputs">
                        <input
                          type="time"
                          value={daySchedule.open}
                          onChange={(e) => updateBusinessHours(day, 'open', e.target.value)}
                          placeholder="Open time"
                        />
                        <span>to</span>
                        <input
                          type="time"
                          value={daySchedule.close}
                          onChange={(e) => updateBusinessHours(day, 'close', e.target.value)}
                          placeholder="Close time"
                        />
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            })}
          </div>
        )}
      </div>

      {/* Social Links Section */}
      <div className="social-links-section">
        <h3>Social Media Links (Optional)</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="facebook">Facebook</label>
            <input
              type="url"
              id="facebook"
              value={formData.socialLinks?.facebook || ''}
              onChange={(e) => updateSocialLinks('facebook', e.target.value)}
              placeholder="https://facebook.com/yourclinic"
            />
          </div>

          <div className="form-group">
            <label htmlFor="instagram">Instagram</label>
            <input
              type="url"
              id="instagram"
              value={formData.socialLinks?.instagram || ''}
              onChange={(e) => updateSocialLinks('instagram', e.target.value)}
              placeholder="https://instagram.com/yourclinic"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="twitter">Twitter</label>
            <input
              type="url"
              id="twitter"
              value={formData.socialLinks?.twitter || ''}
              onChange={(e) => updateSocialLinks('twitter', e.target.value)}
              placeholder="https://twitter.com/yourclinic"
            />
          </div>

          <div className="form-group">
            <label htmlFor="linkedin">LinkedIn</label>
            <input
              type="url"
              id="linkedin"
              value={formData.socialLinks?.linkedin || ''}
              onChange={(e) => updateSocialLinks('linkedin', e.target.value)}
              placeholder="https://linkedin.com/company/yourclinic"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Registration Component
const NewClinicRegistration: React.FC = () => {
  const navigate = useNavigate();
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState<FormStep[]>(REGISTRATION_STEPS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [specializations, setSpecializations] = useState<any[]>([]);

  // Initialize form data with proper structure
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
      monday: { open: '09:00', close: '20:00', isClosed: false },
      tuesday: { open: '09:00', close: '20:00', isClosed: false },
      wednesday: { open: '09:00', close: '20:00', isClosed: false },
      thursday: { open: '09:00', close: '20:00', isClosed: false },
      friday: { open: '09:00', close: '20:00', isClosed: false },
      saturday: { open: '09:00', close: '17:00', isClosed: false },
      sunday: { open: '10:00', close: '14:00', isClosed: true },
      is24Hours: false,
      timezone: 'Asia/Kolkata'
    },
    socialLinks: {
      facebook: '',
      instagram: '',
      twitter: '',
      linkedin: ''
    },
    accountDetails: {
      bankName: '',
      accountNumber: '',
      accountHolderName: '',
      ifscCode: '',
      branchName: '',
      accountType: 'Current',
      panNumber: '',
      gstNumber: ''
    },
    coinAcceptancePercentage: 0,
    clinicDetails: {
      clinicType: 'general',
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
      paymentModes: ['Cash', 'Card', 'UPI']
    }
  });

  const [files, setFiles] = useState<ClinicFiles>({
    gallery: [],
    certificates: [],
    doctorPhotos: {}
  });

  // Fetch specializations on component mount
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        const specs = await getSpecializations();
        setSpecializations(specs);
      } catch (error) {
        console.error('Failed to fetch specializations:', error);
        showErrorToast('Failed to load specializations', 'Please refresh and try again');
      }
    };

    fetchSpecializations();
  }, [showErrorToast]);

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when field is updated
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateCurrentStep = (): boolean => {
    const newErrors: ValidationErrors = {};
    
    switch (steps[currentStep].id) {
      case 'basic':
        if (!formData.name.trim()) newErrors.name = 'Clinic name is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
        if (!formData.password) newErrors.password = 'Password is required';
        if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
        if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
        if (!/^\d{10}$/.test(formData.phone)) newErrors.phone = 'Phone must be 10 digits';
        break;

      case 'address':
        if (!formData.address.street.trim()) newErrors['address.street'] = 'Street address is required';
        if (!formData.address.district.trim()) newErrors['address.district'] = 'District is required';
        if (!formData.address.state.trim()) newErrors['address.state'] = 'State is required';
        if (!formData.address.pincode.trim()) newErrors['address.pincode'] = 'Pincode is required';
        if (!/^\d{6}$/.test(formData.address.pincode)) newErrors['address.pincode'] = 'Pincode must be 6 digits';
        if (!formData.address.country.trim()) newErrors['address.country'] = 'Country is required';
        break;

      case 'clinic':
        if (!formData.clinicDetails.registrationNumber.trim()) {
          newErrors['clinicDetails.registrationNumber'] = 'Registration number is required';
        }
        break;

      case 'account':
        if (!formData.accountDetails.bankName.trim()) {
          newErrors['accountDetails.bankName'] = 'Bank name is required';
        }
        if (!formData.accountDetails.accountNumber.trim()) {
          newErrors['accountDetails.accountNumber'] = 'Account number is required';
        }
        if (!formData.accountDetails.accountHolderName.trim()) {
          newErrors['accountDetails.accountHolderName'] = 'Account holder name is required';
        }
        if (!formData.accountDetails.ifscCode.trim()) {
          newErrors['accountDetails.ifscCode'] = 'IFSC code is required';
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Convert time format from HH:mm to HH:mm AM/PM for API
  const convertTimeFormat = (time: string): string => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour.toString().padStart(2, '0')}:${minutes} ${ampm}`;
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;

    setIsSubmitting(true);
    
    try {
      // Create FormData for multipart upload
      const formDataToSend = new FormData();
      
      // Basic fields
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('password', formData.password);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('role', 'clinic');
      
      if (formData.description) formDataToSend.append('description', formData.description);
      if (formData.website) formDataToSend.append('website', formData.website);

      // Address fields
      Object.entries(formData.address).forEach(([key, value]) => {
        formDataToSend.append(`address[${key}]`, value);
      });

      // GeoLocation fields (if provided)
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

      // Business hours with time conversion
      Object.entries(formData.businessHours).forEach(([day, schedule]) => {
        if (typeof schedule === 'object' && schedule !== null && 'open' in schedule) {
          formDataToSend.append(`businessHours[${day}][open]`, convertTimeFormat(schedule.open));
          formDataToSend.append(`businessHours[${day}][close]`, convertTimeFormat(schedule.close));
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
      Object.entries(formData.clinicDetails).forEach(([key, value]) => {
        if (key === 'doctors') {
          value.forEach((doctor: Doctor, index: number) => {
            formDataToSend.append(`clinicDetails[doctors][${index}][name]`, doctor.name);
            formDataToSend.append(`clinicDetails[doctors][${index}][phone]`, doctor.phone);
            formDataToSend.append(`clinicDetails[doctors][${index}][designation]`, doctor.designation);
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
            formDataToSend.append(`clinicDetails[doctors][${index}][timings][from]`, convertTimeFormat(doctor.timings.from));
            formDataToSend.append(`clinicDetails[doctors][${index}][timings][to]`, convertTimeFormat(doctor.timings.to));
            formDataToSend.append(`clinicDetails[doctors][${index}][isActive]`, doctor.isActive.toString());
          });
        } else if (key === 'services') {
          value.forEach((service: Service, index: number) => {
            formDataToSend.append(`clinicDetails[services][${index}][name]`, service.name);
            formDataToSend.append(`clinicDetails[services][${index}][description]`, service.description);
            formDataToSend.append(`clinicDetails[services][${index}][price]`, service.price.toString());
          });
        } else if (Array.isArray(value)) {
          value.forEach((item, index) => {
            formDataToSend.append(`clinicDetails[${key}][${index}]`, item.toString());
          });
        } else {
          formDataToSend.append(`clinicDetails[${key}]`, value.toString());
        }
      });

      // Account details
      Object.entries(formData.accountDetails).forEach(([key, value]) => {
        if (value) formDataToSend.append(`accountDetails[${key}]`, value);
      });

      // Coin acceptance
      if (formData.coinAcceptancePercentage) {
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

      // Submit to API
      const response = await fetch('https://nk4.soarasf.com/api/auth/signup', {
        method: 'POST',
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Registration failed');
      }

      showSuccessToast('Registration Successful!', 'Welcome to our platform. Please login to continue.');
      
      // Navigate to login after successful registration
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (error: any) {
      console.error('Registration error:', error);
      const errorInfo = classifyNetworkError(error);
      showErrorToast('Registration Failed', errorInfo.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      // Mark current step as completed
      const updatedSteps = steps.map((step, index) => ({
        ...step,
        isCompleted: index === currentStep ? true : step.isCompleted,
        isActive: index === currentStep + 1
      }));
      setSteps(updatedSteps);
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    const updatedSteps = steps.map((step, index) => ({
      ...step,
      isActive: index === currentStep - 1
    }));
    setSteps(updatedSteps);
    setCurrentStep(prev => prev - 1);
  };

  const handleStepClick = (stepIndex: number) => {
    if (stepIndex < currentStep || steps[stepIndex].isCompleted) {
      const updatedSteps = steps.map((step, index) => ({
        ...step,
        isActive: index === stepIndex
      }));
      setSteps(updatedSteps);
      setCurrentStep(stepIndex);
    }
  };

  const renderCurrentStep = () => {
    switch (steps[currentStep].id) {
      case 'basic':
        return (
          <BasicInformation
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );

      case 'address':
        return (
          <AddressInformation
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );

      case 'business':
        return (
          <BusinessDetails
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );

      case 'clinic':
        return (
          <ClinicInformation
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
            specializations={specializations}
          />
        );

      case 'doctors':
        return (
          <DoctorsManagement
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
            specializations={specializations}
            files={files}
            setFiles={setFiles}
          />
        );

      case 'services':
        return (
          <ServicesAndFacilities
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );

      case 'account':
        return (
          <AccountDetails
            formData={formData}
            errors={errors}
            updateFormData={updateFormData}
          />
        );

      case 'media':
        return (
          <MediaUpload
            formData={formData}
            errors={errors}
            files={files}
            setFiles={setFiles}
          />
        );

      default:
        return <div>Step under development...</div>;
    }
  };

  return (
    <div className="clinic-registration-container">
      <div className="registration-header">
        <h1>Clinic Registration</h1>
        <p>Join our network of healthcare providers</p>
      </div>

      {/* Progress Steps */}
      <div className="progress-steps">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`step ${step.isCompleted ? 'completed' : ''} ${step.isActive ? 'active' : ''} ${index < currentStep ? 'clickable' : ''}`}
            onClick={() => handleStepClick(index)}
          >
            <div className="step-number">
              {step.isCompleted ? '✓' : index + 1}
            </div>
            <div className="step-info">
              <div className="step-title">{step.title}</div>
              <div className="step-description">{step.description}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Form Content */}
      <div className="form-container">
        {renderCurrentStep()}

        {/* Navigation Buttons */}
        <div className="form-navigation">
          <div className="nav-buttons">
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
                Next
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-success"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Registering...' : 'Complete Registration'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewClinicRegistration;