import React from 'react';
import type { ClinicRegistrationData, ValidationErrors, Doctor } from '../../types/clinicRegistration';
import { DAYS_OF_WEEK } from '../../types/clinicRegistration';

interface DoctorsAndServicesProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  specializations: any[];
  updateFormData: (field: string, value: any) => void;
  files?: { doctorPhotos: { [key: number]: File }; doctorGallery?: { [key: number]: File[] } };
  setFiles?: React.Dispatch<React.SetStateAction<any>>;
}

const DoctorsAndServices: React.FC<DoctorsAndServicesProps> = ({
  formData,
  errors,
  specializations,
  updateFormData,
  files,
  setFiles
}) => {
  // File upload handlers
  const handleDoctorPhotoUpload = (doctorIndex: number, file: File | null) => {
    if (setFiles) {
      setFiles((prev: any) => ({
        ...prev,
        doctorPhotos: file 
          ? { ...prev.doctorPhotos, [doctorIndex]: file }
          : Object.fromEntries(Object.entries(prev.doctorPhotos).filter(([key]) => key !== doctorIndex.toString()))
      }));
    }
  };

  const handleDoctorGalleryUpload = (doctorIndex: number, newFiles: FileList | null) => {
    if (newFiles && setFiles) {
      const fileArray = Array.from(newFiles);
      setFiles((prev: any) => {
        const currentGallery = prev.doctorGallery?.[doctorIndex] || [];
        return {
          ...prev,
          doctorGallery: {
            ...(prev.doctorGallery || {}),
            [doctorIndex]: [...currentGallery, ...fileArray]
          }
        };
      });
    }
  };

  const removeDoctorGalleryImage = (doctorIndex: number, imageIndex: number) => {
    if (setFiles) {
      setFiles((prev: any) => {
        const currentGallery = prev.doctorGallery?.[doctorIndex] || [];
        return {
          ...prev,
          doctorGallery: {
            ...(prev.doctorGallery || {}),
            [doctorIndex]: currentGallery.filter((_: any, i: number) => i !== imageIndex)
          }
        };
      });
    }
  };

  const getImagePreview = (file: File): string => {
    return URL.createObjectURL(file);
  };

  // Doctor Management
  const addDoctor = () => {
    const newDoctor: Doctor = {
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
    };
    
    const updatedDoctors = [...formData.clinicDetails.doctors, newDoctor];
    updateFormData('clinicDetails.doctors', updatedDoctors);
  };

  const updateDoctor = (index: number, field: keyof Doctor, value: any) => {
    const updatedDoctors = formData.clinicDetails.doctors.map((doctor, i) => 
      i === index ? { ...doctor, [field]: value } : doctor
    );
    updateFormData('clinicDetails.doctors', updatedDoctors);
  };

  const removeDoctor = (index: number) => {
    const updatedDoctors = formData.clinicDetails.doctors.filter((_, i) => i !== index);
    updateFormData('clinicDetails.doctors', updatedDoctors);
  };

  const toggleDoctorDay = (doctorIndex: number, day: string) => {
    const doctor = formData.clinicDetails.doctors[doctorIndex];
    const updatedDays = doctor.availableDays.includes(day)
      ? doctor.availableDays.filter(d => d !== day)
      : [...doctor.availableDays, day];
    
    updateDoctor(doctorIndex, 'availableDays', updatedDays);
  };

  const addDegree = (doctorIndex: number) => {
    const doctor = formData.clinicDetails.doctors[doctorIndex];
    const updatedDegrees = [...doctor.degrees, ''];
    updateDoctor(doctorIndex, 'degrees', updatedDegrees);
  };

  const updateDegree = (doctorIndex: number, degreeIndex: number, value: string) => {
    const doctor = formData.clinicDetails.doctors[doctorIndex];
    const updatedDegrees = doctor.degrees.map((degree, i) => 
      i === degreeIndex ? value : degree
    );
    updateDoctor(doctorIndex, 'degrees', updatedDegrees);
  };

  const removeDegree = (doctorIndex: number, degreeIndex: number) => {
    const doctor = formData.clinicDetails.doctors[doctorIndex];
    const updatedDegrees = doctor.degrees.filter((_, i) => i !== degreeIndex);
    updateDoctor(doctorIndex, 'degrees', updatedDegrees);
  };

  return (
    <div className="form-section">
      <h2>Doctors</h2>

      {/* Doctors Section */}
      <div className="doctors-section">
        <div className="section-header">
          <h3>Doctors *</h3>
          <button type="button" onClick={addDoctor} className="btn btn-primary">
            Add Doctor
          </button>
        </div>

        {formData.clinicDetails.doctors.length === 0 && (
          <p className="empty-state">No doctors added yet. Please add at least one doctor.</p>
        )}

        {formData.clinicDetails.doctors.map((doctor, index) => (
          <div key={index} className="doctor-card">
            <div className="card-header">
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
                <label>Name *</label>
                <input
                  type="text"
                  value={doctor.name}
                  onChange={(e) => updateDoctor(index, 'name', e.target.value)}
                  placeholder="Doctor's full name"
                />
              </div>

              <div className="form-group">
                <label>Phone *</label>
                <input
                  type="tel"
                  value={doctor.phone}
                  onChange={(e) => updateDoctor(index, 'phone', e.target.value)}
                  placeholder="Phone number"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Designation</label>
                <input
                  type="text"
                  value={doctor.designation}
                  onChange={(e) => updateDoctor(index, 'designation', e.target.value)}
                  placeholder="e.g., Senior Consultant"
                />
              </div>

              <div className="form-group">
                <label>Specialization *</label>
                <select
                  value={doctor.specialization}
                  onChange={(e) => updateDoctor(index, 'specialization', e.target.value)}
                >
                  <option value="">Select Specialization</option>
                  {specializations.map(spec => (
                    <option key={spec._id} value={spec._id}>{spec.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Experience (Years)</label>
                <input
                  type="number"
                  min="0"
                  value={doctor.experience}
                  onChange={(e) => updateDoctor(index, 'experience', parseInt(e.target.value) || 0)}
                  placeholder="Years of experience"
                />
              </div>

              <div className="form-group">
                <label>Consultation Fee (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={doctor.consultationFee}
                  onChange={(e) => updateDoctor(index, 'consultationFee', parseInt(e.target.value) || 0)}
                  placeholder="Consultation fee"
                />
              </div>
            </div>

            {/* Degrees */}
            <div className="degrees-section">
              <div className="section-header">
                <label>Degrees</label>
                <button
                  type="button"
                  onClick={() => addDegree(index)}
                  className="btn btn-sm"
                >
                  Add Degree
                </button>
              </div>
              
              {doctor.degrees.map((degree, degreeIndex) => (
                <div key={degreeIndex} className="degree-row">
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => updateDegree(index, degreeIndex, e.target.value)}
                    placeholder="e.g., MBBS, MD"
                  />
                  <button
                    type="button"
                    onClick={() => removeDegree(index, degreeIndex)}
                    className="btn btn-danger btn-xs"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Available Days */}
            <div className="available-days">
              <label>Available Days</label>
              <div className="days-grid">
                {DAYS_OF_WEEK.map(day => (
                  <label key={day} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={doctor.availableDays.includes(day)}
                      onChange={() => toggleDoctorDay(index, day)}
                    />
                    <span>{day}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Timings */}
            <div className="form-row">
              <div className="form-group">
                <label>From Time</label>
                <input
                  type="time"
                  value={doctor.timings.from}
                  onChange={(e) => updateDoctor(index, 'timings', { ...doctor.timings, from: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>To Time</label>
                <input
                  type="time"
                  value={doctor.timings.to}
                  onChange={(e) => updateDoctor(index, 'timings', { ...doctor.timings, to: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={doctor.isActive}
                    onChange={(e) => updateDoctor(index, 'isActive', e.target.checked)}
                  />
                  Active
                </label>
              </div>
            </div>

            {/* Doctor Photo Upload */}
            <div className="doctor-photo-section">
              <h4>Doctor Photo</h4>
              <div className="photo-upload-area">
                <input
                  type="file"
                  id={`doctor-photo-${index}`}
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && file.size <= 2 * 1024 * 1024) {
                      handleDoctorPhotoUpload(index, file);
                    } else if (file) {
                      alert('File size should be less than 2MB');
                    }
                  }}
                  style={{ display: 'none' }}
                />
                <label htmlFor={`doctor-photo-${index}`} className="upload-label">
                  {files?.doctorPhotos[index] ? (
                    <div className="file-preview" style={{ position: 'relative', display: 'inline-block' }}>
                      <img src={getImagePreview(files.doctorPhotos[index])} alt="Doctor" style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '8px' }} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          handleDoctorPhotoUpload(index, null);
                        }}
                        style={{ position: 'absolute', top: '5px', right: '5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '25px', height: '25px', cursor: 'pointer', fontSize: '16px', lineHeight: '25px', padding: '0' }}
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="upload-placeholder" style={{ padding: '20px', border: '2px dashed #ccc', borderRadius: '8px', textAlign: 'center', cursor: 'pointer' }}>
                      <span>📷 Upload Doctor Photo (Max 2MB)</span>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Doctor Photo Gallery */}
            <div className="doctor-gallery-section">
              <h4>Doctor Photo Gallery (Optional)</h4>
              <div className="gallery-upload-area">
                <input
                  type="file"
                  id={`doctor-gallery-${index}`}
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const selectedFiles = e.target.files;
                    if (selectedFiles) {
                      const validFiles: File[] = [];
                      Array.from(selectedFiles).forEach(file => {
                        if (file.size <= 5 * 1024 * 1024) {
                          validFiles.push(file);
                        }
                      });
                      if (validFiles.length > 0) {
                        const fileList = new DataTransfer();
                        validFiles.forEach(file => fileList.items.add(file));
                        handleDoctorGalleryUpload(index, fileList.files);
                      }
                    }
                  }}
                  style={{ display: 'none' }}
                />
                <label htmlFor={`doctor-gallery-${index}`} className="upload-label" style={{ display: 'inline-block', padding: '10px 20px', border: '2px dashed #ccc', borderRadius: '8px', cursor: 'pointer', marginBottom: '10px' }}>
                  <span>🖼️ Add Gallery Images (Max 5MB each)</span>
                </label>

                {files?.doctorGallery?.[index]?.length > 0 && (
                  <div className="gallery-preview" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginTop: '10px' }}>
                    {files.doctorGallery[index].map((file: File, imgIndex: number) => (
                      <div key={imgIndex} className="gallery-item" style={{ position: 'relative' }}>
                        <img src={getImagePreview(file)} alt={`Gallery ${imgIndex + 1}`} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px' }} />
                        <button
                          type="button"
                          onClick={() => removeDoctorGalleryImage(index, imgIndex)}
                          className="btn btn-danger btn-xs"
                          style={{ position: 'absolute', top: '5px', right: '5px', padding: '2px 6px', fontSize: '12px' }}
                        >
                          ×
                        </button>
                        <small style={{ display: 'block', marginTop: '5px', fontSize: '11px', wordBreak: 'break-all' }}>{file.name}</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {errors.doctors && <span className="error-text">{errors.doctors}</span>}
      </div>
    </div>
  );
};

export default DoctorsAndServices;