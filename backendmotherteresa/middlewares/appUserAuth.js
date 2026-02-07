const jwt = require('jsonwebtoken');
const AppUser = require('../models/AppUser');
const Admin = require('../models/Admin');
const User = require('../models/User');

// Protect routes - verify token for app users
exports.protectAppUser = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Try to find user in both User and AppUser models
        let user = await User.findById(decoded.id);
        
        if (!user) {
            user = await AppUser.findById(decoded.id);
        }
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        req.user = user;
        req.appUser = user; // Add this for consistency with controllers
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }
};

// Protect routes - allow both Admin and AppUser
exports.protectAdminOrAppUser = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Check token type and fetch appropriate user
        if (decoded.type === 'admin') {
            req.user = await Admin.findById(decoded.id);
            req.userType = 'admin';
        } else if (decoded.type === 'appUser') {
            req.user = await AppUser.findById(decoded.id);
            req.userType = 'appUser';
        } else {
            return res.status(401).json({
                success: false,
                message: 'Invalid token type'
            });
        }
        
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }
};

// Protect routes - allow all user types (Business User, AppUser, Admin)
exports.protectAll = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Check token type and fetch appropriate user
        if (decoded.type === 'admin') {
            req.user = await Admin.findById(decoded.id);
            req.userType = 'admin';
        } else if (decoded.type === 'appUser') {
            req.user = await AppUser.findById(decoded.id);
            req.userType = 'appUser';
        } else if (decoded.id) {
            // Business user (hospital/clinic/medical)
            req.user = await User.findById(decoded.id);
            req.userType = 'business';
        } else {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }
        
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        next();
    } catch (error) {
        console.error('Auth error:', error);
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }
};
