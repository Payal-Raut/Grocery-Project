import React, { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { toast } from 'react-hot-toast';
import { authApi } from '../../api';

const SellerLogin = () => {
    const { isSeller, setIsSeller, navigate } = useAppContext();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isSeller) {
            navigate('/seller');
        }
    }, [isSeller, navigate]);

    const onSubmitHandler = async (event) => {
        event.preventDefault();
        setLoading(true);
        try {
            const data = await authApi.sellerLogin({ email, password });
            if (data.success) {
                setIsSeller(true);
                toast.success(data.message || "Seller logged in successfully!");
                navigate('/seller');
            } else {
                toast.error(data.message || "Invalid seller credentials");
            }
        } catch (error) {
            console.error("Seller login error:", error);
            // Strict error notification - never grant admin access on failure
            const errorMessage = error.data?.message || error.message || "Invalid seller credentials. Access denied.";
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return !isSeller && (
        <form onSubmit={onSubmitHandler} className='min-h-[80vh] flex items-center justify-center text-sm text-gray-600 px-4'>
            <div className='flex flex-col gap-5 m-auto items-start p-8 py-10 w-full max-w-sm rounded-2xl shadow-lg border border-gray-200 bg-white'>
                <p className='text-2xl font-bold mx-auto text-slate-800'>
                    <span className='text-primary'>Grocify </span>Seller Hub
                </p>

                <div className='w-full'>
                    <label className='block text-xs font-semibold uppercase text-gray-500 mb-1'>Admin / Seller Email</label>
                    <input
                        onChange={(e) => setEmail(e.target.value)}
                        value={email}
                        className='border border-gray-300 rounded-lg w-full p-2.5 outline-primary text-gray-800 text-sm focus:border-primary'
                        type="email"
                        placeholder='admin@grocery.com'
                        required
                    />
                </div>
                <div className='w-full'>
                    <label className='block text-xs font-semibold uppercase text-gray-500 mb-1'>Password</label>
                    <input
                        onChange={(e) => setPassword(e.target.value)}
                        value={password}
                        className='border border-gray-300 rounded-lg w-full p-2.5 outline-primary text-gray-800 text-sm focus:border-primary'
                        type="password"
                        placeholder='••••••••'
                        required
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className='bg-primary hover:bg-primary-dull transition-colors text-white w-full py-2.5 rounded-lg font-bold cursor-pointer mt-2 disabled:opacity-50 shadow-sm text-sm'
                >
                    {loading ? "Verifying..." : "Login to Seller Hub"}
                </button>
            </div>
        </form>
    );
};

export default SellerLogin;