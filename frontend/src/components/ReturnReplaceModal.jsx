import React, { useState } from 'react';
import { orderApi } from '../api';
import { toast } from 'react-hot-toast';

const REASONS = [
    "Damaged or crushed items",
    "Defective or spoiled produce",
    "Wrong item delivered",
    "Missing items from package",
    "Quality did not meet expectations",
];

const ReturnReplaceModal = ({ order, mode, onClose, onSuccess }) => {
    const [reason, setReason] = useState(REASONS[0]);
    const [comments, setComments] = useState("");
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);

    if (!order || !mode) return null;

    const isReturn = mode === "return";

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData();
        formData.append("reason", reason);
        formData.append("comments", comments);
        files.slice(0, 4).forEach((file) => {
            formData.append("evidence", file);
        });

        try {
            const res = isReturn
                ? await orderApi.requestReturn(order._id, formData)
                : await orderApi.requestReplacement(order._id, formData);

            if (res.success) {
                toast.success(res.message || `${isReturn ? "Return" : "Replacement"} request submitted!`);
                onSuccess(res.order);
                onClose();
            } else {
                toast.error(res.message || "Request failed");
            }
        } catch (err) {
            toast.error(err.message || "Unable to submit request");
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
                        {isReturn ? "Request Return & Refund" : "Request Replacement"}
                    </h3>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
                </div>

                <p className="text-xs text-slate-500">
                    Order #{String(order._id).slice(-8)} • Eligible within 7 days of delivery.
                </p>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Select Issue
                    </label>
                    <select
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 outline-none focus:border-primary"
                    >
                        {REASONS.map((r) => (
                            <option key={r} value={r}>{r}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Additional Details
                    </label>
                    <textarea
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
                        rows={3}
                        placeholder="Describe the issue (e.g., which item was damaged or missing)..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary resize-none"
                        required
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Upload Photo Evidence (Optional, max 4)
                    </label>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 4))}
                        className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                    />
                    {files.length > 0 && (
                        <p className="text-[11px] text-emerald-600 font-semibold mt-1">{files.length} image(s) attached</p>
                    )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-dull text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                        {loading ? "Submitting..." : isReturn ? "Submit Return" : "Request Replacement"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ReturnReplaceModal;