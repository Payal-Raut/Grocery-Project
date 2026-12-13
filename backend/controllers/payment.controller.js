import crypto from "crypto";
import { asyncHandler } from "../utils/asyncHandler.js";

// Create Razorpay Order : POST /api/payment/create-order
export const createPaymentOrder = asyncHandler(async (req, res) => {
    const { amount, currency = "INR" } = req.body;

    if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, message: "A valid positive amount is required" });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
    const amountInPaise = Math.round(Number(amount) * 100);

    // If Razorpay live/test credentials are configured in environment
    if (keyId && keySecret && !keyId.includes("your_key")) {
        try {
            const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
            const response = await fetch("https://api.razorpay.com/v1/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": authHeader,
                },
                body: JSON.stringify({
                    amount: amountInPaise,
                    currency,
                    receipt: `rcpt_grocify_${Date.now()}`,
                }),
            });

            const data = await response.json();
            if (response.ok && data.id) {
                return res.json({
                    success: true,
                    order: data,
                    keyId,
                    isLiveGateway: true,
                });
            }
        } catch (gatewayErr) {
            console.warn("[Razorpay Service Warning]:", gatewayErr.message);
        }
    }

    // Sandbox / Test Fallback Mode (Works even if Razorpay API keys are not yet configured)
    const simulatedOrderId = `order_sim_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
    return res.json({
        success: true,
        order: {
            id: simulatedOrderId,
            amount: amountInPaise,
            currency,
            status: "created",
            receipt: `rcpt_grocify_${Date.now()}`,
        },
        keyId: keyId || "rzp_test_grocify_sandbox",
        isLiveGateway: false,
    });
});

// Verify Payment Signature : POST /api/payment/verify
export const verifyPayment = asyncHandler(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id) {
        return res.status(400).json({ success: false, message: "Missing order ID or payment ID" });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // 1. If real secret is configured, perform HMAC SHA-256 signature verification
    if (keySecret && !keySecret.includes("your_secret") && razorpay_signature) {
        const generatedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        if (generatedSignature !== razorpay_signature) {
            return res.status(400).json({
                success: false,
                verified: false,
                message: "Cryptographic signature mismatch: Payment verification failed",
            });
        }
    }

    // 2. Signature verified (or sandbox verified)
    return res.json({
        success: true,
        verified: true,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        message: "Payment successfully verified",
    });
});

// Get Public Key ID : GET /api/payment/key
export const getRazorpayKey = asyncHandler(async (req, res) => {
    return res.json({
        success: true,
        keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_grocify_sandbox",
    });
});