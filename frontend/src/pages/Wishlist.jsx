import React from 'react';
import { useAppContext } from '../context/AppContext';
import ProductCard from '../components/ProductCard';
import { Link } from 'react-router-dom';

const Wishlist = () => {
    const { wishlist, user, setShowUserLogin } = useAppContext();

    if (!user) {
        return (
            <div className="my-16 max-w-lg mx-auto text-center bg-white rounded-3xl border border-slate-200 p-10">
                <span className="text-5xl block mb-4">💚</span>
                <h2 className="text-2xl font-extrabold text-slate-900">Sign In to View Wishlist</h2>
                <p className="text-sm text-slate-500 mt-2">Save your favorite groceries for fast one-tap reordering.</p>
                <button
                    onClick={() => setShowUserLogin(true)}
                    className="mt-6 px-7 py-3 bg-primary text-white font-bold text-xs rounded-full cursor-pointer"
                >
                    Sign In
                </button>
            </div>
        );
    }

    return (
        <div className="mt-8 mb-20">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Wishlist ({wishlist.length})</h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">Your saved Grocify favorites.</p>
                </div>
                <Link to="/products" className="text-xs font-bold text-primary hover:underline">Explore Store →</Link>
            </div>

            {wishlist.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8">
                    <span className="text-5xl mb-3 block">🧺</span>
                    <h3 className="text-lg font-bold text-slate-800">Your Wishlist is Empty</h3>
                    <p className="text-slate-500 text-sm mt-1">Tap the heart icon on any grocery item to save it here.</p>
                    <Link to="/products" className="inline-block mt-6 px-6 py-2.5 bg-primary text-white text-xs font-bold rounded-full">
                        Browse Groceries
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {wishlist.map((product) => (
                        <ProductCard key={product._id} product={product} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default Wishlist;