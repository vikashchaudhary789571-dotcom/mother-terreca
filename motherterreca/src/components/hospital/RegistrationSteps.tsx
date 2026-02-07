// Contact Details Step

// Import types from the hospital registration module
interface Address {
  street: string;
  landmark?: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
}

interface ContactNumber {
  type: 'primary' | 'secondary' | 'emergency' | 'whatsapp' | 'landline';
  number: string;
  isPrimary?: boolean;
  isActive?: boolean;
}

interface BusinessHour {
  open: string;
  close: string;
  isClosed: boolean;
}

interface BusinessHours {
  monday: BusinessHour;
  tuesday: BusinessHour;
  wednesday: BusinessHour;
  thursday: BusinessHour;
  friday: BusinessHour;
  saturday: BusinessHour;
  sunday: BusinessHour;
  is24Hours: boolean;
  timezone: string;
}

// Address & Location Step
export const AddressLocationStep = ({ data, errors, onChange }: {
  data: Address;
  errors: any;
  onChange: (field: string, value: any, section?: string) => void;
}) => (
  <div className="step-content address-location">
    <h2>Address & Location</h2>
    <p>Provide your hospital's complete address and location details.</p>
    
    <div className="form-grid">
      <div className="form-group full-width">
        <label>Street Address *</label>
        <input
          type="text"
          value={data.street}
          onChange={(e) => onChange('street', e.target.value, 'address')}
          className={errors.street ? 'error' : ''}
          placeholder="Enter street address"
        />
        {errors.street && <span className="error-message">{errors.street}</span>}
      </div>

      <div className="form-group">
        <label>Landmark</label>
        <input
          type="text"
          value={data.landmark}
          onChange={(e) => onChange('landmark', e.target.value, 'address')}
          placeholder="Nearby landmark"
        />
      </div>

      <div className="form-group">
        <label>District *</label>
        <input
          type="text"
          value={data.district}
          onChange={(e) => onChange('district', e.target.value, 'address')}
          className={errors.district ? 'error' : ''}
          placeholder="District name"
        />
        {errors.district && <span className="error-message">{errors.district}</span>}
      </div>

      <div className="form-group">
        <label>State *</label>
        <select
          value={data.state}
          onChange={(e) => onChange('state', e.target.value, 'address')}
          className={errors.state ? 'error' : ''}
        >
          <option value="">Select State</option>
          <option value="Andhra Pradesh">Andhra Pradesh</option>
          <option value="Karnataka">Karnataka</option>
          <option value="Kerala">Kerala</option>
          <option value="Tamil Nadu">Tamil Nadu</option>
          <option value="Telangana">Telangana</option>
          <option value="Maharashtra">Maharashtra</option>
          <option value="Gujarat">Gujarat</option>
          <option value="Rajasthan">Rajasthan</option>
          <option value="Punjab">Punjab</option>
          <option value="Haryana">Haryana</option>
          <option value="Uttar Pradesh">Uttar Pradesh</option>
          <option value="Bihar">Bihar</option>
          <option value="West Bengal">West Bengal</option>
          <option value="Odisha">Odisha</option>
          <option value="Madhya Pradesh">Madhya Pradesh</option>
          <option value="Chhattisgarh">Chhattisgarh</option>
          <option value="Jharkhand">Jharkhand</option>
          <option value="Assam">Assam</option>
          <option value="Delhi">Delhi</option>
        </select>
        {errors.state && <span className="error-message">{errors.state}</span>}
      </div>

      <div className="form-group">
        <label>Pincode *</label>
        <input
          type="text"
          value={data.pincode}
          onChange={(e) => onChange('pincode', e.target.value, 'address')}
          className={errors.pincode ? 'error' : ''}
          placeholder="6-digit pincode"
          maxLength={6}
        />
        {errors.pincode && <span className="error-message">{errors.pincode}</span>}
      </div>

      <div className="form-group">
        <label>Country</label>
        <input
          type="text"
          value={data.country}
          onChange={(e) => onChange('country', e.target.value, 'address')}
          placeholder="Country"
          disabled
        />
      </div>
    </div>

    <div className="location-note">
      <p><strong>Note:</strong> Accurate address helps patients find your hospital easily and improves search visibility.</p>
    </div>
  </div>
);

