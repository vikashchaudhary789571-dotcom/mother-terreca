
import React from 'react';
import type { ClinicRegistrationData, ValidationErrors, ContactNumber } from '../../types/clinicRegistration';

interface ContactAndHoursProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const ContactAndHours: React.FC<ContactAndHoursProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  const contactTypes = [
    { value: 'primary', label: 'Primary' },
    { value: 'secondary', label: 'Secondary' },
    { value: 'emergency', label: 'Emergency' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'landline', label: 'Landline' }
  ];

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const addContact = () => {
    const newContacts = [...formData.contactNumbers, { type: 'secondary' as const, number: '', isActive: true }];
    updateFormData('contactNumbers', newContacts);
  };

  const updateContact = (index: number, field: keyof ContactNumber, value: any) => {
    const updatedContacts = formData.contactNumbers.map((contact, i) => 
      i === index ? { ...contact, [field]: value } : contact
    );
    updateFormData('contactNumbers', updatedContacts);
  };

  const removeContact = (index: number) => {
    if (formData.contactNumbers.length > 1) {
      const updatedContacts = formData.contactNumbers.filter((_, i) => i !== index);
      updateFormData('contactNumbers', updatedContacts);
    }
  };

  const updateBusinessHours = (day: string, field: string, value: any) => {
    const updatedHours = {
      ...formData.businessHours,
      [day]: {
        ...formData.businessHours[day as keyof typeof formData.businessHours],
        [field]: value
      }
    };
    updateFormData('businessHours', updatedHours);
  };

  const copyToAllDays = (sourceDay: string) => {
    const sourceHours = formData.businessHours[sourceDay as keyof typeof formData.businessHours];
    const updatedHours = { ...formData.businessHours };
    
    days.forEach(day => {
      if (day !== sourceDay) {
        updatedHours[day as keyof typeof updatedHours] = { ...sourceHours };
      }
    });
    
    updateFormData('businessHours', updatedHours);
  };

  return (
    <div className="form-section">
      <h2>Contact Numbers & Business Hours</h2>

      {/* Contact Numbers */}
      <div className="contact-section">
        <div className="section-header">
          <h3>Contact Numbers</h3>
          <button type="button" onClick={addContact} className="btn btn-sm">
            Add Contact
          </button>
        </div>

        {formData.contactNumbers.map((contact, index) => (
          <div key={index} className="contact-row">
            <div className="form-group">
              <label>Type</label>
              <select
                value={contact.type}
                onChange={(e) => updateContact(index, 'type', e.target.value)}
              >
                {contactTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Number</label>
              <input
                type="tel"
                value={contact.number}
                onChange={(e) => updateContact(index, 'number', e.target.value)}
                className={errors[`contact_${index}`] ? 'error' : ''}
                placeholder="Enter phone number"
              />
              {errors[`contact_${index}`] && (
                <span className="error-text">{errors[`contact_${index}`]}</span>
              )}
            </div>

            <div className="form-group">
              <label>Active</label>
              <input
                type="checkbox"
                checked={contact.isActive}
                onChange={(e) => updateContact(index, 'isActive', e.target.checked)}
              />
            </div>

            {formData.contactNumbers.length > 1 && (
              <button
                type="button"
                onClick={() => removeContact(index)}
                className="btn btn-sm btn-danger"
              >
                Remove
              </button>
            )}
          </div>
        ))}
        {errors.contactNumbers && <span className="error-text">{errors.contactNumbers}</span>}
      </div>

      {/* Business Hours */}
      <div className="business-hours-section">
        <h3>Business Hours</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={formData.businessHours.is24Hours}
                onChange={(e) => updateFormData('businessHours.is24Hours', e.target.checked)}
              />
              24 Hours Open
            </label>
          </div>

          <div className="form-group">
            <label htmlFor="timezone">Timezone</label>
            <select
              id="timezone"
              value={formData.businessHours.timezone}
              onChange={(e) => updateFormData('businessHours.timezone', e.target.value)}
            >
              <option value="Asia/Kolkata">India Standard Time (IST)</option>
              <option value="Asia/Dubai">Dubai Time</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
        </div>

        {!formData.businessHours.is24Hours && (
          <div className="hours-grid">
            {days.map((day, index) => {
              const dayHours = formData.businessHours[day as keyof typeof formData.businessHours];
              return (
                <div key={day} className="day-hours">
                  <div className="day-header">
                    <span className="day-name">{dayLabels[index]}</span>
                    <button
                      type="button"
                      onClick={() => copyToAllDays(day)}
                      className="btn btn-xs"
                      title="Copy to all days"
                    >
                      Copy
                    </button>
                  </div>
                  
                  <div className="hours-inputs">
                    <label>
                      <input
                        type="checkbox"
                        checked={dayHours.isClosed}
                        onChange={(e) => updateBusinessHours(day, 'isClosed', e.target.checked)}
                      />
                      Closed
                    </label>
                    
                    {!dayHours.isClosed && (
                      <>
                        <div className="time-inputs">
                          <input
                            type="time"
                            value={dayHours.open}
                            onChange={(e) => updateBusinessHours(day, 'open', e.target.value)}
                          />
                          <span>to</span>
                          <input
                            type="time"
                            value={dayHours.close}
                            onChange={(e) => updateBusinessHours(day, 'close', e.target.value)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Social Links */}
      <div className="social-links-section">
        <h3>Social Media Links (Optional)</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="facebook">Facebook</label>
            <input
              type="url"
              id="facebook"
              value={formData.socialLinks?.facebook || ''}
              onChange={(e) => updateFormData('socialLinks.facebook', e.target.value)}
              placeholder="https://facebook.com/your-page"
            />
          </div>

          <div className="form-group">
            <label htmlFor="instagram">Instagram</label>
            <input
              type="url"
              id="instagram"
              value={formData.socialLinks?.instagram || ''}
              onChange={(e) => updateFormData('socialLinks.instagram', e.target.value)}
              placeholder="https://instagram.com/your-account"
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
              onChange={(e) => updateFormData('socialLinks.twitter', e.target.value)}
              placeholder="https://twitter.com/your-account"
            />
          </div>

          <div className="form-group">
            <label htmlFor="linkedin">LinkedIn</label>
            <input
              type="url"
              id="linkedin"
              value={formData.socialLinks?.linkedin || ''}
              onChange={(e) => updateFormData('socialLinks.linkedin', e.target.value)}
              placeholder="https://linkedin.com/company/your-clinic"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="youtube">YouTube</label>
            <input
              type="url"
              id="youtube"
              value={formData.socialLinks?.youtube || ''}
              onChange={(e) => updateFormData('socialLinks.youtube', e.target.value)}
              placeholder="https://youtube.com/channel/your-channel"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactAndHours;