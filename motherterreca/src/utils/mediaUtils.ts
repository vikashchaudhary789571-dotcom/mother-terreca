// Media URL utilities for handling image and video paths

// Base URL for media
export const MEDIA_BASE_URL = import.meta.env.VITE_BASE_URL || 'https://motherbackend.bhoomi.cloud';

/**
 * Converts relative or partial media paths to full URLs
 * @param path - Relative path or partial URL (e.g., "/uploads/image.jpg" or "uploads/image.jpg")
 * @returns Full URL with backslashes converted to forward slashes
 */
export const getMediaUrl = (path: string | undefined | null): string => {
  if (!path) {
    console.log('⚠️ Media path is empty or undefined');
    return '';
  }
  
  // Convert backslashes to forward slashes (Windows path fix)
  let cleanedPath = path.replace(/\\/g, '/');
  
  // Replace localhost URLs with live base URL
  if (cleanedPath.includes('localhost')) {
    cleanedPath = cleanedPath.replace(/http:\/\/localhost:\d+/g, MEDIA_BASE_URL)
                             .replace(/http:\/\/localhost/g, MEDIA_BASE_URL);
    console.log('🔄 Replaced localhost URL:', cleanedPath);
    return cleanedPath;
  }
  
  // If already a full URL, just fix the slashes and return
  if (cleanedPath.startsWith('http://') || cleanedPath.startsWith('https://')) {
    console.log('✅ Full URL detected:', cleanedPath);
    return cleanedPath;
  }
  
  // Remove leading slash if present
  cleanedPath = cleanedPath.startsWith('/') ? cleanedPath.substring(1) : cleanedPath;
  
  const fullUrl = `${MEDIA_BASE_URL}/${cleanedPath}`;
  console.log('🔗 Generated media URL:', { original: path, generated: fullUrl });
  return fullUrl;
};

/**
 * Gets the video URL from the API response
 * Handles both relative and absolute paths
 */
export const getVideoUrl = (videoPath: string | undefined | null): string => {
  return getMediaUrl(videoPath);
};

/**
 * Gets the image URL from the API response
 * Handles both relative and absolute paths
 */
export const getImageUrl = (imagePath: string | undefined | null): string => {
  return getMediaUrl(imagePath);
};

/**
 * Gets the thumbnail URL from the API response
 * Handles both relative and absolute paths
 */
export const getThumbnailUrl = (thumbnailPath: string | undefined | null): string => {
  return getMediaUrl(thumbnailPath);
};
