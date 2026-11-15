import jwt from "jsonwebtoken";

const authSeller = async (req, res, next) => {
    const { sellerToken } = req.cookies || {};

    if (!sellerToken) {
        return res.status(401).json({ success: false, message: "Unauthorized: No seller token provided" });
    }

    try {
        const secret = process.env.JWT_SECRET || 'grocify_jwt_secret_key_2026';
        const tokenDecode = jwt.verify(sellerToken, secret);

        if (tokenDecode && (tokenDecode.role === 'seller' || tokenDecode.role === 'admin')) {
            req.seller = tokenDecode;
            next();
        } else {
            return res.status(403).json({ success: false, message: "Forbidden: Not authorized as seller or admin" });
        }
    } catch (error) {
        return res.status(401).json({ success: false, message: "Unauthorized: Invalid or expired token" });
    }
};

export default authSeller;