import express from 'express';
import { chatWithAssistant } from '../controllers/ai.controller.js';
import { optionalAuthUser } from '../middlewares/auth.middleware.js';
import { rateLimiter } from '../middlewares/security.middleware.js';

const aiRouter = express.Router();

const chatLimiter = rateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 40,
    message: "Too many chat requests. Please wait a few minutes.",
});

aiRouter.post('/chat', chatLimiter, optionalAuthUser, chatWithAssistant);

export default aiRouter;