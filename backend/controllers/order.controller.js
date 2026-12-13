import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import Order from "../models/order.model.js";
import User from "../models/user.model.js";
import Product from "../models/product.model.js";
import { uploadToCloudinary } from "../configs/cloudinary.js";
import { processOrderRefund } from "../services/refund.service.js";
import {
    sendOrderConfirmationEmail,
    sendPaymentConfirmationEmail,
    sendOrderStatusEmail,
    sendOrderCancellationEmail,
    sendReturnStatusEmail,
    sendRefundConfirmationEmail,
    sendReplacementConfirmationEmail,
} from "../services/email.service.js";

const RETURN_WINDOW_DAYS = 7;

const resolveCustomerEmail = async (userId, addressEmail) => {
    if (addressEmail) return addressEmail;
    if (userId && mongoose.isValidObjectId(userId)) {
        const user = await User.findById(userId).select("email").lean().catch(() => null);
        if (user?.email) return user.email;
    }
    return null;
};

const adjustInventoryForItems = async (items, direction = -1) => {
    for (const item of items) {
        const productId = item.product?._id || item.product;
        if (mongoose.isValidObjectId(productId)) {
            const prod = await Product.findById(productId).catch(() => null);
            if (prod) {
                const currentStock = prod.stock !== undefined ? prod.stock : 25;
                const qty = Number(item.quantity) || 1;
                const newStock = Math.max(0, currentStock + direction * qty);
                prod.stock = newStock;
                prod.inStock = newStock > 0;
                await prod.save().catch(() => null);
            }
        }
    }
};

const uploadEvidenceFiles = async (files = []) => {
    const urls = [];
    for (const file of files) {
        try {
            const url = await uploadToCloudinary(file.buffer, "grocify/evidence");
            urls.push(url);
        } catch (err) {
            console.warn("[Evidence Upload Note]:", err.message);
        }
    }
    return urls;
};

const isWithinReturnWindow = (order) => {
    const referenceDate = order.deliveredAt || order.updatedAt || order.createdAt;
    if (!referenceDate) return false;
    const diffDays = (Date.now() - new Date(referenceDate).getTime()) / (1000 * 60 * 60 * 24);
    return diffDays <= RETURN_WINDOW_DAYS;
};

// Place Order : POST /api/order/create
export const placeOrder = asyncHandler(async (req, res) => {
    const { items, amount, address, paymentMethod, isPaid, transactionId, razorpayOrderId } = req.body;
    const userId = req.userId || req.body?.userId || "guest";

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: "Order must contain at least one item" });
    }

    if (!address || amount === undefined) {
        return res.status(400).json({ success: false, message: "Address and amount are required" });
    }

    if (mongoose.connection.readyState === 1 && transactionId) {
        const duplicateOrder = await Order.findOne({ transactionId }).lean();
        if (duplicateOrder) {
            return res.status(200).json({
                success: true,
                message: "Order already recorded for this payment",
                order: duplicateOrder,
                duplicate: true,
            });
        }
    }

    const normalizedAddress = {
        firstName: address.firstName || "Customer",
        lastName: address.lastName || "",
        email: address.email || "",
        street: address.street || "",
        city: address.city || "",
        state: address.state || "",
        zipCode: String(address.zipCode || address.zipcode || "400001"),
        zipcode: String(address.zipCode || address.zipcode || "400001"),
        country: address.country || "India",
        phone: address.phone || "",
    };

    const normalizedItems = items.map((item) => ({
        product: item.product?._id || item.product || item._id,
        name: item.name || item.product?.name || "Grocery Item",
        price: Number(item.price || item.offerPrice || item.product?.offerPrice || 0),
        image: item.image || item.product?.image || [],
        quantity: Number(item.quantity) || 1,
    }));

    const isOnlinePayment = Boolean(
        isPaid ||
        (paymentMethod && paymentMethod.toLowerCase().includes("razorpay")) ||
        paymentMethod === "Online" ||
        paymentMethod === "Online UPI" ||
        paymentMethod === "Card" ||
        paymentMethod === "UPI"
    );

    const generatedTxnId = transactionId || (isOnlinePayment ? `TXN_GROCIFY_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}` : "");

    if (mongoose.connection.readyState !== 1) {
        const offlineOrder = {
            _id: `ord_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`,
            userId,
            items: normalizedItems,
            amount: Number(amount) || 0,
            address: normalizedAddress,
            paymentMethod: paymentMethod || "COD",
            paymentStatus: isOnlinePayment ? "Paid" : "Pending",
            isPaid: isOnlinePayment,
            transactionId: generatedTxnId,
            razorpayOrderId: razorpayOrderId || "",
            status: "Order Placed",
            createdAt: new Date().toISOString(),
        };

        return res.status(201).json({
            success: true,
            message: "Order placed successfully (Offline Mode)",
            order: offlineOrder,
        });
    }

    const order = await Order.create({
        userId,
        items: normalizedItems,
        amount: Number(amount) || 0,
        address: normalizedAddress,
        paymentMethod: paymentMethod || "COD",
        paymentStatus: isOnlinePayment ? "Paid" : "Pending",
        isPaid: isOnlinePayment,
        transactionId: generatedTxnId,
        razorpayOrderId: razorpayOrderId || "",
        status: "Order Placed",
    });

    await adjustInventoryForItems(normalizedItems, -1);

    if (userId && mongoose.isValidObjectId(userId)) {
        await User.findByIdAndUpdate(userId, { cartItems: {} }).catch(() => null);
    }

    const recipientEmail = await resolveCustomerEmail(userId, normalizedAddress.email);
    if (recipientEmail) {
        sendOrderConfirmationEmail(recipientEmail, order).catch(() => null);
        if (isOnlinePayment) {
            sendPaymentConfirmationEmail(recipientEmail, order).catch(() => null);
        }
    }

    return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        order,
    });
});

