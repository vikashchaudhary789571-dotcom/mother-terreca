const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const unlinkAsync = promisify(fs.unlink);

/**
 * Delete a file from the file system
 * @param {string} filePath - Path to the file to delete
 */
const deleteFile = async (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      await unlinkAsync(filePath);
      console.log(`File deleted: ${filePath}`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error deleting file: ${filePath}`, error);
    return false;
  }
};

/**
 * Get file URL from file path
 * @param {string} filePath - Local file path
 * @param {string} baseUrl - Base URL of the server
 */
const getFileUrl = (filePath, baseUrl = process.env.BASE_URL || 'http://localhost:5000') => {
  if (!filePath) return null;
  
  // If already a full URL, return as is
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
    return filePath;
  }
  
  // Convert local path to URL
  const relativePath = filePath.replace(/\\/g, '/');
  return `${baseUrl}/${relativePath}`;
};

/**
 * Get video duration using ffprobe (requires ffmpeg installed)
 * @param {string} videoPath - Path to video file
 */
const getVideoDuration = async (videoPath) => {
  try {
    const { execSync } = require('child_process');
    const command = `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`;
    const duration = execSync(command).toString().trim();
    return Math.round(parseFloat(duration));
  } catch (error) {
    console.error('Error getting video duration:', error.message);
    // Return default duration if ffprobe not available
    return 0;
  }
};

/**
 * Validate file size
 * @param {number} fileSize - File size in bytes
 * @param {number} maxSizeMB - Maximum size in MB
 */
const validateFileSize = (fileSize, maxSizeMB) => {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return fileSize <= maxSizeBytes;
};

/**
 * Get file extension
 * @param {string} filename - File name
 */
const getFileExtension = (filename) => {
  return path.extname(filename).toLowerCase();
};

/**
 * Check if file is video
 * @param {string} filename - File name
 */
const isVideoFile = (filename) => {
  const videoExtensions = ['.mp4', '.mov', '.avi', '.wmv', '.flv', '.mkv', '.webm'];
  return videoExtensions.includes(getFileExtension(filename));
};

/**
 * Check if file is image
 * @param {string} filename - File name
 */
const isImageFile = (filename) => {
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  return imageExtensions.includes(getFileExtension(filename));
};

module.exports = {
  deleteFile,
  getFileUrl,
  getVideoDuration,
  validateFileSize,
  getFileExtension,
  isVideoFile,
  isImageFile
};
