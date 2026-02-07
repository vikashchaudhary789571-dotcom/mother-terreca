import React, { useState, useEffect } from 'react';
import type { ClinicRegistrationData, ValidationErrors } from '../../types/clinicRegistration';

interface AddressDetailsProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const AddressDetails: React.FC<AddressDetailsProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  // Local state for all address fields
  const [localAddress, setLocalAddress] = useState({
    street: formData.address.street || '',
    landmark: formData.address.landmark || '',
    district: formData.address.district || '',
    state: formData.address.state || '',
    pincode: formData.address.pincode || '',
    country: formData.address.country || 'India'
  });

  const [localGeo, setLocalGeo] = useState({
    latitude: formData.geoLocation?.coordinates[1] || '',
    longitude: formData.geoLocation?.coordinates[0] || '',
    formattedAddress: formData.geoLocation?.formattedAddress || ''
  });

  // Sync local state with parent when user leaves field
  const syncToParent = (field: string, value: string) => {
    updateFormData(field, value);
  };

  const states = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
    'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
    'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
    'West Bengal', 'Delhi', 'Chandigarh', 'Jammu and Kashmir', 'Ladakh'
  ];

  return (
    <div className="form-section">
      <h2>Address Details</h2>
      
      <div className="form-row">
        <div className="form-group full-width">
          <label htmlFor="street">Street Address *</label>
          <input
            type="text"
            id="street"
            value={localAddress.street}
            onChange={(e) => setLocalAddress(prev => ({ ...prev, street: e.target.value }))}
            onBlur={(e) => syncToParent('address.street', e.target.value)}
            className={errors['address.street'] ? 'error' : ''}
            placeholder="Enter street address"
          />
          {errors['address.street'] && <span className="error-text">{errors['address.street']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="landmark">Landmark</label>
          <input
            type="text"
            id="landmark"
            value={localAddress.landmark}
            onChange={(e) => setLocalAddress(prev => ({ ...prev, landmark: e.target.value }))}
            onBlur={(e) => syncToParent('address.landmark', e.target.value)}
            placeholder="Near landmark"
          />
        </div>

        <div className="form-group">
          <label htmlFor="district">District *</label>
          <input
            type="text"
            id="district"
            value={localAddress.district}
            onChange={(e) => setLocalAddress(prev => ({ ...prev, district: e.target.value }))}
            onBlur={(e) => syncToParent('address.district', e.target.value)}
            className={errors['address.district'] ? 'error' : ''}
            placeholder="Enter district"
          />
          {errors['address.district'] && <span className="error-text">{errors['address.district']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="state">State *</label>
          <select
            id="state"
            value={localAddress.state}
            onChange={(e) => {
              setLocalAddress(prev => ({ ...prev, state: e.target.value }));
              syncToParent('address.state', e.target.value);
            }}
            className={errors['address.state'] ? 'error' : ''}
          >
            <option value="">Select State</option>
            {states.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
          {errors['address.state'] && <span className="error-text">{errors['address.state']}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pincode">Pincode *</label>
          <input
            type="text"
            id="pincode"
            value={localAddress.pincode}
            onChange={(e) => setLocalAddress(prev => ({ ...prev, pincode: e.target.value }))}
            onBlur={(e) => syncToParent('address.pincode', e.target.value)}
            className={errors['address.pincode'] ? 'error' : ''}
            placeholder="Enter pincode"
            maxLength={6}
          />
          {errors['address.pincode'] && <span className="error-text">{errors['address.pincode']}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="country">Country</label>
          <input
            type="text"
            id="country"
            value={localAddress.country}
            onChange={(e) => setLocalAddress(prev => ({ ...prev, country: e.target.value }))}
            onBlur={(e) => syncToParent('address.country', e.target.value)}
            placeholder="Country"
          />
        </div>
      </div>
    </div>
  );
};

export default AddressDetails;