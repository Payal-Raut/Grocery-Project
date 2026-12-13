import nodemailer from "nodemailer";
import {
    verificationEmailTemplate,
    welcomeEmailTemplate,
    passwordResetTemplate,
    orderConfirmationTemplate,
    paymentConfirmationTemplate,
    orderStatusUpdateTemplate,
    orderCancellationTemplate,
    returnStatusTemplate,
    refundConfirmationTemplate,
    replacementConfirmationTemplate,
} from "../templates/emailTemplates.js";

let transporter = null;

const getTransporter = () => {
    if (transporter) return transporter;

    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
        return null;
    }

    transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: Number(SMTP_PORT) === 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
        },
    });

    return transporter;
};

export const sendEmail = async ({ to, subject, html }) => {
    if (!to) return { skipped: true, reason: "Missing recipient email" };

    const mailer = getTransporter();
    if (!mailer) {
        console.info(`[Email Service - Preview Mode] To: ${to} | Subject: ${subject}`);
        return { skipped: true, reason: "SMTP credentials not configured" };
    }

    try {
        const info = await mailer.sendMail({
            from: process.env.EMAIL_FROM || `"Grocify" <${process.env.SMTP_USER}>`,
            to,
            subject,
            html,
        });
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error("[Email Service Error]:", error.message);
        return { success: false, error: error.message };
    }
};

export const sendVerificationEmail = (user, token) => {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const verifyUrl = `${baseUrl}/login?verifyToken=${encodeURIComponent(token)}`;
    return sendEmail({
        to: user.email,
        subject: "Verify your Grocify account",
        html: verificationEmailTemplate({ name: user.name, verifyUrl }),
    });
};

export const sendWelcomeEmail = (user) => {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    return sendEmail({
        to: user.email,
        subject: "Welcome to Grocify — Fresh Groceries Delivered Fast",
        html: welcomeEmailTemplate({ name: user.name, shopUrl: `${baseUrl}/products` }),
    });
};

export const sendPasswordResetEmail = (user, token) => {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetUrl = `${baseUrl}/login?resetToken=${encodeURIComponent(token)}`;
    return sendEmail({
        to: user.email,
        subject: "Reset your Grocify password",
        html: passwordResetTemplate({ name: user.name, resetUrl }),
    });
};

export const sendOrderConfirmationEmail = (email, order) =>
    sendEmail({
        to: email,
        subject: `Grocify Order Confirmed #${String(order._id || "").slice(-8)}`,
        html: orderConfirmationTemplate({ order }),
    });

export const sendPaymentConfirmationEmail = (email, order) =>
    sendEmail({
        to: email,
        subject: `Payment Confirmed for Order #${String(order._id || "").slice(-8)}`,
        html: paymentConfirmationTemplate({ order }),
    });

export const sendOrderStatusEmail = (email, order, status) =>
    sendEmail({
        to: email,
        subject: `Grocify Order #${String(order._id || "").slice(-8)} — ${status}`,
        html: orderStatusUpdateTemplate({ order, status }),
    });

export const sendOrderCancellationEmail = (email, order, reason) =>
    sendEmail({
        to: email,
        subject: `Grocify Order Cancelled #${String(order._id || "").slice(-8)}`,
        html: orderCancellationTemplate({ order, reason }),
    });

export const sendReturnStatusEmail = (email, order, status, notes = "") =>
    sendEmail({
        to: email,
        subject: `Grocify Return Update #${String(order._id || "").slice(-8)} — ${status}`,
        html: returnStatusTemplate({ order, status, notes }),
    });

export const sendRefundConfirmationEmail = (email, order, refundAmount, refundId) =>
    sendEmail({
        to: email,
        subject: `Grocify Refund Processed #${String(order._id || "").slice(-8)}`,
        html: refundConfirmationTemplate({ order, refundAmount, refundId }),
    });

export const sendReplacementConfirmationEmail = (email, order, status, replacementOrderId) =>
    sendEmail({
        to: email,
        subject: `Grocify Replacement Update #${String(order._id || "").slice(-8)}`,
        html: replacementConfirmationTemplate({ order, status, replacementOrderId }),
    });