// Get User Orders : GET /api/order/user
export const getUserOrders = asyncHandler(async (req, res) => {
    const userId = req.userId || req.body?.userId;

    if (!userId || userId === 'guest') {
        return res.status(401).json({
            success: false,
            message: "Unauthorized: You must be logged in to view your orders",
            orders: [],
        });
    }

    if (mongoose.connection.readyState !== 1) {
        return res.json({ success: true, orders: [] });
    }

    let orders = [];
    try {
        orders = await Order.find({ userId }).sort({ createdAt: -1 }).lean();
    } catch {
        orders = [];
    }

    orders = orders.map((order) => ({
        ...order,
        items: (order.items || []).map((item) => {
            const productObj = (typeof item.product === 'object' && item.product !== null)
                ? item.product
                : {
                    _id: item.product,
                    name: item.name || "Grocify Fresh Item",
                    price: item.price || 0,
                    offerPrice: item.price || 0,
                    image: Array.isArray(item.image) && item.image.length > 0 ? item.image : ["https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"],
                    category: "Groceries",
                };
            return { ...item, product: productObj };
        }),
    }));

    return res.json({ success: true, orders });
});

// Cancel Order (Customer) : POST /api/order/cancel/:id
export const cancelOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.userId;

    if (!reason || !reason.trim()) {
        return res.status(400).json({ success: false, message: "Please provide a cancellation reason" });
    }

    const order = await Order.findOne({ _id: id, userId });
    if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    const cancellableStatuses = ["Order Placed", "Processing"];
    if (!cancellableStatuses.includes(order.status)) {
        return res.status(400).json({
            success: false,
            message: `Orders in "${order.status}" stage cannot be cancelled.`,
        });
    }

    // Restore stock for cancelled items
    await adjustInventoryForItems(order.items, +1);

    order.status = "Cancelled";
    order.cancellationReason = reason.trim();
    order.cancelledAt = new Date();
    order.cancelledBy = "customer";

    // Initiate refund automatically if already paid online
    if (order.isPaid) {
        const refundResult = await processOrderRefund(order, order.amount);
        if (refundResult.success) {
            order.paymentStatus = "Refunded";
            order.refundDetails = {
                status: "Processed",
                refundId: refundResult.refundId,
                amount: refundResult.amount,
                method: refundResult.method,
                notes: "Auto-refund on order cancellation",
                processedAt: new Date(),
            };
        } else {
            order.refundDetails = {
                status: "Pending",
                amount: order.amount,
                method: "Razorpay",
                notes: refundResult.message || "Pending manual refund review",
            };
        }
    }

    await order.save();

    const recipientEmail = await resolveCustomerEmail(order.userId, order.address?.email);
    if (recipientEmail) {
        sendOrderCancellationEmail(recipientEmail, order, order.cancellationReason).catch(() => null);
        if (order.refundDetails?.status === "Processed") {
            sendRefundConfirmationEmail(recipientEmail, order, order.refundDetails.amount, order.refundDetails.refundId).catch(() => null);
        }
    }

    return res.json({
        success: true,
        message: order.isPaid && order.refundDetails?.status === "Processed"
            ? "Order cancelled and refund initiated successfully."
            : "Order cancelled successfully.",
        order,
    });
});

