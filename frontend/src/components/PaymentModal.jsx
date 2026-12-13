import React, { useState } from 'react';
import { orderApi } from '../api';
import { toast } from 'react-hot-toast';

const PaymentModal = ({ isOpen, onClose, totalAmount, currency, onPaymentSuccess, customerInfo = {} }) => {
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState('');

    if (!isOpen) return null;

    // Load Razorpay Checkout Script dynamically
    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                return resolve(true);
            }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handleRazorpayPay = async () => {
        setLoading(true);
        setStep('Creating secure payment order...');

        try {
            // 1. Create order on backend
            const orderRes = await orderApi.createRazorpayOrder(totalAmount);
            if (!orderRes || !orderRes.success || !orderRes.order) {
                throw new Error("Unable to initialize payment with server.");
            }

            const { order, keyId, isLiveGateway } = orderRes;

            // 2. If running with real Razorpay credentials, launch official checkout modal
            if (isLiveGateway) {
                setStep('Launching Razorpay Gateway...');
                const scriptLoaded = await loadRazorpayScript();

                if (!scriptLoaded) {
                    throw new Error("Failed to load Razorpay payment SDK. Please check your internet connection.");
                }

                const options = {
                    key: keyId,
                    amount: order.amount,
                    currency: order.currency || "INR",
                    name: "Grocify",
                    description: "Farm-Fresh Groceries Delivery",
                    order_id: order.id,
                    prefill: {
                        name: customerInfo.name || "Customer",
                        email: customerInfo.email || "",
                        contact: customerInfo.phone || "",
                    },
                    theme: {
                        color: "#059669",
                    },
                    handler: async (response) => {
                        setStep('Verifying cryptographic signature...');
                        try {
                            const verifyRes = await orderApi.verifyPayment({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            });

                            if (verifyRes && verifyRes.success) {
                                toast.success("Payment verified successfully!");
                                onPaymentSuccess({
                                    paymentMethod: "Razorpay Online",
                                    transactionId: response.razorpay_payment_id,
                                    razorpayOrderId: response.razorpay_order_id,
                                });
                            } else {
                                toast.error("Payment verification failed on server.");
                            }
                        } catch (err) {
                            toast.error("Signature verification error: " + err.message);
                        }
                    },
                    modal: {
                        ondismiss: () => {
                            setLoading(false);
                        },
                    },
                };

                const rzp = new window.Razorpay(options);
                rzp.on('payment.failed', (response) => {
                    toast.error(`Payment failed: ${response.error.description}`);
                    setLoading(false);
                });
                rzp.open();
                return;
            }

            // 3. Sandbox Test Fallback (for instant local testing without live API keys)
            setStep('Authorizing sandbox payment...');
            setTimeout(async () => {
                const simulatedPaymentId = `pay_sim_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
                const verifyRes = await orderApi.verifyPayment({
                    razorpay_order_id: order.id,
                    razorpay_payment_id: simulatedPaymentId,
                });

                if (verifyRes && verifyRes.success) {
                    toast.success("Sandbox payment approved!");
                    onPaymentSuccess({
                        paymentMethod: "Razorpay Online (Sandbox)",
                        transactionId: simulatedPaymentId,
                        razorpayOrderId: order.id,
                    });
                }
                setLoading(false);
            }, 1200);

        } catch (error) {
            console.error("Payment process error:", error);
            toast.error(error.message || "Payment processing failed");
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100">
                {/* Header */}
                <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white relative">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="absolute top-5 right-5 text-white/80 hover:text-white text-lg font-bold w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition cursor-pointer disabled:opacity-30"
                    >
                        ✕
                    </button>
                    <div className="flex items-center gap-2 mb-1 text-emerald-200 text-xs font-bold uppercase tracking-wider">
                        <span>🔒 256-Bit SSL Encrypted Razorpay Checkout</span>
                    </div>
                    <h3 className="text-xl font-black tracking-tight">Grocify Secure Payments</h3>
                    <div className="mt-3 flex items-baseline justify-between pt-3 border-t border-white/15">
                        <span className="text-xs text-white/80">Total Payable Amount:</span>
                        <span className="text-2xl font-black text-amber-300">{currency}{totalAmount}</span>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-5">
                    {loading ? (
                        <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
                            <div className="w-12 h-12 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
                            <p className="text-sm font-bold text-slate-700">{step}</p>
                            <p className="text-xs text-slate-400">Please do not refresh or close this dialog.</p>
                        </div>
                    ) : (
                        <>
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-500">Supported Methods:</span>
                                    <span className="font-bold text-slate-700">UPI, Cards, NetBanking, Wallets</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-500">Security:</span>
                                    <span className="font-bold text-emerald-700">PCI-DSS Level 1 Compliant</span>
                                </div>
                            </div>

                            <button
                                onClick={handleRazorpayPay}
                                className="w-full py-3.5 px-4 bg-primary hover:bg-primary-dull text-white text-sm font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition-all duration-200 cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                            >
                                <span>Proceed to Razorpay</span>
                                <span>→</span>
                            </button>

                            <p className="text-[11px] text-center text-slate-400">
                                Official Razorpay payment window will open to complete this transaction securely.
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;