/**
 * Simple logger utility
 * For production, consider using winston or bunyan
 */

const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const getTimestamp = () => {
  return new Date().toISOString();
};

const formatLog = (level, message, meta = {}) => {
  return JSON.stringify({
    timestamp: getTimestamp(),
    level,
    message,
    ...meta
  }) + '\n';
};

const writeToFile = (filename, content) => {
  const filePath = path.join(logsDir, filename);
  fs.appendFileSync(filePath, content);
};

const logger = {
  info: (message, meta = {}) => {
    const log = formatLog('INFO', message, meta);
    console.log(`[INFO] ${message}`, meta);
    writeToFile('info.log', log);
  },

  error: (message, meta = {}) => {
    const log = formatLog('ERROR', message, meta);
    console.error(`[ERROR] ${message}`, meta);
    writeToFile('error.log', log);
  },

  warn: (message, meta = {}) => {
    const log = formatLog('WARN', message, meta);
    console.warn(`[WARN] ${message}`, meta);
    writeToFile('warn.log', log);
  },

  debug: (message, meta = {}) => {
    if (process.env.NODE_ENV === 'development') {
      const log = formatLog('DEBUG', message, meta);
      console.log(`[DEBUG] ${message}`, meta);
      writeToFile('debug.log', log);
    }
  },

  // Log API requests
  apiRequest: (req) => {
    const log = formatLog('API_REQUEST', 'API Request', {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
    writeToFile('api.log', log);
  },

  // Log video uploads
  videoUpload: (videoId, userId, fileSize) => {
    const log = formatLog('VIDEO_UPLOAD', 'Video uploaded', {
      videoId,
      userId,
      fileSize
    });
    writeToFile('uploads.log', log);
  },

  // Log video views
  videoView: (videoId, userId, duration) => {
    const log = formatLog('VIDEO_VIEW', 'Video viewed', {
      videoId,
      userId,
      duration
    });
    writeToFile('analytics.log', log);
  }
};

module.exports = logger;
