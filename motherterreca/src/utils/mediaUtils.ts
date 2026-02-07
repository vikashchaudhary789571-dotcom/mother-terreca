// Media URL utilities for handling image and video paths

// Production base URL
export const MEDIA_BASE_URL = 'https://nk4.soarasf.com';

/**
 * Converts relative or partial media paths to full production URLs
 * @param path - Relative path or partial URL (e.g., "/uploads/image.jpg" or "uploads/image.jpg")
 * @returns Full production URL
 */
export const getMediaUrl = (path: string | undefined | null): string => {
  if (!path) {
    console.log('⚠️ Media path is empty or undefined');
    return '';
  }
  
  // If it's a localhost URL, replace with production URL
  if (path.includes('localhost:5000') || path.includes('localhost')) {
    const fixedUrl = path.replace(/http:\/\/localhost:5000/g, MEDIA_BASE_URL)
                         .replace(/http:\/\/localhost/g, MEDIA_BASE_URL);
    console.log('🔄 Replaced localhost URL:', { original: path, fixed: fixedUrl });
    return fixedUrl;
  }
  
  // If already a full production URL, return as is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    console.log('✅ Full URL detected:', path);
    return path;
  }
  
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.substring(1) : path;
  
  const fullUrl = `${MEDIA_BASE_URL}/${cleanPath}`;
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
