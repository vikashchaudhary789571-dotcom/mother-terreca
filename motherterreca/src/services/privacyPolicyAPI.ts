// Privacy Policy & Terms API Service
export interface PolicySection {
  heading: string;
  body: string;
  order?: number;
}

export interface PrivacyPolicy {
  _id: string;
  entityType: 'appUser' | 'hospital' | 'clinic' | 'medical';
  title: string;
  content: string;
  sections?: PolicySection[];
  description?: string;
  effectiveDate: string;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api').replace('/api', '') + '/api/privacy-policy';

// Get Privacy Policy by Entity Type (Public API)
export const getPrivacyPolicyByType = async (
  entityType: 'appUser' | 'hospital' | 'clinic' | 'medical'
): Promise<PrivacyPolicy> => {
  try {
    // For provider types (hospital/clinic/medical), use the hospital endpoint with type parameter
    const endpoint = entityType === 'appUser' 
      ? `${API_BASE_URL}/app-user`
      : `${API_BASE_URL}/hospital?type=${entityType}`;
      
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch privacy policy: ${response.statusText}`);
    }

    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.message || 'Failed to fetch privacy policy');
    }

    return result.data;
  } catch (error) {
    console.error('Error fetching privacy policy:', error);
    throw error;
  }
};

// Get Terms & Conditions (Using medical entity type as default)
export const getTermsAndConditions = async (
  entityType: 'appUser' | 'hospital' | 'clinic' | 'medical' = 'medical'
): Promise<PrivacyPolicy> => {
  return getPrivacyPolicyByType(entityType);
};
