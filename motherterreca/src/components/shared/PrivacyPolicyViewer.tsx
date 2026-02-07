import React, { useEffect, useState } from 'react';
import { getPrivacyPolicyByType, type PrivacyPolicy as PrivacyPolicyType } from '../../services/privacyPolicyAPI';
import './PrivacyPolicyViewer.css';

interface PrivacyPolicyViewerProps {
  entityType: 'appUser' | 'hospital' | 'clinic' | 'medical';
  title?: string;
}

const PrivacyPolicyViewer: React.FC<PrivacyPolicyViewerProps> = ({ 
  entityType, 
  title = 'Privacy Policy' 
}) => {
  const [policy, setPolicy] = useState<PrivacyPolicyType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPolicy = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getPrivacyPolicyByType(entityType);
        setPolicy(data);
      } catch (err: any) {
        console.error('Error loading privacy policy:', err);
        setError(err.message || 'Failed to load privacy policy');
      } finally {
        setLoading(false);
      }
    };

    fetchPolicy();
  }, [entityType]);

  if (loading) {
    return (
      <div className="privacy-viewer-loading">
        <div className="spinner"></div>
        <p>Loading {title}...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="privacy-viewer-error">
        <div className="error-icon">⚠️</div>
        <h3>Unable to Load {title}</h3>
        <p>{error}</p>
        <button onClick={() => window.location.reload()} className="retry-btn">
          Retry
        </button>
      </div>
    );
  }

  if (!policy) {
    return (
      <div className="privacy-viewer-empty">
        <p>No {title.toLowerCase()} available at this time.</p>
      </div>
    );
  }

  // Check if policy has sections
  const hasSections = policy.sections && policy.sections.length > 0;

  return (
    <div className="privacy-viewer-container">
      <div className="privacy-viewer-header">
        <h1>{policy.title}</h1>
        {policy.description && (
          <p className="policy-description">{policy.description}</p>
        )}
        <div className="policy-meta">
          <span className="policy-version">Version {policy.version}</span>
          <span className="policy-date">
            Effective: {new Date(policy.effectiveDate).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </span>
        </div>
      </div>

      <div className="privacy-viewer-content">
        {/* Display sections if available */}
        {hasSections ? (
          <div className="policy-sections">
            {policy.sections!.map((section, index) => (
              <div key={index} className="policy-section">
                <h2 className="section-heading">
                  <span className="section-number">{index + 1}.</span>
                  {section.heading}
                </h2>
                <div className="section-body">
                  {section.body.split('\n').map((paragraph, pIndex) => (
                    <p key={pIndex}>{paragraph}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : policy.content ? (
          <div 
            className="policy-content-html"
            dangerouslySetInnerHTML={{ __html: policy.content }}
          />
        ) : (
          <p className="no-content">No content available.</p>
        )}
      </div>

      <div className="privacy-viewer-footer">
        <p className="last-updated">
          Last updated: {new Date(policy.updatedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </p>
      </div>
    </div>
  );
};

export default PrivacyPolicyViewer;
