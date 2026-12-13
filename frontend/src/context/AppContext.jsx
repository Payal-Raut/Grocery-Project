import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { dummyProducts } from "../assets/assets";
import { toast } from "react-hot-toast";
import { authApi, productApi } from "../api";

export const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
    const currency = import.meta.env.VITE_CURRENCY || '₹';
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [isSeller, setIsSeller] = useState(false);
    const [showUserLogin, setShowUserLogin] = useState(false);
    const [products, setProducts] = useState([]);
    const [wishlist, setWishlist] = useState([]);
    const [cartItems, setCartItems] = useState(() => {
        try {
            const saved = localStorage.getItem('grocify_items') || localStorage.getItem('greencart_items');
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });
    const [searchQuery, setSearchQuery] = useState("");

    // Sync cart with localStorage and backend DB when logged in
    useEffect(() => {
        try {
            localStorage.setItem('grocify_items', JSON.stringify(cartItems));
        } catch (e) {
            console.error("Failed to save cart to localStorage", e);
        }
        if (user) {
            authApi.syncCart(cartItems).catch(() => null);
        }
    }, [cartItems, user]);

    // Check existing sessions on mount
    useEffect(() => {
        const verifySession = async () => {
            try {
                const userRes = await authApi.checkAuth().catch(() => null);
                if (userRes && userRes.success && userRes.user) {
                    setUser(userRes.user);
                    if (userRes.user.cartItems && Object.keys(userRes.user.cartItems).length > 0) {
                        setCartItems((prev) => ({ ...userRes.user.cartItems, ...prev }));
                    }
                }
            } catch {
                // Session not active
            }

            try {
                const sellerRes = await authApi.checkSellerAuth().catch(() => null);
                if (sellerRes && sellerRes.success && sellerRes.isSeller) {
                    setIsSeller(true);
                }
            } catch {
                // Seller session not active
            }
        };

        verifySession();
    }, []);

    // Load wishlist when user changes
    useEffect(() => {
        if (!user) {
            setWishlist([]);
            return;
        }
        authApi.getWishlist()
            .then((res) => {
                if (res?.success && Array.isArray(res.wishlist)) {
                    setWishlist(res.wishlist);
                }
            })
            .catch(() => null);
    }, [user]);

    const toggleWishlist = async (productId) => {
        if (!user) {
            toast.error("Please sign in to save items to your wishlist");
            setShowUserLogin(true);
            return;
        }
        try {
            const res = await authApi.toggleWishlist(productId);
            if (res.success && Array.isArray(res.wishlist)) {
                setWishlist(res.wishlist);
                toast.success(res.added ? "Saved to wishlist" : "Removed from wishlist");
            }
        } catch (err) {
            toast.error(err.message || "Unable to update wishlist");
        }
    };

    const isInWishlist = (productId) => wishlist.some((item) => (item._id || item) === productId);

    const addToCart = (itemId) => {
        if (!itemId) return;
        const targetProduct = products.find((p) => p._id === itemId);
        if (targetProduct && (targetProduct.inStock === false || (targetProduct.stock !== undefined && targetProduct.stock <= 0))) {
            toast.error("Sorry, this item is out of stock!");
            return;
        }

        const cartData = structuredClone(cartItems);
        const currentQty = cartData[itemId] || 0;
        if (targetProduct && targetProduct.stock !== undefined && currentQty >= targetProduct.stock) {
            toast.error(`Only ${targetProduct.stock} unit(s) available in stock!`);
            return;
        }

        cartData[itemId] = (cartData[itemId] || 0) + 1;
        setCartItems(cartData);
        toast.success("Added to basket");
    };

    const decrementStock = (orderedItems) => {
        if (!Array.isArray(orderedItems)) return;
        setProducts((prev) =>
            prev.map((prod) => {
                const match = orderedItems.find(
                    (item) => item.product === prod._id || item._id === prod._id
                );
                if (match) {
                    const currentStock = prod.stock !== undefined ? prod.stock : 25;
                    const newStock = Math.max(0, currentStock - (match.quantity || 1));
                    return {
                        ...prod,
                        stock: newStock,
                        inStock: newStock > 0,
                    };
                }
                return prod;
            })
        );
    };

    const updateCartItem = (itemId, quantity) => {
        if (!itemId) return;
        const cartData = structuredClone(cartItems);
        if (quantity <= 0) {
            delete cartData[itemId];
        } else {
            cartData[itemId] = quantity;
        }
        setCartItems(cartData);
        toast.success("Basket updated");
    };

    const removeFromCart = (itemId) => {
        if (!itemId) return;
        const cartData = structuredClone(cartItems);
        if (cartData[itemId]) {
            cartData[itemId] -= 1;
            if (cartData[itemId] === 0) {
                delete cartData[itemId];
            }
        }
        setCartItems(cartData);
        toast.success("Removed from basket");
    };

    const fetchProducts = useCallback(async () => {
        try {
            const data = await productApi.getAll().catch(() => null);
            if (data && data.success && Array.isArray(data.products) && data.products.length > 0) {
                setProducts(data.products);
                return;
            }
            setProducts(dummyProducts);
        } catch (error) {
            console.warn("Using fallback dummy products:", error);
            setProducts(dummyProducts);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const getCartCount = () => {
        let totalCount = 0;
        for (const item in cartItems) {
            if (cartItems[item] > 0) totalCount += cartItems[item];
        }
        return totalCount;
    };

    const getCartAmount = () => {
        let totalAmount = 0;
        for (const item in cartItems) {
            const itemInfo = products.find((product) => product._id === item);
            if (itemInfo && cartItems[item] > 0) {
                const price = typeof itemInfo.offerPrice === 'number' ? itemInfo.offerPrice : Number(itemInfo.offerPrice) || 0;
                totalAmount += price * cartItems[item];
            }
        }
        return Math.floor(totalAmount);
    };

    const value = {
        backendUrl,
        navigate,
        getCartCount,
        getCartAmount,
        user,
        setUser,
        isSeller,
        setIsSeller,
        currency,
        showUserLogin,
        setShowUserLogin,
        products,
        setProducts,
        fetchProducts,
        cartItems,
        setCartItems,
        addToCart,
        decrementStock,
        updateCartItem,
        removeFromCart,
        searchQuery,
        setSearchQuery,
        wishlist,
        toggleWishlist,
        isInWishlist,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => {
    return useContext(AppContext);
};