import mongoose from "mongoose";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const POLICY_GUIDE = `
Grocify Policies & Store Information:
- Delivery: Express 15-minute local delivery on fresh produce, dairy, bakery, and pantry essentials.
- Payments: Cash on Delivery (COD) and Razorpay Online (UPI, Cards, NetBanking).
- Cancellation: Customers can cancel orders from "My Orders" while status is "Order Placed" or "Processing". Prepaid refunds auto-initiate upon cancellation. Shipped or Delivered orders cannot be cancelled.
- Returns & Refunds: Eligible within 7 days of delivery for damaged, defective, wrong, or missing items. Refunds for Razorpay orders are processed back to the original payment method after admin verification.
- Replacements: Free replacement requests can be submitted within 7 days of delivery from "My Orders".
- Support: Customers can submit a support ticket at /support for any order, delivery, or billing inquiry.
`;

// Rule-based fallback when Gemini API key is unavailable or unreachable
const buildFallbackReply = async ({ message, catalog, userOrders, isAuthenticated }) => {
    const q = message.toLowerCase();

    // 1. Personal order inquiry
    if (q.includes("order") || q.includes("track") || q.includes("status") || q.includes("where is my")) {
        if (!isAuthenticated) {
            return {
                reply: "Please sign in to your Grocify account so I can securely check your personal order status. Once signed in, visit My Orders or ask me again!",
                suggestedProducts: [],
            };
        }
        if (userOrders.length === 0) {
            return {
                reply: "I checked your account and you don't have any orders yet. Would you like recommendations on today's fresh groceries?",
                suggestedProducts: catalog.slice(0, 3),
            };
        }
        const latest = userOrders[0];
        return {
            reply: `Your latest order (#${String(latest._id).slice(-8)}) is currently "${latest.status}" (Total: ₹${latest.amount}, Payment: ${latest.paymentMethod}). You can manage cancellations, returns, or replacements in My Orders.`,
            suggestedProducts: [],
        };
    }

    // 2. Policy inquiries
    if (q.includes("cancel")) {
        return {
            reply: "You can cancel an order from 'My Orders' as long as its status is 'Order Placed' or 'Processing'. Prepaid Razorpay orders are automatically refunded upon cancellation.",
            suggestedProducts: [],
        };
    }
    if (q.includes("return") || q.includes("refund")) {
        return {
            reply: "Delivered orders are eligible for Return & Refund within 7 days of delivery if items are damaged, defective, or incorrect. Open 'My Orders' and click 'Return & Refund' on the order.",
            suggestedProducts: [],
        };
    }
    if (q.includes("replace")) {
        return {
            reply: "For damaged or wrong items, you can request a free replacement within 7 days of delivery from 'My Orders' -> 'Request Replacement'.",
            suggestedProducts: [],
        };
    }
    if (q.includes("deliver") || q.includes("shipping")) {
        return {
            reply: "Grocify offers fast 15-minute express doorstep delivery on in-stock vegetables, fruits, dairy, bakery, and pantry staples!",
            suggestedProducts: [],
        };
    }
    if (q.includes("support") || q.includes("help") || q.includes("ticket") || q.includes("complaint")) {
        return {
            reply: "You can create a support ticket anytime on the Support page (/support) and track responses from our team.",
            suggestedProducts: [],
        };
    }

    // 3. Product search & recommendations
    const terms = q.split(/\s+/).filter((w) => w.length > 2);
    const matched = catalog.filter((p) =>
        terms.some((t) => p.name.toLowerCase().includes(t) || p.category.toLowerCase().includes(t))
    );

    if (matched.length > 0) {
        const top = matched.slice(0, 3);
        const list = top.map((p) => `${p.name} (₹${p.offerPrice}, ${p.inStock && p.stock > 0 ? "In Stock" : "Out of Stock"})`).join(", ");
        return {
            reply: `Here is what I found in our catalog: ${list}.`,
            suggestedProducts: top,
        };
    }

    const inStockPicks = catalog.filter((p) => p.inStock && p.stock > 0).slice(0, 3);
    return {
        reply: "I'm your Grocify Assistant! Ask me about product availability, fresh recommendations, delivery info, cancellations, returns, or your order status.",
        suggestedProducts: inStockPicks,
    };
};

