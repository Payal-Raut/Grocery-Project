import express from 'express';
import {
    addProduct,
    getProducts,
    getProduct,
    updateProduct,
    changeStock,
    deleteProduct
} from '../controllers/product.controller.js';
import authSeller from '../middlewares/authSeller.middleware.js';
import upload from '../middlewares/upload.middleware.js';

const productRouter = express.Router();

// Public routes
productRouter.get('/list', getProducts);
productRouter.get('/:id', getProduct);

// Protected seller routes (supports multi-image upload up to 4 images)
productRouter.post('/add', authSeller, upload.array('images', 4), addProduct);
productRouter.put('/update/:id', authSeller, upload.array('images', 4), updateProduct);
productRouter.patch('/stock/:id', authSeller, changeStock);
productRouter.delete('/:id', authSeller, deleteProduct);

export default productRouter;