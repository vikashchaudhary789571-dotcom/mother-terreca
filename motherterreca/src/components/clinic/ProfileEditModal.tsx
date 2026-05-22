import { useState, useEffect } from 'react';
import { authAPI, specializationAPI } from '../../utils/api';
import { getMediaUrl } from '../../utils/mediaUtils';
import './ProfileEditModal.css';

interface Facility {
  name: string;
  icon: string;
  description: string;
}

interface ServiceDiscount {
  _id?: string;
  serviceName: string;
  discountPercentage: number;
  description: string;
  isActive: boolean;
  createdAt?: string;
}

interface ProfileEditModalProps {
  user: {
    name?: string;
    phone?: string;
    website?: string;
    description?: string;
    address?: {
      street?: string;
      landmark?: string;
      city?: string;
      state?: string;
      pincode?: string;
      country?: string;
    };
    clinicDetails?: {
      registrationNumber?: string;
      establishedYear?: number;
      clinicType?: string;
      specialties?: string[];
      facilities?: string[];
      services?: any[];
      homeVisitAvailable?: boolean;
      homeVisitCharges?: number;
      onlineConsultation?: boolean;
      onlineConsultationFee?: number;
      insuranceAccepted?: string[];
      paymentModes?: string[];
      doctors?: any[];
    };
    serviceDiscounts?: ServiceDiscount[];
    accountDetails?: {
      bankName?: string;
      accountHolderName?: string;
      accountNumber?: string;
      ifscCode?: string;
      upiId?: string;
    };
    businessHours?: any;
    images?: {
      logo?: string;
      banner?: string;
      gallery?: Array<{
        _id?: string;
        url: string;
        caption?: string;
        uploadedAt?: string;
      }>;
      certificates?: Array<{
        url: string;
        name: string;
        uploadedAt?: string;
      }>;
    };
  } | null;
  onClose: () => void;
  onSuccess: () => void;
}

