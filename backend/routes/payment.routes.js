import express from 'express';
import {
    createPaymentOrder,
    verifyPayment,
    getRazorpayKey
} from '../controllers/payment.controller.js';

const paymentRouter = express.Router();

paymentRouter.post('/create-order', createPaymentOrder);
paymentRouter.post('/verify', verifyPayment);
paymentRouter.get('/key', getRazorpayKey);

export default paymentRouter;