import React from 'react';
import type { ClinicRegistrationData, ValidationErrors } from '../../types/clinicRegistration';

interface BasicInformationStepProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

export const BasicInformationStep: React.FC<BasicInformationStepProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  return (
    <div className="form-step">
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
            placeholder="Enter password"
          />
          {errors.password && <span className="error-text">{errors.password}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="phone">Phone Number *</label>
          <input
            type="tel"
            id="phone"
            value={formData.phone}
            onChange={(e) => updateFormData('phone', e.target.value)}
            className={errors.phone ? 'error' : ''}
            placeholder="9876543210"
          />
          {errors.phone && <span className="error-text">{errors.phone}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={formData.description || ''}
            onChange={(e) => updateFormData('description', e.target.value)}
            placeholder="Describe your clinic services and specialties"
            rows={3}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="website">Website</label>
          <input
            type="url"
            id="website"
            value={formData.website || ''}
            onChange={(e) => updateFormData('website', e.target.value)}
            placeholder="https://www.yourclinic.com"
          />
        </div>
      </div>
    </div>
  );
};

interface AddressDetailsStepProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

export const AddressDetailsStep: React.FC<AddressDetailsStepProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  return (
    <div className="form-step">
      <h2>Address Details</h2>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="street">Street Address *</label>
          <input
            type="text"
            id="street"
            value={formData.address.street}
            onChange={(e) => updateFormData('address.street', e.target.value)}
            className={errors.street ? 'error' : ''}
            placeholder="123 MG Road"
          />
          {errors.street && <span className="error-text">{errors.street}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="landmark">Landmark</label>
          <input
            type="text"
            id="landmark"
            value={formData.address.landmark || ''}
            onChange={(e) => updateFormData('address.landmark', e.target.value)}
            placeholder="Near City Mall"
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
            onChange={(e) => updateFormData('address.district', e.target.value)}
            className={errors.district ? 'error' : ''}
            placeholder="Mumbai"
          />
          {errors.district && <span className="error-text">{errors.district}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="state">State *</label>
          <input
            type="text"
            id="state"
            value={formData.address.state}
            onChange={(e) => updateFormData('address.state', e.target.value)}
            className={errors.state ? 'error' : ''}
            placeholder="Maharashtra"
          />
          {errors.state && <span className="error-text">{errors.state}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="pincode">Pincode *</label>
          <input
            type="text"
            id="pincode"
            value={formData.address.pincode}
            onChange={(e) => updateFormData('address.pincode', e.target.value)}
            className={errors.pincode ? 'error' : ''}
            placeholder="400001"
          />
          {errors.pincode && <span className="error-text">{errors.pincode}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="country">Country</label>
          <input
            type="text"
            id="country"
            value={formData.address.country}
            onChange={(e) => updateFormData('address.country', e.target.value)}
            placeholder="India"
          />
        </div>
      </div>

      {/* Geo Location Section */}
      <div className="geo-location-section">
        <h3>Geographic Location (Optional)</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="longitude">Longitude</label>
            <input
              type="number"
              id="longitude"
              step="any"
              value={formData.geoLocation?.coordinates[0] || ''}
              onChange={(e) => {
                const coords = formData.geoLocation?.coordinates || [0, 0];
                coords[0] = parseFloat(e.target.value) || 0;
                updateFormData('geoLocation', {
                  ...formData.geoLocation,
                  coordinates: coords
                });
              }}
              placeholder="72.8777"
            />
          </div>

          <div className="form-group">
            <label htmlFor="latitude">Latitude</label>
            <input
              type="number"
              id="latitude"
              step="any"
              value={formData.geoLocation?.coordinates[1] || ''}
              onChange={(e) => {
                const coords = formData.geoLocation?.coordinates || [0, 0];
                coords[1] = parseFloat(e.target.value) || 0;
                updateFormData('geoLocation', {
                  ...formData.geoLocation,
                  coordinates: coords
                });
              }}
              placeholder="19.0760"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="formattedAddress">Formatted Address</label>
          <input
            type="text"
            id="formattedAddress"
            value={formData.geoLocation?.formattedAddress || ''}
            onChange={(e) => updateFormData('geoLocation.formattedAddress', e.target.value)}
            placeholder="Complete address with landmarks"
          />
        </div>
      </div>
    </div>
  );
};