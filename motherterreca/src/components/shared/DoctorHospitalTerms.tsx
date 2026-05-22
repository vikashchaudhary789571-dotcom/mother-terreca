import { useState, useEffect } from 'react';
import { termsAPI } from '../../utils/api';

interface TermsSection {
  title: string;
  content: string;
}

// API response section structure
interface APISectionData {
  heading?: string;
  body?: string;
  title?: string;
  content?: string;
  order?: number;
  _id?: string;
}

interface TermsData {
  _id: string;
  entityType: string;
  title: string;
  content: string;
  sections?: APISectionData[];
  description?: string;
  version: number;
  isActive: boolean;
  effectiveDate?: string;
  lastUpdated?: string;
  lastModified?: string;
}

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: () => void;
  isEmbedded?: boolean;
  userType?: 'hospital' | 'clinic' | 'medical';
}

// Fallback terms content when API fails
const fallbackTermsContent: TermsSection[] = [
  {
    title: "1. Patient Verification",
    content: "Doctor/Hospital shall only accept treatment from patients with a verified Digital Health ID issued by the platform. Treatment without verification may result in account suspension."
  },
  {
    title: "2. Wallet Payment Guidelines",
    content: "Wallet payments shall be accepted with a minimum of 10% and a maximum of 50% of the total bill amount. The remaining balance must be collected from the patient via cash, card, or UPI."
  },
  {
    title: "3. Permitted Use of Wallet",
    content: "Wallet funds are exclusively designated for treatment, consultation, and hospital/clinic services. Misuse of wallet funds for any other purpose is strictly prohibited."
  },
  {
    title: "4. Billing Transparency",
    content: "Doctor/Hospital must provide a clear and itemized bill to every patient, distinctly showing the wallet amount and cash/card/UPI payment separately."
  },
  {
    title: "5. Settlement Process",
    content: "All wallet transactions will be settled through the admin platform. Settlement delays or discrepancies must be reported immediately."
  },
  {
    title: "6. Account Suspension",
    content: "Any delay in settlement, misuse of funds, or violation of platform policies may result in immediate account suspension at the discretion of the admin."
  },
  {
    title: "7. External Transactions",
    content: "Cash, card, and UPI transactions occur outside the platform. Doctor/Hospital assumes full responsibility for these transactions and any disputes arising from them."
  },
  {
    title: "8. Policy Updates",
    content: "The wallet acceptance percentage (10%–50%) is subject to change based on admin policy updates. Users will be notified of any changes in advance."
  },
  {
    title: "9. No Treatment Guarantee",
    content: "Acceptance of wallet payment does not constitute a guarantee of treatment. Treatment decisions remain at the discretion of the medical professional."
  },
  {
    title: "10. Fraudulent Activity",
    content: "If a patient presents a fake Digital Health ID or attempts any form of misuse, the Doctor/Hospital reserves the right to deny treatment and report the incident."
  },
  {
    title: "11. Video Content Guidelines",
    content: "All videos uploaded by Doctor/Hospital shall be for informational and hospital service awareness purposes only. False claims, guaranteed cures, or misleading medical information are strictly prohibited."
  },
  {
    title: "12. Appointment Management",
    content: "Doctor/Hospital must update the admin platform for every appointment booking, cancellation, or rescheduling. Accurate records are mandatory."
  },
  {
    title: "13. Transaction History",
    content: "Doctor/Hospital is required to maintain a complete wallet transaction history on the platform. Records must be accurate and up-to-date."
  },
  {
    title: "14. Fraud Reporting",
    content: "Any suspected wallet misuse or fraudulent activity must be reported to the admin immediately. Failure to report may result in liability."
  },
  {
    title: "15. Admin Authority",
    content: "All admin policies, rules, and decisions are final and legally binding. Disputes will be resolved at the sole discretion of the admin."
  },
  {
    title: "16. Professional Conduct",
    content: "Doctor/Hospital commits to maintaining professional behavior and providing ethical treatment to all patients using the platform."
  },
  {
    title: "17. Platform Scope",
    content: "The platform provides digital support and partial wallet assistance only. It does not replace standard medical billing or treatment protocols."
  },
  {
    title: "18. Data Protection",
    content: "Doctor/Hospital agrees to protect patient data and maintain confidentiality in accordance with applicable healthcare data protection regulations."
  },
  {
    title: "19. Compliance",
    content: "Doctor/Hospital must comply with all applicable local, state, and national healthcare regulations while using this platform."
  },
  {
    title: "20. Agreement Confirmation",
    content: "By registering on this platform, Doctor/Hospital confirms having read, understood, and agreed to all the terms and conditions stated herein."
  }
];

