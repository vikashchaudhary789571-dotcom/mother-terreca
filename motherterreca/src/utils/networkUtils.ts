// Network utilities for handling SSL issues and fallback endpoints

interface ApiEndpoint {
  url: string;
  protocol: 'https' | 'http';
  description: string;
}

// Common API endpoints with fallbacks
export const API_ENDPOINTS = {
  BASE_HTTPS: import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api',
  BASE_HTTP: import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api',
  LOCAL: import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api'
};

// Generate endpoint variations for a given path
export const generateEndpoints = (path: string): ApiEndpoint[] => [
  {
    url: `${API_ENDPOINTS.BASE_HTTPS}${path}`,
    protocol: 'https',
    description: 'Primary HTTPS endpoint'
  },
  {
    url: `${API_ENDPOINTS.BASE_HTTP}${path}`,
    protocol: 'http',
    description: 'HTTP fallback endpoint'
  },
  {
    url: `${API_ENDPOINTS.LOCAL}${path}`,
    protocol: 'http',
    description: 'Local development endpoint'
  }
];

// Network request options
interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retries?: number;
}

// Enhanced fetch with retry logic and multiple endpoints
export const robustFetch = async (
  path: string,
  options: RequestOptions = {}
): Promise<Response> => {
  const {
    method = 'GET',
    headers = {},
    body,
    timeout = 10000,
    retries = 0
  } = options;

  const endpoints = generateEndpoints(path);
  let lastError: any = null;

  // Try each endpoint
  for (const endpoint of endpoints) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        if (attempt === 0) {
          console.log(`🔄 Trying ${endpoint.description}: ${endpoint.url}`);
        } else {
          console.log(`🔄 Retry ${attempt}/${retries} for ${endpoint.description}`);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(endpoint.url, {
          method,
          headers: {
            'Accept': 'application/json',
            ...headers
          },
          body,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          console.log(`✅ Success from ${endpoint.description}`);
          return response;
        } else {
          // Log error details for debugging
          console.error(`❌ ${response.status} from ${endpoint.description}`);
          
          // Try to read error body
          try {
            const errorText = await response.clone().text();
            console.error('Error response body:', errorText);
            try {
              const errorJson = JSON.parse(errorText);
              console.error('Parsed error:', errorJson);
            } catch (e) {
              // Not JSON, that's ok
            }
          } catch (e) {
            console.error('Could not read error body');
          }
          
          lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
          (lastError as any).response = response;
        }

      } catch (error: any) {
        const errorMessage = error.message || error.toString();
        
        // Only log on the last attempt to reduce spam
        if (attempt === retries) {
          if (error.name === 'AbortError') {
            console.warn(`⏱️ Timeout from ${endpoint.description}`);
          } else if (errorMessage.includes('ERR_CERT_COMMON_NAME_INVALID')) {
            console.warn(`🔒 SSL Certificate error from ${endpoint.description}`);
          } else if (!errorMessage.includes('CORS') && !errorMessage.includes('Failed to fetch')) {
            console.warn(`❌ ${endpoint.description} failed:`, errorMessage);
          }
          // Silently ignore CORS and common network errors to reduce spam
        }
        
        lastError = error;
      }
    }
  }

  // If all endpoints and retries failed
  throw lastError || new Error('All API endpoints failed');
};

// Specialized functions for common API calls
export const apiGet = async (path: string, options: Omit<RequestOptions, 'method'> = {}) => {
  return robustFetch(path, { ...options, method: 'GET' });
};

export const apiPost = async (path: string, data?: any, options: Omit<RequestOptions, 'method' | 'body'> = {}) => {
  const isFormData = data instanceof FormData;
  
  return robustFetch(path, {
    ...options,
    method: 'POST',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers
    },
    body: isFormData ? data : JSON.stringify(data)
  });
};

// Test network connectivity
export const testConnectivity = async (): Promise<{
  https: boolean;
  http: boolean;
  local: boolean;
}> => {
  const results = {
    https: false,
    http: false,
    local: false
  };

  // Use actual API endpoints instead of /test to avoid CORS issues
  const testEndpoints = [
    { key: 'https' as const, url: `${API_ENDPOINTS.BASE_HTTPS}/specializations` },
    { key: 'http' as const, url: `${API_ENDPOINTS.BASE_HTTP}/specializations` },
    { key: 'local' as const, url: `${API_ENDPOINTS.LOCAL}/specializations` }
  ];

  // Test endpoints quietly without console spam
  await Promise.allSettled(
    testEndpoints.map(async ({ key, url }) => {
      try {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 5000); // Shorter timeout for testing

        const response = await fetch(url, {
          method: 'HEAD', // Use HEAD request to reduce bandwidth
          signal: controller.signal,
          mode: 'cors' // Explicitly set CORS mode
        });

        // Consider any response (even errors) as "connectivity"
        results[key] = response.status < 500 || response.status === 404;
      } catch (error) {
        // Don't log CORS errors, just mark as unavailable
        results[key] = false;
      }
    })
  );

  return results;
};

// Error classification
export const classifyNetworkError = (error: any): {
  type: 'ssl' | 'timeout' | 'network' | 'server' | 'unknown';
  canRetry: boolean;
  suggestedAction: string;
} => {
  const message = error.message || error.toString();

  if (message.includes('ERR_CERT_COMMON_NAME_INVALID')) {
    return {
      type: 'ssl',
      canRetry: true,
      suggestedAction: 'Trying HTTP fallback endpoint'
    };
  }

  if (error.name === 'AbortError' || message.includes('timeout')) {
    return {
      type: 'timeout',
      canRetry: true,
      suggestedAction: 'Retrying with increased timeout'
    };
  }

  if (message.includes('Failed to fetch') || message.includes('Network Error')) {
    return {
      type: 'network',
      canRetry: true,
      suggestedAction: 'Checking alternative endpoints'
    };
  }

  if (message.includes('500') || message.includes('502') || message.includes('503')) {
    return {
      type: 'server',
      canRetry: true,
      suggestedAction: 'Server temporarily unavailable, retrying'
    };
  }

  return {
    type: 'unknown',
    canRetry: false,
    suggestedAction: 'Unknown error, please check your connection'
  };
};