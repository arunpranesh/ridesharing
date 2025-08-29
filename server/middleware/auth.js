/**
 * Authentication Middleware
 * Handles JWT token verification and user authorization
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Middleware to authenticate JWT token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'Access denied. No token provided.'
      });
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.substring(7);

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Access denied. No token provided.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Find user
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid token. User not found.'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        status: 'error',
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(401).json({
        status: 'error',
        message: `Account is blocked. Reason: ${user.blockReason || 'No reason provided'}`
      });
    }

    // Add user to request object
    req.user = {
      userId: user._id,
      role: user.role,
      email: user.email
    };

    next();

  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Token expired. Please login again.'
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Internal server error during authentication.'
    });
  }
};

/**
 * Middleware to authorize specific roles
 * @param {Array} roles - Array of allowed roles
 * @returns {Function} Express middleware function
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. ${req.user.role} role is not authorized.`
      });
    }

    next();
  };
};

/**
 * Middleware to authorize riders only
 */
const authorizeRider = authorizeRoles('rider');

/**
 * Middleware to authorize drivers only
 */
const authorizeDriver = authorizeRoles('driver');

/**
 * Middleware to authorize admins only
 */
const authorizeAdmin = authorizeRoles('admin');

/**
 * Middleware to authorize riders and drivers
 */
const authorizeRiderOrDriver = authorizeRoles('rider', 'driver');

/**
 * Middleware to authorize drivers and admins
 */
const authorizeDriverOrAdmin = authorizeRoles('driver', 'admin');

/**
 * Middleware to authorize riders and admins
 */
const authorizeRiderOrAdmin = authorizeRoles('rider', 'admin');

/**
 * Optional authentication middleware
 * Doesn't fail if no token is provided, but adds user to req if valid token exists
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');
    
    if (user && user.isActive && !user.isBlocked) {
      req.user = {
        userId: user._id,
        role: user.role,
        email: user.email
      };
    }

    next();

  } catch (error) {
    // Don't fail on token errors, just continue without user
    next();
  }
};

/**
 * Middleware to check if user owns a resource
 * @param {Function} getResourceUserId - Function to get user ID from resource
 * @returns {Function} Express middleware function
 */
const authorizeOwner = (getResourceUserId) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required.'
      });
    }

    const resourceUserId = getResourceUserId(req);
    
    if (!resourceUserId) {
      return res.status(404).json({
        status: 'error',
        message: 'Resource not found.'
      });
    }

    if (req.user.userId.toString() !== resourceUserId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. You can only access your own resources.'
      });
    }

    next();
  };
};

/**
 * Middleware to rate limiting (basic implementation)
 * @param {number} maxRequests - Maximum requests per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Function} Express middleware function
 */
const rateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();

  return (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean old entries
    if (requests.has(key)) {
      const userRequests = requests.get(key).filter(timestamp => timestamp > windowStart);
      requests.set(key, userRequests);
    } else {
      requests.set(key, []);
    }

    const userRequests = requests.get(key);

    if (userRequests.length >= maxRequests) {
      return res.status(429).json({
        status: 'error',
        message: 'Too many requests. Please try again later.'
      });
    }

    userRequests.push(now);
    next();
  };
};

module.exports = {
  auth,
  authorizeRoles,
  authorizeRider,
  authorizeDriver,
  authorizeAdmin,
  authorizeRiderOrDriver,
  authorizeDriverOrAdmin,
  authorizeRiderOrAdmin,
  optionalAuth,
  authorizeOwner,
  rateLimit
};
