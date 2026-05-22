// Define the specialization interface
export interface Specialization {
  _id: string;
  name: string;
  description?: string;
}

export interface SpecializationResponse {
  success: boolean;
  count: number;
  data: Specialization[];
}

// Fallback data that matches the exact API response structure
const fallbackSpecializations: Specialization[] = [
  { _id: "674c36d4ab97b08f1bcdb402", name: "Cardiology" },
  { _id: "674c36d4ab97b08f1bcdb403", name: "Dentistry" },
  { _id: "674c36d4ab97b08f1bcdb404", name: "Dermatology" },
  { _id: "674c36d4ab97b08f1bcdb405", name: "Gynecology" },
  { _id: "674c36d4ab97b08f1bcdb406", name: "Neurology" },
  { _id: "674c36d4ab97b08f1bcdb407", name: "Oncology" },
  { _id: "674c36d4ab97b08f1bcdb408", name: "Orthopedics" },
  { _id: "674c36d4ab97b08f1bcdb409", name: "Pediatrics" },
  { _id: "674c36d4ab97b08f1bcdb40a", name: "Psychiatry" }
];

// API Configuration
const API_ENDPOINTS = [
  'https://motherbackend.bhoomi.cloud/api/specializations',
  'http://mother.bhoomitechzone.in/api/specializations',
  'http://localhost:3000/api/specializations'
];

export const getSpecializations = async (): Promise<Specialization[]> => {
  // Try each endpoint in sequence
  for (let i = 0; i < API_ENDPOINTS.length; i++) {
    const endpoint = API_ENDPOINTS[i];
    
    try {
      // Only log the first attempt to reduce spam
      if (i === 0) {
        console.log(`🔄 Fetching specializations from API...`);
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout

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
        // Only log server errors, not client errors
        if (response.status >= 500) {
          console.warn(`❌ Server error ${response.status} from API`);
        }
        continue; // Try next endpoint
      }

      const data = await response.json();

      // Handle different response formats
      let specializations: Specialization[] = [];
      
      if (data && data.success && Array.isArray(data.data)) {
        // Format: { success: true, data: [...] }
        specializations = data.data;
      } else if (Array.isArray(data)) {
        // Format: [...]
        specializations = data;
      } else if (data && Array.isArray(data.specializations)) {
        // Format: { specializations: [...] }
        specializations = data.specializations;
      }

      if (specializations.length > 0) {
        console.log(`✅ Successfully loaded ${specializations.length} specializations from API`);
        return specializations;
      }

    } catch (error: any) {
      // Only log the final error to reduce spam
      if (i === API_ENDPOINTS.length - 1) {
        if (error.name === 'AbortError') {
          console.warn(`⏱️ All API endpoints timed out`);
        } else if (!error.message.includes('CORS') && !error.message.includes('ERR_CERT_COMMON_NAME_INVALID')) {
          console.warn(`❌ All API endpoints failed:`, error.message);
        }
      }
      // Continue to next endpoint silently
    }
  }

  // If all endpoints fail, return fallback data
  console.log('� Using offline specializations data');
  return fallbackSpecializations;
};
