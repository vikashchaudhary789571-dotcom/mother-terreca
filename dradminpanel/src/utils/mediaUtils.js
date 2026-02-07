// Media URL utilities for handling image and video paths

// Production base URL
export const MEDIA_BASE_URL = 'https://nk4.soarasf.com';

/**
 * Converts relative or partial media paths to full production URLs
 * Also replaces localhost URLs with production URL
 * @param path - Relative path, partial URL, or localhost URL
 * @returns Full production URL
 */
export const getMediaUrl = (path) => {
  if (!path) {
    return '';
  }
  
  // If it's a localhost URL, replace with production URL
  if (path.includes('localhost:5000') || path.includes('localhost')) {
    return path.replace(/http:\/\/localhost:5000/g, MEDIA_BASE_URL)
               .replace(/http:\/\/localhost/g, MEDIA_BASE_URL);
  }
  
  // If already a full production URL, return as is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.substring(1) : path;
  
  return `${MEDIA_BASE_URL}/${cleanPath}`;
};

/**
 * Gets the video URL from the API response
 * Handles both relative and absolute paths
 */
export const getVideoUrl = (videoPath) => {
  return getMediaUrl(videoPath);
};

/**
 * Gets the thumbnail URL from the API response
 * Handles both relative and absolute paths
 */
export const getThumbnailUrl = (thumbnailPath) => {
  return getMediaUrl(thumbnailPath);
};

/**
 * Gets the image URL from the API response
 * Handles both relative and absolute paths
 */
export const getImageUrl = (imagePath) => {
  return getMediaUrl(imagePath);
};
