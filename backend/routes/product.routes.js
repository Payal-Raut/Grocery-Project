import express from 'express';
import {
    addProduct,
    getProducts,
    getTrendingProducts,
    getProductRecommendations,
    getProduct,
    updateProduct,
    changeStock,
    deleteProduct,
} from '../controllers/product.controller.js';
import { optionalAuthUser } from '../middlewares/auth.middleware.js';
import authSeller from '../middlewares/authSeller.middleware.js';
import upload from '../middlewares/upload.middleware.js';

const productRouter = express.Router();

// Public routes (specific routes MUST come before '/:id')
productRouter.get('/list', getProducts);
productRouter.get('/trending', optionalAuthUser, getTrendingProducts);
productRouter.get('/recommendations/:id', getProductRecommendations);
productRouter.get('/:id', getProduct);

// Protected seller routes
productRouter.post('/add', authSeller, upload.array('images', 4), addProduct);
productRouter.put('/update/:id', authSeller, upload.array('images', 4), updateProduct);
productRouter.patch('/stock/:id', authSeller, changeStock);
productRouter.delete('/:id', authSeller, deleteProduct);

export default productRouter;