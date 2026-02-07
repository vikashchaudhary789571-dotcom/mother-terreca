import React from 'react';
import PrivacyPolicyViewer from '../shared/PrivacyPolicyViewer';
import './PrivacyPolicy.css';

const PrivacyPolicy: React.FC = () => {
  return (
    <PrivacyPolicyViewer 
      entityType="medical" 
      title="Privacy Policy for Medical Users"
    />
  );
};

export default PrivacyPolicy;
