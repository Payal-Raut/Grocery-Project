import React, { useEffect, useState } from 'react';
import { productApi } from '../api';
import { useAppContext } from '../context/AppContext';
import ProductCard from './ProductCard';

const RecommendationsSection = () => {
    const { user, products } = useAppContext();
    const [personalized, setPersonalized] = useState([]);
    const [recentlyViewed, setRecentlyViewed] = useState([]);

    useEffect(() => {
        productApi.getTrending()
            .then((res) => {
                if (res?.success && Array.isArray(res.personalized)) {
                    setPersonalized(res.personalized);
                }
            })
            .catch(() => null);

        try {
            const raw = localStorage.getItem('grocify_recently_viewed');
            const ids = raw ? JSON.parse(raw) : [];
            if (Array.isArray(ids) && products.length > 0) {
                const matched = ids
                    .map((id) => products.find((p) => p._id === id))
                    .filter(Boolean);
                setRecentlyViewed(matched.slice(0, 5));
            }
        } catch {
            setRecentlyViewed([]);
        }
    }, [user, products]);

    if (personalized.length === 0 && recentlyViewed.length === 0) return null;

    return (
        <div className="space-y-14 mt-14">
            {personalized.length > 0 && (
                <section>
                    <div className="mb-6">
                        <span className="text-xs font-bold uppercase tracking-wider text-primary">Picked For You</span>
                        <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Based on Your Orders</h2>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
                        {personalized.slice(0, 5).map((p) => (
                            <ProductCard key={p._id} product={p} />
                        ))}
                    </div>
                </section>
            )}

            {recentlyViewed.length > 0 && (
                <section>
                    <div className="mb-6">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Your History</span>
                        <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Recently Viewed</h2>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
                        {recentlyViewed.map((p) => (
                            <ProductCard key={p._id} product={p} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default RecommendationsSection;