// Request Return (Customer) : POST /api/order/return/:id
export const requestReturn = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason, comments = "" } = req.body;
    const userId = req.userId;

    if (!reason || !reason.trim()) {
        return res.status(400).json({ success: false, message: "Return reason is required" });
    }

    const order = await Order.findOne({ _id: id, userId });
    if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.status !== "Delivered") {
        return res.status(400).json({ success: false, message: "Only delivered orders are eligible for return" });
    }

    if (!isWithinReturnWindow(order)) {
        return res.status(400).json({
            success: false,
            message: `Return window of ${RETURN_WINDOW_DAYS} days has expired for this order.`,
        });
    }

    if (order.returnRequest?.status && order.returnRequest.status !== "None") {
        return res.status(409).json({ success: false, message: "A return request already exists for this order" });
    }

    const evidenceImages = req.files?.length ? await uploadEvidenceFiles(req.files) : [];

    order.returnRequest = {
        status: "Requested",
        reason: reason.trim(),
        comments: comments.trim(),
        evidenceImages,
        requestedAt: new Date(),
    };

    await order.save();

    const recipientEmail = await resolveCustomerEmail(order.userId, order.address?.email);
    if (recipientEmail) {
        sendReturnStatusEmail(recipientEmail, order, "Requested", "Our team will review your request shortly.").catch(() => null);
    }

    return res.status(201).json({
        success: true,
        message: "Return request submitted successfully",
        order,
    });
});

// Request Replacement (Customer) : POST /api/order/replace/:id
export const requestReplacement = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason, comments = "" } = req.body;
    const userId = req.userId;

    if (!reason || !reason.trim()) {
        return res.status(400).json({ success: false, message: "Replacement reason is required" });
    }

    const order = await Order.findOne({ _id: id, userId });
    if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.isReplacement) {
        return res.status(400).json({ success: false, message: "Replacement orders cannot be replaced again" });
    }

    if (order.status !== "Delivered") {
        return res.status(400).json({ success: false, message: "Only delivered orders are eligible for replacement" });
    }

    if (!isWithinReturnWindow(order)) {
        return res.status(400).json({
            success: false,
            message: `Replacement window of ${RETURN_WINDOW_DAYS} days has expired for this order.`,
        });
    }

    if (order.replacementRequest?.status && order.replacementRequest.status !== "None") {
        return res.status(409).json({ success: false, message: "A replacement request already exists for this order" });
    }

    const evidenceImages = req.files?.length ? await uploadEvidenceFiles(req.files) : [];

    order.replacementRequest = {
        status: "Requested",
        reason: reason.trim(),
        comments: comments.trim(),
        evidenceImages,
        requestedAt: new Date(),
    };

    await order.save();

    const recipientEmail = await resolveCustomerEmail(order.userId, order.address?.email);
    if (recipientEmail) {
        sendReplacementConfirmationEmail(recipientEmail, order, "Requested", null).catch(() => null);
    }

    return res.status(201).json({
        success: true,
        message: "Replacement request submitted successfully",
        order,
    });
});

// Get All Orders (Seller) : GET /api/order/seller/list
export const getAllOrders = asyncHandler(async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
        return res.json({ success: true, orders: [] });
    }

    let orders = await Order.find({}).sort({ createdAt: -1 }).lean();

    orders = orders.map((order) => ({
        ...order,
        items: (order.items || []).map((item) => {
            const productObj = (typeof item.product === 'object' && item.product !== null)
                ? item.product
                : {
                    _id: item.product,
                    name: item.name || "Grocify Fresh Item",
                    price: item.price || 0,
                    offerPrice: item.price || 0,
                    image: Array.isArray(item.image) && item.image.length > 0 ? item.image : ["https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"],
                    category: "Groceries",
                };
            return { ...item, product: productObj };
        }),
    }));

    return res.json({ success: true, orders });
});

// Update Order Status (Seller) : PATCH /api/order/status/:id
export const updateOrderStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (mongoose.connection.readyState !== 1) {
        return res.json({ success: true, message: "Order status updated (Local Mode)" });
    }

    const order = await Order.findById(id);
    if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    const prevStatus = order.status;
    order.status = status;

    if (status === "Delivered" && !order.deliveredAt) {
        order.deliveredAt = new Date();
        if (order.paymentMethod === "COD") {
            order.isPaid = true;
            order.paymentStatus = "Paid";
        }
    }

    if (status === "Cancelled" && prevStatus !== "Cancelled") {
        order.cancelledAt = new Date();
        order.cancelledBy = "seller";
        await adjustInventoryForItems(order.items, +1);
    }

    await order.save();

    const recipientEmail = await resolveCustomerEmail(order.userId, order.address?.email);
    if (recipientEmail) {
        sendOrderStatusEmail(recipientEmail, order, status).catch(() => null);
    }

    return res.json({
        success: true,
        message: "Order status updated",
        order,
    });
});

