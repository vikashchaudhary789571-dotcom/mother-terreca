import React from 'react';
import TermsAndConditionsViewer from '../shared/TermsAndConditionsViewer';
import './TermsAndConditions.css';

const TermsAndConditions: React.FC = () => {
  return (
    <TermsAndConditionsViewer 
      entityType="medical" 
      title="Terms & Conditions for Medical Users"
    />
  );
};

export default TermsAndConditions;
