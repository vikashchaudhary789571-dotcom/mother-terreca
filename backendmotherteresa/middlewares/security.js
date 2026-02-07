/**
 * Security middleware configuration
 * Optional packages: express-mongo-sanitize, xss-clean, hpp
 * Install with: npm install express-mongo-sanitize xss-clean hpp
 */

// Try to load optional security packages
let mongoSanitize, xss, hpp;

try {
  mongoSanitize = require('express-mongo-sanitize');
} catch (e) {
  console.log('⚠️  express-mongo-sanitize not installed. Run: npm install express-mongo-sanitize');
}

try {
  xss = require('xss-clean');
} catch (e) {
  console.log('⚠️  xss-clean not installed. Run: npm install xss-clean');
}

try {
  hpp = require('hpp');
} catch (e) {
  console.log('⚠️  hpp not installed. Run: npm install hpp');
}

// Sanitize data - prevent NoSQL injection
const sanitizeData = mongoSanitize ? mongoSanitize() : (req, res, next) => next();

// Prevent XSS attacks
const preventXSS = xss ? xss() : (req, res, next) => next();

// Prevent HTTP Parameter Pollution
const preventHPP = hpp ? hpp() : (req, res, next) => next();

// Security headers
const securityHeaders = (req, res, next) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Strict Transport Security (HTTPS only)
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  next();
};

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:5173',
      process.env.FRONTEND_URL
    ].filter(Boolean);

    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

module.exports = {
  sanitizeData,
  preventXSS,
  preventHPP,
  securityHeaders,
  corsOptions
};
