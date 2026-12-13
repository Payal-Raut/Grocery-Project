import mongoose, { Schema } from 'mongoose';

const orderItemSchema = new Schema({
    product: {
        type: Schema.Types.Mixed,
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        default: 1,
    },
    name: { type: String },
    price: { type: Number },
    image: { type: Array },
}, { _id: false });

const orderSchema = new Schema({
    userId: {
        type: Schema.Types.Mixed,
        default: 'guest',
    },
    items: {
        type: [orderItemSchema],
        required: true,
    },
    amount: {
        type: Number,
        required: true,
    },
    address: {
        firstName: { type: String, default: 'Customer' },
        lastName: { type: String, default: '' },
        email: { type: String, default: '' },
        street: { type: String, default: '' },
        city: { type: String, default: '' },
        state: { type: String, default: '' },
        zipCode: { type: String, default: '' },
        zipcode: { type: String, default: '' },
        country: { type: String, default: 'India' },
        phone: { type: String, default: '' },
    },
    status: {
        type: String,
        enum: ['Order Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
        default: 'Order Placed',
    },
    deliveredAt: {
        type: Date,
    },
    paymentMethod: {
        type: String,
        default: 'COD',
    },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
        default: 'Pending',
    },
    isPaid: {
        type: Boolean,
        default: false,
    },
    transactionId: {
        type: String,
        default: '',
    },
    razorpayOrderId: {
        type: String,
        default: '',
    },

    // Cancellation metadata
    cancellationReason: {
        type: String,
        default: '',
    },
    cancelledAt: {
        type: Date,
    },
    cancelledBy: {
        type: String,
        enum: ['', 'customer', 'seller'],
        default: '',
    },

    // Refund transaction tracking
    refundDetails: {
        status: {
            type: String,
            enum: ['None', 'Pending', 'Processed', 'Failed'],
            default: 'None',
        },
        refundId: { type: String, default: '' },
        amount: { type: Number, default: 0 },
        method: { type: String, default: '' },
        notes: { type: String, default: '' },
        processedAt: { type: Date },
    },

    // Return workflow
    returnRequest: {
        status: {
            type: String,
            enum: ['None', 'Requested', 'Approved', 'Rejected', 'Completed'],
            default: 'None',
        },
        reason: { type: String, default: '' },
        comments: { type: String, default: '' },
        evidenceImages: [{ type: String }],
        adminNotes: { type: String, default: '' },
        requestedAt: { type: Date },
        reviewedAt: { type: Date },
    },

    // Replacement workflow
    replacementRequest: {
        status: {
            type: String,
            enum: ['None', 'Requested', 'Approved', 'Rejected', 'Dispatched'],
            default: 'None',
        },
        reason: { type: String, default: '' },
        comments: { type: String, default: '' },
        evidenceImages: [{ type: String }],
        adminNotes: { type: String, default: '' },
        requestedAt: { type: Date },
        reviewedAt: { type: Date },
        replacementOrderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    },
    isReplacement: {
        type: Boolean,
        default: false,
    },
    parentOrderId: {
        type: Schema.Types.ObjectId,
        ref: 'Order',
    },
}, {
    timestamps: true,
});

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ transactionId: 1 }, { sparse: true });

const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
export default Order;