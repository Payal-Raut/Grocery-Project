import React, { useEffect, useState } from 'react';
import { authApi } from '../../api';
import { useAppContext } from '../../context/AppContext';
import { toast } from 'react-hot-toast';

const Customers = () => {
    const { currency } = useAppContext();
    const [customers, setCustomers] = useState([]);
    const [selectedOrders, setSelectedOrders] = useState(null);

    useEffect(() => {
        authApi.getCustomers()
            .then((res) => {
                if (res.success && Array.isArray(res.customers)) setCustomers(res.customers);
            })
            .catch((err) => toast.error(err.message || "Failed to load customers"));
    }, []);

    const handleToggleStatus = async (customer) => {
        try {
            const res = await authApi.toggleCustomerStatus(customer._id, !customer.isActive);
            if (res.success && res.customer) {
                setCustomers((prev) =>
                    prev.map((c) => (c._id === customer._id ? { ...c, isActive: res.customer.isActive } : c))
                );
                toast.success(res.message);
            }
        } catch (err) {
            toast.error(err.message || "Unable to update customer status");
        }
    };

    const viewOrders = async (customer) => {
        try {
            const res = await authApi.getCustomerOrders(customer._id);
            setSelectedOrders({ customer, orders: res.orders || [] });
        } catch (err) {
            toast.error(err.message || "Unable to fetch customer orders");
        }
    };

    return (
        <div className="no-scrollbar flex-1 h-[95vh] overflow-y-scroll bg-slate-50/50 p-4 sm:p-8">
            {selectedOrders && (
                <div onClick={() => setSelectedOrders(null)} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
                    <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[80vh] overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <h3 className="font-extrabold text-slate-900">Orders — {selectedOrders.customer.name}</h3>
                            <button onClick={() => setSelectedOrders(null)} className="font-bold text-slate-400 cursor-pointer">✕</button>
                        </div>
                        {selectedOrders.orders.length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center">No orders placed by this customer yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {selectedOrders.orders.map((o) => (
                                    <div key={o._id} className="py-3 flex justify-between text-xs">
                                        <div>
                                            <p className="font-bold text-slate-800">#{String(o._id).slice(-8)}</p>
                                            <p className="text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-primary">{currency}{o.amount}</p>
                                            <p className="text-slate-600">{o.status}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div className="max-w-5xl mx-auto space-y-6">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Registered Customers ({customers.length})</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">View customer order histories and manage account status.</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-bold">
                            <tr>
                                <th className="px-4 py-3.5">Customer</th>
                                <th className="px-4 py-3.5">Orders</th>
                                <th className="px-4 py-3.5">Total Spend</th>
                                <th className="px-4 py-3.5">Account</th>
                                <th className="px-4 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                            {customers.map((c) => (
                                <tr key={c._id} className="hover:bg-slate-50/60">
                                    <td className="px-4 py-3">
                                        <p className="font-bold text-slate-800 text-sm">{c.name}</p>
                                        <p className="text-slate-400">{c.email}</p>
                                    </td>
                                    <td className="px-4 py-3 font-bold text-slate-700">{c.orderCount || 0}</td>
                                    <td className="px-4 py-3 font-bold text-primary">{currency}{c.totalSpent || 0}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2.5 py-0.5 rounded-full font-bold ${c.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                            }`}>
                                            {c.isActive !== false ? 'Active' : 'Suspended'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right space-x-2">
                                        <button
                                            onClick={() => viewOrders(c)}
                                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                                        >
                                            Orders
                                        </button>
                                        <button
                                            onClick={() => handleToggleStatus(c)}
                                            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${c.isActive !== false
                                                    ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                }`}
                                        >
                                            {c.isActive !== false ? 'Suspend' : 'Activate'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Customers;