import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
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

    // 1. Check if an account exists in MongoDB
    let user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (user) {
        // Enforce role authorization
        if (user.role !== 'seller' && user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Forbidden: Account is not authorized as seller or admin" });
        }

        // Verify password with bcrypt
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }
    } else {
        // 2. Fallback bootstrap: If no DB record exists yet, verify against environment seed credentials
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
                // If database is offline, create in-memory principal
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