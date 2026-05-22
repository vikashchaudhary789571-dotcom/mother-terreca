import React, { useState, useEffect } from 'react';
import { authAPI } from '../../utils/api';
import { getImageUrl } from '../../utils/mediaUtils';
import './MedicalProfileEditModal.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userData: any;
  onSave: () => void;
}

const MedicalProfileEditModal: React.FC<Props> = ({ isOpen, onClose, userData, onSave }) => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  // Basic Info State
  const [name, setName] = useState(userData?.name || '');
  const [email, setEmail] = useState(userData?.email || '');
  const [phone, setPhone] = useState(userData?.phone || '');
  const [whatsappNumber, setWhatsappNumber] = useState((userData as any)?.whatsappNumber || '');
  const [description, setDescription] = useState(userData?.description || '');

  // Medical Details State
  const [licenseNumber, setLicenseNumber] = useState(userData?.medicalDetails?.licenseNumber || '');
  const [drugLicenseNumber, setDrugLicenseNumber] = useState(userData?.medicalDetails?.drugLicenseNumber || '');
  const [gstNumber, setGstNumber] = useState(userData?.medicalDetails?.gstNumber || '');
  const [establishedYear, setEstablishedYear] = useState(userData?.medicalDetails?.establishedYear || '');
  const [storeType, setStoreType] = useState(userData?.medicalDetails?.storeType || 'retail');

  // Address State
  const [street, setStreet] = useState(userData?.address?.street || '');
  const [landmark, setLandmark] = useState(userData?.address?.landmark || '');
  const [city, setCity] = useState(userData?.address?.city || '');
  const [state, setState] = useState(userData?.address?.state || '');
  const [pincode, setPincode] = useState(userData?.address?.pincode || '');
  const [country, setCountry] = useState(userData?.address?.country || 'India');

  // Pharmacist State
  const [pharmacistName, setPharmacistName] = useState(userData?.medicalDetails?.pharmacist?.name || '');
  const [registrationNumber, setRegistrationNumber] = useState(userData?.medicalDetails?.pharmacist?.registrationNumber || '');
  const [pharmacistPhone, setPharmacistPhone] = useState(userData?.medicalDetails?.pharmacist?.phone || '');
  const [designation, setDesignation] = useState(userData?.medicalDetails?.pharmacist?.designation || '');
  const [experience, setExperience] = useState(userData?.medicalDetails?.pharmacist?.experience || 0);
  const [degrees, setDegrees] = useState<string[]>(userData?.medicalDetails?.pharmacist?.degrees || []);
  const [availableDays, setAvailableDays] = useState<string[]>(userData?.medicalDetails?.pharmacist?.availableDays || []);
  const [timingsFrom, setTimingsFrom] = useState(userData?.medicalDetails?.pharmacist?.timings?.from || '');
  const [timingsTo, setTimingsTo] = useState(userData?.medicalDetails?.pharmacist?.timings?.to || '');

  // Photo states
  const [pharmacistPhoto, setPharmacistPhoto] = useState<File | null>(null);
  const [pharmacistPhotoPreview, setPharmacistPhotoPreview] = useState(userData?.medicalDetails?.pharmacist?.photo || '');
  const [pharmacistGalleryPhotos, setPharmacistGalleryPhotos] = useState<File[]>([]);
  const [existingGalleryPhotos, setExistingGalleryPhotos] = useState(userData?.medicalDetails?.pharmacist?.photos || []);

  // Medical Store Gallery photos
  const [storeGalleryPhotos, setStoreGalleryPhotos] = useState<File[]>([]);
  const [existingStoreGalleryPhotos, setExistingStoreGalleryPhotos] = useState(userData?.images?.gallery || []);

  const [newDegree, setNewDegree] = useState('');
  const [newDay, setNewDay] = useState('');

  // Sync state when modal opens or userData changes
  useEffect(() => {
    if (isOpen && userData) {
      setName(userData?.name || '');
      setEmail(userData?.email || '');
      setPhone(userData?.phone || '');
      setWhatsappNumber((userData as any)?.whatsappNumber || '');
      setDescription(userData?.description || '');

      setLicenseNumber(userData?.medicalDetails?.licenseNumber || '');
      setDrugLicenseNumber(userData?.medicalDetails?.drugLicenseNumber || '');
      setGstNumber(userData?.medicalDetails?.gstNumber || '');
      setEstablishedYear(userData?.medicalDetails?.establishedYear || '');
      setStoreType(userData?.medicalDetails?.storeType || 'retail');

      setStreet(userData?.address?.street || '');
      setLandmark(userData?.address?.landmark || '');
      setCity(userData?.address?.city || '');
      setState(userData?.address?.state || '');
      setPincode(userData?.address?.pincode || '');
      setCountry(userData?.address?.country || 'India');

      setPharmacistName(userData?.medicalDetails?.pharmacist?.name || '');
      setRegistrationNumber(userData?.medicalDetails?.pharmacist?.registrationNumber || '');
      setPharmacistPhone(userData?.medicalDetails?.pharmacist?.phone || '');
      setDesignation(userData?.medicalDetails?.pharmacist?.designation || '');
      setExperience(userData?.medicalDetails?.pharmacist?.experience || 0);
      setDegrees(userData?.medicalDetails?.pharmacist?.degrees || []);
      setAvailableDays(userData?.medicalDetails?.pharmacist?.availableDays || []);
      setTimingsFrom(userData?.medicalDetails?.pharmacist?.timings?.from || '');
      setTimingsTo(userData?.medicalDetails?.pharmacist?.timings?.to || '');

      // Sync photo states
      setPharmacistPhotoPreview(userData?.medicalDetails?.pharmacist?.photo || '');
      setExistingGalleryPhotos(userData?.medicalDetails?.pharmacist?.photos || []);
      setExistingStoreGalleryPhotos(userData?.images?.gallery || []);

      // Reset new photos
      setPharmacistPhoto(null);
      setPharmacistGalleryPhotos([]);
      setStoreGalleryPhotos([]);
    }
  }, [isOpen, userData]);

  if (!isOpen) return null;

  // Wrapper for getImageUrl that handles blob URLs
  const getDisplayUrl = (url: string) => {
    if (!url) return '';
    // Blob URLs (previews) are returned as-is
    if (url.startsWith('blob:')) return url;
    // Use the standard getImageUrl for production URLs
    return getImageUrl(url);
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      const formData = new FormData();

      // Basic fields
      formData.append('name', name);
      formData.append('email', email);
      formData.append('phone', phone);
      if (whatsappNumber.trim()) {
        formData.append('whatsappNumber', whatsappNumber.trim());
      }
      formData.append('description', description);

      // Address
      formData.append('address', JSON.stringify({
        street,
        landmark,
        city,
        state,
        pincode,
        country
      }));

      // Medical Details - include pharmacist photo deletion flag if photo was removed
      const medicalDetailsData: any = {
        licenseNumber,
        drugLicenseNumber,
        gstNumber,
        establishedYear,
        storeType,
        pharmacist: {
          name: pharmacistName,
          registrationNumber,
          phone: pharmacistPhone,
          designation,
          experience,
          degrees,
          availableDays,
          timings: {
            from: timingsFrom,
            to: timingsTo
          }
        }
      };

      // If pharmacist photo was cleared (no preview and no new file), signal deletion
      if (!pharmacistPhotoPreview && !pharmacistPhoto) {
        medicalDetailsData.pharmacist.photo = ''; // Empty string signals deletion
      }

      formData.append('medicalDetails', JSON.stringify(medicalDetailsData));

      // Pharmacist main photo
      if (pharmacistPhoto) {
        formData.append('pharmacistPhoto', pharmacistPhoto);
      }

      // Flag to delete pharmacist main photo if it was cleared
      if (!pharmacistPhotoPreview && !pharmacistPhoto && userData?.medicalDetails?.pharmacist?.photo) {
        formData.append('deletePharmacistPhoto', 'true');
      }

      // Pharmacist gallery photos - track existing photos to keep
      pharmacistGalleryPhotos.forEach((photo, index) => {
        formData.append(`pharmacistGalleryPhoto${index}`, photo);
      });

      // ALWAYS send IDs of existing pharmacist photos to keep (even if empty - for deletion)
      const existingPharmacistPhotoIds = existingGalleryPhotos.map((photo: any) => photo._id).filter(Boolean);
      formData.append('keepPharmacistPhotoIds', JSON.stringify(existingPharmacistPhotoIds));

      // Store gallery photos
      storeGalleryPhotos.forEach((photo, index) => {
        formData.append(`storeGalleryPhoto${index}`, photo);
      });

      // ALWAYS send IDs of existing store gallery photos to keep (even if empty - for deletion)
      const existingStorePhotoIds = existingStoreGalleryPhotos.map((photo: any) => photo._id).filter(Boolean);
      formData.append('keepStoreGalleryPhotoIds', JSON.stringify(existingStorePhotoIds));

      await authAPI.updateProfile(formData);
      onSave();
    } catch (error: any) {
      console.error('Error updating profile:', error);
      alert(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const addDegree = () => {
    if (newDegree.trim() && !degrees.includes(newDegree.trim())) {
      setDegrees([...degrees, newDegree.trim()]);
      setNewDegree('');
    }
  };

  const removeDegree = (degree: string) => {
    setDegrees(degrees.filter(d => d !== degree));
  };

  const addDay = () => {
    if (newDay && !availableDays.includes(newDay)) {
      setAvailableDays([...availableDays, newDay]);
      setNewDay('');
    }
  };

  const removeDay = (day: string) => {
    setAvailableDays(availableDays.filter(d => d !== day));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPharmacistPhoto(file);
      setPharmacistPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleGalleryPhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setPharmacistGalleryPhotos([...pharmacistGalleryPhotos, ...filesArray]);
    }
  };

  const removeGalleryPhoto = (index: number) => {
    setPharmacistGalleryPhotos(pharmacistGalleryPhotos.filter((_, i) => i !== index));
  };

  const removeExistingPhoto = (photoId: string) => {
    setExistingGalleryPhotos(existingGalleryPhotos.filter((p: any) => p._id !== photoId));
  };

  return (
    <div className="medical-modal-overlay" onClick={onClose}>
      <div className="medical-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="medical-modal-header">
          <h2>Edit Medical Store Profile</h2>
          <button onClick={onClose} className="medical-modal-close">×</button>
        </div>

        <div className="medical-modal-tabs">
          {['basic', 'medical', 'pharmacist', 'gallery', 'address'].map(tab => (
            <button
              key={tab}
              className={activeTab === tab ? 'active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'gallery' ? 'Store Gallery' : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="medical-modal-body">
          {activeTab === 'basic' && (
            <div className="medical-form-section">
              <h3>Basic Information</h3>
              <div className="medical-form-group">
                <label>Store Name *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter store name" />
              </div>
              <div className="medical-form-group">
                <label>Email *</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter email" />
              </div>
              <div className="medical-form-group">
                <label>Phone *</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter phone number" />
              </div>
              <div className="medical-form-group">
                <label>WhatsApp Number</label>
                <input type="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="10-digit number (optional)" />
              </div>
              <div className="medical-form-group">
                <label>Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description about your store"
                  rows={4}
                />
              </div>
            </div>
          )}

          {activeTab === 'medical' && (
            <div className="medical-form-section">
              <h3>Medical Store Details</h3>
              <div className="medical-form-group">
                <label>Medical License Number *</label>
                <input type="text" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="Enter license number" />
              </div>
              <div className="medical-form-group">
                <label>Drug License Number *</label>
                <input type="text" value={drugLicenseNumber} onChange={(e) => setDrugLicenseNumber(e.target.value)} placeholder="Enter drug license number" />
              </div>
              <div className="medical-form-group">
                <label>GST Number</label>
                <input type="text" value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} placeholder="Enter GST number" />
              </div>
              <div className="medical-form-group">
                <label>Established Year</label>
                <input type="number" value={establishedYear} onChange={(e) => setEstablishedYear(e.target.value)} placeholder="e.g., 2020" />
              </div>
              <div className="medical-form-group">
                <label>Store Type *</label>
                <select value={storeType} onChange={(e) => setStoreType(e.target.value)}>
                  <option value="retail">Retail</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="both">Both</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'pharmacist' && (
            <div className="medical-form-section">
              <h3>Pharmacist Details</h3>

              {/* Profile Photo */}
              <div className="medical-form-group">
                <label>Profile Photo</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  {pharmacistPhotoPreview && (
                    <div style={{ position: 'relative' }}>
                      <img
                        src={getDisplayUrl(pharmacistPhotoPreview)}
                        alt="Pharmacist"
                        style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #10b981' }}
                        onError={(e) => {
                          console.error('Image failed to load:', pharmacistPhotoPreview);
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPharmacistPhoto(null);
                          setPharmacistPhotoPreview('');
                        }}
                        style={{
                          position: 'absolute',
                          top: '-5px',
                          right: '-5px',
                          background: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          fontSize: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,.jfif,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic"
                    onChange={handlePhotoChange}
                    style={{ flex: 1 }}
                  />
                </div>
              </div>

              <div className="medical-form-group">
                <label>Pharmacist Name *</label>
                <input type="text" value={pharmacistName} onChange={(e) => setPharmacistName(e.target.value)} placeholder="Enter pharmacist name" />
              </div>
              <div className="medical-form-group">
                <label>Registration Number *</label>
                <input type="text" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} placeholder="Enter registration number" />
              </div>
              <div className="medical-form-group">
                <label>Phone Number</label>
                <input type="tel" value={pharmacistPhone} onChange={(e) => setPharmacistPhone(e.target.value)} placeholder="Enter phone number" />
              </div>
              <div className="medical-form-group">
                <label>Designation</label>
                <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g., Senior Pharmacist" />
              </div>
              <div className="medical-form-group">
                <label>Experience (Years)</label>
                <input type="number" value={experience} onChange={(e) => setExperience(Number(e.target.value))} min="0" placeholder="Years of experience" />
              </div>

              <h4>Qualifications</h4>
              <div className="medical-add-section">
                <input
                  type="text"
                  value={newDegree}
                  onChange={(e) => setNewDegree(e.target.value)}
                  placeholder="Add qualification (e.g., B.Pharm, M.Pharm)"
                  onKeyPress={(e) => e.key === 'Enter' && addDegree()}
                />
                <button onClick={addDegree} type="button" className="medical-btn-add">+ Add</button>
              </div>
              <div className="medical-tags">
                {degrees.map((degree, index) => (
                  <span key={index} className="medical-tag">
                    {degree}
                    <button onClick={() => removeDegree(degree)}>×</button>
                  </span>
                ))}
              </div>

              {/* Gallery Photos */}
              <h4 style={{ marginTop: '20px' }}>Photo Gallery (Max 10 photos)</h4>
              <div className="medical-form-group">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleGalleryPhotosChange}
                  disabled={existingGalleryPhotos.length + pharmacistGalleryPhotos.length >= 10}
                />
                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>
                  {existingGalleryPhotos.length + pharmacistGalleryPhotos.length} / 10 photos
                </p>
              </div>

              {/* Existing Gallery Photos */}
              {existingGalleryPhotos.length > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>Existing Pharmacist Gallery</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    {existingGalleryPhotos.map((photo: any, index: number) => (
                      <div key={index} style={{ position: 'relative' }}>
                        <img
                          src={getDisplayUrl(photo.url)}
                          alt={photo.caption || `Pharmacist Gallery ${index + 1}`}
                          style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #10b981' }}
                          onError={(e) => {
                            console.error('Failed to load pharmacist gallery photo:', photo.url);
                            (e.target as HTMLImageElement).style.background = '#f1f5f9';
                          }}
                        />
                        <button
                          onClick={() => removeExistingPhoto(photo._id)}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '24px',
                            height: '24px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Gallery Photos Preview */}
              {pharmacistGalleryPhotos.length > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>New Pharmacist Photos to Upload</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    {pharmacistGalleryPhotos.map((photo, index) => (
                      <div key={index} style={{ position: 'relative' }}>
                        <img
                          src={URL.createObjectURL(photo)}
                          alt={`New pharmacist gallery ${index + 1}`}
                          style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '2px dashed #10b981' }}
                        />
                        <button
                          type="button"
                          onClick={() => removeGalleryPhoto(index)}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '24px',
                            height: '24px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <h4 style={{ marginTop: '20px' }}>Working Days</h4>
              <div className="medical-add-section">
                <select value={newDay} onChange={(e) => setNewDay(e.target.value)}>
                  <option value="">Select day</option>
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
                <button onClick={addDay} type="button" className="medical-btn-add">+ Add</button>
              </div>
              <div className="medical-tags">
                {availableDays.map((day, index) => (
                  <span key={index} className="medical-tag">
                    {day}
                    <button onClick={() => removeDay(day)}>×</button>
                  </span>
                ))}
              </div>

              <h4 style={{ marginTop: '20px' }}>Working Hours</h4>
              <div className="medical-form-row">
                <div className="medical-form-group">
                  <label>From</label>
                  <input type="time" value={timingsFrom} onChange={(e) => setTimingsFrom(e.target.value)} />
                </div>
                <div className="medical-form-group">
                  <label>To</label>
                  <input type="time" value={timingsTo} onChange={(e) => setTimingsTo(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="medical-form-section">
              <h3>Medical Store Gallery</h3>

              <div className="medical-form-group">
                <label>Gallery Photos (Max 10)</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) {
                      const filesArray = Array.from(e.target.files);
                      if (existingStoreGalleryPhotos.length + storeGalleryPhotos.length + filesArray.length > 10) {
                        alert('Maximum 10 photos allowed');
                        return;
                      }
                      setStoreGalleryPhotos([...storeGalleryPhotos, ...filesArray]);
                    }
                  }}
                  disabled={existingStoreGalleryPhotos.length + storeGalleryPhotos.length >= 10}
                />
                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>
                  {existingStoreGalleryPhotos.length + storeGalleryPhotos.length} / 10 photos
                </p>
              </div>

              {/* Existing Gallery Photos */}
              {existingStoreGalleryPhotos.length > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>Existing Store Gallery Photos</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    {existingStoreGalleryPhotos.map((photo: any, index: number) => (
                      <div key={index} style={{ position: 'relative' }}>
                        <img
                          src={getDisplayUrl(photo.url)}
                          alt={photo.caption || `Store Gallery ${index + 1}`}
                          style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #f59e0b' }}
                          onError={(e) => {
                            console.error('Failed to load store gallery photo:', photo.url);
                            (e.target as HTMLImageElement).style.background = '#f1f5f9';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setExistingStoreGalleryPhotos(existingStoreGalleryPhotos.filter((_, i) => i !== index))}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '24px',
                            height: '24px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Gallery Photos Preview */}
              {storeGalleryPhotos.length > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>New Store Photos to Upload</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    {storeGalleryPhotos.map((photo, index) => (
                      <div key={index} style={{ position: 'relative' }}>
                        <img
                          src={URL.createObjectURL(photo)}
                          alt={`New store gallery ${index + 1}`}
                          style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '2px dashed #f59e0b' }}
                        />
                        <button
                          type="button"
                          onClick={() => setStoreGalleryPhotos(storeGalleryPhotos.filter((_, i) => i !== index))}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '24px',
                            height: '24px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'address' && (
            <div className="medical-form-section">
              <h3>Address Information</h3>
              <div className="medical-form-group">
                <label>Street Address *</label>
                <input type="text" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Enter street address" />
              </div>
              <div className="medical-form-group">
                <label>Landmark</label>
                <input type="text" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Enter nearby landmark" />
              </div>
              <div className="medical-form-row">
                <div className="medical-form-group">
                  <label>City *</label>
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Enter city" />
                </div>
                <div className="medical-form-group">
                  <label>State *</label>
                  <input type="text" value={state} onChange={(e) => setState(e.target.value)} placeholder="Enter state" />
                </div>
              </div>
              <div className="medical-form-row">
                <div className="medical-form-group">
                  <label>PIN Code *</label>
                  <input type="text" value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="Enter PIN code" />
                </div>
                <div className="medical-form-group">
                  <label>Country *</label>
                  <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Enter country" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="medical-modal-footer">
          <button onClick={onClose} disabled={loading} className="medical-btn-cancel">Cancel</button>
          <button onClick={handleSave} disabled={loading} className="medical-btn-save">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MedicalProfileEditModal;
