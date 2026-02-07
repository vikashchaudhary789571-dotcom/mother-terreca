import React from 'react';
import type { ClinicRegistrationData, ValidationErrors } from '../../types/clinicRegistration';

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
          <label htmlFor="whatsappNumber">WhatsApp Number</label>
          <input
            type="tel"
            id="whatsappNumber"
            value={formData.whatsappNumber || ''}
            onChange={(e) => updateFormData('whatsappNumber', e.target.value)}
            placeholder="Enter WhatsApp number"
          />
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
            placeholder="Enter password"
          />
        </div>

        <div className="form-group">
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
};

export default BasicInformation;