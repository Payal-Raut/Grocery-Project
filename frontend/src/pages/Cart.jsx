import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';

import { toast } from 'react-hot-toast';
import { orderApi, addressApi } from '../api';
import PaymentModal from '../components/PaymentModal';

const Cart = () => {

    const { products, currency, cartItems, setCartItems, removeFromCart, getCartCount, updateCartItem, navigate, getCartAmount, decrementStock, user } = useAppContext();

    const [cartArray, setCartArray] = useState([]);
    const [addressList, setAddressList] = useState([]);
    const [selectedAddress, setSelectedAddress] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [submitting, setSubmitting] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    useEffect(() => {
        const fetchAddresses = async () => {
            try {
                const res = await addressApi.getAddresses().catch(() => null);
                let apiAddresses = [];
                if (res && res.success && Array.isArray(res.addresses)) {
                    apiAddresses = res.addresses;
                }

                const localRaw = localStorage.getItem('grocify_saved_addresses');
                const localSaved = localRaw ? JSON.parse(localRaw) : [];

                const combined = [...apiAddresses, ...localSaved];

                if (combined.length > 0) {
                    setAddressList(combined);
                    setSelectedAddress(combined.find(a => a.isDefault) || combined[0]);
                } else {
                    setAddressList([]);
                    setSelectedAddress(null);
                }
            } catch {
                setAddressList([]);
            }
        };

        fetchAddresses();
    }, []);

    useEffect(() => {
        if (products && products.length > 0 && cartItems) {
            const tempArray = [];
            for (const key in cartItems) {
                const product = products.find((item) => item._id === key);
                if (product && cartItems[key] > 0) {
                    tempArray.push({
                        ...product,
                        quantity: cartItems[key]
                    });
                }
            }
            setCartArray(tempArray);
        } else {
            setCartArray([]);
        }
    }, [products, cartItems]);

    const cartCount = getCartCount();
    const cartAmount = getCartAmount();
    const taxAmount = Math.round(cartAmount * 0.02);
    const totalAmount = cartAmount + taxAmount;

    const executeOrderPlacement = async ({ paymentMethodOverride, isPaid = false, transactionId = '', razorpayOrderId = '' }) => {
        if (!selectedAddress) {
            toast.error("Please add and select a delivery address");
            navigate('/add-address');
            return;
        }

        setSubmitting(true);
        const orderData = {
            items: cartArray.map((item) => ({
                product: item._id,
                name: item.name,
                price: item.offerPrice || item.price,
                image: item.image,
                quantity: item.quantity,
            })),
            amount: totalAmount,
            address: selectedAddress,
            paymentMethod: paymentMethodOverride || paymentMethod,
            isPaid,
            transactionId,
            razorpayOrderId,
        };

        try {
            const res = await orderApi.create(orderData);
            if (res && res.success) {
                decrementStock(cartArray);
                setCartItems({});
                toast.success(isPaid ? "Payment successful! Order confirmed with Grocify." : "Order placed successfully with Grocify!");
                navigate('/my-orders');
            } else {
                toast.error(res?.message || "Order placement failed");
            }
        } catch (error) {
            console.error("Order placement error:", error);
            toast.error(error.data?.message || error.message || "Failed to confirm order. Please try again.");
        } finally {
            setSubmitting(false);
            setShowPaymentModal(false);
        }
    };

    const handlePlaceOrderClick = () => {
        if (!selectedAddress) {
            toast.error("Please add and select a delivery address first");
            navigate('/add-address');
            return;
        }

        if (paymentMethod === "Online") {
            setShowPaymentModal(true);
        } else {
            executeOrderPlacement({ paymentMethodOverride: "COD", isPaid: false });
        }
    };

    if (cartArray.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[55vh] text-center px-4 my-10">
                <div className="w-24 h-24 rounded-full bg-emerald-50 flex items-center justify-center mb-5 text-4xl">
                    🧺
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800">Your Basket is Empty</h2>
                <p className="text-slate-500 mt-2 max-w-sm text-sm">Explore fresh farm vegetables, crisp fruits, and daily pantry staples.</p>
                <button
                    onClick={() => { navigate('/products'); window.scrollTo(0, 0); }}
                    className="mt-6 px-8 py-3 bg-primary hover:bg-primary-dull text-white rounded-full font-bold text-sm shadow-md shadow-emerald-600/20 transition cursor-pointer active:scale-95"
                >
                    Browse Groceries
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col lg:flex-row gap-8 mt-6 mb-20">
            {/* Payment Modal */}
            <PaymentModal
                isOpen={showPaymentModal}
                onClose={() => setShowPaymentModal(false)}
                totalAmount={totalAmount}
                currency={currency}
                customerInfo={{
                    name: selectedAddress ? `${selectedAddress.firstName} ${selectedAddress.lastName}` : (user?.name || ""),
                    email: selectedAddress?.email || (user?.email || ""),
                    phone: selectedAddress?.phone || "",
                }}
                onPaymentSuccess={({ paymentMethod, transactionId, razorpayOrderId }) => {
                    executeOrderPlacement({ paymentMethodOverride: paymentMethod, isPaid: true, transactionId, razorpayOrderId });
                }}
            />

            {/* Left Items Column */}
            <div className="flex-1 space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Shopping Basket</h1>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">{cartCount} items</span>
                </div>

                <div className="divide-y divide-slate-100 bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs">
                    {cartArray.map((item) => (
                        <div key={item._id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                                    <img src={item.image?.[0]} alt={item.name} className="max-h-full max-w-full object-contain" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 line-clamp-1">{item.name}</h3>
                                    <p className="text-xs text-slate-400 capitalize">{item.category}</p>
                                    <span className="text-sm font-black text-slate-900 mt-1 block">
                                        {currency}{item.offerPrice || item.price}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                                    <button
                                        onClick={() => removeFromCart(item._id)}
                                        className="w-8 h-8 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                                    >
                                        -
                                    </button>
                                    <span className="w-8 text-center text-xs font-bold text-slate-800">{item.quantity}</span>
                                    <button
                                        onClick={() => updateCartItem(item._id, item.quantity + 1)}
                                        className="w-8 h-8 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                                    >
                                        +
                                    </button>
                                </div>

                                <button
                                    onClick={() => updateCartItem(item._id, 0)}
                                    className="text-xs text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                                    title="Remove item"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right Summary Column */}
            <div className="w-full lg:w-96 space-y-6">
                {/* Delivery Address Card */}
                <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Delivery Address</span>
                        <button
                            onClick={() => navigate('/add-address')}
                            className="text-xs font-bold text-primary hover:underline cursor-pointer"
                        >
                            {addressList.length > 0 ? "+ Add New" : "Add Address"}
                        </button>
                    </div>

                    {addressList.length > 0 ? (
                        <div className="space-y-2">
                            {addressList.map((addr, idx) => (
                                <div
                                    key={addr._id || idx}
                                    onClick={() => setSelectedAddress(addr)}
                                    className={`p-3 rounded-2xl border transition cursor-pointer ${selectedAddress?._id === addr._id
                                        ? "border-primary bg-emerald-50/50 ring-1 ring-emerald-500"
                                        : "border-slate-200 hover:border-slate-300"
                                        }`}
                                >
                                    <p className="text-xs font-bold text-slate-800">{addr.firstName} {addr.lastName}</p>
                                    <p className="text-[11px] text-slate-500 truncate">{addr.street}, {addr.city}</p>
                                    <p className="text-[11px] text-slate-400">{addr.state} - {addr.zipCode || addr.zipcode} • 📞 {addr.phone}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                            <p className="text-xs text-slate-500">No delivery address saved yet.</p>
                            <button
                                onClick={() => navigate('/add-address')}
                                className="mt-2 text-xs font-bold text-primary hover:underline"
                            >
                                + Add Delivery Address
                            </button>
                        </div>
                    )}
                </div>

                {/* Payment Method Selector */}
                <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Payment Option</span>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={() => setPaymentMethod("COD")}
                            className={`py-3 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer text-center ${paymentMethod === "COD"
                                ? "border-primary bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            💵 Cash on Delivery
                        </button>
                        <button
                            onClick={() => setPaymentMethod("Online")}
                            className={`py-3 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer text-center ${paymentMethod === "Online"
                                ? "border-primary bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            ⚡ Razorpay Online
                        </button>
                    </div>
                </div>

                {/* Bill Breakdown */}
                <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Bill Details</span>
                    <div className="space-y-2 text-xs text-slate-600">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span className="font-bold text-slate-800">{currency}{cartAmount}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Handling & Tax (2%)</span>
                            <span className="font-bold text-slate-800">{currency}{taxAmount}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Delivery Partner Fee</span>
                            <span className="font-bold text-emerald-600">FREE</span>
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex justify-between text-sm font-black text-slate-900">
                            <span>Grand Total</span>
                            <span className="text-primary text-base">{currency}{totalAmount}</span>
                        </div>
                    </div>

                    <button
                        onClick={handlePlaceOrderClick}
                        disabled={submitting || cartArray.length === 0}
                        className="w-full mt-4 py-3.5 px-4 bg-primary hover:bg-primary-dull text-white text-sm font-bold rounded-2xl shadow-lg shadow-emerald-600/30 transition cursor-pointer disabled:opacity-50"
                    >
                        {submitting ? "Processing Order..." : `Place Order (${paymentMethod === "Online" ? "Razorpay" : "COD"})`}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Cart;