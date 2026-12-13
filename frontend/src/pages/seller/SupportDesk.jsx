import React, { useEffect, useState } from 'react';
import { supportApi } from '../../api';
import { toast } from 'react-hot-toast';

const SupportDesk = () => {
    const [tickets, setTickets] = useState([]);
    const [replyMap, setReplyMap] = useState({});
    const [statusMap, setStatusMap] = useState({});
    const [filterStatus, setFilterStatus] = useState('All');

    const loadTickets = async () => {
        try {
            const res = await supportApi.getAllTickets();
            if (res.success && Array.isArray(res.tickets)) {
                setTickets(res.tickets);
            }
        } catch (err) {
            toast.error(err.message || "Failed to load support tickets");
        }
    };

    useEffect(() => {
        loadTickets();
    }, []);

    const handleReply = async (ticket) => {
        const adminReply = replyMap[ticket._id] ?? ticket.adminReply ?? "";
        const status = statusMap[ticket._id] ?? (adminReply ? "Resolved" : ticket.status);
        try {
            const res = await supportApi.replyTicket(ticket._id, { status, adminReply });
            if (res.success && res.ticket) {
                setTickets((prev) => prev.map((t) => (t._id === ticket._id ? res.ticket : t)));
                toast.success(`Ticket #${ticket.ticketId} updated`);
            }
        } catch (err) {
            toast.error(err.message || "Unable to update ticket");
        }
    };

    const visibleTickets = filterStatus === 'All'
        ? tickets
        : tickets.filter((t) => t.status === filterStatus);

    return (
        <div className="no-scrollbar flex-1 h-[95vh] overflow-y-scroll bg-slate-50/50 p-4 sm:p-8">
            <div className="max-w-5xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Customer Support Desk</h2>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">Respond to customer complaints, order issues, and return inquiries.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {['All', 'Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                            <button
                                key={s}
                                onClick={() => setFilterStatus(s)}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${filterStatus === s ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-600'
                                    }`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>

                {visibleTickets.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-sm text-slate-500">
                        No support tickets in this view.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {visibleTickets.map((ticket) => (
                            <div key={ticket._id} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <span className="font-mono text-xs font-bold text-primary">#{ticket.ticketId}</span>
                                        <span className="text-xs font-semibold bg-slate-100 px-2.5 py-0.5 rounded-full text-slate-700">{ticket.category}</span>
                                        {ticket.orderId && (
                                            <span className="text-xs text-slate-500">Order: {ticket.orderId}</span>
                                        )}
                                    </div>
                                    <span className="text-xs text-slate-400">
                                        {ticket.name} ({ticket.email})
                                    </span>
                                </div>

                                <h4 className="font-bold text-slate-900 text-sm">{ticket.subject}</h4>
                                <p className="text-xs text-slate-600">{ticket.message}</p>

                                <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                                    <textarea
                                        rows={2}
                                        placeholder="Write your response to the customer..."
                                        value={replyMap[ticket._id] ?? ticket.adminReply ?? ""}
                                        onChange={(e) => setReplyMap({ ...replyMap, [ticket._id]: e.target.value })}
                                        className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-primary resize-none"
                                    />
                                    <div className="flex sm:flex-col gap-2 justify-end">
                                        <select
                                            value={statusMap[ticket._id] ?? ticket.status}
                                            onChange={(e) => setStatusMap({ ...statusMap, [ticket._id]: e.target.value })}
                                            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white outline-none"
                                        >
                                            <option value="Open">Open</option>
                                            <option value="In Progress">In Progress</option>
                                            <option value="Resolved">Resolved</option>
                                            <option value="Closed">Closed</option>
                                        </select>
                                        <button
                                            onClick={() => handleReply(ticket)}
                                            className="px-4 py-2 bg-primary hover:bg-primary-dull text-white text-xs font-bold rounded-xl cursor-pointer"
                                        >
                                            Send Reply
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SupportDesk;