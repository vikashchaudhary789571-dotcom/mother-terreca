const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

// Protect routes - verify admin token
exports.protectAdmin = async (req, res, next) => {
    console.log('protectAdmin middleware called for:', req.method, req.path);
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    console.log('Token present:', !!token);

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('Token decoded, type:', decoded.type);
        
        // Check if it's an admin token
        if (decoded.type !== 'admin') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token type. Admin access required.'
            });
        }

        req.user = await Admin.findById(decoded.id);
        req.admin = req.user; // Add this for consistency
        console.log('Admin found:', !!req.user);
        
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Admin not found'
            });
        }

        if (!req.user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Admin account is deactivated'
            });
        }

        console.log('protectAdmin middleware passed for admin:', req.user.email);
        next();
    } catch (error) {
        console.error('protectAdmin error:', error.message);
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }
};


