import crypto from "crypto";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    sendVerificationEmail,
    sendWelcomeEmail,
    sendPasswordResetEmail,
} from "../services/email.service.js";

const getJwtSecret = () => process.env.JWT_SECRET || "greencart_jwt_secret";

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
});

// Register User: POST /api/user/register
export const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (password.length < 6) {
        return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
        return res.status(409).json({ success: false, message: "User with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const rawVerifyToken = crypto.randomBytes(32).toString("hex");
    const hashedVerifyToken = crypto.createHash("sha256").update(rawVerifyToken).digest("hex");

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        verificationToken: hashedVerifyToken,
        verificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const token = jwt.sign({ id: user._id }, getJwtSecret(), { expiresIn: "7d" });
    res.cookie("token", token, cookieOptions());

    Promise.allSettled([
        sendVerificationEmail(user, rawVerifyToken),
        sendWelcomeEmail(user),
    ]).catch(() => null);

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.verificationToken;
    delete userObj.resetPasswordToken;

    return res.status(201).json({
        success: true,
        message: "User registered successfully! Check your inbox to verify your email.",
        user: userObj,
    });
});

// Login User : POST /api/user/login
export const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.isActive === false) {
        return res.status(403).json({ success: false, message: "This account has been suspended. Contact support." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id }, getJwtSecret(), { expiresIn: "7d" });
    res.cookie("token", token, cookieOptions());

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.verificationToken;
    delete userObj.resetPasswordToken;

    return res.status(200).json({
        success: true,
        message: "User logged in successfully",
        user: userObj,
    });
});

// Update User Profile : PUT /api/user/profile
export const updateProfile = asyncHandler(async (req, res) => {
    const { name, phone } = req.body;
    const update = {};
    if (name && name.trim()) update.name = name.trim();
    if (phone !== undefined) update.phone = String(phone).trim();

    const user = await User.findByIdAndUpdate(req.userId, update, { new: true })
        .select("-password -verificationToken -resetPasswordToken")
        .lean();

    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.json({ success: true, message: "Profile updated", user });
});

// Sync Cart Items : POST /api/user/cart/sync
export const syncCart = asyncHandler(async (req, res) => {
    const { cartItems } = req.body;
    if (!cartItems || typeof cartItems !== "object") {
        return res.status(400).json({ success: false, message: "Invalid cartItems payload" });
    }

    const user = await User.findByIdAndUpdate(
        req.userId,
        { cartItems },
        { new: true }
    ).select("cartItems").lean();

    return res.json({ success: true, cartItems: user?.cartItems || {} });
});

// Get Wishlist : GET /api/user/wishlist
export const getWishlist = asyncHandler(async (req, res) => {
    const user = await User.findById(req.userId).populate("wishlist").lean();
    return res.json({
        success: true,
        wishlist: (user?.wishlist || []).filter(Boolean),
    });
});

// Toggle Wishlist Item : POST /api/user/wishlist/toggle
export const toggleWishlist = asyncHandler(async (req, res) => {
    const { productId } = req.body;
    if (!productId || !mongoose.isValidObjectId(productId)) {
        return res.status(400).json({ success: false, message: "Valid productId is required" });
    }

    const user = await User.findById(req.userId);
    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    const exists = (user.wishlist || []).some((id) => String(id) === String(productId));
    if (exists) {
        user.wishlist = user.wishlist.filter((id) => String(id) !== String(productId));
    } else {
        user.wishlist.push(productId);
    }

    await user.save();

    const populated = await User.findById(req.userId).populate("wishlist").lean();
    return res.json({
        success: true,
        added: !exists,
        wishlist: (populated?.wishlist || []).filter(Boolean),
    });
});

// Verify Email : POST /api/user/verify-email
export const verifyEmail = asyncHandler(async (req, res) => {
    const token = req.body?.token || req.query?.token;
    if (!token) {
        return res.status(400).json({ success: false, message: "Verification token is required" });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
        verificationToken: hashedToken,
        verificationTokenExpires: { $gt: new Date() },
    });

    if (!user) {
        return res.status(400).json({ success: false, message: "Invalid or expired verification link" });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    return res.json({ success: true, message: "Email verified successfully!" });
});

// Forgot Password : POST /api/user/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (user) {
        const rawToken = crypto.randomBytes(32).toString("hex");
        user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();

        sendPasswordResetEmail(user, rawToken).catch(() => null);
    }

    return res.json({
        success: true,
        message: "If an account exists for that email, a password reset link has been sent.",
    });
});

// Reset Password : POST /api/user/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
    const { token, password } = req.body;
    if (!token || !password) {
        return res.status(400).json({ success: false, message: "Token and new password are required" });
    }

    if (password.length < 6) {
        return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
        return res.status(400).json({ success: false, message: "Invalid or expired password reset link" });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({ success: true, message: "Password reset successful. You can now sign in." });
});

// Check Auth : GET /api/user/is-auth
export const isAuth = asyncHandler(async (req, res) => {
    const { token } = req.cookies || {};
    if (!token) {
        return res.json({ success: true, isAuth: false, user: null });
    }
    try {
        const tokenDecode = jwt.verify(token, getJwtSecret());
        if (!tokenDecode || !tokenDecode.id) {
            return res.json({ success: true, isAuth: false, user: null });
        }
        const user = await User.findById(tokenDecode.id).select('-password -verificationToken -resetPasswordToken').lean();
        if (!user || user.isActive === false) {
            return res.json({ success: true, isAuth: false, user: null });
        }
        return res.json({ success: true, isAuth: true, user });
    } catch {
        return res.json({ success: true, isAuth: false, user: null });
    }
});

// Logout User : GET /api/user/logout
export const logoutUser = asyncHandler(async (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });
    return res.json({ success: true, message: "User logged out successfully" });
});