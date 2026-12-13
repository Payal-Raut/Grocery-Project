import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { toast } from 'react-hot-toast';
import { authApi } from '../api';
import { Link, useSearchParams } from 'react-router-dom';

const LoginPage = () => {
    const [searchParams] = useSearchParams();
    const verifyToken = searchParams.get('verifyToken');
    const resetToken = searchParams.get('resetToken');

    const [state, setState] = useState(resetToken ? "reset" : "login"); // 'login' | 'register' | 'forgot' | 'reset'
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const { user, setUser, navigate } = useAppContext();

    useEffect(() => {
        if (verifyToken) {
            authApi.verifyEmail(verifyToken)
                .then((res) => {
                    if (res.success) toast.success(res.message || "Email verified!");
                })
                .catch((err) => {
                    toast.error(err.message || "Email verification link expired or invalid.");
                });
        }
    }, [verifyToken]);

    useEffect(() => {
        if (resetToken) {
            setState("reset");
        }
    }, [resetToken]);

    useEffect(() => {
        if (user && state !== "reset") {
            navigate('/', { replace: true });
        }
    }, [user, navigate, state]);

    const onSubmitHandler = async (event) => {
        event.preventDefault();
        setLoading(true);
        try {
            if (state === "forgot") {
                const data = await authApi.forgotPassword(email);
                toast.success(data.message || "Password reset instructions sent if the account exists.");
                setState("login");
                return;
            }

            if (state === "reset") {
                const data = await authApi.resetPassword(resetToken, password);
                toast.success(data.message || "Password updated! Please sign in.");
                setPassword("");
                setState("login");
                navigate('/login', { replace: true });
                return;
            }

            const data = state === "login"
                ? await authApi.login({ email, password })
                : await authApi.register({ name, email, password });

            if (data.success && data.user) {
                setUser(data.user);
                toast.success(data.message || (state === "login" ? "Logged in successfully!" : "Account created successfully!"));
                navigate('/', { replace: true });
            } else {
                toast.error(data.message || "Authentication failed");
            }
        } catch (error) {
            console.error("Auth request error:", error);
            const errorMessage = error.data?.message || error.message || "Authentication failed. Please check your details.";
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const titles = {
        login: "Welcome Back to Grocify",
        register: "Join Grocify",
        forgot: "Reset Your Password",
        reset: "Set a New Password",
    };

    const subtitles = {
        login: "Sign in to access your orders, saved addresses, and express delivery.",
        register: "Create an account for farm-fresh groceries delivered to your door.",
        forgot: "Enter your registered email and we will send you a password reset link.",
        reset: "Choose a strong new password for your Grocify account.",
    };

    return (
        <div className="min-h-[70vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="w-full max-w-md space-y-8 bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-10 shadow-lg">
                <div className="text-center">
                    <span className="inline-block text-3xl mb-2">🌿</span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        {titles[state]}
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm text-slate-500">
                        {subtitles[state]}
                    </p>
                </div>

                <form onSubmit={onSubmitHandler} className="mt-8 space-y-4">
                    {state === "register" && (
                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                Full Name
                            </label>
                            <input
                                onChange={(e) => setName(e.target.value)}
                                value={name}
                                type="text"
                                placeholder="e.g. Aarav Sharma"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 text-sm transition"
                                required
                            />
                        </div>
                    )}

                    {state !== "reset" && (
                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                Email Address
                            </label>
                            <input
                                onChange={(e) => setEmail(e.target.value)}
                                value={email}
                                type="email"
                                placeholder="you@example.com"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 text-sm transition"
                                required
                            />
                        </div>
                    )}

                    {state !== "forgot" && (
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                    {state === "reset" ? "New Password" : "Password"}
                                </label>
                                {state === "login" && (
                                    <button
                                        type="button"
                                        onClick={() => setState("forgot")}
                                        className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                                    >
                                        Forgot password?
                                    </button>
                                )}
                            </div>
                            <input
                                onChange={(e) => setPassword(e.target.value)}
                                value={password}
                                type="password"
                                minLength={6}
                                placeholder="••••••••"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 text-sm transition"
                                required
                            />
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-6 py-3 px-4 bg-primary hover:bg-primary-dull text-white text-sm font-bold rounded-xl shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50"
                    >
                        {loading
                            ? "Processing..."
                            : state === "login"
                                ? "Sign In to Grocify"
                                : state === "register"
                                    ? "Create My Account"
                                    : state === "forgot"
                                        ? "Send Reset Link"
                                        : "Update Password"}
                    </button>
                </form>

                <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
                    {state === "login" ? (
                        <p>
                            Don't have an account?{' '}
                            <button
                                onClick={() => setState("register")}
                                className="text-primary font-bold hover:underline cursor-pointer"
                            >
                                Sign Up
                            </button>
                        </p>
                    ) : (
                        <p>
                            Already have an account?{' '}
                            <button
                                onClick={() => setState("login")}
                                className="text-primary font-bold hover:underline cursor-pointer"
                            >
                                Sign In
                            </button>
                        </p>
                    )}
                </div>

                <div className="text-center pt-2">
                    <Link to="/" className="text-xs font-medium text-slate-400 hover:text-slate-600">
                        ← Back to Shopping
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;