import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { supportApi } from '../api';
import { toast } from 'react-hot-toast';

const ISSUE_CATEGORIES = [
    'Order Issue',
    'Delivery Delay',
    'Return & Refund Query',
    'Replacement Request',
    'Quality Concern',
    'Billing & Payment',
    'General',
];

const Support = () => {
    const { user } = useAppContext();
    const [tickets, setTickets] = useState([]);
    const [loadingTickets, setLoadingTickets] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [form, setForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        category: ISSUE_CATEGORIES[0],
        orderId: '',
        subject: '',
        message: '',
    });

    const [lookup, setLookup] = useState({ ticketId: '', email: '' });

    useEffect(() => {
        if (user) {
            setForm((prev) => ({
                ...prev,
                name: prev.name || user.name || '',
                email: prev.email || user.email || '',
            }));
            fetchMyTickets();
        }
    }, [user]);

    const fetchMyTickets = async (params = {}) => {
        setLoadingTickets(true);
        try {
            const res = await supportApi.getMyTickets(params);
            if (res.success && Array.isArray(res.tickets)) {
                setTickets(res.tickets);
            }
        } catch {
            // Ignored when unauthenticated without lookup params
        } finally {
            setLoadingTickets(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await supportApi.createTicket(form);
            if (res.success && res.ticket) {
                toast.success(res.message);
                setTickets((prev) => [res.ticket, ...prev]);
                setForm((prev) => ({ ...prev, orderId: '', subject: '', message: '' }));
            }
        } catch (err) {
            toast.error(err.message || "Failed to create support ticket");
        } finally {
            setSubmitting(false);
        }
    };

    const handleGuestLookup = async (e) => {
        e.preventDefault();
        if (!lookup.ticketId.trim() || !lookup.email.trim()) return;
        await fetchMyTickets({ ticketId: lookup.ticketId.trim(), email: lookup.email.trim() });
    };

    return (
        <div className="mt-8 mb-20 max-w-5xl mx-auto space-y-10">
            <div className="border-b border-slate-200 pb-5">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">24/7 Care</span>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Grocify Customer Support</h1>
                <p className="text-sm text-slate-500 mt-1">
                    Raise a ticket for order complaints, delivery updates, returns, or refunds and track its resolution here.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Support Request Form */}
                <form onSubmit={handleSubmit} className="lg:col-span-6 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
                    <h2 className="text-lg font-extrabold text-slate-900">Submit a Support Request</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name</label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Your name"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Email</label>
                            <input
                                type="email"
                                required
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                placeholder="you@example.com"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Issue Category</label>
                            <select
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary bg-white"
                            >
                                {ISSUE_CATEGORIES.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Order ID (Optional)</label>
                            <input
                                type="text"
                                value={form.orderId}
                                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                                placeholder="e.g. Last 8 chars or full ID"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Subject</label>
                        <input
                            type="text"
                            required
                            value={form.subject}
                            onChange={(e) => setForm({ ...form, subject: e.target.value })}
                            placeholder="Brief summary of your issue"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Message</label>
                        <textarea
                            rows={4}
                            required
                            value={form.message}
                            onChange={(e) => setForm({ ...form, message: e.target.value })}
                            placeholder="Describe your query in detail..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary resize-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3 bg-primary hover:bg-primary-dull text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50"
                    >
                        {submitting ? "Submitting Ticket..." : "Submit Support Ticket"}
                    </button>
                </form>

                {/* Ticket Tracker */}
                <div className="lg:col-span-6 space-y-5">
                    {!user && (
                        <form onSubmit={handleGuestLookup} className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="text-sm font-extrabold text-slate-800">Track a Guest Ticket</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                    type="text"
                                    placeholder="Ticket ID (e.g. GRC-123456-789)"
                                    value={lookup.ticketId}
                                    onChange={(e) => setLookup({ ...lookup, ticketId: e.target.value })}
                                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary"
                                    required
                                />
                                <input
                                    type="email"
                                    placeholder="Email used on ticket"
                                    value={lookup.email}
                                    onChange={(e) => setLookup({ ...lookup, email: e.target.value })}
                                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary"
                                    required
                                />
                            </div>
                            <button type="submit" className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer">
                                Check Status
                            </button>
                        </form>
                    )}

                    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
                        <h2 className="text-lg font-extrabold text-slate-900">Your Support Tickets</h2>
                        {loadingTickets ? (
                            <p className="text-xs text-slate-400">Loading tickets...</p>
                        ) : tickets.length === 0 ? (
                            <div className="text-center py-10 text-slate-400 text-xs">
                                No support tickets found yet.
                            </div>
                        ) : (
                            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                                {tickets.map((t) => (
                                    <div key={t._id || t.ticketId} className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-mono font-bold text-primary">#{t.ticketId}</span>
                                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${t.status === 'Resolved' || t.status === 'Closed'
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : t.status === 'In Progress'
                                                        ? 'bg-amber-100 text-amber-800'
                                                        : 'bg-slate-200 text-slate-700'
                                                }`}>
                                                {t.status}
                                            </span>
                                        </div>
                                        <p className="text-sm font-bold text-slate-800">{t.subject}</p>
                                        <p className="text-xs text-slate-500">{t.category}{t.orderId ? ` • Order: ${t.orderId}` : ''}</p>
                                        <p className="text-xs text-slate-600">{t.message}</p>
                                        {t.adminReply && (
                                            <div className="mt-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                                                <strong>Grocify Support Reply:</strong> {t.adminReply}
                                            </div>
                                        )}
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

export default Support;