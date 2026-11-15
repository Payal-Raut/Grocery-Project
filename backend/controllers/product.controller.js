import { asyncHandler } from "../utils/asyncHandler.js";
import Product from "../models/product.model.js";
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

    // Process uploaded images via Cloudinary if files were sent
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

    // Fallback if image URLs were passed as string/array or if uploads weren't provided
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
    if (updateData.stock !== undefined) {
        updateData.stock = Number(updateData.stock);
        if (updateData.stock <= 0) {
            updateData.inStock = false;
        } else if (updateData.inStock === undefined) {
            updateData.inStock = true;
        }
    }

    // Upload newly attached replacement images if provided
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