const ProfileEditModal = ({ user, onClose, onSuccess }: ProfileEditModalProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeSection, setActiveSection] = useState('basic');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Basic Information
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [whatsappNumber, setWhatsappNumber] = useState((user as any)?.whatsappNumber || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [description, setDescription] = useState(user?.description || '');

  // Clinic Details
  const [registrationNumber, setRegistrationNumber] = useState(user?.clinicDetails?.registrationNumber || '');
  const [establishedYear, setEstablishedYear] = useState(user?.clinicDetails?.establishedYear || new Date().getFullYear());
  const [clinicType, setClinicType] = useState(user?.clinicDetails?.clinicType || '');
  const [homeVisitAvailable, setHomeVisitAvailable] = useState(user?.clinicDetails?.homeVisitAvailable || false);
  const [homeVisitCharges, setHomeVisitCharges] = useState(user?.clinicDetails?.homeVisitCharges || 0);
  const [onlineConsultation, setOnlineConsultation] = useState(user?.clinicDetails?.onlineConsultation || false);
  const [onlineConsultationFee, setOnlineConsultationFee] = useState(user?.clinicDetails?.onlineConsultationFee || 0);

  // Address
  const [street, setStreet] = useState(user?.address?.street || '');
  const [landmark, setLandmark] = useState(user?.address?.landmark || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [state, setState] = useState(user?.address?.state || '');
  const [pincode, setPincode] = useState(user?.address?.pincode || '');
  const [country, setCountry] = useState(user?.address?.country || 'India');

  // Specializations (simple string array)
  const [specializations, setSpecializations] = useState<string[]>(user?.clinicDetails?.specialties || []);
  const [availableSpecializations, setAvailableSpecializations] = useState<any[]>([]);
  const [selectedSpecializationId, setSelectedSpecializationId] = useState('');

  // Facilities
  const [facilities, setFacilities] = useState(user?.clinicDetails?.facilities || []);
  const [newFacilityName, setNewFacilityName] = useState('');
  const [newFacilityIcon, setNewFacilityIcon] = useState('');
  const [newFacilityDesc, setNewFacilityDesc] = useState('');

  // Account Details
  const [bankName, setBankName] = useState(user?.accountDetails?.bankName || '');
  const [accountHolderName, setAccountHolderName] = useState(user?.accountDetails?.accountHolderName || '');
  const [accountNumber, setAccountNumber] = useState(user?.accountDetails?.accountNumber || '');
  const [ifscCode, setIfscCode] = useState(user?.accountDetails?.ifscCode || '');
  const [upiId, setUpiId] = useState(user?.accountDetails?.upiId || '');

  // Gallery Images
  const [galleryImages, setGalleryImages] = useState(user?.images?.gallery || []);
  const [newGalleryImage, setNewGalleryImage] = useState<File | null>(null);
  const [newGalleryCaption, setNewGalleryCaption] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Service Discounts (Dynamic - unlimited)
  const [serviceDiscounts, setServiceDiscounts] = useState<ServiceDiscount[]>(user?.serviceDiscounts || []);
  const [newServiceName, setNewServiceName] = useState('');
  const [newDiscountPercentage, setNewDiscountPercentage] = useState<number>(0);
  const [newServiceDescription, setNewServiceDescription] = useState('');
  const [editingDiscountId, setEditingDiscountId] = useState<string | null>(null);
  const [editServiceName, setEditServiceName] = useState('');
  const [editDiscountPercentage, setEditDiscountPercentage] = useState<number>(0);
  const [editServiceDescription, setEditServiceDescription] = useState('');

  // Common service discount suggestions
  const commonServices = [
    { name: 'OPD', description: 'Outpatient Department' },
    { name: 'IPD', description: 'Inpatient Department' },
    { name: 'Medicine', description: 'Pharmacy & Medications' },
    { name: 'Delivery', description: 'Childbirth Services' },
    { name: 'X-ray', description: 'X-ray Imaging' },
    { name: 'Blood Test', description: 'Laboratory Tests' },
    { name: 'CT Scan', description: 'CT Imaging' },
    { name: 'MRI', description: 'MRI Imaging' },
    { name: 'Ultrasound', description: 'USG Services' },
    { name: 'ECG', description: 'Electrocardiogram' },
    { name: 'Surgery', description: 'Surgical Procedures' },
    { name: 'Physiotherapy', description: 'Physical Therapy' },
    { name: 'Dental', description: 'Dental Services' },
    { name: 'Eye Care', description: 'Ophthalmology' },
  ];

  // Business Hours
  const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const [is24Hours, setIs24Hours] = useState(user?.businessHours?.is24Hours || false);
  const [timezone, setTimezone] = useState(user?.businessHours?.timezone || 'Asia/Kolkata');
  const [businessHours, setBusinessHours] = useState<any>(
    user?.businessHours || {
      monday: { open: '09:00', close: '18:00', isClosed: false },
      tuesday: { open: '09:00', close: '18:00', isClosed: false },
      wednesday: { open: '09:00', close: '18:00', isClosed: false },
      thursday: { open: '09:00', close: '18:00', isClosed: false },
      friday: { open: '09:00', close: '18:00', isClosed: false },
      saturday: { open: '09:00', close: '18:00', isClosed: false },
      sunday: { open: '09:00', close: '18:00', isClosed: true },
    }
  );

  const updateDaySchedule = (day: string, field: string, value: any) => {
    setBusinessHours({
      ...businessHours,
      [day]: {
        ...businessHours[day],
        [field]: value
      }
    });
  };

  // Fetch specializations on mount
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        const response = await specializationAPI.getAllSpecializations();
        if (response.data.success) {
          setAvailableSpecializations(response.data.data || []);
        }
      } catch (error) {
        console.error('Error fetching specializations:', error);
      }
    };
    fetchSpecializations();
  }, []);

  const handleAddSpecialization = () => {
    if (selectedSpecializationId) {
      const spec = availableSpecializations.find((s: any) => s._id === selectedSpecializationId);
      if (spec && !specializations.includes(spec._id)) {
        setSpecializations([...specializations, spec._id]);
        setSelectedSpecializationId('');
      }
    }
  };

  const handleRemoveSpecialization = (index: number) => {
    setSpecializations(specializations.filter((_item, i) => i !== index));
  };

  const handleAddFacility = () => {
    if (newFacilityName.trim()) {
      setFacilities([...facilities, { 
        name: newFacilityName, 
        icon: newFacilityIcon, 
        description: newFacilityDesc 
      }]);
      setNewFacilityName('');
      setNewFacilityIcon('');
      setNewFacilityDesc('');
    }
  };

  const handleRemoveFacility = (index: number) => {
    setFacilities(facilities.filter((_item, i) => i !== index));
  };

  // Service Discount Handlers
  const handleAddServiceDiscount = () => {
    if (newServiceName.trim() && newDiscountPercentage >= 0 && newDiscountPercentage <= 100) {
      const newDiscount: ServiceDiscount = {
        _id: `temp_${Date.now()}`,
        serviceName: newServiceName.trim(),
        discountPercentage: newDiscountPercentage,
        description: newServiceDescription.trim(),
        isActive: true,
        createdAt: new Date().toISOString()
      };
      setServiceDiscounts([...serviceDiscounts, newDiscount]);
      setNewServiceName('');
      setNewDiscountPercentage(0);
      setNewServiceDescription('');
    }
  };

  const handleRemoveServiceDiscount = (index: number) => {
    setServiceDiscounts(serviceDiscounts.filter((_item, i) => i !== index));
  };

  const handleEditServiceDiscount = (discount: ServiceDiscount, index: number) => {
    setEditingDiscountId(discount._id || `index_${index}`);
    setEditServiceName(discount.serviceName);
    setEditDiscountPercentage(discount.discountPercentage);
    setEditServiceDescription(discount.description);
  };

  const handleSaveEditDiscount = (index: number) => {
    if (editServiceName.trim() && editDiscountPercentage >= 0 && editDiscountPercentage <= 100) {
      const updatedDiscounts = [...serviceDiscounts];
      updatedDiscounts[index] = {
        ...updatedDiscounts[index],
        serviceName: editServiceName.trim(),
        discountPercentage: editDiscountPercentage,
        description: editServiceDescription.trim()
      };
      setServiceDiscounts(updatedDiscounts);
      setEditingDiscountId(null);
      setEditServiceName('');
      setEditDiscountPercentage(0);
      setEditServiceDescription('');
    }
  };

  const handleCancelEdit = () => {
    setEditingDiscountId(null);
    setEditServiceName('');
    setEditDiscountPercentage(0);
    setEditServiceDescription('');
  };

  const handleToggleDiscountActive = (index: number) => {
    const updatedDiscounts = [...serviceDiscounts];
    updatedDiscounts[index] = {
      ...updatedDiscounts[index],
      isActive: !updatedDiscounts[index].isActive
    };
    setServiceDiscounts(updatedDiscounts);
  };

  // Gallery Handlers
  const handleAddGalleryImage = async () => {
    if (!newGalleryImage) {
      setError('Please select an image to upload');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const formData = new FormData();
      formData.append('url', newGalleryImage); // Backend expects 'url' field for the image file
      if (newGalleryCaption) {
        formData.append('caption', newGalleryCaption);
      }
      
      const response = await authAPI.addGalleryImage(formData);
      
      if (response.data.success) {
        // Update local state with the new image - backend returns the updated gallery array
        setGalleryImages(response.data.data);
        
        // Reset form
        setNewGalleryImage(null);
        setNewGalleryCaption('');
        setPreviewUrl(null);
        
        setSuccess('Gallery image added successfully!');
      } else {
        setError(response.data.message || 'Failed to add gallery image');
      }
    } catch (err) {
      console.error('Error adding gallery image:', err);
      const error = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
      setError(error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to add gallery image');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveGalleryImage = async (imageId: string | number) => {
    try {
      setLoading(true);
      setError('');
      
      // Confirm deletion
      if (!window.confirm('Are you sure you want to remove this gallery image?')) {
        setLoading(false);
        return;
      }
      
      const response = await authAPI.removeGalleryImage(typeof imageId === 'string' ? imageId : imageId.toString());
      
      if (response.data.success) {
        // Update local state by removing the image
        setGalleryImages(prev => prev.filter(img => (img._id || '').toString() !== imageId.toString()));
        setSuccess('Gallery image removed successfully!');
      } else {
        setError(response.data.message || 'Failed to remove gallery image');
      }
    } catch (err) {
      console.error('Error removing gallery image:', err);
      const error = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
      setError(error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to remove gallery image');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAddService = (service: { name: string; description: string }) => {
    // Check if already exists
    if (serviceDiscounts.some(sd => sd.serviceName.toLowerCase() === service.name.toLowerCase())) {
      return;
    }
    setNewServiceName(service.name);
    setNewServiceDescription(service.description);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      setFieldErrors({});

      // Validation
      const errors: Record<string, string> = {};
      
      if (!name.trim()) {
        errors.name = 'Hospital name is required';
      }

      if (!phone.trim()) {
        errors.phone = 'Phone number is required';
      } else if (!/^[0-9]{10}$/.test(phone)) {
        errors.phone = 'Phone number must be exactly 10 digits';
      }

      // WhatsApp number validation (optional but if provided must be valid)
      if (whatsappNumber.trim() && !/^[0-9]{10}$/.test(whatsappNumber)) {
        errors.whatsappNumber = 'WhatsApp number must be exactly 10 digits';
      }

      if (!city.trim()) {
        errors.city = 'City is required';
      }
      
      if (!state.trim()) {
        errors.state = 'State is required';
      }
      
      if (!pincode.trim()) {
        errors.pincode = 'PIN Code is required';
      } else if (!/^[0-9]{6}$/.test(pincode)) {
        errors.pincode = 'PIN Code must be exactly 6 digits';
      }

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setError('Please fill all required fields correctly');
        setLoading(false);
        return;
      }

      // Structure data exactly as backend expects
      const profileData: any = {
        name: name.trim(),
        phone: phone.trim(),
        whatsappNumber: whatsappNumber.trim() || undefined,
        description: description.trim(),
        website: website.trim(),
        address: {
          street: street.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          country: country.trim() || 'India'
        },
        clinicDetails: {
          registrationNumber: registrationNumber.trim(),
          establishedYear: Number(establishedYear) || new Date().getFullYear(),
          clinicType: clinicType,
          homeVisitAvailable: Boolean(homeVisitAvailable),
          homeVisitCharges: Number(homeVisitCharges) || 0,
          onlineConsultation: Boolean(onlineConsultation),
          onlineConsultationFee: Number(onlineConsultationFee) || 0,
          specialties: specializations,
          facilities: facilities,
          // Preserve existing doctors array
          doctors: user?.clinicDetails?.doctors || []
        },
        // Service Discounts (Dynamic - unlimited)
        serviceDiscounts: serviceDiscounts.map(sd => ({
          serviceName: sd.serviceName,
          discountPercentage: sd.discountPercentage,
          description: sd.description || '',
          isActive: sd.isActive
        }))
      };

      console.log('📤 Sending profile update:', profileData);

      const response = await authAPI.updateProfile(profileData);

      console.log('✅ Profile update response:', response.data);

      if (response.data.success) {
        setSuccess('✅ Profile updated successfully!');
        
        // Call onSuccess to refresh user data in parent component
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1500);
      } else {
        setError(response.data.message || 'Failed to update profile');
      }
    } catch (err) {
      console.error('❌ Profile update error:', err);
      const error = err as { response?: { data?: { message?: string; error?: string; details?: string } }; message?: string };
      
      // Log full error details
      if (error.response) {
        console.error('❌ Error response:', error.response.data);
      }
      
      const errorMessage = error.response?.data?.details
        || error.response?.data?.message 
        || error.response?.data?.error 
        || error.message 
        || 'Failed to update profile. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-edit-modal-overlay" onClick={onClose}>
      <div className="profile-edit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>✏️ Edit Clinic Profile</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="section-tabs">
          <button className={activeSection === 'basic' ? 'active' : ''} onClick={() => setActiveSection('basic')}>
            🏥 Basic Info
          </button>
          <button className={activeSection === 'address' ? 'active' : ''} onClick={() => setActiveSection('address')}>
            📍 Address
          </button>
          <button className={activeSection === 'specialties' ? 'active' : ''} onClick={() => setActiveSection('specialties')}>
            🩺 Specializations
          </button>
          <button className={activeSection === 'serviceDiscounts' ? 'active' : ''} onClick={() => setActiveSection('serviceDiscounts')}>
            💰 Service Discounts
          </button>
          <button className={activeSection === 'gallery' ? 'active' : ''} onClick={() => setActiveSection('gallery')}>
            🖼️ Gallery
          </button>
        </div>

        <div className="modal-body">
          {activeSection === 'basic' && (
            <div className="section-content">
              <h3>Basic Information</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>Hospital Name *</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    className={fieldErrors.name ? 'error' : ''}
                  />
                  {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
                </div>
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input 
                    type="tel" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)} 
                    placeholder="10-digit number"
                    className={fieldErrors.phone ? 'error' : ''}
                  />
                  {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
                </div>
                <div className="form-group">
                  <label>WhatsApp Number</label>
                  <input 
                    type="tel" 
                    value={whatsappNumber} 
                    onChange={(e) => setWhatsappNumber(e.target.value)} 
                    placeholder="10-digit number (optional)"
                    className={fieldErrors.whatsappNumber ? 'error' : ''}
                  />
                  {fieldErrors.whatsappNumber && <span className="field-error">{fieldErrors.whatsappNumber}</span>}
                </div>
                <div className="form-group">
                  <label>Registration Number</label>
                  <input type="text" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Established Year</label>
                  <input type="number" value={establishedYear} onChange={(e) => setEstablishedYear(parseInt(e.target.value))} />
                </div>
                <div className="form-group">
                  <label>Clinic Type</label>
                  <select value={clinicType} onChange={(e) => setClinicType(e.target.value)}>
                    <option value="">Select Type</option>
                    <option value="general">General</option>
                    <option value="dental">Dental</option>
                    <option value="eye">Eye</option>
                    <option value="skin">Skin</option>
                    <option value="ortho">Ortho</option>
                    <option value="gynec">Gynec</option>
                    <option value="pediatric">Pediatric</option>
                    <option value="ent">ENT</option>
                    <option value="cardio">Cardio</option>
                    <option value="neuro">Neuro</option>
                    <option value="physio">Physio</option>
                    <option value="ayurvedic">Ayurvedic</option>
                    <option value="homeopathy">Homeopathy</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group full-width">
                  <label>Website</label>
                  <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>
                    <input type="checkbox" checked={homeVisitAvailable} onChange={(e) => setHomeVisitAvailable(e.target.checked)} />
                    <span>Home Visit Available</span>
                  </label>
                </div>
                {homeVisitAvailable && (
                  <div className="form-group">
                    <label>Home Visit Charges (₹)</label>
                    <input type="number" value={homeVisitCharges} onChange={(e) => setHomeVisitCharges(parseInt(e.target.value))} />
                  </div>
                )}
                <div className="form-group">
                  <label>
                    <input type="checkbox" checked={onlineConsultation} onChange={(e) => setOnlineConsultation(e.target.checked)} />
                    <span>Online Consultation Available</span>
                  </label>
                </div>
                {onlineConsultation && (
                  <div className="form-group">
                    <label>Online Consultation Fee (₹)</label>
                    <input type="number" value={onlineConsultationFee} onChange={(e) => setOnlineConsultationFee(parseInt(e.target.value))} />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === 'address' && (
            <div className="section-content">
              <h3>Address Information</h3>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Street Address *</label>
                  <input 
                    type="text" 
                    value={street} 
                    onChange={(e) => setStreet(e.target.value)} 
                    className={fieldErrors.street ? 'error' : ''}
                  />
                  {fieldErrors.street && <span className="field-error">{fieldErrors.street}</span>}
                </div>
                <div className="form-group full-width">
                  <label>Landmark</label>
                  <input type="text" value={landmark} onChange={(e) => setLandmark(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>City *</label>
                  <input 
                    type="text" 
                    value={city} 
                    onChange={(e) => setCity(e.target.value)} 
                    className={fieldErrors.city ? 'error' : ''}
                  />
                  {fieldErrors.city && <span className="field-error">{fieldErrors.city}</span>}
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <input 
                    type="text" 
                    value={state} 
                    onChange={(e) => setState(e.target.value)} 
                    className={fieldErrors.state ? 'error' : ''}
                  />
                  {fieldErrors.state && <span className="field-error">{fieldErrors.state}</span>}
                </div>
                <div className="form-group">
                  <label>PIN Code *</label>
                  <input 
                    type="text" 
                    value={pincode} 
                    onChange={(e) => setPincode(e.target.value)} 
                    placeholder="6-digit code"
                    maxLength={6}
                    className={fieldErrors.pincode ? 'error' : ''}
                  />
                  {fieldErrors.pincode && <span className="field-error">{fieldErrors.pincode}</span>}
                </div>
                <div className="form-group">
                  <label>Country</label>
                  <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {activeSection === 'specialties' && (
            <div className="section-content">
              <h3>Hospital Specializations</h3>
              <div className="add-item-section">
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label>Specialization *</label>
                    <select 
                      value={selectedSpecializationId} 
                      onChange={(e) => setSelectedSpecializationId(e.target.value)}
                      className="form-input"
                    >
                      <option value="">Select Specialization</option>
                      {availableSpecializations.map((spec: any) => (
                        <option key={spec._id} value={spec._id}>{spec.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button 
                  className="add-btn" 
                  onClick={handleAddSpecialization}
                  disabled={!selectedSpecializationId}
                >
                  ➕ Add Specialization
                </button>
              </div>
              <div className="items-list">
                {specializations.length > 0 ? (
                  specializations.map((specializationId: string, index: number) => {
                    const spec = availableSpecializations.find((s: any) => s._id === specializationId);
                    return (
                      <div key={index} className="item-card">
                        <div className="item-content">
                          <h4>{spec?.name || specializationId}</h4>
                        </div>
                        <button 
                          className="remove-btn" 
                          onClick={() => handleRemoveSpecialization(index)}
                          title="Remove specialization"
                        >
                          🗑️
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <p className="empty-state">No specializations added yet</p>
                )}
              </div>
            </div>
          )}



          {activeSection === 'serviceDiscounts' && (
            <div className="section-content">
              <h3>💰 Service Discounts</h3>
              <p className="section-description">
                Add discount percentages for different services your hospital offers. These discounts will be visible to patients.
              </p>

              {/* Quick Add Suggestions */}
              <div style={{ 
                marginBottom: '20px', 
                padding: '15px', 
                background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', 
                borderRadius: '12px',
                border: '1px solid #bae6fd'
              }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#0369a1' }}>
                  🚀 Quick Add Common Services
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {commonServices.filter(s => !serviceDiscounts.some(sd => sd.serviceName.toLowerCase() === s.name.toLowerCase())).slice(0, 8).map((service, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuickAddService(service)}
                      style={{
                        padding: '6px 12px',
                        fontSize: '12px',
                        background: '#fff',
                        border: '1px solid #0ea5e9',
                        borderRadius: '20px',
                        color: '#0284c7',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.background = '#0ea5e9';
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.background = '#fff';
                        e.currentTarget.style.color = '#0284c7';
                      }}
                    >
                      + {service.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add New Service Discount Form */}
              <div className="add-item-section" style={{ 
                background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                marginBottom: '20px'
              }}>
                <h4 style={{ margin: '0 0 15px 0', fontSize: '15px', color: '#334155' }}>
                  ➕ Add New Service Discount
                </h4>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Service Name *</label>
                    <input 
                      type="text" 
                      value={newServiceName} 
                      onChange={(e) => setNewServiceName(e.target.value)} 
                      placeholder="e.g., OPD, Surgery, X-ray"
                      style={{ borderRadius: '8px' }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Discount Percentage *</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input 
                        type="number" 
                        value={newDiscountPercentage} 
                        onChange={(e) => setNewDiscountPercentage(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))} 
                        placeholder="0-100"
                        min="0"
                        max="100"
                        style={{ borderRadius: '8px', flex: 1 }}
                      />
                      <span style={{ 
                        fontSize: '18px', 
                        fontWeight: '600', 
                        color: '#10b981',
                        background: '#d1fae5',
                        padding: '8px 12px',
                        borderRadius: '8px'
                      }}>%</span>
                    </div>
                  </div>
                  <div className="form-group full-width">
                    <label>Description (Optional)</label>
                    <input 
                      type="text" 
                      value={newServiceDescription} 
                      onChange={(e) => setNewServiceDescription(e.target.value)} 
                      placeholder="Brief description of the service"
                      style={{ borderRadius: '8px' }}
                    />
                  </div>
                </div>
                <button 
                  className="add-btn" 
                  onClick={handleAddServiceDiscount}
                  disabled={!newServiceName.trim() || newDiscountPercentage < 0 || newDiscountPercentage > 100}
                  style={{
                    marginTop: '15px',
                    background: newServiceName.trim() ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#cbd5e1',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: '600',
                    cursor: newServiceName.trim() ? 'pointer' : 'not-allowed'
                  }}
                >
                  ➕ Add Service Discount
                </button>
              </div>

              {/* Service Discounts List */}
              <div className="items-list">
                {serviceDiscounts.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {serviceDiscounts.map((discount, index) => {
                      const isEditing = editingDiscountId === (discount._id || `index_${index}`);
                      
                      return (
                        <div 
                          key={discount._id || index} 
                          style={{
                            background: discount.isActive ? 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)' : '#f1f5f9',
                            border: discount.isActive ? '1px solid #e2e8f0' : '1px solid #cbd5e1',
                            borderRadius: '12px',
                            padding: '16px',
                            opacity: discount.isActive ? 1 : 0.7,
                            transition: 'all 0.3s ease'
                          }}
                        >
                          {isEditing ? (
                            // Edit Mode
                            <div>
                              <div className="form-grid" style={{ gap: '12px' }}>
                                <div className="form-group">
                                  <label style={{ fontSize: '12px', fontWeight: '600' }}>Service Name</label>
                                  <input 
                                    type="text" 
                                    value={editServiceName} 
                                    onChange={(e) => setEditServiceName(e.target.value)}
                                    style={{ borderRadius: '8px', padding: '10px' }}
                                  />
                                </div>
                                <div className="form-group">
                                  <label style={{ fontSize: '12px', fontWeight: '600' }}>Discount %</label>
                                  <input 
                                    type="number" 
                                    value={editDiscountPercentage} 
                                    onChange={(e) => setEditDiscountPercentage(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                                    min="0"
                                    max="100"
                                    style={{ borderRadius: '8px', padding: '10px' }}
                                  />
                                </div>
                                <div className="form-group full-width">
                                  <label style={{ fontSize: '12px', fontWeight: '600' }}>Description</label>
                                  <input 
                                    type="text" 
                                    value={editServiceDescription} 
                                    onChange={(e) => setEditServiceDescription(e.target.value)}
                                    style={{ borderRadius: '8px', padding: '10px' }}
                                  />
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                                <button
                                  onClick={() => handleSaveEditDiscount(index)}
                                  style={{
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    fontSize: '13px'
                                  }}
                                >
                                  ✓ Save
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  style={{
                                    background: '#f1f5f9',
                                    color: '#64748b',
                                    border: '1px solid #e2e8f0',
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    fontSize: '13px'
                                  }}
                                >
                                  ✕ Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            // View Mode
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                                {/* Discount Badge */}
                                <div style={{
                                  background: discount.isActive 
                                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                    : 'linear-gradient(135deg, #94a3b8 0%, #64748b 100%)',
                                  color: '#fff',
                                  padding: '12px 16px',
                                  borderRadius: '12px',
                                  textAlign: 'center',
                                  minWidth: '70px',
                                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)'
                                }}>
                                  <div style={{ fontSize: '22px', fontWeight: '700', lineHeight: 1 }}>
                                    {discount.discountPercentage}%
                                  </div>
                                  <div style={{ fontSize: '10px', opacity: 0.9, marginTop: '2px' }}>OFF</div>
                                </div>

                                {/* Service Info */}
                                <div style={{ flex: 1 }}>
                                  <div style={{ 
                                    fontSize: '16px', 
                                    fontWeight: '600', 
                                    color: '#1e293b',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                  }}>
                                    {discount.serviceName}
                                    {!discount.isActive && (
                                      <span style={{
                                        background: '#fef3c7',
                                        color: '#92400e',
                                        padding: '2px 8px',
                                        borderRadius: '4px',
                                        fontSize: '11px',
                                        fontWeight: '500'
                                      }}>
                                        Inactive
                                      </span>
                                    )}
                                  </div>
                                  {discount.description && (
                                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                                      {discount.description}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                {/* Toggle Active/Inactive */}
                                <button
                                  onClick={() => handleToggleDiscountActive(index)}
                                  title={discount.isActive ? 'Deactivate' : 'Activate'}
                                  style={{
                                    background: discount.isActive ? '#fef3c7' : '#d1fae5',
                                    border: 'none',
                                    padding: '8px 10px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '16px'
                                  }}
                                >
                                  {discount.isActive ? '⏸️' : '▶️'}
                                </button>
                                {/* Edit Button */}
                                <button
                                  onClick={() => handleEditServiceDiscount(discount, index)}
                                  title="Edit"
                                  style={{
                                    background: '#e0f2fe',
                                    border: 'none',
                                    padding: '8px 10px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '16px'
                                  }}
                                >
                                  ✏️
                                </button>
                                {/* Delete Button */}
                                <button
                                  onClick={() => handleRemoveServiceDiscount(index)}
                                  title="Delete"
                                  style={{
                                    background: '#fee2e2',
                                    border: 'none',
                                    padding: '8px 10px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '16px'
                                  }}
                                >
                                  🗑️
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '40px 20px',
                    background: '#f8fafc',
                    borderRadius: '12px',
                    border: '2px dashed #e2e8f0'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>💰</div>
                    <h4 style={{ margin: '0 0 8px 0', color: '#475569' }}>No Service Discounts Added</h4>
                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>
                      Add discounts for your services like OPD, X-ray, Blood Test, etc.
                    </p>
                  </div>
                )}
              </div>

              {/* Info Box */}
              {serviceDiscounts.length > 0 && (
                <div className="info-box" style={{ marginTop: '20px' }}>
                  <span className="info-icon">💡</span>
                  <div>
                    <strong>Tip:</strong> You have added {serviceDiscounts.length} service discount{serviceDiscounts.length > 1 ? 's' : ''}.
                    Active discounts ({serviceDiscounts.filter(sd => sd.isActive).length}) will be visible to patients when they view your hospital profile.
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSection === 'gallery' && (
            <div className="section-content">
              <h3>🖼️ Gallery Images</h3>
              <p className="section-description">Add images to showcase your hospital/clinic/medical facility. These images will appear in your profile gallery.</p>
              
              {/* Add New Gallery Image Section */}
              <div className="add-item-section" style={{ 
                background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                marginBottom: '20px'
              }}>
                <h4 style={{ margin: '0 0 15px 0', fontSize: '15px', color: '#334155' }}>
                  ➕ Add New Gallery Image
                </h4>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Image Caption (Optional)</label>
                    <input 
                      type="text" 
                      value={newGalleryCaption} 
                      onChange={(e) => setNewGalleryCaption(e.target.value)} 
                      placeholder="e.g., Reception Area, Laboratory, etc."
                      style={{ borderRadius: '8px' }}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Gallery Image *</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            setNewGalleryImage(file);
                            
                            // Create preview URL
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setPreviewUrl(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Image Preview */}
                {previewUrl && (
                  <div style={{ 
                    marginTop: '15px', 
                    padding: '15px', 
                    background: '#f8fafc', 
                    borderRadius: '8px', 
                    border: '1px solid #e2e8f0' 
                  }}>
                    <h5 style={{ margin: '0 0 10px 0', color: '#334155' }}>Preview:</h5>
                    <img 
                      src={previewUrl} 
                      alt="Preview" 
                      style={{ 
                        maxWidth: '200px', 
                        maxHeight: '150px', 
                        objectFit: 'cover', 
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1'
                      }}
                    />
                  </div>
                )}
                
                <button 
                  className="add-btn" 
                  onClick={handleAddGalleryImage}
                  disabled={!newGalleryImage}
                  style={{
                    marginTop: '15px',
                    background: newGalleryImage ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#cbd5e1',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: '600',
                    cursor: newGalleryImage ? 'pointer' : 'not-allowed'
                  }}
                >
                  ➕ Upload Gallery Image
                </button>
              </div>

              {/* Existing Gallery Images */}
              <div className="items-list">
                {galleryImages.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                    {galleryImages.map((image, index) => (
                      <div 
                        key={image._id || index}
                        style={{
                          position: 'relative',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          border: '1px solid #e2e8f0',
                          background: '#fff',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}
                      >
                        <img 
                          src={getMediaUrl(image.url)} 
                          alt={image.caption || `Gallery Image ${index + 1}`}
                          style={{ 
                            width: '100%', 
                            height: '150px', 
                            objectFit: 'cover' 
                          }}
                        />
                        <div style={{
                          padding: '12px',
                          backgroundColor: '#f8fafc'
                        }}>
                          <div style={{
                            fontSize: '12px',
                            color: '#64748b',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {image.caption || 'No caption'}
                          </div>
                          <div style={{
                            fontSize: '10px',
                            color: '#94a3b8',
                            marginTop: '4px'
                          }}>
                            {image.uploadedAt ? new Date(image.uploadedAt).toLocaleDateString() : 'Unknown date'}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveGalleryImage(image._id || index)}
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            background: 'rgba(239, 68, 68, 0.9)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '28px',
                            height: '28px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px'
                          }}
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '40px 20px',
                    background: '#f8fafc',
                    borderRadius: '12px',
                    border: '2px dashed #e2e8f0'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>🖼️</div>
                    <h4 style={{ margin: '0 0 8px 0', color: '#475569' }}>No Gallery Images Added</h4>
                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>
                      Add images to showcase your facility. These will appear in your profile gallery.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}



          {error && <div className="alert alert-error">❌ {error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
        </div>

        <div className="modal-footer">
          <button className="cancel-btn" onClick={onClose} disabled={loading}>Cancel</button>
          <button className="submit-btn" onClick={handleSubmit} disabled={loading}>
            {loading ? '⏳ Saving...' : '💾 Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileEditModal;
