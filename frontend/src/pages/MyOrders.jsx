import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { orderApi } from '../api';
import { Link } from 'react-router-dom';
import CancelOrderModal from '../components/CancelOrderModal';
import ReturnReplaceModal from '../components/ReturnReplaceModal';

const ORDER_STEPS = [
  { label: 'Order Placed', desc: 'Order confirmed' },
  { label: 'Processing', desc: 'Packing fresh items' },
  { label: 'Shipped', desc: 'Out for delivery' },
  { label: 'Delivered', desc: 'Delivered to door' },
];

const getStepIndex = (status) => {
  const norm = (status || '').toLowerCase();
  if (norm.includes('deliver')) return 3;
  if (norm.includes('ship') || norm.includes('out')) return 2;
  if (norm.includes('process') || norm.includes('pack')) return 1;
  if (norm.includes('cancel')) return -1;
  return 0;
};

const OrderTimeline = ({ status, cancellationReason }) => {
  const currentStep = getStepIndex(status);
  if (currentStep === -1) {
    return (
      <div className="my-4 py-3 px-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
        <span>⚠️ Order Cancelled</span>
        {cancellationReason && (
          <p className="font-normal text-rose-600 mt-0.5">Reason: {cancellationReason}</p>
        )}
      </div>
    );
  }

  return (
    <div className="my-5 py-3 px-2 sm:px-4 bg-slate-50/70 border border-slate-100 rounded-2xl">
      <div className="relative flex items-center justify-between">
        <div className="absolute left-6 right-6 top-3.5 -translate-y-1/2 h-1 bg-slate-200 -z-0" />
        <div
          className="absolute left-6 top-3.5 -translate-y-1/2 h-1 bg-primary transition-all duration-500 -z-0"
          style={{ width: `${(Math.min(currentStep, 3) / 3) * 85}%` }}
        />
        {ORDER_STEPS.map((step, idx) => {
          const isCompleted = currentStep > idx;
          const isCurrent = currentStep === idx;
          return (
            <div key={idx} className="relative z-10 flex flex-col items-center text-center max-w-[80px] sm:max-w-[100px]">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${isCompleted
                    ? 'bg-primary text-white shadow-sm ring-4 ring-emerald-100'
                    : isCurrent
                      ? 'bg-white border-2 border-primary text-primary shadow-md ring-4 ring-emerald-50'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
              >
                {isCompleted ? '✓' : idx + 1}
              </div>
              <p className={`mt-2 text-[11px] font-bold leading-tight ${isCurrent || isCompleted ? 'text-slate-800' : 'text-slate-400'}`}>
                {step.label}
              </p>
              <p className="text-[10px] text-slate-400 hidden sm:block mt-0.5 leading-tight">{step.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MyOrders = () => {
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [requestTarget, setRequestTarget] = useState({ order: null, mode: null });
  const { currency, user, setShowUserLogin } = useAppContext();

  const fetchOrders = async () => {
    if (!user) {
      setMyOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await orderApi.getUserOrders();
      if (res && res.success && Array.isArray(res.orders)) {
        setMyOrders(res.orders);
      } else {
        setMyOrders([]);
      }
    } catch {
      setMyOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const updateOrderInState = (updatedOrder) => {
    if (!updatedOrder) return;
    setMyOrders((prev) => prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o)));
  };

  if (!user) {
    return (
      <div className="my-16 max-w-lg mx-auto text-center bg-white rounded-3xl border border-slate-200 p-10 shadow-xs">
        <span className="text-5xl block mb-4">🔐</span>
        <h2 className="text-2xl font-extrabold text-slate-900">Sign In to View Your Orders</h2>
        <p className="text-sm text-slate-500 mt-2">
          Track active deliveries, cancel eligible orders, or request returns and replacements.
        </p>
        <button
          onClick={() => setShowUserLogin(true)}
          className="mt-6 px-7 py-3 bg-primary hover:bg-primary-dull text-white font-bold text-xs rounded-full cursor-pointer transition"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className='mt-8 mb-20 max-w-4xl mx-auto'>
      <CancelOrderModal
        order={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onSuccess={updateOrderInState}
      />
      <ReturnReplaceModal
        order={requestTarget.order}
        mode={requestTarget.mode}
        onClose={() => setRequestTarget({ order: null, mode: null })}
        onSuccess={updateOrderInState}
      />

      <div className='flex items-center justify-between mb-8 pb-4 border-b border-slate-200/80'>
        <div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight'>My Orders</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Live order tracking, cancellations, returns, refunds, and replacements.
          </p>
        </div>
        <Link to="/products" className="text-xs font-bold text-primary hover:underline">Shop More →</Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 bg-white border border-slate-200 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : myOrders.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8">
          <span className="text-5xl mb-4 block">📦</span>
          <h3 className="text-xl font-bold text-slate-800">No Orders Yet</h3>
          <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
            You haven't placed any orders with Grocify yet. Start exploring fresh produce today!
          </p>
          <Link to="/products" className="inline-block mt-6 px-6 py-2.5 bg-primary text-white font-bold text-xs rounded-full shadow-sm hover:bg-primary-dull transition">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {myOrders.map((order, index) => {
            const canCancel = ["Order Placed", "Processing"].includes(order.status);
            const isDelivered = order.status === "Delivered";
            const returnStatus = order.returnRequest?.status || "None";
            const replaceStatus = order.replacementRequest?.status || "None";
            const canReturnOrReplace = isDelivered && !order.isReplacement && returnStatus === "None" && replaceStatus === "None";

            return (
              <div key={order._id || index} className='border border-slate-200/80 rounded-3xl p-5 sm:p-7 bg-white shadow-xs hover:shadow-card transition'>
                {/* Top Meta Bar */}
                <div className='flex flex-wrap items-center justify-between text-xs pb-4 border-b border-slate-100 gap-3'>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-slate-800 text-sm">
                      Order #{String(order._id || "").slice(-8)}
                    </span>
                    <span className={`font-bold px-2.5 py-0.5 rounded-full border text-xs ${order.status === 'Cancelled'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : order.status === 'Delivered'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                      {order.status}
                    </span>
                    {order.isReplacement && (
                      <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full font-bold text-[11px]">
                        Replacement Order
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-slate-500 font-medium">
                    <span>Method: <strong className="text-slate-700">{order.paymentMethod || "COD"}</strong></span>
                    {order.paymentStatus === "Refunded" ? (
                      <span className="text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                        ↩ Refunded ({currency}{order.refundDetails?.amount || order.amount})
                      </span>
                    ) : order.isPaid ? (
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        ✓ Paid
                      </span>
                    ) : null}
                    <span>Total: <strong className="text-primary font-black text-sm">{currency}{order.amount}</strong></span>
                  </div>
                </div>

                {order.transactionId && (
                  <p className="text-[10px] text-slate-400 font-mono mt-1">Transaction Ref: {order.transactionId}</p>
                )}

                <OrderTimeline status={order.status} cancellationReason={order.cancellationReason} />

                {/* Return / Replacement / Refund Status Banners */}
                {returnStatus !== "None" && (
                  <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Return Status: {returnStatus}</strong> — {order.returnRequest.reason}
                    {order.returnRequest.adminNotes && <p className="mt-0.5 text-amber-700">Note: {order.returnRequest.adminNotes}</p>}
                  </div>
                )}
                {replaceStatus !== "None" && (
                  <div className="mb-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                    <strong>Replacement Status: {replaceStatus}</strong> — {order.replacementRequest.reason}
                    {order.replacementRequest.replacementOrderId && (
                      <p className="mt-0.5 text-indigo-700">Replacement Order: #{String(order.replacementRequest.replacementOrderId).slice(-8)}</p>
                    )}
                  </div>
                )}
                {order.refundDetails?.status === "Processed" && (
                  <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <strong>Refund Confirmed:</strong> {currency}{order.refundDetails.amount} via {order.refundDetails.method} (Ref: {order.refundDetails.refundId})
                  </div>
                )}

                {/* Items List */}
                <div className="divide-y divide-slate-100 mt-4">
                  {(order.items || []).map((item, itemIdx) => {
                    const itemImg = item.product?.image?.[0] || item.image?.[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';
                    const itemName = item.product?.name || item.name || "Grocery Item";
                    const itemPrice = item.product?.offerPrice || item.price || 0;
                    return (
                      <div key={itemIdx} className="flex flex-col sm:flex-row sm:items-center justify-between py-3.5 gap-4">
                        <div className='flex items-center gap-3.5'>
                          <div className='bg-slate-50 p-2 rounded-xl border border-slate-200 shrink-0 w-14 h-14 flex items-center justify-center overflow-hidden'>
                            <img src={itemImg} className='max-h-full max-w-full object-contain' alt={itemName} />
                          </div>
                          <div>
                            <h4 className='text-sm font-bold text-slate-800'>{itemName}</h4>
                            <p className="text-xs text-slate-500 mt-0.5 font-medium">Qty: {item.quantity || 1}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-6 text-xs text-slate-500">
                          <p className="text-slate-400">
                            {new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                          <p className='text-slate-900 font-bold text-sm sm:text-base'>
                            {currency}{itemPrice * (item.quantity || 1)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Action Footer */}
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-slate-500">
                    📍 {order.address?.firstName} {order.address?.lastName} — {order.address?.street}, {order.address?.city}
                  </span>

                  <div className="flex items-center gap-2">
                    {canCancel && (
                      <button
                        onClick={() => setCancelTarget(order)}
                        className="px-3.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold transition cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                    {canReturnOrReplace && (
                      <>
                        <button
                          onClick={() => setRequestTarget({ order, mode: "return" })}
                          className="px-3.5 py-1.5 rounded-xl border border-amber-200 text-amber-700 hover:bg-amber-50 font-bold transition cursor-pointer"
                        >
                          Return & Refund
                        </button>
                        <button
                          onClick={() => setRequestTarget({ order, mode: "replace" })}
                          className="px-3.5 py-1.5 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold transition cursor-pointer"
                        >
                          Request Replacement
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrders;