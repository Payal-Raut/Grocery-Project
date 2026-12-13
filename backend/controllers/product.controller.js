import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";
import { uploadToCloudinary } from "../configs/cloudinary.js";

// Add Product : POST /api/product/add
export const addProduct = asyncHandler(async (req, res) => {
    const { name, price, offerPrice, description, category, inStock, stock } = req.body;

    if (!name || price === undefined || offerPrice === undefined || !category) {
        return res.status(400).json({
            success: false,
            message: "Name, price, offerPrice, and category are required",
        });
    }

    const imageUrls = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        for (const file of req.files) {
            try {
                const url = await uploadToCloudinary(file.buffer);
                imageUrls.push(url);
            } catch (uploadErr) {
                console.warn("[Cloudinary Upload Note]:", uploadErr.message);
            }
        }
    }

    if (imageUrls.length === 0) {
        if (req.body.image) {
            if (Array.isArray(req.body.image)) imageUrls.push(...req.body.image);
            else imageUrls.push(req.body.image);
        } else {
            imageUrls.push("https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80");
        }
    }

    const descArray = Array.isArray(description)
        ? description
        : typeof description === "string"
            ? description.split("\n").filter(Boolean)
            : [];

    const stockQty = stock !== undefined ? Number(stock) : 25;

    const product = await Product.create({
        name,
        price: Number(price),
        offerPrice: Number(offerPrice),
        description: descArray,
        category: category.toLowerCase().trim(),
        image: imageUrls,
        stock: stockQty,
        inStock: inStock !== undefined ? Boolean(inStock) : stockQty > 0,
    });

    return res.status(201).json({
        success: true,
        message: "Product added successfully",
        product,
    });
});

// Get Products : GET /api/product/list
export const getProducts = asyncHandler(async (req, res) => {
    const { category, search } = req.query;
    const filter = {};

    if (category) {
        filter.category = category.toLowerCase().trim();
    }

    if (search) {
        filter.name = { $regex: search, $options: "i" };
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();

    return res.json({
        success: true,
        count: products.length,
        products,
    });
});

// Get Best Sellers & Personalized Recommendations : GET /api/product/trending
export const getTrendingProducts = asyncHandler(async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
        return res.json({ success: true, bestSellers: [], personalized: [] });
    }

    // 1. Best Sellers by total units sold in non-cancelled orders
    const salesAgg = await Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $unwind: "$items" },
        { $group: { _id: { $toString: "$items.product" }, totalSold: { $sum: "$items.quantity" } } },
        { $sort: { totalSold: -1 } },
        { $limit: 12 },
    ]).catch(() => []);

    const soldIds = salesAgg.map((s) => s._id).filter((id) => mongoose.isValidObjectId(id));
    let bestSellers = soldIds.length > 0
        ? await Product.find({ _id: { $in: soldIds }, inStock: true }).lean()
        : [];

    if (bestSellers.length < 8) {
        const extra = await Product.find({
            _id: { $nin: bestSellers.map((p) => p._id) },
            inStock: true,
        }).sort({ createdAt: -1 }).limit(8 - bestSellers.length).lean();
        bestSellers = [...bestSellers, ...extra];
    }

    // 2. Personalized recommendations from authenticated user's purchase history
    let personalized = [];
    if (req.userId && req.userId !== "guest" && mongoose.isValidObjectId(req.userId)) {
        const userOrders = await Order.find({ userId: req.userId, status: { $ne: "Cancelled" } })
            .select("items.product")
            .sort({ createdAt: -1 })
            .limit(10)
            .lean();

        const boughtIds = new Set();
        userOrders.forEach((o) => (o.items || []).forEach((i) => {
            const pid = String(i.product?._id || i.product || "");
            if (mongoose.isValidObjectId(pid)) boughtIds.add(pid);
        }));

        if (boughtIds.size > 0) {
            const boughtProds = await Product.find({ _id: { $in: Array.from(boughtIds) } }).select("category").lean();
            const favCategories = [...new Set(boughtProds.map((p) => p.category))];

            personalized = await Product.find({
                category: { $in: favCategories },
                _id: { $nin: Array.from(boughtIds) },
                inStock: true,
            }).limit(6).lean();
        }
    }

    return res.json({
        success: true,
        bestSellers,
        personalized,
    });
});

