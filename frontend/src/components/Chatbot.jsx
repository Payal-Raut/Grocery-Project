import React, { useState, useRef, useEffect } from 'react';
import { supportApi } from '../api';
import { useAppContext } from '../context/AppContext';

const QUICK_PROMPTS = [
    "What fresh vegetables are in stock?",
    "Check my order status",
    "What is your return & refund policy?",
    "How do I cancel an order?",
];

const Chatbot = () => {
    const { navigate, currency } = useAppContext();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            text: "Hi! I'm Grocify AI. Ask me about products, stock availability, recommendations, delivery, cancellations, returns, or your order status.",
            products: [],
        },
    ]);

    const endRef = useRef(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, open]);

    const sendMessage = async (textOverride) => {
        const text = (textOverride ?? input).trim();
        if (!text || loading) return;

        const nextMessages = [...messages, { role: "user", text, products: [] }];
        setMessages(nextMessages);
        if (!textOverride) setInput("");
        setLoading(true);

        try {
            const history = nextMessages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
            const res = await supportApi.sendChatMessage(text, history);
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: res.reply || "How else can I help you today?",
                    products: res.suggestedProducts || [],
                },
            ]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: "Sorry, I'm having trouble connecting right now. You can browse products directly or raise a request on the Support page.",
                    products: [],
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {open && (
                <div className="mb-3 w-[340px] sm:w-[380px] h-[490px] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white px-5 py-4 flex items-center justify-between">
                        <div>
                            <h3 className="font-extrabold text-sm">Grocify AI Assistant</h3>
                            <p className="text-[11px] text-emerald-100">Catalog, Orders & Support Helper</p>
                        </div>
                        <button
                            onClick={() => setOpen(false)}
                            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-sm font-bold cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                                <div
                                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${msg.role === "user"
                                            ? "bg-primary text-white rounded-br-xs"
                                            : "bg-white border border-slate-200 text-slate-700 rounded-bl-xs shadow-xs"
                                        }`}
                                >
                                    {msg.text}
                                </div>

                                {msg.products?.length > 0 && (
                                    <div className="mt-2 space-y-1.5 w-[85%]">
                                        {msg.products.map((p) => (
                                            <button
                                                key={p._id}
                                                onClick={() => {
                                                    navigate(`/products/${(p.category || 'groceries').toLowerCase()}/${p._id}`);
                                                    setOpen(false);
                                                }}
                                                className="w-full flex items-center justify-between bg-white border border-emerald-200 hover:border-primary rounded-xl p-2 text-left transition cursor-pointer"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <img src={p.image?.[0]} alt={p.name} className="w-8 h-8 object-contain rounded" />
                                                    <span className="text-[11px] font-bold text-slate-800 truncate">{p.name}</span>
                                                </div>
                                                <span className="text-[11px] font-black text-primary shrink-0 ml-2">
                                                    {currency}{p.offerPrice}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="text-xs text-slate-400 italic px-2">Grocify AI is typing...</div>
                        )}
                        <div ref={endRef} />
                    </div>

                    {/* Quick Prompts */}
                    <div className="px-3 py-2 border-t border-slate-100 bg-white flex gap-1.5 overflow-x-auto no-scrollbar">
                        {QUICK_PROMPTS.map((q) => (
                            <button
                                key={q}
                                onClick={() => sendMessage(q)}
                                className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0 hover:bg-emerald-100 cursor-pointer"
                            >
                                {q}
                            </button>
                        ))}
                    </div>

                    {/* Input */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendMessage();
                        }}
                        className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about groceries, orders, returns..."
                            className="flex-1 text-xs px-3.5 py-2.5 rounded-full bg-slate-100 outline-none focus:bg-white focus:ring-2 focus:ring-emerald-100 border border-transparent focus:border-primary"
                        />
                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            className="px-4 py-2 bg-primary hover:bg-primary-dull text-white text-xs font-bold rounded-full cursor-pointer disabled:opacity-50"
                        >
                            Send
                        </button>
                    </form>
                </div>
            )}

            {/* Toggle Floating Button */}
            <button
                onClick={() => setOpen((prev) => !prev)}
                className="ml-auto flex items-center gap-2 px-4 py-3 rounded-full bg-primary hover:bg-primary-dull text-white font-bold text-xs shadow-xl shadow-emerald-600/30 transition cursor-pointer"
                aria-label="Open Grocify AI Assistant"
            >
                <span className="text-base">💬</span>
                <span>{open ? "Close Chat" : "Grocify AI"}</span>
            </button>
        </div>
    );
};

export default Chatbot;