// AI Chat Endpoint : POST /api/ai/chat
export const chatWithAssistant = asyncHandler(async (req, res) => {
    const { message, history = [] } = req.body;
    if (!message || !String(message).trim()) {
        return res.status(400).json({ success: false, message: "Message is required" });
    }

    const userId = req.userId && req.userId !== "guest" ? req.userId : null;
    const isAuthenticated = Boolean(userId && mongoose.isValidObjectId(userId));

    // Fetch live catalog summary
    const catalog = mongoose.connection.readyState === 1
        ? await Product.find({}).select("name category price offerPrice inStock stock image").limit(40).lean()
        : [];

    // Fetch ONLY the authenticated user's own orders (strictly scoped by userId)
    const userOrders = (isAuthenticated && mongoose.connection.readyState === 1)
        ? await Order.find({ userId })
            .select("_id status amount paymentMethod paymentStatus createdAt items.name items.quantity")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
        : [];

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && !apiKey.includes("your_gemini")) {
        try {
            const catalogContext = catalog
                .map((p) => `- ${p.name} [${p.category}]: ₹${p.offerPrice} (MRP ₹${p.price}), Stock: ${p.inStock && p.stock > 0 ? `${p.stock} available` : "Out of stock"}`)
                .join("\n");

            const orderContext = isAuthenticated
                ? (userOrders.length > 0
                    ? userOrders.map((o) => `- Order #${String(o._id).slice(-8)}: Status=${o.status}, Total=₹${o.amount}, Method=${o.paymentMethod}, Items=${(o.items || []).map((i) => `${i.name}x${i.quantity}`).join(", ")}`).join("\n")
                    : "Customer is signed in but has no orders yet.")
                : "Visitor is NOT signed in. Do NOT share any order details; ask them to sign in first if they ask about personal orders.";

            const recentHistory = Array.isArray(history)
                ? history.slice(-6).map((h) => `${h.role === "user" ? "Customer" : "Grocify AI"}: ${h.text}`).join("\n")
                : "";

            const prompt = `You are Grocify AI, a helpful, concise grocery shopping & support assistant for Grocify.
Never invent products, prices, or order statuses that are not in the data below. Never expose or guess any other customer's information.

${POLICY_GUIDE}

Active Product Catalog:
${catalogContext || "Catalog currently empty."}

Authenticated Customer's Orders:
${orderContext}

Recent Conversation:
${recentHistory}

Customer Message: ${String(message).trim()}
Respond clearly in 2-4 sentences.`;

            const geminiRes = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { temperature: 0.4, maxOutputTokens: 300 },
                    }),
                }
            );

            const geminiData = await geminiRes.json();
            const aiText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

            if (geminiRes.ok && aiText) {
                const lower = String(message).toLowerCase();
                const suggestedProducts = catalog
                    .filter((p) => p.inStock && (lower.includes(p.category.toLowerCase()) || lower.split(/\s+/).some((w) => w.length > 3 && p.name.toLowerCase().includes(w))))
                    .slice(0, 3);

                return res.json({
                    success: true,
                    reply: aiText.trim(),
                    suggestedProducts,
                    source: "gemini",
                });
            }
        } catch (aiErr) {
            console.warn("[AI Service Fallback]:", aiErr.message);
        }
    }

    const fallback = await buildFallbackReply({
        message: String(message),
        catalog,
        userOrders,
        isAuthenticated,
    });

    return res.json({
        success: true,
        reply: fallback.reply,
        suggestedProducts: fallback.suggestedProducts,
        source: "fallback",
    });
});