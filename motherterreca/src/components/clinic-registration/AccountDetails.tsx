import React, { useState } from 'react';
import type { ClinicRegistrationData, ValidationErrors } from '../../types/clinicRegistration';

interface AccountDetailsProps {
  formData: ClinicRegistrationData;
  errors: ValidationErrors;
  updateFormData: (field: string, value: any) => void;
}

const AccountDetails: React.FC<AccountDetailsProps> = ({
  formData,
  errors,
  updateFormData
}) => {
  // Local state for account fields
  const [localAccount, setLocalAccount] = useState({
    bankName: formData.accountDetails?.bankName || '',
    accountHolderName: formData.accountDetails?.accountHolderName || '',
    accountNumber: formData.accountDetails?.accountNumber || '',
    ifscCode: formData.accountDetails?.ifscCode || '',
    upiId: ''
  });

  // Sync to parent
  const syncToParent = (field: string, value: string) => {
    updateFormData(field, value);
  };

  return (
    <div className="form-section">
      <h2>Account & Bank Details</h2>

      {/* Bank Account Details */}
      <div className="bank-details-section">
        <h3>Bank Account Details (Optional)</h3>
        <p className="section-description">
          Provide bank details for receiving payments and settlements
        </p>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="bankName">Bank Name</label>
            <input
              type="text"
              id="bankName"
              value={localAccount.bankName}
              onChange={(e) => setLocalAccount(prev => ({ ...prev, bankName: e.target.value }))}
              onBlur={(e) => syncToParent('accountDetails.bankName', e.target.value)}
              placeholder="Enter bank name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="accountHolderName">Account Holder Name</label>
            <input
              type="text"
              id="accountHolderName"
              value={localAccount.accountHolderName}
              onChange={(e) => setLocalAccount(prev => ({ ...prev, accountHolderName: e.target.value }))}
              onBlur={(e) => syncToParent('accountDetails.accountHolderName', e.target.value)}
              placeholder="Enter account holder name"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="accountNumber">Account Number</label>
            <input
              type="text"
              id="accountNumber"
              value={localAccount.accountNumber}
              onChange={(e) => setLocalAccount(prev => ({ ...prev, accountNumber: e.target.value }))}
              onBlur={(e) => syncToParent('accountDetails.accountNumber', e.target.value)}
              placeholder="Enter account number"
            />
          </div>

          <div className="form-group">
            <label htmlFor="ifscCode">IFSC Code</label>
            <input
              type="text"
              id="ifscCode"
              value={localAccount.ifscCode}
              onChange={(e) => setLocalAccount(prev => ({ ...prev, ifscCode: e.target.value.toUpperCase() }))}
              onBlur={(e) => syncToParent('accountDetails.ifscCode', e.target.value.toUpperCase())}
              placeholder="Enter IFSC code"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="upiId">UPI ID</label>
            <input
              type="text"
              id="upiId"
              value={localAccount.upiId}
              onChange={(e) => setLocalAccount(prev => ({ ...prev, upiId: e.target.value }))}
              onBlur={(e) => syncToParent('accountDetails.upiId', e.target.value)}
              placeholder="Enter UPI ID (e.g., name@paytm)"
            />
          </div>
        </div>
      </div>

      {/* Terms and Conditions */}
      <div className="terms-section">
        <h3>Terms and Conditions</h3>
        <div className="terms-content">
          <div className="terms-scroll">
            <h4>Registration Terms</h4>
            <ol>
              <li>
                <strong>Accurate Information:</strong> You agree to provide accurate, current, and complete information during the registration process.
              </li>
              <li>
                <strong>Professional Credentials:</strong> You certify that all medical licenses, certifications, and credentials provided are valid and current.
              </li>
              <li>
                <strong>Compliance:</strong> You agree to comply with all applicable medical laws, regulations, and professional standards.
              </li>
              <li>
                <strong>Patient Care:</strong> You commit to maintaining high standards of patient care and medical ethics.
              </li>
              <li>
                <strong>Platform Usage:</strong> You agree to use our platform in accordance with our terms of service and community guidelines.
              </li>
              <li>
                <strong>Data Privacy:</strong> You acknowledge and agree to our privacy policy regarding the collection and use of patient and clinic data.
              </li>
              <li>
                <strong>Fees and Payments:</strong> You understand and agree to the fee structure for using our platform services.
              </li>
              <li>
                <strong>Account Responsibility:</strong> You are responsible for maintaining the security of your account credentials.
              </li>
            </ol>

            <h4>Service Agreement</h4>
            <ul>
              <li>Appointment booking and management services</li>
              <li>Patient communication and follow-up tools</li>
              <li>Digital health records and documentation</li>
              <li>Payment processing and financial management</li>
              <li>Marketing and promotional services</li>
              <li>Analytics and reporting features</li>
            </ul>

            <h4>Privacy Policy Highlights</h4>
            <ul>
              <li>Patient data is encrypted and securely stored</li>
              <li>Information is shared only with explicit consent</li>
              <li>Compliance with healthcare data protection regulations</li>
              <li>Regular security audits and updates</li>
              <li>Right to data access, modification, and deletion</li>
            </ul>
          </div>

          <div className="agreement-checkboxes">
            <label className="checkbox-item">
              <input
                type="checkbox"
                required
              />
              <span>I have read and agree to the <strong>Terms and Conditions</strong></span>
            </label>

            <label className="checkbox-item">
              <input
                type="checkbox"
                required
              />
              <span>I have read and agree to the <strong>Privacy Policy</strong></span>
            </label>

            <label className="checkbox-item">
              <input
                type="checkbox"
                required
              />
              <span>I consent to receive promotional emails and notifications</span>
            </label>

            <label className="checkbox-item">
              <input
                type="checkbox"
                required
              />
              <span>I certify that all information provided is accurate and complete</span>
            </label>
          </div>
        </div>
      </div>

      {/* Registration Summary */}
      <div className="registration-summary">
        <h3>Registration Summary</h3>
        <div className="summary-grid">
          <div className="summary-item">
            <label>Clinic Name:</label>
            <span>{formData.name || 'Not provided'}</span>
          </div>
          <div className="summary-item">
            <label>Email:</label>
            <span>{formData.email || 'Not provided'}</span>
          </div>
          <div className="summary-item">
            <label>Phone:</label>
            <span>{formData.phone || 'Not provided'}</span>
          </div>
          <div className="summary-item">
            <label>Clinic Type:</label>
            <span>{formData.clinicDetails.clinicType || 'Not selected'}</span>
          </div>
          <div className="summary-item">
            <label>Specializations:</label>
            <span>{formData.clinicDetails.specialties.length || 0} selected</span>
          </div>
          <div className="summary-item">
            <label>Doctors:</label>
            <span>{formData.clinicDetails.doctors.length || 0} added</span>
          </div>
          <div className="summary-item">
            <label>Services:</label>
            <span>{formData.clinicDetails.services.length || 0} added</span>
          </div>
          <div className="summary-item">
            <label>Address:</label>
            <span>
              {formData.address.street ? 
                `${formData.address.street}, ${formData.address.district}, ${formData.address.state}` : 
                'Not provided'
              }
            </span>
          </div>
        </div>
      </div>

      {/* Important Notes */}
      <div className="important-notes">
        <h3>Important Notes</h3>
        <div className="notes-content">
          <div className="note-item">
            <strong>🔍 Verification Process:</strong>
            <p>Your clinic registration will be reviewed by our team. This may take 24-48 hours.</p>
          </div>
          <div className="note-item">
            <strong>📧 Email Confirmation:</strong>
            <p>You will receive an email confirmation once your registration is approved.</p>
          </div>
          <div className="note-item">
            <strong>📱 Account Access:</strong>
            <p>After approval, you can log in using your registered email and password.</p>
          </div>
          <div className="note-item">
            <strong>🆘 Support:</strong>
            <p>For any issues, contact our support team at support@motherteresa.com</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountDetails;