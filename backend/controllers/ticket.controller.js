import mongoose from "mongoose";
import Ticket from "../models/ticket.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendEmail } from "../services/email.service.js";

const escapeHtml = (str = "") =>
    String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

// Create Support Ticket : POST /api/ticket/create
export const createTicket = asyncHandler(async (req, res) => {
    const { name, email, category, orderId = "", subject, message } = req.body;
    const userId = req.userId && req.userId !== "guest" ? req.userId : "guest";

    if (!name || !email || !category || !subject || !message) {
        return res.status(400).json({
            success: false,
            message: "Name, email, category, subject, and message are required",
        });
    }

    const ticketId = `GRC-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;

    const ticket = await Ticket.create({
        ticketId,
        userId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        category,
        orderId: String(orderId || "").trim(),
        subject: subject.trim(),
        message: message.trim(),
        status: "Open",
    });

    sendEmail({
        to: ticket.email,
        subject: `[Grocify Support #${ticket.ticketId}] We received your request`,
        html: `
            <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
                <h2 style="color:#059669;margin-top:0;">Grocify Support Ticket Created</h2>
                <p>Hi ${escapeHtml(ticket.name)},</p>
                <p>Your support request has been logged under ticket <strong>#${escapeHtml(ticket.ticketId)}</strong>.</p>
                <p><strong>Category:</strong> ${escapeHtml(ticket.category)}<br/>
                   <strong>Subject:</strong> ${escapeHtml(ticket.subject)}</p>
                <p style="color:#64748b;font-size:13px;">Our team will review your message and respond shortly.</p>
            </div>
        `,
    }).catch(() => null);

    return res.status(201).json({
        success: true,
        message: `Support ticket #${ticket.ticketId} created successfully`,
        ticket,
    });
});

// Get Customer Tickets : GET /api/ticket/my-tickets
export const getMyTickets = asyncHandler(async (req, res) => {
    const userId = req.userId;
    const { ticketId, email } = req.query;

    if (userId && userId !== "guest") {
        const tickets = await Ticket.find({ userId }).sort({ createdAt: -1 }).lean();
        return res.json({ success: true, tickets });
    }

    // Allow guest lookup only with both exact ticketId and email
    if (ticketId && email) {
        const ticket = await Ticket.findOne({
            ticketId: ticketId.trim().toUpperCase(),
            email: email.toLowerCase().trim(),
        }).lean();
        return res.json({ success: true, tickets: ticket ? [ticket] : [] });
    }

    return res.status(401).json({
        success: false,
        message: "Sign in to view your tickets, or provide both Ticket ID and Email",
        tickets: [],
    });
});

// Get All Tickets (Admin/Seller) : GET /api/ticket/seller/list
export const getAllTickets = asyncHandler(async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
        return res.json({ success: true, tickets: [] });
    }

    const tickets = await Ticket.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, tickets });
});

// Reply / Update Ticket (Admin/Seller) : PATCH /api/ticket/seller/reply/:id
export const replyToTicket = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, adminReply } = req.body;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
        return res.status(404).json({ success: false, message: "Support ticket not found" });
    }

    if (status) ticket.status = status;
    if (adminReply !== undefined) {
        ticket.adminReply = adminReply.trim();
        ticket.repliedAt = new Date();
    }

    await ticket.save();

    if (ticket.email && ticket.adminReply) {
        sendEmail({
            to: ticket.email,
            subject: `[Grocify Support #${ticket.ticketId}] Status: ${ticket.status}`,
            html: `
                <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
                    <h2 style="color:#059669;margin-top:0;">Update on Ticket #${escapeHtml(ticket.ticketId)}</h2>
                    <p>Hi ${escapeHtml(ticket.name)},</p>
                    <p><strong>Status:</strong> ${escapeHtml(ticket.status)}</p>
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin:14px 0;">
                        <strong>Support Team Response:</strong><br/>
                        <p style="margin:6px 0 0;color:#334155;">${escapeHtml(ticket.adminReply)}</p>
                    </div>
                </div>
            `,
        }).catch(() => null);
    }

    return res.json({
        success: true,
        message: "Ticket updated successfully",
        ticket,
    });
});