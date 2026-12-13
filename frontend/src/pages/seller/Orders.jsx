import React, { useEffect, useState, useMemo } from 'react';
import { useAppContext } from '../../context/AppContext';
import { assets } from '../../assets/assets';
import { orderApi } from '../../api';
import { toast } from 'react-hot-toast';

const Orders = () => {
    const { currency } = useAppContext();
    const [orders, setOrders] = useState([]);
    const [filterTab, setFilterTab] = useState("all"); // 'all' | 'active' | 'cancelled' | 'requests'
    const [codRefMap, setCodRefMap] = useState({});

    const fetchOrders = async () => {
        try {
            const res = await orderApi.getSellerOrders();
            if (res && res.success && Array.isArray(res.orders)) {
                setOrders(res.orders);
            }
        } catch (err) {
            toast.error(err.message || "Failed to load orders");
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const handleStatusChange = async (orderId, newStatus) => {
        try {
            const res = await orderApi.updateStatus(orderId, newStatus);
            if (res && res.success && res.order) {
                setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
                toast.success(`Order status updated to "${newStatus}"`);
            }
        } catch (err) {
            toast.error(err.message || "Failed to update status");
        }
    };

    const handleReturnDecision = async (order, action) => {
        const codReference = codRefMap[order._id] || "";
        try {
            const res = await orderApi.reviewReturn(order._id, {
                action,
                refundAmount: order.amount,
                codReference,
                adminNotes: action === "approve" ? "Approved by Grocify Admin" : "Did not meet return policy criteria",
            });
            if (res.success && res.order) {
                setOrders((prev) => prev.map((o) => (o._id === order._id ? res.order : o)));
                toast.success(res.message);
            }
        } catch (err) {
            toast.error(err.message || "Unable to review return request");
        }
    };

    const handleReplaceDecision = async (order, action) => {
        try {
            const res = await orderApi.reviewReplacement(order._id, {
                action,
                adminNotes: action === "approve" ? "Replacement dispatched" : "Replacement request declined",
            });
            if (res.success) {
                toast.success(res.message);
                fetchOrders();
            }
        } catch (err) {
            toast.error(err.message || "Unable to review replacement request");
        }
    };

    const filteredOrders = useMemo(() => {
        if (filterTab === "active") return orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status));
        if (filterTab === "cancelled") return orders.filter((o) => o.status === "Cancelled");
        if (filterTab === "requests") {
            return orders.filter(
                (o) =>
                    (o.returnRequest?.status && o.returnRequest.status !== "None") ||
                    (o.replacementRequest?.status && o.replacementRequest.status !== "None")
            );
        }
        return orders;
    }, [orders, filterTab]);

    return (
        <div className='no-scrollbar flex-1 h-[95vh] overflow-y-scroll bg-slate-50/50 p-4 sm:p-8'>
            <div className="max-w-5xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Customer Orders & After-Sales</h2>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">Manage fulfillment, cancellations, returns, refunds, and replacements.</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: "all", label: `All (${orders.length})` },
                            { id: "active", label: "Active" },
                            { id: "cancelled", label: "Cancelled" },
                            { id: "requests", label: "Returns & Replacements" },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setFilterTab(tab.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${filterTab === tab.id
                                        ? "bg-primary text-white shadow-xs"
                                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredOrders.length === 0 ? (
                    <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
                        <span className="text-4xl block mb-2">📦</span>
                        <h4 className="font-bold text-slate-800">No Matching Orders</h4>
                        <p className="text-xs text-slate-500 mt-1">Orders matching this filter will appear here.</p>
                    </div>
                ) : (
                    filteredOrders.map((order, index) => (
                        <div key={order._id || index} className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                {/* Product Info */}
                                <div className="flex gap-4 items-start max-w-sm">
                                    <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 p-2">
                                        <img className="max-h-full max-w-full object-contain" src={assets.box_icon} alt="Package" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400">
                                            Order #{String(order._id || "").slice(-8)}
                                            {order.isReplacement && " • Replacement"}
                                        </p>
                                        <div className="mt-1 space-y-0.5">
                                            {(order.items || []).map((item, itemIdx) => (
                                                <p key={itemIdx} className="font-bold text-slate-800 text-xs sm:text-sm">
                                                    {item.product?.name || item.name || "Product"} <span className="text-primary font-black">× {item.quantity || 1}</span>
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Customer Delivery Details */}
                                <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 max-w-xs">
                                    <p className='font-bold text-slate-800'>{order.address?.firstName} {order.address?.lastName}</p>
                                    <p className="truncate mt-0.5">{order.address?.street}, {order.address?.city}</p>
                                    <p>{order.address?.state} - {order.address?.zipcode || order.address?.zipCode}</p>
                                    <p className="text-[11px] text-slate-400 mt-1">📞 {order.address?.phone || "No phone provided"}</p>
                                </div>

                                {/* Order Total */}
                                <div className="text-left lg:text-right">
                                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block">Total Billed</span>
                                    <p className="font-black text-xl text-primary mt-0.5">{currency}{order.amount}</p>
                                    <span className="text-[11px] text-slate-500 font-medium">
                                        {order.paymentMethod || "COD"} • {order.paymentStatus || (order.isPaid ? "Paid" : "Pending")}
                                    </span>
                                </div>

                                {/* Status Control */}
                                <div className="flex flex-col gap-1.5 min-w-[160px]">
                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Order Status</span>
                                    <select
                                        value={order.status || "Order Placed"}
                                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                                        className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none bg-white focus:border-primary transition cursor-pointer"
                                    >
                                        <option value="Order Placed">Order Placed</option>
                                        <option value="Processing">Processing</option>
                                        <option value="Shipped">Shipped</option>
                                        <option value="Delivered">Delivered</option>
                                        <option value="Cancelled">Cancelled</option>
                                    </select>
                                    <p className="text-[10px] text-slate-400">
                                        {new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </p>
                                </div>
                            </div>

                            {/* Cancellation Reason */}
                            {order.status === "Cancelled" && order.cancellationReason && (
                                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                                    <strong>Cancellation Reason ({order.cancelledBy || "customer"}):</strong> {order.cancellationReason}
                                </div>
                            )}

                            {/* Pending Return Review Panel */}
                            {order.returnRequest?.status === "Requested" && (
                                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p className="font-bold text-amber-900">Return Requested: {order.returnRequest.reason}</p>
                                            <p className="text-amber-800 mt-0.5">{order.returnRequest.comments}</p>
                                        </div>
                                    </div>
                                    {order.returnRequest.evidenceImages?.length > 0 && (
                                        <div className="flex gap-2 flex-wrap">
                                            {order.returnRequest.evidenceImages.map((img, i) => (
                                                <a key={i} href={img} target="_blank" rel="noreferrer">
                                                    <img src={img} alt="Evidence" className="w-16 h-16 object-cover rounded-lg border border-amber-300" />
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        {!order.isPaid && (
                                            <input
                                                type="text"
                                                placeholder="Enter verified COD refund UPI/Bank Ref..."
                                                value={codRefMap[order._id] || ""}
                                                onChange={(e) => setCodRefMap({ ...codRefMap, [order._id]: e.target.value })}
                                                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs outline-none w-64"
                                            />
                                        )}
                                        <button
                                            onClick={() => handleReturnDecision(order, "approve")}
                                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                                        >
                                            Approve & Refund
                                        </button>
                                        <button
                                            onClick={() => handleReturnDecision(order, "reject")}
                                            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                                        >
                                            Reject Return
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Pending Replacement Review Panel */}
                            {order.replacementRequest?.status === "Requested" && (
                                <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 space-y-3 text-xs">
                                    <div>
                                        <p className="font-bold text-indigo-900">Replacement Requested: {order.replacementRequest.reason}</p>
                                        <p className="text-indigo-800 mt-0.5">{order.replacementRequest.comments}</p>
                                    </div>
                                    {order.replacementRequest.evidenceImages?.length > 0 && (
                                        <div className="flex gap-2 flex-wrap">
                                            {order.replacementRequest.evidenceImages.map((img, i) => (
                                                <a key={i} href={img} target="_blank" rel="noreferrer">
                                                    <img src={img} alt="Evidence" className="w-16 h-16 object-cover rounded-lg border border-indigo-300" />
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                    <div className="flex gap-2 pt-1">
                                        <button
                                            onClick={() => handleReplaceDecision(order, "approve")}
                                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg cursor-pointer"
                                        >
                                            Approve & Dispatch Replacement
                                        </button>
                                        <button
                                            onClick={() => handleReplaceDecision(order, "reject")}
                                            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                                        >
                                            Reject Replacement
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Orders;