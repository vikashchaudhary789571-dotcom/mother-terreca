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
  Service,
  FormStep
} from '../types/clinicRegistration';

// Clinic Information Component
interface ClinicInformationProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
  specializations: any[];
}

const ClinicInformation: React.FC<ClinicInformationProps> = ({
  formData,
  errors,
  updateFormData,
  specializations
}) => {
  const updateClinicDetails = (field: string, value: any) => {
    updateFormData('clinicDetails', {
      ...formData.clinicDetails,
      [field]: value
    });
  };

  const toggleSpecialty = (specialtyId: string) => {
    const current = formData.clinicDetails.specialties;
    const updated = current.includes(specialtyId)
      ? current.filter(id => id !== specialtyId)
      : [...current, specialtyId];
    updateClinicDetails('specialties', updated);
  };

  const clinicTypes = [
    { id: 'general', name: 'General Clinic' },
    { id: 'dental', name: 'Dental Clinic' },
    { id: 'eye', name: 'Eye Clinic' },
    { id: 'skin', name: 'Dermatology Clinic' },
    { id: 'pediatric', name: 'Pediatric Clinic' },
    { id: 'orthopedic', name: 'Orthopedic Clinic' },
    { id: 'gynecology', name: 'Gynecology Clinic' },
    { id: 'cardiology', name: 'Cardiology Clinic' }
  ];

  return (
    <div className="form-section">
      <h2>Clinic Information</h2>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="clinicType">Clinic Type *</label>
          <select
            id="clinicType"
            value={formData.clinicDetails.clinicType}
            onChange={(e) => updateClinicDetails('clinicType', e.target.value)}
            className={errors['clinicDetails.clinicType'] ? 'error' : ''}
          >
            {clinicTypes.map(type => (
              <option key={type.id} value={type.id}>{type.name}</option>
            ))}
          </select>
          {errors['clinicDetails.clinicType'] && <span className="error-text">{errors['clinicDetails.clinicType']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="registrationNumber">Registration Number *</label>
          <input
            type="text"
            id="registrationNumber"
            value={formData.clinicDetails.registrationNumber}
            onChange={(e) => updateClinicDetails('registrationNumber', e.target.value)}
            className={errors['clinicDetails.registrationNumber'] ? 'error' : ''}
            placeholder="e.g., CL12345678"
          />
          {errors['clinicDetails.registrationNumber'] && <span className="error-text">{errors['clinicDetails.registrationNumber']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="establishedYear">Established Year *</label>
          <input
            type="number"
            id="establishedYear"
            min="1900"
            max={new Date().getFullYear()}
            value={formData.clinicDetails.establishedYear}
            onChange={(e) => updateClinicDetails('establishedYear', parseInt(e.target.value))}
            className={errors['clinicDetails.establishedYear'] ? 'error' : ''}
          />
          {errors['clinicDetails.establishedYear'] && <span className="error-text">{errors['clinicDetails.establishedYear']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="coinAcceptance">Rupee Acceptance Percentage</label>
          <input
            type="number"
            id="coinAcceptance"
            min="0"
            max="100"
            value={formData.coinAcceptancePercentage || 0}
            onChange={(e) => updateFormData('coinAcceptancePercentage', parseInt(e.target.value))}
            placeholder="0-100"
          />
        </div>
      </div>

      {/* Specializations Section */}
      <div className="specializations-section">
        <h3>Specializations</h3>
        <div className="checkbox-grid">
          {specializations.map(spec => (
            <label key={spec._id} className="checkbox-item">
              <input
                type="checkbox"
                checked={formData.clinicDetails.specialties.includes(spec._id)}
                onChange={() => toggleSpecialty(spec._id)}
              />
              {spec.name}
            </label>
          ))}
        </div>
      </div>

      {/* Home Visit & Online Consultation */}
      <div className="services-options">
        <h3>Additional Services</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.clinicDetails.homeVisitAvailable}
                onChange={(e) => updateClinicDetails('homeVisitAvailable', e.target.checked)}
              />
              Home Visit Available
            </label>
          </div>

          {formData.clinicDetails.homeVisitAvailable && (
            <div className="form-group">
              <label htmlFor="homeVisitCharges">Home Visit Charges (₹)</label>
              <input
                type="number"
                id="homeVisitCharges"
                min="0"
                value={formData.clinicDetails.homeVisitCharges || 0}
                onChange={(e) => updateClinicDetails('homeVisitCharges', parseInt(e.target.value))}
                placeholder="Enter charges"
              />
            </div>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.clinicDetails.onlineConsultation}
                onChange={(e) => updateClinicDetails('onlineConsultation', e.target.checked)}
              />
              Online Consultation Available
            </label>
          </div>

          {formData.clinicDetails.onlineConsultation && (
            <div className="form-group">
              <label htmlFor="onlineConsultationFee">Online Consultation Fee (₹)</label>
              <input
                type="number"
                id="onlineConsultationFee"
                min="0"
                value={formData.clinicDetails.onlineConsultationFee || 0}
                onChange={(e) => updateClinicDetails('onlineConsultationFee', parseInt(e.target.value))}
                placeholder="Enter fee"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Doctors Management Component
interface DoctorsManagementProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
  specializations: any[];
  files: ClinicFiles;
  setFiles: React.Dispatch<React.SetStateAction<ClinicFiles>>;
}

const DoctorsManagement: React.FC<DoctorsManagementProps> = ({
  formData,
  errors,
  updateFormData,
  specializations,
  files,
  setFiles
}) => {
  const [doctors, setDoctors] = useState<Doctor[]>(formData.clinicDetails.doctors);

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
    setDoctors([...doctors, newDoctor]);
  };

  const updateDoctor = (index: number, field: keyof Doctor, value: any) => {
    const updated = doctors.map((doctor, i) => 
      i === index ? { ...doctor, [field]: value } : doctor
    );
    setDoctors(updated);
    updateFormData('clinicDetails', {
      ...formData.clinicDetails,
      doctors: updated
    });
  };

  const removeDoctor = (index: number) => {
    const updated = doctors.filter((_, i) => i !== index);
    setDoctors(updated);
    updateFormData('clinicDetails', {
      ...formData.clinicDetails,
      doctors: updated
    });

    // Remove doctor photo if exists
    if (files.doctorPhotos[index]) {
      const { [index]: removed, ...remaining } = files.doctorPhotos;
      setFiles(prev => ({ ...prev, doctorPhotos: remaining }));
    }
  };

  const updateDoctorDegrees = (doctorIndex: number, degrees: string) => {
    const degreesArray = degrees.split(',').map(d => d.trim()).filter(d => d);
    updateDoctor(doctorIndex, 'degrees', degreesArray);
  };

  const updateDoctorDays = (doctorIndex: number, day: string, isChecked: boolean) => {
    const doctor = doctors[doctorIndex];
    const updatedDays = isChecked
      ? [...doctor.availableDays, day]
      : doctor.availableDays.filter(d => d !== day);
    updateDoctor(doctorIndex, 'availableDays', updatedDays);
  };

  const handleDoctorPhotoUpload = (doctorIndex: number, file: File | null) => {
    if (file) {
      setFiles(prev => ({
        ...prev,
        doctorPhotos: { ...prev.doctorPhotos, [doctorIndex]: file }
      }));
    }
  };

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="form-section">
      <h2>Doctors Management</h2>
      
      <div className="doctors-section">
        <div className="section-header">
          <h3>Add Doctors</h3>
          <button type="button" className="btn btn-primary" onClick={addDoctor}>
            Add Doctor
          </button>
        </div>

        {doctors.map((doctor, index) => (
          <div key={index} className="doctor-form-card">
            <div className="card-header">
              <h4>Doctor {index + 1}</h4>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeDoctor(index)}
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
                  placeholder="Dr. Name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  value={doctor.phone}
                  onChange={(e) => updateDoctor(index, 'phone', e.target.value)}
                  placeholder="10-digit number"
                  maxLength={10}
                  required
                />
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
                  required
                />
              </div>

              <div className="form-group">
                <label>Specialization</label>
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
                <label>Degrees (comma-separated)</label>
                <input
                  type="text"
                  value={doctor.degrees.join(', ')}
                  onChange={(e) => updateDoctorDegrees(index, e.target.value)}
                  placeholder="e.g., MBBS, MD (Medicine)"
                />
              </div>

              <div className="form-group">
                <label>Experience (years)</label>
                <input
                  type="number"
                  min="0"
                  value={doctor.experience}
                  onChange={(e) => updateDoctor(index, 'experience', parseInt(e.target.value))}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Consultation Fee (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={doctor.consultationFee}
                  onChange={(e) => updateDoctor(index, 'consultationFee', parseInt(e.target.value))}
                />
              </div>

              <div className="form-group">
                <label>Doctor Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleDoctorPhotoUpload(index, e.target.files?.[0] || null)}
                />
              </div>
            </div>

            {/* Available Days */}
            <div className="available-days">
              <label>Available Days:</label>
              <div className="days-checkbox-group">
                {daysOfWeek.map(day => (
                  <label key={day} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={doctor.availableDays.includes(day)}
                      onChange={(e) => updateDoctorDays(index, day, e.target.checked)}
                    />
                    {day}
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
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={doctor.isActive}
                    onChange={(e) => updateDoctor(index, 'isActive', e.target.checked)}
                  />
                  Active Doctor
                </label>
              </div>
            </div>
          </div>
        ))}

        {doctors.length === 0 && (
          <div className="empty-state">
            <p>No doctors added yet. Click "Add Doctor" to add your first doctor.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Services & Facilities Component
interface ServicesAndFacilitiesProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const ServicesAndFacilities: React.FC<ServicesAndFacilitiesProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  const [services, setServices] = useState<Service[]>(formData.clinicDetails.services);
  const [facilities, setFacilities] = useState<string[]>(formData.clinicDetails.facilities);
  const [newFacility, setNewFacility] = useState('');

  const addService = () => {
    const newService: Service = {
      name: '',
      description: '',
      price: 0
    };
    setServices([...services, newService]);
  };

  const updateService = (index: number, field: keyof Service, value: any) => {
    const updated = services.map((service, i) => 
      i === index ? { ...service, [field]: value } : service
    );
    setServices(updated);
    updateFormData('clinicDetails', {
      ...formData.clinicDetails,
      services: updated
    });
  };

  const removeService = (index: number) => {
    const updated = services.filter((_, i) => i !== index);
    setServices(updated);
    updateFormData('clinicDetails', {
      ...formData.clinicDetails,
      services: updated
    });
  };

  const addFacility = () => {
    if (newFacility.trim() && !facilities.includes(newFacility.trim())) {
      const updated = [...facilities, newFacility.trim()];
      setFacilities(updated);
      setNewFacility('');
      updateFormData('clinicDetails', {
        ...formData.clinicDetails,
        facilities: updated
      });
    }
  };

  const removeFacility = (facility: string) => {
    const updated = facilities.filter(f => f !== facility);
    setFacilities(updated);
    updateFormData('clinicDetails', {
      ...formData.clinicDetails,
      facilities: updated
    });
  };

  const commonFacilities = [
    'Air Conditioned', 'Wheelchair Accessible', 'Parking Available',
    'Pharmacy Available', 'Free WiFi', 'Emergency Services',
    'Digital X-Ray', 'Laboratory', 'Waiting Area', 'Online Booking'
  ];

  const toggleCommonFacility = (facility: string) => {
    if (facilities.includes(facility)) {
      removeFacility(facility);
    } else {
      const updated = [...facilities, facility];
      setFacilities(updated);
      updateFormData('clinicDetails', {
        ...formData.clinicDetails,
        facilities: updated
      });
    }
  };

  return (
    <div className="form-section">
      <h2>Services & Facilities</h2>
      
      {/* Services Section */}
      <div className="services-section">
        <div className="section-header">
          <h3>Services Offered</h3>
          <button type="button" className="btn btn-primary" onClick={addService}>
            Add Service
          </button>
        </div>

        {services.map((service, index) => (
          <div key={index} className="service-form-card">
            <div className="card-header">
              <h4>Service {index + 1}</h4>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeService(index)}
              >
                Remove
              </button>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Service Name *</label>
                <input
                  type="text"
                  value={service.name}
                  onChange={(e) => updateService(index, 'name', e.target.value)}
                  placeholder="e.g., General Consultation"
                  required
                />
              </div>

              <div className="form-group">
                <label>Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={service.price}
                  onChange={(e) => updateService(index, 'price', parseInt(e.target.value))}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  value={service.description}
                  onChange={(e) => updateService(index, 'description', e.target.value)}
                  placeholder="Brief description of the service"
                  rows={2}
                />
              </div>
            </div>
          </div>
        ))}

        {services.length === 0 && (
          <div className="empty-state">
            <p>No services added yet. Click "Add Service" to add your first service.</p>
          </div>
        )}
      </div>

      {/* Facilities Section */}
      <div className="facilities-section">
        <h3>Facilities Available</h3>
        
        {/* Common Facilities */}
        <div className="common-facilities">
          <h4>Common Facilities</h4>
          <div className="checkbox-grid">
            {commonFacilities.map(facility => (
              <label key={facility} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={facilities.includes(facility)}
                  onChange={() => toggleCommonFacility(facility)}
                />
                {facility}
              </label>
            ))}
          </div>
        </div>

        {/* Custom Facility */}
        <div className="custom-facility">
          <h4>Add Custom Facility</h4>
          <div className="add-facility-form">
            <input
              type="text"
              value={newFacility}
              onChange={(e) => setNewFacility(e.target.value)}
              placeholder="Enter custom facility"
              onKeyPress={(e) => e.key === 'Enter' && addFacility()}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addFacility}
              disabled={!newFacility.trim()}
            >
              Add
            </button>
          </div>
        </div>

        {/* Current Facilities */}
        {facilities.length > 0 && (
          <div className="current-facilities">
            <h4>Current Facilities</h4>
            <div className="facilities-tags">
              {facilities.map(facility => (
                <div key={facility} className="facility-tag">
                  {facility}
                  <button
                    type="button"
                    className="remove-tag"
                    onClick={() => removeFacility(facility)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export { ClinicInformation, DoctorsManagement, ServicesAndFacilities };