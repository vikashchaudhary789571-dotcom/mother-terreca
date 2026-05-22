// Silent Specialization API Service
// This version eliminates all console logging to reduce spam

export interface Specialization {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
}

// Fallback data for offline mode
const fallbackSpecializations: Specialization[] = [
  { _id: "674c36d4ab97b08f1bcdb402", name: "General Medicine", description: "General health consultations and treatments" },
  { _id: "674c36d4ab97b08f1bcdb403", name: "Pediatrics", description: "Medical care for infants, children, and adolescents" },
  { _id: "674c36d4ab97b08f1bcdb404", name: "Cardiology", description: "Heart and cardiovascular system care" },
  { _id: "674c36d4ab97b08f1bcdb405", name: "Dermatology", description: "Skin, hair, and nail health" },
  { _id: "674c36d4ab97b08f1bcdb406", name: "Orthopedics", description: "Bone, joint, and muscle care" },
  { _id: "674c36d4ab97b08f1bcdb407", name: "Gynecology", description: "Women's reproductive health" },
  { _id: "674c36d4ab97b08f1bcdb408", name: "Neurology", description: "Brain and nervous system care" },
  { _id: "674c36d4ab97b08f1bcdb409", name: "Psychiatry", description: "Mental health and behavioral disorders" },
  { _id: "674c36d4ab97b08f1bcdb410", name: "Emergency Medicine", description: "Urgent and emergency medical care" }
];

// API endpoints in order of preference
const API_ENDPOINTS = [
  (import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api').replace('/api', '') + '/api/specializations'
];

export const getSpecializations = async (): Promise<Specialization[]> => {
  // Session-based cache to avoid repeated failed attempts
  const cache = getSpecializations as any;
  if (!cache.failedEndpoints) {
    cache.failedEndpoints = new Set<string>();
    cache.lastAttempt = 0;
  }
  
  // Rate limit: Only try once every 30 seconds to reduce network noise
  const now = Date.now();
  if (now - cache.lastAttempt < 30000 && cache.failedEndpoints.size === API_ENDPOINTS.length) {
    return fallbackSpecializations;
  }
  
  cache.lastAttempt = now;
  
  // Try each endpoint only if it hasn't failed recently
  for (const endpoint of API_ENDPOINTS) {
    if (cache.failedEndpoints.has(endpoint)) {
      continue;
    }
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // Quick 3s timeout

      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        cache.failedEndpoints.add(endpoint);
        continue;
      }

      const data = await response.json();
      let specializations: Specialization[] = [];
      
      // Handle different response formats
      if (data && data.success && Array.isArray(data.data)) {
        specializations = data.data;
      } else if (Array.isArray(data)) {
        specializations = data;
      } else if (data && Array.isArray(data.specializations)) {
        specializations = data.specializations;
      }

      if (specializations.length > 0) {
        // Success - clear failed cache for this endpoint
        cache.failedEndpoints.delete(endpoint);
        return specializations;
      }

    } catch (error: any) {
      // Silently mark endpoint as failed
      cache.failedEndpoints.add(endpoint);
    }
  }

  // All endpoints failed - return fallback data silently
  return fallbackSpecializations;
};