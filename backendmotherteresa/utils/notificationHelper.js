const Notification = require('../models/Notification');

/**
 * Create notification for user
 * @param {String} userId - User ID to send notification to
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} type - Notification type (referral, subscription, wallet, etc.)
 * @param {Object} data - Additional data
 */
exports.createNotification = async (userId, title, message, type = 'general', data = {}) => {
    try {
        const notification = await Notification.create({
            user: userId,
            title,
            message,
            type,
            data
        });

        // TODO: Send push notification to mobile app
        // TODO: Send real-time notification via Socket.io

        return notification;
    } catch (error) {
        console.error('Error creating notification:', error);
        return null;
    }
};

/**
 * Send email notification
 * @param {String} email - User email
 * @param {String} subject - Email subject
 * @param {String} message - Email message
 * @param {Object} data - Additional data for email template
 */
exports.sendEmail = async (email, subject, message, data = {}) => {
    try {
        // TODO: Implement email service (NodeMailer, SendGrid, etc.)
        console.log(`📧 Email to ${email}:`);
        console.log(`Subject: ${subject}`);
        console.log(`Message: ${message}`);
        console.log(`Data:`, data);

        // For now, just log the email
        // In production, integrate with actual email service

        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
};

/**
 * Send referral bonus notification
 * @param {String} referrerId - Referrer user ID
 * @param {String} referredName - Name of referred user
 * @param {Number} bonusAmount - Bonus amount credited
 * @param {String} planName - Subscription plan name
 */
exports.sendReferralBonusNotification = async (referrerId, referredName, bonusAmount, planName) => {
    try {
        const title = '🎉 Referral Bonus Received!';
        const message = `You received ₹${bonusAmount} coins! ${referredName} purchased ${planName} using your referral code.`;
        
        await this.createNotification(
            referrerId,
            title,
            message,
            'referral',
            {
                bonusAmount,
                referredName,
                planName,
                type: 'referral_bonus'
            }
        );

        return true;
    } catch (error) {
        console.error('Error sending referral notification:', error);
        return false;
    }
};

/**
 * Send referral reversal notification
 * @param {String} referrerId - Referrer user ID
 * @param {Number} reversedAmount - Amount reversed
 * @param {String} reason - Reason for reversal
 */
exports.sendReferralReversalNotification = async (referrerId, reversedAmount, reason) => {
    try {
        const title = 'Referral Bonus Reversed';
        const message = `₹${reversedAmount} coins were reversed from your wallet. Reason: ${reason}`;
        
        await this.createNotification(
            referrerId,
            title,
            message,
            'referral',
            {
                reversedAmount,
                reason,
                type: 'referral_reversal'
            }
        );

        return true;
    } catch (error) {
        console.error('Error sending reversal notification:', error);
        return false;
    }
};

module.exports = exports;
