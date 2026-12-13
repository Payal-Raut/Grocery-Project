import React, { useState } from 'react';
import { orderApi } from '../api';
import { toast } from 'react-hot-toast';

const CANCEL_REASONS = [
    "Ordered by mistake",
    "Need to change delivery address",
    "Found a better price or coupon",
    "Delivery time is too long",
    "Changed my mind",
];

const CancelOrderModal = ({ order, onClose, onSuccess }) => {
    const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
    const [customReason, setCustomReason] = useState("");
    const [loading, setLoading] = useState(false);

    if (!order) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const finalReason = selectedReason === "Other" ? customReason.trim() : selectedReason;
        if (!finalReason) {
            toast.error("Please enter a cancellation reason");
            return;
        }

        setLoading(true);
        try {
            const res = await orderApi.cancelOrder(order._id, finalReason);
            if (res.success) {
                toast.success(res.message || "Order cancelled");
                onSuccess(res.order);
                onClose();
            } else {
                toast.error(res.message || "Unable to cancel order");
            }
        } catch (err) {
            toast.error(err.message || "Cancellation failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleSubmit}
                className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
            >
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold text-slate-900">
                        Cancel Order #{String(order._id).slice(-8)}
                    </h3>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
                </div>

                <p className="text-xs text-slate-500">
                    {order.isPaid
                        ? "Since this order was prepaid, cancelling will automatically trigger a full refund."
                        : "Inventory will be restored immediately after cancellation."}
                </p>

                <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Reason for Cancellation</label>
                    <div className="space-y-2">
                        {[...CANCEL_REASONS, "Other"].map((reason) => (
                            <label key={reason} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                                <input
                                    type="radio"
                                    name="cancelReason"
                                    value={reason}
                                    checked={selectedReason === reason}
                                    onChange={(e) => setSelectedReason(e.target.value)}
                                    className="accent-rose-600"
                                />
                                <span>{reason}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {selectedReason === "Other" && (
                    <textarea
                        value={customReason}
                        onChange={(e) => setCustomReason(e.target.value)}
                        rows={3}
                        placeholder="Please tell us why you're cancelling..."
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary"
                        required
                    />
                )}

                <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                        Keep Order
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                        {loading ? "Cancelling..." : "Confirm Cancellation"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CancelOrderModal;