// Contact Details Step
export const ContactDetailsStep = ({ contactNumbers, businessHours, errors, onChange, onAddContact, onRemoveContact }: {
  contactNumbers: ContactNumber[];
  businessHours: BusinessHours;
  errors: any;
  onChange: (field: string, value: any, section?: string, index?: number) => void;
  onAddContact: () => void;
  onRemoveContact: (index: number) => void;
}) => (
  <div className="step-content contact-details">
    <h2>Contact Details</h2>
    <p>Add contact numbers and set your hospital's business hours.</p>
    
    {/* Contact Numbers */}
    <div className="section">
      <h3>Contact Numbers</h3>
      {contactNumbers.map((contact, index) => (
        <div key={index} className="contact-item">
          <div className="form-row">
            <div className="form-group">
              <label>Type</label>
              <select
                value={contact.type}
                onChange={(e) => onChange('type', e.target.value, 'contactNumbers', index)}
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="emergency">Emergency</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="landline">Landline</option>
              </select>
            </div>
            <div className="form-group flex-1">
              <label>Number</label>
              <input
                type="tel"
                value={contact.number}
                onChange={(e) => onChange('number', e.target.value, 'contactNumbers', index)}
                placeholder="Phone number"
              />
            </div>
            <div className="form-group">
              <label>Active</label>
              <input
                type="checkbox"
                checked={contact.isActive}
                onChange={(e) => onChange('isActive', e.target.checked, 'contactNumbers', index)}
              />
            </div>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onRemoveContact(index)}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-secondary" onClick={onAddContact}>
        Add Contact Number
      </button>
    </div>

    {/* Business Hours */}
    <div className="section">
      <h3>Business Hours</h3>
      <div className="business-hours-grid">
        {Object.entries(businessHours).map(([day, hours]) => {
          if (typeof hours !== 'object' || !hours.hasOwnProperty('open')) return null;
          
          return (
            <div key={day} className="day-hours">
              <div className="day-name">{day.charAt(0).toUpperCase() + day.slice(1)}</div>
              <div className="hours-controls">
                <input
                  type="checkbox"
                  checked={!hours.isClosed}
                  onChange={(e) => onChange('isClosed', !e.target.checked, 'businessHours')}
                />
                <span>Open</span>
                {!hours.isClosed && (
                  <>
                    <input
                      type="time"
                      value={hours.open}
                      onChange={(e) => onChange('open', e.target.value, 'businessHours')}
                    />
                    <span>to</span>
                    <input
                      type="time"
                      value={hours.close}
                      onChange={(e) => onChange('close', e.target.value, 'businessHours')}
                    />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="form-group">
        <label>
          <input
            type="checkbox"
            checked={businessHours.is24Hours}
            onChange={(e) => onChange('is24Hours', e.target.checked, 'businessHours')}
          />
          24 Hours Service
        </label>
      </div>
    </div>
  </div>
);

// Hospital Details Step
export const HospitalDetailsStep = ({ data, socialLinks, availableSpecializations, insuranceOptions, paymentOptions, errors, onChange, onAddFacility, onRemoveFacility }: {
  data: any;
  socialLinks: any;
  availableSpecializations: any[];
  insuranceOptions: string[];
  paymentOptions: string[];
  errors: any;
  onChange: (field: string, value: any, section?: string) => void;
  onAddFacility: () => void;
  onRemoveFacility: (index: number) => void;
}) => (
  <div className="step-content hospital-details">
    <h2>Hospital Details</h2>
    <p>Provide detailed information about your hospital.</p>
    
    <div className="form-grid">
      <div className="form-group">
        <label>Registration Number *</label>
        <input
          type="text"
          value={data.registrationNumber}
          onChange={(e) => onChange('registrationNumber', e.target.value, 'hospitalDetails')}
          className={errors.registrationNumber ? 'error' : ''}
          placeholder="Hospital registration number"
        />
        {errors.registrationNumber && <span className="error-message">{errors.registrationNumber}</span>}
      </div>

      <div className="form-group">
        <label>Established Year</label>
        <input
          type="number"
          value={data.establishedYear || ''}
          onChange={(e) => onChange('establishedYear', e.target.value === '' ? new Date().getFullYear() : parseInt(e.target.value) || new Date().getFullYear(), 'hospitalDetails')}
          min="1900"
          max={new Date().getFullYear()}
        />
      </div>

      <div className="form-group">
        <label>Total Beds *</label>
        <input
          type="number"
          value={data.totalBeds || ''}
          onChange={(e) => onChange('totalBeds', e.target.value === '' ? 0 : parseInt(e.target.value) || 0, 'hospitalDetails')}
          className={errors.totalBeds ? 'error' : ''}
          min="1"
        />
        {errors.totalBeds && <span className="error-message">{errors.totalBeds}</span>}
      </div>

      <div className="form-group">
        <label>ICU Beds</label>
        <input
          type="number"
          value={data.icuBeds || ''}
          onChange={(e) => onChange('icuBeds', e.target.value === '' ? 0 : parseInt(e.target.value) || 0, 'hospitalDetails')}
          min="0"
        />
      </div>

      <div className="form-group">
        <label>Ambulance Number</label>
        <input
          type="text"
          value={data.ambulanceNumber}
          onChange={(e) => onChange('ambulanceNumber', e.target.value, 'hospitalDetails')}
          placeholder="Emergency ambulance number"
        />
      </div>
    </div>

    {/* Specializations */}
    <div className="section">
      <h3>Specializations</h3>
      <div className="checkbox-grid">
        {availableSpecializations.map((spec) => (
          <label key={spec._id} className="checkbox-item">
            <input
              type="checkbox"
              checked={data.specializations.includes(spec._id)}
              onChange={(e) => {
                const newSpecs = e.target.checked
                  ? [...data.specializations, spec._id]
                  : data.specializations.filter((s: string) => s !== spec._id);
                onChange('specializations', newSpecs, 'hospitalDetails');
              }}
            />
            {spec.name}
          </label>
        ))}
      </div>
    </div>

    {/* Services */}
    <div className="section">
      <h3>Ambulance Service</h3>
      <div className="checkbox-grid">
        <label className="checkbox-item">
          <input
            type="checkbox"
            checked={data.ambulanceService}
            onChange={(e) => onChange('ambulanceService', e.target.checked, 'hospitalDetails')}
          />
          Ambulance Service
        </label>
      </div>
    </div>
  </div>
);