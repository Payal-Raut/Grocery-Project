import express from 'express';
import {
    placeOrder,
    getUserOrders,
    cancelOrder,
    requestReturn,
    requestReplacement,
    getAllOrders,
    updateOrderStatus,
    reviewReturnRequest,
    reviewReplacementRequest,
} from '../controllers/order.controller.js';
import { authUser, optionalAuthUser } from '../middlewares/auth.middleware.js';
import authSeller from '../middlewares/authSeller.middleware.js';
import upload from '../middlewares/upload.middleware.js';

const orderRouter = express.Router();

// Customer routes
orderRouter.post('/create', optionalAuthUser, placeOrder);
orderRouter.get('/user', authUser, getUserOrders);
orderRouter.post('/cancel/:id', authUser, cancelOrder);
orderRouter.post('/return/:id', authUser, upload.array('evidence', 4), requestReturn);
orderRouter.post('/replace/:id', authUser, upload.array('evidence', 4), requestReplacement);

// Seller / Admin routes
orderRouter.get('/seller/list', authSeller, getAllOrders);
orderRouter.patch('/status/:id', authSeller, updateOrderStatus);
orderRouter.patch('/seller/return-review/:id', authSeller, reviewReturnRequest);
orderRouter.patch('/seller/replace-review/:id', authSeller, reviewReplacementRequest);

export default orderRouter;