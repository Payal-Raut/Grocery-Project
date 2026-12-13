import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { authApi } from '../api';
import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';

const Profile = () => {
    const { user, setUser, setShowUserLogin } = useAppContext();
    const [name, setName] = useState(user?.name || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (user) {
            setName(user.name || '');
            setPhone(user.phone || '');
        }
    }, [user]);

    if (!user) {
        return (
            <div className="my-16 max-w-lg mx-auto text-center bg-white rounded-3xl border border-slate-200 p-10">
                <h2 className="text-2xl font-extrabold text-slate-900">Sign In to Manage Your Profile</h2>
                <button
                    onClick={() => setShowUserLogin(true)}
                    className="mt-6 px-7 py-3 bg-primary text-white font-bold text-xs rounded-full cursor-pointer"
                >
                    Sign In
                </button>
            </div>
        );
    }

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await authApi.updateProfile({ name, phone });
            if (res.success && res.user) {
                setUser(res.user);
                toast.success("Profile updated successfully");
            }
        } catch (err) {
            toast.error(err.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mt-8 mb-20 max-w-3xl mx-auto space-y-6">
            <div className="border-b border-slate-200 pb-4">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Account</h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Manage your Grocify profile, addresses, and saved items.</p>
            </div>

            <form onSubmit={handleSave} className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Details</span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${user.isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                        {user.isVerified ? '✓ Email Verified' : 'Email Pending Verification'}
                    </span>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name</label>
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email</label>
                    <input
                        type="email"
                        disabled
                        value={user.email || ''}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Phone Number</label>
                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                    />
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-primary hover:bg-primary-dull text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                    {saving ? "Saving..." : "Save Changes"}
                </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link to="/my-orders" className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-primary transition">
                    <p className="font-bold text-slate-800 text-sm">📦 My Orders</p>
                    <p className="text-xs text-slate-500 mt-1">Track, cancel, return or replace</p>
                </Link>
                <Link to="/wishlist" className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-primary transition">
                    <p className="font-bold text-slate-800 text-sm">♥ Wishlist</p>
                    <p className="text-xs text-slate-500 mt-1">View saved favorites</p>
                </Link>
                <Link to="/add-address" className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-primary transition">
                    <p className="font-bold text-slate-800 text-sm">📍 Saved Addresses</p>
                    <p className="text-xs text-slate-500 mt-1">Add a new delivery address</p>
                </Link>
            </div>
        </div>
    );
};

export default Profile;