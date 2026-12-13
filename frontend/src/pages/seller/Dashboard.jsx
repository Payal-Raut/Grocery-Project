import React, { useEffect, useState } from 'react';
import { authApi } from '../../api';
import { useAppContext } from '../../context/AppContext';
import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';

const Dashboard = () => {
    const { currency } = useAppContext();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        authApi.getAnalytics()
            .then((res) => {
                if (res.success && res.analytics) setStats(res.analytics);
            })
            .catch((err) => toast.error(err.message || "Failed to load analytics"))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <div className="p-8 text-sm text-slate-400">Loading store telemetry...</div>;
    }

    if (!stats) return null;

    const cards = [
        { label: "Total Revenue", value: `${currency}${stats.totalRevenue}`, tone: "text-emerald-700 bg-emerald-50 border-emerald-200" },
        { label: "Total Orders", value: stats.totalOrders, tone: "text-slate-800 bg-white border-slate-200" },
        { label: "Delivered Orders", value: stats.deliveredOrders, tone: "text-teal-700 bg-teal-50 border-teal-200" },
        { label: "Customers", value: stats.totalCustomers, tone: "text-indigo-700 bg-indigo-50 border-indigo-200" },
        { label: "Pending Returns/Replacements", value: stats.pendingRequests, tone: "text-amber-800 bg-amber-50 border-amber-200" },
        { label: "Open Support Tickets", value: stats.openTickets, tone: "text-rose-700 bg-rose-50 border-rose-200" },
    ];

    return (
        <div className="no-scrollbar flex-1 h-[95vh] overflow-y-scroll bg-slate-50/50 p-4 sm:p-8">
            <div className="max-w-5xl mx-auto space-y-8">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Grocify Sales & Operations Dashboard</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">Real-time store revenue, inventory health, and support alerts.</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {cards.map((c) => (
                        <div key={c.label} className={`rounded-2xl border p-5 shadow-xs ${c.tone}`}>
                            <p className="text-xs font-bold uppercase tracking-wider opacity-75">{c.label}</p>
                            <p className="text-2xl sm:text-3xl font-black mt-2">{c.value}</p>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Low Stock Alerts */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-extrabold text-slate-900 text-sm">Low & Out-of-Stock Alerts</h3>
                            <Link to="/seller/products-list" className="text-xs font-bold text-primary hover:underline">Manage →</Link>
                        </div>
                        {stats.lowStockProducts?.length === 0 ? (
                            <p className="text-xs text-slate-400">All products are well stocked.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {stats.lowStockProducts.slice(0, 6).map((p) => (
                                    <div key={p._id} className="py-2.5 flex items-center justify-between text-xs">
                                        <span className="font-bold text-slate-700 truncate max-w-[220px]">{p.name}</span>
                                        <span className={`px-2.5 py-0.5 rounded-full font-bold ${(p.stock ?? 0) <= 0 || !p.inStock ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                                            }`}>
                                            {p.stock ?? 0} left
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Recent Orders */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-extrabold text-slate-900 text-sm">Recent Orders</h3>
                            <Link to="/seller/orders" className="text-xs font-bold text-primary hover:underline">View All →</Link>
                        </div>
                        {stats.recentOrders?.length === 0 ? (
                            <p className="text-xs text-slate-400">No orders placed yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {stats.recentOrders.map((o) => (
                                    <div key={o._id} className="py-2.5 flex items-center justify-between text-xs">
                                        <div>
                                            <span className="font-bold text-slate-800">#{String(o._id).slice(-8)}</span>
                                            <span className="text-slate-400 ml-2">{o.address?.firstName || "Customer"}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-primary">{currency}{o.amount}</span>
                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">{o.status}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;