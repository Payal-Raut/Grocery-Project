import express from 'express';
import {
    createTicket,
    getMyTickets,
    getAllTickets,
    replyToTicket,
} from '../controllers/ticket.controller.js';
import { optionalAuthUser } from '../middlewares/auth.middleware.js';
import authSeller from '../middlewares/authSeller.middleware.js';

const ticketRouter = express.Router();

// Customer routes
ticketRouter.post('/create', optionalAuthUser, createTicket);
ticketRouter.get('/my-tickets', optionalAuthUser, getMyTickets);

// Admin / Seller routes
ticketRouter.get('/seller/list', authSeller, getAllTickets);
ticketRouter.patch('/seller/reply/:id', authSeller, replyToTicket);

export default ticketRouter;