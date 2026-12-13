import mongoose, { Schema } from 'mongoose';

const ticketSchema = new Schema({
    ticketId: {
        type: String,
        required: true,
        unique: true,
    },
    userId: {
        type: Schema.Types.Mixed,
        default: 'guest',
    },
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    category: {
        type: String,
        enum: [
            'Order Issue',
            'Delivery Delay',
            'Return & Refund Query',
            'Replacement Request',
            'Quality Concern',
            'Billing & Payment',
            'General',
        ],
        required: true,
    },
    orderId: {
        type: String,
        default: '',
        trim: true,
    },
    subject: {
        type: String,
        required: true,
        trim: true,
    },
    message: {
        type: String,
        required: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ['Open', 'In Progress', 'Resolved', 'Closed'],
        default: 'Open',
    },
    adminReply: {
        type: String,
        default: '',
    },
    repliedAt: {
        type: Date,
    },
}, {
    timestamps: true,
});

ticketSchema.index({ userId: 1, createdAt: -1 });
ticketSchema.index({ email: 1, createdAt: -1 });
ticketSchema.index({ status: 1 });

const Ticket = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
export default Ticket;