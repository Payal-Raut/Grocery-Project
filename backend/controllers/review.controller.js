import mongoose from "mongoose";
import Review from "../models/review.model.js";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Get Reviews for a Product : GET /api/review/product/:id
export const getProductReviews = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return res.json({ success: true, reviews: [], ratingAverage: 0, ratingCount: 0 });
    }

    const reviews = await Review.find({ productId: id }).sort({ createdAt: -1 }).lean();
    const product = await Product.findById(id).select("ratingAverage ratingCount").lean();

    return res.json({
        success: true,
        reviews,
        ratingAverage: product?.ratingAverage || 0,
        ratingCount: product?.ratingCount || reviews.length,
    });
});

// Add or Update Product Review : POST /api/review/add
export const addOrUpdateReview = asyncHandler(async (req, res) => {
    const { productId, rating, comment } = req.body;
    const userId = req.userId;

    if (!productId || !mongoose.isValidObjectId(productId)) {
        return res.status(400).json({ success: false, message: "Valid productId is required" });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    if (!comment || !comment.trim()) {
        return res.status(400).json({ success: false, message: "Review comment is required" });
    }

    const user = await User.findById(userId).select("name").lean();
    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    // Check if user has purchased this product in a non-cancelled order
    const purchasedOrder = await Order.findOne({
        userId,
        status: { $ne: "Cancelled" },
        "items.product": { $in: [productId, new mongoose.Types.ObjectId(productId)] },
    }).select("_id").lean();

    const review = await Review.findOneAndUpdate(
        { productId, userId },
        {
            productId,
            userId,
            userName: user.name,
            rating: numericRating,
            comment: comment.trim(),
            isVerifiedPurchase: Boolean(purchasedOrder),
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Recalculate aggregate rating on Product
    const stats = await Review.aggregate([
        { $match: { productId: new mongoose.Types.ObjectId(productId) } },
        { $group: { _id: "$productId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    const ratingAverage = stats[0] ? Number(stats[0].avg.toFixed(1)) : numericRating;
    const ratingCount = stats[0] ? stats[0].count : 1;

    await Product.findByIdAndUpdate(productId, { ratingAverage, ratingCount });

    return res.status(201).json({
        success: true,
        message: "Review saved successfully",
        review,
        ratingAverage,
        ratingCount,
    });
});