import React, { useEffect, useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import ProductCard from '../components/ProductCard';
import { categories } from '../assets/assets';

const PRICE_RANGES = [
    { id: 'all', label: 'All Prices' },
    { id: 'under-50', label: 'Under ₹50', test: (p) => p.offerPrice < 50 },
    { id: '50-100', label: '₹50 - ₹100', test: (p) => p.offerPrice >= 50 && p.offerPrice <= 100 },
    { id: '100-500', label: '₹100 - ₹500', test: (p) => p.offerPrice > 100 && p.offerPrice <= 500 },
    { id: 'above-500', label: 'Over ₹500', test: (p) => p.offerPrice > 500 },
];

const ITEMS_PER_PAGE = 12;

const AllProducts = () => {
    const { products, searchQuery, setSearchQuery } = useAppContext();
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [priceRange, setPriceRange] = useState("all");
    const [sortBy, setSortBy] = useState("featured");
    const [hideOutOfStock, setHideOutOfStock] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [filterProducts, setFilterProducts] = useState([]);

    useEffect(() => {
        let result = [...products];

        // 1. Filter by category
        if (selectedCategory !== "all") {
            result = result.filter(
                (p) => p.category?.toLowerCase() === selectedCategory.toLowerCase()
            );
        }

        // 2. Filter by search query
        if (typeof searchQuery === 'string' && searchQuery.trim().length > 0) {
            result = result.filter((p) =>
                p.name.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // 3. Filter by price range
        if (priceRange !== "all") {
            const rangeConfig = PRICE_RANGES.find((r) => r.id === priceRange);
            if (rangeConfig && rangeConfig.test) {
                result = result.filter(rangeConfig.test);
            }
        }

        // 4. Sort results
        if (sortBy === "price-low") {
            result.sort((a, b) => (a.offerPrice || 0) - (b.offerPrice || 0));
        } else if (sortBy === "price-high") {
            result.sort((a, b) => (b.offerPrice || 0) - (a.offerPrice || 0));
        } else if (sortBy === "discount") {
            result.sort((a, b) => {
                const discA = a.price ? (a.price - a.offerPrice) / a.price : 0;
                const discB = b.price ? (b.price - b.offerPrice) / b.price : 0;
                return discB - discA;
            });
        } else if (sortBy === "name-asc") {
            result.sort((a, b) => a.name.localeCompare(b.name));
        }

        setFilterProducts(result);
        setCurrentPage(1); // Reset to first page on filter change
    }, [products, searchQuery, selectedCategory, priceRange, sortBy]);

    // Show all products by default (with Sold Out badges); allow user toggle to hide out-of-stock
    const activeList = useMemo(() => {
        if (hideOutOfStock) {
            return filterProducts.filter((p) => p.inStock && (p.stock === undefined || p.stock > 0));
        }
        return filterProducts;
    }, [filterProducts, hideOutOfStock]);

    // Pagination calculations
    const totalPages = Math.ceil(activeList.length / ITEMS_PER_PAGE) || 1;
    const paginatedProducts = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return activeList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [activeList, currentPage]);

    const hasActiveFilters = selectedCategory !== "all" || priceRange !== "all" || sortBy !== "featured" || Boolean(searchQuery) || hideOutOfStock;

    const resetAllFilters = () => {
        setSelectedCategory("all");
        setPriceRange("all");
        setSortBy("featured");
        setSearchQuery("");
        setHideOutOfStock(false);
        setCurrentPage(1);
    };

    return (
        <div className='mt-8 mb-20 flex flex-col'>

            {/* Header Section */}
            <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6'>
                <div>
                    <h1 className='text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight'>
                        {selectedCategory === "all" ? "All Groceries" : categories.find(c => c.path === selectedCategory)?.text || selectedCategory}
                    </h1>
                    <p className='text-xs sm:text-sm text-slate-500 mt-1'>
                        Showing {activeList.length} fresh products
                        {searchQuery ? ` matching "${searchQuery}"` : ""}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* Hide Out of Stock Toggle */}
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none bg-slate-100/80 px-3 py-1.5 rounded-full hover:bg-slate-200/70 transition">
                        <input
                            type="checkbox"
                            checked={hideOutOfStock}
                            onChange={(e) => setHideOutOfStock(e.target.checked)}
                            className="accent-primary cursor-pointer w-3.5 h-3.5"
                        />
                        <span>In-Stock Only</span>
                    </label>

                    {hasActiveFilters && (
                        <button
                            onClick={resetAllFilters}
                            className="text-xs font-bold text-rose-500 hover:text-rose-600 bg-rose-50 border border-rose-100 px-3.5 py-1.5 rounded-full w-fit cursor-pointer transition active:scale-95 flex items-center gap-1.5"
                        >
                            <span>✕</span> Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
                <button
                    onClick={() => setSelectedCategory("all")}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${selectedCategory === "all"
                            ? "bg-primary text-white shadow-xs"
                            : "bg-white text-slate-600 border border-slate-200/80 hover:border-emerald-200"
                        }`}
                >
                    All Aisles
                </button>
                {categories.map((cat, idx) => (
                    <button
                        key={idx}
                        onClick={() => setSelectedCategory(cat.path)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 capitalize cursor-pointer ${selectedCategory.toLowerCase() === cat.path.toLowerCase()
                                ? "bg-primary text-white shadow-xs"
                                : "bg-white text-slate-600 border border-slate-200/80 hover:border-emerald-200"
                            }`}
                    >
                        {cat.text}
                    </button>
                ))}
            </div>

            {/* Filter & Sort Bar */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white border border-slate-200/80 rounded-2xl p-4 mb-8 shadow-xs">
                {/* Price Range Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto no-scrollbar">
                    {PRICE_RANGES.map((range) => (
                        <button
                            key={range.id}
                            onClick={() => setPriceRange(range.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition ${priceRange === range.id
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold"
                                    : "text-slate-600 hover:bg-slate-50 border border-transparent"
                                }`}
                        >
                            {range.label}
                        </button>
                    ))}
                </div>

                {/* Sort Dropdown */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sort By:</span>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-1.5 outline-none focus:border-primary focus:bg-white cursor-pointer transition"
                    >
                        <option value="featured">Featured Items</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="discount">Highest Discount</option>
                        <option value="name-asc">Alphabetical (A - Z)</option>
                    </select>
                </div>
            </div>

            {/* Products Grid */}
            {activeList.length === 0 ? (
                <div className='flex flex-col items-center justify-center min-h-[40vh] text-center p-8 bg-white rounded-3xl border border-slate-200'>
                    <span className="text-4xl mb-3">🔍</span>
                    <h3 className='text-lg font-bold text-slate-800'>No matching groceries found</h3>
                    <p className='text-slate-500 text-xs sm:text-sm mt-1 max-w-sm'>
                        Try adjusting your price range, searching for another keyword, or resetting your filters.
                    </p>
                    <button
                        onClick={resetAllFilters}
                        className="mt-4 px-6 py-2.5 bg-primary text-white text-xs font-bold rounded-full hover:bg-primary-dull transition cursor-pointer shadow-sm active:scale-95"
                    >
                        Reset All Filters
                    </button>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4 md:gap-5">
                        {paginatedProducts.map((product) => (
                            <ProductCard key={product._id} product={product} />
                        ))}
                    </div>

                    {/* Pagination Bar */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-12 pt-6 border-t border-slate-200/80">
                            <button
                                onClick={() => {
                                    setCurrentPage((prev) => Math.max(prev - 1, 1));
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                disabled={currentPage === 1}
                                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                ← Previous
                            </button>

                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                    <button
                                        key={page}
                                        onClick={() => {
                                            setCurrentPage(page);
                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                        }}
                                        className={`w-8 h-8 rounded-xl text-xs font-bold transition ${currentPage === page
                                                ? "bg-primary text-white shadow-xs"
                                                : "text-slate-600 hover:bg-slate-100"
                                            }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => {
                                    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                Next →
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default AllProducts;