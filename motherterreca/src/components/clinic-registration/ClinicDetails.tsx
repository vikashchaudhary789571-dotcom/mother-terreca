import React from 'react';
import type { ClinicRegistrationData, ValidationErrors } from '../../types/clinicRegistration';
import { CLINIC_TYPES } from '../../types/clinicRegistration';

interface ClinicDetailsProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  specializations: any[];
  updateFormData: (field: string, value: any) => void;
}

const ClinicDetails: React.FC<ClinicDetailsProps> = ({
  formData,
  errors,
  specializations,
  updateFormData
}) => {
  const toggleSpecialty = (specialtyId: string) => {
    const currentSpecialties = formData.clinicDetails.specialties;
    const updatedSpecialties = currentSpecialties.includes(specialtyId)
      ? currentSpecialties.filter(id => id !== specialtyId)
      : [...currentSpecialties, specialtyId];
    
    updateFormData('clinicDetails.specialties', updatedSpecialties);
  };

  return (
    <div className="form-section">
      <h2>Clinic Details</h2>
      <p>Provide detailed information about your clinic.</p>

      {/* Information Section */}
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
            placeholder="Clinic registration number"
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
            min="1900"
            max={new Date().getFullYear()}
            value={formData.clinicDetails.establishedYear || ''}
            onChange={(e) => updateFormData('clinicDetails.establishedYear', e.target.value === '' ? new Date().getFullYear() : parseInt(e.target.value))}
          />
        </div>
      </div>

      {/* Specializations */}
      <div className="specializations-section" style={{ marginTop: '2rem' }}>
        <h3>Specializations</h3>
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
};

export default ClinicDetails;