// Get Product Recommendations (Related & Frequently Bought Together) : GET /api/product/recommendations/:id
export const getProductRecommendations = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await Product.findById(id).lean();

    if (!product) {
        return res.status(404).json({ success: false, message: "Product not found" });
    }

    // 1. Related products in the same category
    const related = await Product.find({
        category: product.category,
        _id: { $ne: product._id },
        inStock: true,
    }).limit(6).lean();

    // 2. Frequently Bought Together via order co-occurrence
    const coOrders = await Order.find({
        status: { $ne: "Cancelled" },
        "items.product": { $in: [product._id, String(product._id)] },
    }).select("items.product").limit(50).lean().catch(() => []);

    const freqMap = new Map();
    coOrders.forEach((order) => {
        (order.items || []).forEach((item) => {
            const pid = String(item.product?._id || item.product || "");
            if (pid && pid !== String(product._id) && mongoose.isValidObjectId(pid)) {
                freqMap.set(pid, (freqMap.get(pid) || 0) + 1);
            }
        });
    });

    const topCoIds = Array.from(freqMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([pid]) => pid);

    let frequentlyBoughtTogether = topCoIds.length > 0
        ? await Product.find({ _id: { $in: topCoIds }, inStock: true }).lean()
        : [];

    // Fallback to complementary items from other categories if order co-occurrence is sparse
    if (frequentlyBoughtTogether.length < 4) {
        const excludeIds = [product._id, ...frequentlyBoughtTogether.map((p) => p._id)];
        const fallbackComplementary = await Product.find({
            _id: { $nin: excludeIds },
            category: { $ne: product.category },
            inStock: true,
        }).limit(4 - frequentlyBoughtTogether.length).lean();
        frequentlyBoughtTogether = [...frequentlyBoughtTogether, ...fallbackComplementary];
    }

    return res.json({
        success: true,
        related,
        frequentlyBoughtTogether,
    });
});

// Get Product by ID : GET /api/product/:id
export const getProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await Product.findById(id).lean();

    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found",
        });
    }

    return res.json({
        success: true,
        product,
    });
});

// Update Product : PUT /api/product/update/:id
export const updateProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.price !== undefined) updateData.price = Number(updateData.price);
    if (updateData.offerPrice !== undefined) updateData.offerPrice = Number(updateData.offerPrice);
    if (updateData.category) updateData.category = updateData.category.toLowerCase().trim();
    if (updateData.description && typeof updateData.description === "string") {
        updateData.description = updateData.description.split("\n").filter(Boolean);
    }
    if (updateData.stock !== undefined) {
        updateData.stock = Number(updateData.stock);
        if (updateData.stock <= 0) {
            updateData.inStock = false;
        } else if (updateData.inStock === undefined) {
            updateData.inStock = true;
        }
    }

    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        const newUrls = [];
        for (const file of req.files) {
            try {
                const url = await uploadToCloudinary(file.buffer);
                newUrls.push(url);
            } catch (err) {
                console.warn("[Cloudinary Update Note]:", err.message);
            }
        }
        if (newUrls.length > 0) {
            updateData.image = newUrls;
        }
    }

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true });

    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found",
        });
    }

    return res.json({
        success: true,
        message: "Product updated successfully",
        product,
    });
});

// Toggle / Change Product inStock : PATCH /api/product/stock/:id
export const changeStock = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found",
        });
    }

    product.inStock = req.body.inStock !== undefined ? Boolean(req.body.inStock) : !product.inStock;
    await product.save();

    return res.json({
        success: true,
        message: `Product stock updated to ${product.inStock ? "In Stock" : "Out of Stock"}`,
        product,
    });
});

// Delete Product : DELETE /api/product/:id
export const deleteProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found",
        });
    }

    return res.json({
        success: true,
        message: "Product deleted successfully",
    });
});