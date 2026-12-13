import express from 'express';
import { getProductReviews, addOrUpdateReview } from '../controllers/review.controller.js';
import authUser from '../middlewares/auth.middleware.js';

const reviewRouter = express.Router();

reviewRouter.get('/product/:id', getProductReviews);
reviewRouter.post('/add', authUser, addOrUpdateReview);

export default reviewRouter;