import {
    isAuth,
    loginUser,
    logoutUser,
    registerUser,
    verifyEmail,
    forgotPassword,
    resetPassword,
    updateProfile,
    syncCart,
    getWishlist,
    toggleWishlist,
} from "../controllers/user.controller.js";
import { Router } from "express";
import authUser from "../middlewares/auth.middleware.js";
import { authRateLimiter } from "../middlewares/security.middleware.js";

const userRouter = Router();

userRouter.post('/register', authRateLimiter, registerUser);
userRouter.post('/login', authRateLimiter, loginUser);
userRouter.post('/verify-email', verifyEmail);
userRouter.post('/forgot-password', authRateLimiter, forgotPassword);
userRouter.post('/reset-password', authRateLimiter, resetPassword);
userRouter.get('/is-auth', isAuth);
userRouter.get('/logout', authUser, logoutUser);

// Protected account routes
userRouter.put('/profile', authUser, updateProfile);
userRouter.post('/cart/sync', authUser, syncCart);
userRouter.get('/wishlist', authUser, getWishlist);
userRouter.post('/wishlist/toggle', authUser, toggleWishlist);

export default userRouter;