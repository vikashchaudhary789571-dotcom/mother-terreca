import React from 'react';
import PrivacyPolicyViewer from './PrivacyPolicyViewer';
import './SettingsPage.css';

interface SettingsPageProps {
  entityType: 'appUser' | 'hospital' | 'clinic' | 'medical';
  userRole: string;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ entityType, userRole }) => {
  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1>Settings & Policies</h1>
        <p className="settings-subtitle">
          View our privacy policy for {userRole}
        </p>
      </div>

      <div className="settings-content">
        <PrivacyPolicyViewer 
          entityType={entityType} 
          title="Privacy Policy"
        />
      </div>
    </div>
  );
};

export default SettingsPage;
