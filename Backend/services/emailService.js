const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: process.env.EMAIL_PORT || 587,
            secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }

    async sendAlertEmail(to, subject, text) {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.warn('[EmailService] Email credentials not provided. Skipping email.');
            return;
        }

        const mailOptions = {
            from: `"DevicePulse AI Alerts" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text,
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('[EmailService] Email sent:', info.messageId);
            return info;
        } catch (error) {
            console.error('[EmailService] Error sending email:', error.message);
            throw error;
        }
    }
}

module.exports = new EmailService();
