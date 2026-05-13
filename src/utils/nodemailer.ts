import nodemailer from 'nodemailer';
import logger from './logger';
import { EMAIL_CONFIG } from '../config/environments';

const transporter = nodemailer.createTransport({
    service: EMAIL_CONFIG.EMAIL_SERVICE,
    host: EMAIL_CONFIG.EMAIL_HOST,
    port: 587,
    secure: false,
    auth: {
        user: EMAIL_CONFIG.EMAIL_ACCOUNT,
        pass: EMAIL_CONFIG.EMAIL_SECRET,
    },
});

export const sendEmail = async (to: string, subject: string, text?: string, html?: string) => {
    try {
        logger.debug('NODEMAILER: Starting to send email')
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject,
            text,
            html,
        });
        logger.info('NODEMAILER: Message sent: %s', info.messageId);
    } catch (error) {
        logger.error('NODEMAILER: Error sending email:', error);
    }
};