const DoctorHospitalTerms = ({ isOpen, onClose, onAccept, isEmbedded = false, userType = 'hospital' }: TermsModalProps) => {
  const [termsData, setTermsData] = useState<TermsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch terms from API
  useEffect(() => {
    const fetchTerms = async () => {
      if (!isOpen) return;
      
      setLoading(true);
      setError(null);
      
      try {
        console.log(`📋 Fetching terms for ${userType}...`);
        const response = await termsAPI.getHospitalTerms(userType);
        
        if (response.data.success && response.data.data) {
          console.log('✅ Terms fetched successfully:', response.data.data);
          setTermsData(response.data.data);
        } else {
          console.log('⚠️ No terms found, using fallback');
          setError('Terms not found');
        }
      } catch (err: any) {
        console.error('❌ Error fetching terms:', err);
        setError(err.message || 'Failed to load terms');
      } finally {
        setLoading(false);
      }
    };

    fetchTerms();
  }, [isOpen, userType]);

  if (!isOpen) return null;

  // Get terms content - from API only, no fallback
  const getTermsContent = (): TermsSection[] => {
    // First check if API returned sections with heading/body structure
    if (termsData?.sections && termsData.sections.length > 0) {
      // Map API structure (heading/body) to our structure (title/content)
      const mappedSections = termsData.sections.map((section, index) => ({
        title: section.heading || section.title || `Section ${index + 1}`,
        content: section.body || section.content || ''
      }));
      
      // Filter out invalid sections
      const validSections = mappedSections.filter(
        (section) => section && (section.title || section.content)
      );
      
      if (validSections.length > 0) {
        console.log('✅ Using API sections:', validSections.length, 'sections found');
        return validSections;
      }
    }
    
    // Parse content into sections if sections array is empty or invalid
    if (termsData?.content) {
      console.log('📝 Parsing content into sections...');
      
      // First try to split by numbered points (1. 2. 3. etc)
      const numberedRegex = /(?:^|\n)\s*(\d+\.\s*[^\n]+)/g;
      const matches = termsData.content.match(numberedRegex);
      
      if (matches && matches.length > 0) {
        const parsedSections = matches.map((match, index) => {
          const trimmed = match.trim();
          // Split at first period after number
          const titleMatch = trimmed.match(/^(\d+\.\s*[^.]+)\.?(.*)/);
          if (titleMatch) {
            return {
              title: titleMatch[1].trim(),
              content: titleMatch[2]?.trim() || trimmed
            };
          }
          return {
            title: `Point ${index + 1}`,
            content: trimmed
          };
        });
        
        if (parsedSections.length > 0) {
          console.log('✅ Parsed', parsedSections.length, 'sections from content');
          return parsedSections;
        }
      }
      
      // If no numbered points, split by sentences
      const sentences = termsData.content.split(/(?<=[.!?])\s+/).filter(s => s.trim());
      if (sentences.length > 0) {
        const sentenceSections = sentences.map((sentence, index) => ({
          title: `Term ${index + 1}`,
          content: sentence.trim()
        }));
        console.log('✅ Split content into', sentenceSections.length, 'sentence sections');
        return sentenceSections;
      }
    }
    
    // No fallback - return empty array
    console.log('⚠️ No terms data available');
    return [];
  };

  const termsContent = getTermsContent();

  // Get title based on user type
  const getTitle = () => {
    if (termsData?.title) return termsData.title;
    
    switch (userType) {
      case 'clinic':
        return 'Clinic Terms & Conditions';
      case 'medical':
        return 'Medical Lab Terms & Conditions';
      default:
        return 'Hospital Terms & Conditions';
    }
  };

  // Get icon based on user type
  const getIcon = () => {
    switch (userType) {
      case 'clinic':
        return '🩺';
      case 'medical':
        return '🔬';
      default:
        return '🏥';
    }
  };

  // Terms content component (reusable for both modal and embedded)
  const TermsContentComponent = () => (
    <>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)',
        padding: isEmbedded ? '2rem' : '1.5rem 2rem',
        color: '#ffffff',
        borderRadius: isEmbedded ? '16px 16px 0 0' : '0'
      }}>
        <div className="terms-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div className="terms-header-content">
            <h2 className="terms-main-title" style={{ 
              margin: 0, 
              fontSize: isEmbedded ? '1.75rem' : '1.5rem', 
              fontWeight: '700',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              color: '#ffffff'
            }}>
              <span className="terms-header-icon" style={{ fontSize: '2rem' }}>{getIcon()}</span>
              {getTitle()}
            </h2>
            <p style={{ margin: '0.5rem 0 0 0', opacity: 0.95, fontSize: '0.9rem', color: '#ffffff' }}>
              Mother Terecca Healthcare Platform
            </p>
            {termsData?.version && (
              <p style={{ margin: '0.25rem 0 0 0', opacity: 0.85, fontSize: '0.8rem', color: '#ffffff' }}>
                Version {termsData.version}
              </p>
            )}
          </div>
          {!isEmbedded && (
            <button 
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                color: '#ffffff',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.25rem',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: isEmbedded ? '2rem' : '1.5rem 2rem',
        background: '#ffffff'
      }}>
        {/* Loading State */}
        {loading && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '3rem',
            gap: '1rem'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid #e2e8f0',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Loading terms and conditions...</p>
            <style>{`
              @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        )}

        {/* Error State - No Terms Available */}
        {!loading && error && termsContent.length === 0 && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4rem 2rem',
            textAlign: 'center'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.5rem'
            }}>
              <span style={{ fontSize: '2.5rem' }}>📋</span>
            </div>
            <h3 style={{ 
              margin: '0 0 0.75rem 0', 
              fontSize: '1.25rem', 
              fontWeight: '600', 
              color: '#1e293b' 
            }}>
              Terms & Conditions Not Available
            </h3>
            <p style={{ 
              margin: 0, 
              fontSize: '0.95rem', 
              color: '#64748b',
              maxWidth: '400px',
              lineHeight: '1.6'
            }}>
              The terms and conditions for this provider type are currently not active or have not been set up by the administrator. Please contact support for more information.
            </p>
          </div>
        )}

        {/* Introduction and Terms List - Only show if terms are available */}
        {!loading && termsContent.length > 0 && (
          <>
            <div style={{
              background: 'linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%)',
              borderRadius: '12px',
              padding: '1.25rem',
              marginBottom: '1.5rem',
              border: '1px solid #ddd6fe'
            }}>
              <p style={{ 
                margin: 0, 
                fontSize: '0.95rem', 
                color: '#4c1d95',
                lineHeight: '1.6'
              }}>
                <strong>Important:</strong> {termsData?.description || `Please read these terms and conditions carefully before registering 
                on the Mother Terecca Healthcare Platform. By creating an account, you agree to be bound by 
                these terms and conditions.`}
              </p>
            </div>

            {/* Terms List */}
            <div className="terms-points-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {termsContent.map((term, index) => (
                <div 
                  key={index}
                  className="terms-point-card"
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    border: '1px solid #e2e8f0',
                    transition: 'all 0.2s',
                    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.02)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#8b5cf6';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#e2e8f0';
                    e.currentTarget.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.02)';
                  }}
                >
                  <h4 className="terms-point-title" style={{ 
                    margin: '0 0 0.5rem 0', 
                    fontSize: '1rem', 
                    fontWeight: '600', 
                    color: '#1e40af',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '24px',
                      height: '24px',
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
                      color: '#ffffff',
                      borderRadius: '50%',
                      fontSize: '0.75rem',
                      fontWeight: '700'
                    }}>
                      {index + 1}
                    </span>
                    {term.title ? term.title.replace(/^\d+\.\s*/, '') : `Term ${index + 1}`}
                  </h4>
                  <p className="terms-point-text" style={{ 
                    margin: 0, 
                    fontSize: '0.9rem', 
                    color: '#475569',
                    lineHeight: '1.6',
                    paddingLeft: '2rem'
                  }}>
                    {term.content || ''}
                  </p>
                </div>
              ))}
            </div>

            {/* Last Updated */}
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem',
              background: '#f8fafc',
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                {termsData?.lastUpdated 
                  ? `Last Updated: ${new Date(termsData.lastUpdated).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}` 
                  : 'Last Updated: January 2026'
                } | Version {termsData?.version || '1.0'}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Footer - Only show for modal or if accept button needed */}
      {(!isEmbedded || onAccept) && !loading && (
        <div style={{
          padding: '1.25rem 2rem',
          background: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '0.75rem',
          borderRadius: isEmbedded ? '0 0 16px 16px' : '0'
        }}>
          {!isEmbedded && (
            <button
              onClick={onClose}
              style={{
                padding: '0.75rem 1.5rem',
                background: '#ffffff',
                color: '#475569',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                fontSize: '0.9rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f1f5f9';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#ffffff';
              }}
            >
              Close
            </button>
          )}
          {onAccept && (
            <button
              onClick={() => {
                onAccept();
                onClose();
              }}
              style={{
                padding: '0.75rem 2rem',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontSize: '0.9rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(16, 185, 129, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.3)';
              }}
            >
              ✓ I Accept These Terms
            </button>
          )}
        </div>
      )}
    </>
  );

  // Embedded mode - full page content
  if (isEmbedded) {
    return (
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100%'
      }}>
        <TermsContentComponent />
      </div>
    );
  }

  // Modal mode
  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          maxWidth: '800px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <TermsContentComponent />
      </div>
    </div>
  );
};

export default DoctorHospitalTerms;
