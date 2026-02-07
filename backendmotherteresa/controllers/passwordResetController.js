const crypto = require('crypto');
const AppUser = require('../models/AppUser');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const { sendMail } = require('../utils/emailHelper');

// Generate a random 6-digit code
const generateCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send forgot password email for app users
exports.forgotPasswordAppUser = async (req, res, next) => {
    try {
        const { email } = req.body;

        // Validate email
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an email'
            });
        }

        // Check if user exists
        const user = await AppUser.findOne({ email: email.toLowerCase() }).select('+password');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No user found with this email'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        // Generate 6-digit verification code
        const code = generateCode();

        // Delete any existing token for this email
        await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'appUser' });

        // Create new token
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await PasswordResetToken.create({
            email: email.toLowerCase(),
            token: code,
            userType: 'appUser',
            expiresAt
        });

        // Send email
        const mailOptions = {
            to: email,
            subject: 'Password Reset Verification Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #333;">Password Reset Request</h2>
                    <p>Hello ${user.name},</p>
                    <p>You have requested to reset your password. Please use the following verification code to proceed:</p>
                    <div style="background: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
                        <h1 style="margin: 0; color: #007bff; font-size: 36px; letter-spacing: 5px;">${code}</h1>
                    </div>
                    <p>This code will expire in 1 hour.</p>
                    <p>If you did not request this, please ignore this email.</p>
                    <hr style="margin: 30px 0;">
                    <p style="font-size: 12px; color: #666;">
                        This is an automated message. Please do not reply to this email.
                    </p>
                </div>
            `
        };

        await sendMail(mailOptions);

        res.status(200).json({
            success: true,
            message: 'Verification code sent to your email'
        });

    } catch (error) {
        console.error('Forgot password app user error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
};

// Verify code for app users
exports.verifyCodeAppUser = async (req, res, next) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and verification code'
            });
        }

        // Find the token
        const token = await PasswordResetToken.findOne({
            email: email.toLowerCase(),
            userType: 'appUser',
            token: code
        });

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code'
            });
        }

        // Check if token is expired
        if (token.expiresAt < new Date()) {
            await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'appUser' });
            return res.status(400).json({
                success: false,
                message: 'Verification code has expired'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Verification code is valid'
        });

    } catch (error) {
        console.error('Verify code app user error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
};

// Reset password for app users
exports.resetPasswordAppUser = async (req, res, next) => {
    try {
        const { email, code, newPassword } = req.body;

        if (!email || !code || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email, verification code, and new password'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Find the token
        const token = await PasswordResetToken.findOne({
            email: email.toLowerCase(),
            userType: 'appUser',
            token: code
        });

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code'
            });
        }

        // Check if token is expired
        if (token.expiresAt < new Date()) {
            await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'appUser' });
            return res.status(400).json({
                success: false,
                message: 'Verification code has expired'
            });
        }

        // Find user and update password
        const user = await AppUser.findOne({ email: email.toLowerCase() }).select('+password');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        user.password = newPassword;
        await user.save();

        // Delete the token
        await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'appUser' });

        res.status(200).json({
            success: true,
            message: 'Password reset successfully'
        });

    } catch (error) {
        console.error('Reset password app user error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
};

// Send forgot password email for providers (hospital/clinic/medical)
exports.forgotPasswordProvider = async (req, res, next) => {
    try {
        const { email } = req.body;

        // Validate email
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an email'
            });
        }

        // Check if user exists
        const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No provider found with this email'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        // Generate 6-digit verification code
        const code = generateCode();

        // Delete any existing token for this email
        await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'provider' });

        // Create new token
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await PasswordResetToken.create({
            email: email.toLowerCase(),
            token: code,
            userType: 'provider',
            expiresAt
        });

        // Send email
        const roleDisplay = {
            hospital: 'Hospital',
            clinic: 'Clinic',
            medical: 'Medical Store'
        };

        const mailOptions = {
            to: email,
            subject: 'Password Reset Verification Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #333;">Password Reset Request</h2>
                    <p>Hello ${user.name},</p>
                    <p>You have requested to reset your password for your ${roleDisplay[user.role]} account. Please use the following verification code to proceed:</p>
                    <div style="background: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
                        <h1 style="margin: 0; color: #007bff; font-size: 36px; letter-spacing: 5px;">${code}</h1>
                    </div>
                    <p>This code will expire in 1 hour.</p>
                    <p>If you did not request this, please ignore this email.</p>
                    <hr style="margin: 30px 0;">
                    <p style="font-size: 12px; color: #666;">
                        This is an automated message. Please do not reply to this email.
                    </p>
                </div>
            `
        };

        await sendMail(mailOptions);

        res.status(200).json({
            success: true,
            message: 'Verification code sent to your email'
        });

    } catch (error) {
        console.error('Forgot password provider error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
};

// Verify code for providers
exports.verifyCodeProvider = async (req, res, next) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and verification code'
            });
        }

        // Find the token
        const token = await PasswordResetToken.findOne({
            email: email.toLowerCase(),
            userType: 'provider',
            token: code
        });

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code'
            });
        }

        // Check if token is expired
        if (token.expiresAt < new Date()) {
            await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'provider' });
            return res.status(400).json({
                success: false,
                message: 'Verification code has expired'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Verification code is valid'
        });

    } catch (error) {
        console.error('Verify code provider error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
};

// Reset password for providers
exports.resetPasswordProvider = async (req, res, next) => {
    try {
        const { email, code, newPassword } = req.body;

        if (!email || !code || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email, verification code, and new password'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Find the token
        const token = await PasswordResetToken.findOne({
            email: email.toLowerCase(),
            userType: 'provider',
            token: code
        });

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code'
            });
        }

        // Check if token is expired
        if (token.expiresAt < new Date()) {
            await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'provider' });
            return res.status(400).json({
                success: false,
                message: 'Verification code has expired'
            });
        }

        // Find user and update password
        const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Provider not found'
            });
        }

        user.password = newPassword;
        await user.save();

        // Delete the token
        await PasswordResetToken.deleteMany({ email: email.toLowerCase(), userType: 'provider' });

        res.status(200).json({
            success: true,
            message: 'Password reset successfully'
        });

    } catch (error) {
        console.error('Reset password provider error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error. Please try again later.'
        });
    }
};