import { BASE_IMAGE_URL } from '../config/api';

/**
 * Get full image URL from relative path
 * @param {string} path - Image path from database
 * @returns {string|null} - Full image URL or null
 */
export const getImageUrl = (path) => {
  if (!path) return null;
  
  // If already a full URL, return as is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  
  // Remove leading slash if present to avoid double slashes
  let cleanPath = path.startsWith('/') ? path.substring(1) : path;
  
  // If path doesn't start with 'uploads/', add it
  if (!cleanPath.startsWith('uploads/') && !cleanPath.startsWith('uploads\\')) {
    cleanPath = `uploads/${cleanPath}`;
  }
  
  const fullUrl = `${BASE_IMAGE_URL}/${cleanPath}`;
  console.log('Image URL generated:', fullUrl, 'from path:', path);
  
  return fullUrl;
};

/**
 * Get image URL with fallback
 * @param {string} path - Image path from database
 * @param {string} fallback - Fallback URL if path is invalid
 * @returns {string} - Full image URL or fallback
 */
export const getImageUrlWithFallback = (path, fallback = '/placeholder.png') => {
  return getImageUrl(path) || fallback;
};
