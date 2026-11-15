import express from 'express';
import {
    placeOrder,
    getUserOrders,
    getAllOrders,
    updateOrderStatus
} from '../controllers/order.controller.js';
import { authUser, optionalAuthUser } from '../middlewares/auth.middleware.js';
import authSeller from '../middlewares/authSeller.middleware.js';

const orderRouter = express.Router();

// Order creation supports guest checkout; viewing orders strictly requires authentication
orderRouter.post('/create', optionalAuthUser, placeOrder);
orderRouter.get('/user', authUser, getUserOrders);

// Seller order routes
orderRouter.get('/seller/list', authSeller, getAllOrders);
orderRouter.patch('/status/:id', authSeller, updateOrderStatus);

export default orderRouter;