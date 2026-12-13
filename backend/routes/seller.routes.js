import express from 'express';
import {
    isSellerAuth,
    loginSeller,
    logoutSeller,
    getAnalytics,
    getCustomers,
    getCustomerOrders,
    toggleCustomerStatus,
} from '../controllers/seller.controller.js';
import authSeller from '../middlewares/authSeller.middleware.js';
import { authRateLimiter } from '../middlewares/security.middleware.js';

const sellerRouter = express.Router();

sellerRouter.post('/login', authRateLimiter, loginSeller);
sellerRouter.get('/is-auth', isSellerAuth);
sellerRouter.get('/logout', logoutSeller);

// Protected Admin Analytics & Customer Management
sellerRouter.get('/analytics', authSeller, getAnalytics);
sellerRouter.get('/customers', authSeller, getCustomers);
sellerRouter.get('/customers/:id/orders', authSeller, getCustomerOrders);
sellerRouter.patch('/customers/:id/status', authSeller, toggleCustomerStatus);

export default sellerRouter;