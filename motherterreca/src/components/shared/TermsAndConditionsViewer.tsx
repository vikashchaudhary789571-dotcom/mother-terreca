import React, { useEffect, useState } from 'react';
import { getTermsByType, type TermsAndConditions } from '../../services/termsAPI';
import './PrivacyPolicyViewer.css'; // Reusing the same CSS for consistency

interface TermsAndConditionsViewerProps {
  entityType: 'appUser' | 'hospital' | 'clinic' | 'medical';
  title?: string;
}

const TermsAndConditionsViewer: React.FC<TermsAndConditionsViewerProps> = ({ 
  entityType, 
  title = 'Terms & Conditions' 
}) => {
  const [terms, setTerms] = useState<TermsAndConditions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getTermsByType(entityType);
        setTerms(data);
      } catch (err) {
        console.error('Error loading terms and conditions:', err);
        const errorMessage = err instanceof Error ? err.message : 'Failed to load terms and conditions';
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchTerms();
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

  if (!terms) {
    return (
      <div className="privacy-viewer-empty">
        <p>No {title.toLowerCase()} available at this time.</p>
      </div>
    );
  }

  // Check if terms has sections
  const hasSections = terms.sections && terms.sections.length > 0;

  return (
    <div className="privacy-viewer-container">
      <div className="privacy-viewer-header">
        <h1>{terms.title}</h1>
        {terms.description && (
          <p className="policy-description">{terms.description}</p>
        )}
        <div className="policy-meta">
          <span className="policy-version">Version {terms.version}</span>
          <span className="policy-date">
            Effective: {new Date(terms.effectiveDate).toLocaleDateString('en-US', {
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
            {terms.sections!.map((section, index) => (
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
        ) : terms.content ? (
          <div 
            className="policy-content-html"
            dangerouslySetInnerHTML={{ __html: terms.content }} 
          />
        ) : (
          <div className="policy-no-content">
            <p>No content available.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TermsAndConditionsViewer;