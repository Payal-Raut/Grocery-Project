import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import Ticket from "../models/ticket.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Login Seller : POST /api/seller/login
export const loginSeller = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const expectedEnvEmail = (process.env.SELLER_EMAIL || "admin@grocery.com").toLowerCase().trim();
    const expectedEnvPassword = process.env.SELLER_PASSWORD || "payal123";

    let user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (user) {
        if (user.role !== 'seller' && user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Forbidden: Account is not authorized as seller or admin" });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }
    } else {
        if (normalizedEmail === expectedEnvEmail && password === expectedEnvPassword) {
            const hashedPassword = await bcrypt.hash(password, 10);
            try {
                user = await User.create({
                    name: "Grocify Store Admin",
                    email: normalizedEmail,
                    password: hashedPassword,
                    role: "admin",
                });
            } catch {
                user = { _id: "admin_seed", email: normalizedEmail, role: "admin", name: "Grocify Store Admin" };
            }
        } else {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }
    }

    const token = jwt.sign(
        { id: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'grocify_jwt_secret_key_2026',
        { expiresIn: "7d" }
    );

    res.cookie("sellerToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
        success: true,
        message: "Seller logged in successfully",
        seller: { id: user._id, email: user.email, role: user.role, name: user.name || "Store Admin" }
    });
});

// Seller isAuth : GET /api/seller/is-auth
export const isSellerAuth = asyncHandler(async (req, res) => {
    const { sellerToken } = req.cookies || {};
    if (!sellerToken) {
        return res.json({ success: true, isSeller: false });
    }

    try {
        const secret = process.env.JWT_SECRET || 'grocify_jwt_secret_key_2026';
        const tokenDecode = jwt.verify(sellerToken, secret);

        if (tokenDecode && (tokenDecode.role === 'seller' || tokenDecode.role === 'admin')) {
            return res.json({ success: true, isSeller: true, seller: tokenDecode });
        }
        return res.json({ success: true, isSeller: false });
    } catch {
        return res.json({ success: true, isSeller: false });
    }
});

// Logout Seller : GET /api/seller/logout
export const logoutSeller = asyncHandler(async (req, res) => {
    res.clearCookie("sellerToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });
    return res.json({ success: true, message: "Seller logged out successfully" });
});

// Store Analytics Dashboard : GET /api/seller/analytics
export const getAnalytics = asyncHandler(async (req, res) => {
    const [orders, products, customerCount, openTickets] = await Promise.all([
        Order.find({}).sort({ createdAt: -1 }).lean(),
        Product.find({}).lean(),
        User.countDocuments({ role: 'user' }),
        Ticket.countDocuments({ status: { $in: ['Open', 'In Progress'] } }).catch(() => 0),
    ]);

    const activeOrders = orders.filter((o) => o.status !== "Cancelled");
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const deliveredOrders = orders.filter((o) => o.status === "Delivered").length;
    const cancelledOrders = orders.filter((o) => o.status === "Cancelled").length;
    const pendingRequests = orders.filter(
        (o) => o.returnRequest?.status === "Requested" || o.replacementRequest?.status === "Requested"
    ).length;

    const lowStockProducts = products.filter((p) => (p.stock ?? 25) <= 5 || p.inStock === false);

    // Category distribution
    const categoryStats = {};
    products.forEach((p) => {
        const cat = p.category || "other";
        categoryStats[cat] = (categoryStats[cat] || 0) + 1;
    });

    return res.json({
        success: true,
        analytics: {
            totalRevenue,
            totalOrders: orders.length,
            activeOrdersCount: activeOrders.length,
            deliveredOrders,
            cancelledOrders,
            pendingRequests,
            openTickets,
            totalCustomers: customerCount,
            totalProducts: products.length,
            lowStockProducts,
            categoryStats,
            recentOrders: orders.slice(0, 5),
        },
    });
});

// List Customers : GET /api/seller/customers
export const getCustomers = asyncHandler(async (req, res) => {
    const users = await User.find({ role: 'user' })
        .select("-password -verificationToken -resetPasswordToken")
        .sort({ createdAt: -1 })
        .lean();

    const orderAgg = await Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        {
            $group: {
                _id: { $toString: "$userId" },
                orderCount: { $sum: 1 },
                totalSpent: { $sum: "$amount" },
                lastOrderAt: { $max: "$createdAt" },
            },
        },
    ]);

    const aggMap = new Map(orderAgg.map((a) => [a._id, a]));

    const customers = users.map((u) => {
        const stats = aggMap.get(String(u._id)) || { orderCount: 0, totalSpent: 0, lastOrderAt: null };
        return {
            ...u,
            orderCount: stats.orderCount,
            totalSpent: stats.totalSpent,
            lastOrderAt: stats.lastOrderAt,
        };
    });

    return res.json({ success: true, customers });
});

// Get Customer Order History : GET /api/seller/customers/:id/orders
export const getCustomerOrders = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const orders = await Order.find({ userId: { $in: [id, String(id)] } }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, orders });
});

// Toggle Customer Active Status : PATCH /api/seller/customers/:id/status
export const toggleCustomerStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const user = await User.findOne({ _id: id, role: 'user' }).select("-password");
    if (!user) {
        return res.status(404).json({ success: false, message: "Customer not found" });
    }

    user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    await user.save();

    return res.json({
        success: true,
        message: `Customer account ${user.isActive ? "activated" : "suspended"}`,
        customer: user,
    });
});