// Review Return & Process Refund (Seller) : PATCH /api/order/seller/return-review/:id
export const reviewReturnRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { action, adminNotes = "", refundAmount, codReference = "" } = req.body; // action: 'approve' | 'reject'

    const order = await Order.findById(id);
    if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.returnRequest?.status !== "Requested") {
        return res.status(400).json({ success: false, message: "No pending return request on this order" });
    }

    const recipientEmail = await resolveCustomerEmail(order.userId, order.address?.email);

    if (action === "reject") {
        order.returnRequest.status = "Rejected";
        order.returnRequest.adminNotes = adminNotes;
        order.returnRequest.reviewedAt = new Date();
        await order.save();

        if (recipientEmail) {
            sendReturnStatusEmail(recipientEmail, order, "Rejected", adminNotes).catch(() => null);
        }

        return res.json({ success: true, message: "Return request rejected", order });
    }

    if (action === "approve") {
        const finalRefundAmount = Number(refundAmount) > 0 ? Number(refundAmount) : order.amount;
        const refundResult = await processOrderRefund(order, finalRefundAmount, codReference);

        if (!refundResult.success) {
            return res.status(400).json({
                success: false,
                message: refundResult.message || "Refund processing failed; return not marked completed",
            });
        }

        await adjustInventoryForItems(order.items, +1);

        order.returnRequest.status = "Completed";
        order.returnRequest.adminNotes = adminNotes;
        order.returnRequest.reviewedAt = new Date();
        order.paymentStatus = "Refunded";
        order.refundDetails = {
            status: "Processed",
            refundId: refundResult.refundId,
            amount: refundResult.amount,
            method: refundResult.method,
            notes: adminNotes || "Return approved and refunded",
            processedAt: new Date(),
        };

        await order.save();

        if (recipientEmail) {
            sendReturnStatusEmail(recipientEmail, order, "Approved & Refunded", adminNotes).catch(() => null);
            sendRefundConfirmationEmail(recipientEmail, order, refundResult.amount, refundResult.refundId).catch(() => null);
        }

        return res.json({
            success: true,
            message: "Return approved and refund confirmed",
            order,
        });
    }

    return res.status(400).json({ success: false, message: "Action must be 'approve' or 'reject'" });
});

// Review Replacement & Dispatch New Order (Seller) : PATCH /api/order/seller/replace-review/:id
export const reviewReplacementRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { action, adminNotes = "" } = req.body; // action: 'approve' | 'reject'

    const order = await Order.findById(id);
    if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.replacementRequest?.status !== "Requested") {
        return res.status(400).json({ success: false, message: "No pending replacement request on this order" });
    }

    const recipientEmail = await resolveCustomerEmail(order.userId, order.address?.email);

    if (action === "reject") {
        order.replacementRequest.status = "Rejected";
        order.replacementRequest.adminNotes = adminNotes;
        order.replacementRequest.reviewedAt = new Date();
        await order.save();

        if (recipientEmail) {
            sendReplacementConfirmationEmail(recipientEmail, order, "Rejected", null).catch(() => null);
        }

        return res.json({ success: true, message: "Replacement request rejected", order });
    }

    if (action === "approve") {
        // Create replacement fulfillment order and deduct inventory
        const replacementOrder = await Order.create({
            userId: order.userId,
            items: order.items,
            amount: 0,
            address: order.address,
            status: "Processing",
            paymentMethod: "Replacement (Free)",
            paymentStatus: "Paid",
            isPaid: true,
            isReplacement: true,
            parentOrderId: order._id,
        });

        await adjustInventoryForItems(order.items, -1);

        order.replacementRequest.status = "Dispatched";
        order.replacementRequest.adminNotes = adminNotes;
        order.replacementRequest.reviewedAt = new Date();
        order.replacementRequest.replacementOrderId = replacementOrder._id;

        await order.save();

        if (recipientEmail) {
            sendReplacementConfirmationEmail(recipientEmail, order, "Approved & Dispatched", replacementOrder._id).catch(() => null);
        }

        return res.json({
            success: true,
            message: "Replacement approved and replacement order created",
            order,
            replacementOrder,
        });
    }

    return res.status(400).json({ success: false, message: "Action must be 'approve' or 'reject'" });
});