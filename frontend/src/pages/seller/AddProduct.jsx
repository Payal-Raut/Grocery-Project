import React, { useState } from 'react';
import { assets, categories } from '../../assets/assets';
import { useAppContext } from '../../context/AppContext';
import { toast } from 'react-hot-toast';
import { productApi } from '../../api';

const AddProduct = () => {
    const { products, setProducts, navigate } = useAppContext();

    const [files, setFiles] = useState([null, null, null, null]);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("");
    const [price, setPrice] = useState("");
    const [offerPrice, setOfferPrice] = useState("");
    const [stock, setStock] = useState("25");
    const [loading, setLoading] = useState(false);

    const onSubmitHandler = async (event) => {
        event.preventDefault();
        setLoading(true);

        const stockNum = Math.max(0, parseInt(stock, 10) || 0);

        // Build FormData payload to send real image files
        const formData = new FormData();
        formData.append("name", name);
        formData.append("description", description);
        formData.append("category", category.toLowerCase());
        formData.append("price", price);
        formData.append("offerPrice", offerPrice);
        formData.append("stock", stockNum);
        formData.append("inStock", stockNum > 0);

        // Append non-null image files
        files.forEach((file) => {
            if (file) {
                formData.append("images", file);
            }
        });

        try {
            const data = await productApi.create(formData);
            if (data.success && data.product) {
                setProducts([data.product, ...products]);
                toast.success("Product added successfully to Grocify catalog!");
                navigate('/seller/products-list');
                return;
            }
        } catch (error) {
            console.error("Product upload error:", error);
            toast.error(error.data?.message || error.message || "Failed to add product. Please verify all fields.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="no-scrollbar flex-1 h-[95vh] overflow-y-scroll flex flex-col justify-between bg-slate-50/50">
            <form onSubmit={onSubmitHandler} className="md:p-10 p-4 space-y-6 max-w-xl">
                <div>
                    <h2 className="text-xl font-black text-slate-800 tracking-tight">Add New Grocery Product</h2>
                    <p className="text-xs text-slate-500 mt-1">Upload real high-resolution images to publish to the Grocify catalog.</p>
                </div>

                {/* Multi-Image File Selectors */}
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Product Images (Up to 4)</p>
                    <div className="flex flex-wrap items-center gap-3">
                        {Array(4).fill('').map((_, index) => (
                            <label key={index} htmlFor={`image${index}`} className="relative group cursor-pointer">
                                <input
                                    onChange={(event) => {
                                        const updatedFiles = [...files];
                                        updatedFiles[index] = event.target.files[0];
                                        setFiles(updatedFiles);
                                    }}
                                    type="file"
                                    accept="image/*"
                                    id={`image${index}`}
                                    hidden
                                />
                                <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-200 bg-white flex items-center justify-center p-2 group-hover:border-primary transition overflow-hidden">
                                    <img
                                        className="max-h-full max-w-full object-contain"
                                        src={files[index] ? URL.createObjectURL(files[index]) : assets.upload_area}
                                        alt={`Slot ${index + 1}`}
                                    />
                                </div>
                                {files[index] && (
                                    <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center">
                                        ✓
                                    </span>
                                )}
                            </label>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col gap-1 max-w-md">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700" htmlFor="product-name">Product Name</label>
                    <input
                        onChange={(e) => setName(e.target.value)}
                        value={name}
                        id="product-name"
                        type="text"
                        placeholder="e.g. Organic Farm Tomatoes 500g"
                        className="outline-none py-2.5 px-3.5 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-emerald-100 text-slate-800 text-sm bg-white"
                        required
                    />
                </div>

                <div className="flex flex-col gap-1 max-w-md">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700" htmlFor="product-description">Product Highlights (One per line)</label>
                    <textarea
                        onChange={(e) => setDescription(e.target.value)}
                        value={description}
                        id="product-description"
                        rows={4}
                        className="outline-none py-2.5 px-3.5 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-emerald-100 resize-none text-slate-800 text-sm bg-white"
                        placeholder="Farm fresh organic produce&#10;Rich in essential nutrients&#10;15-minute express delivery"
                        required
                    />
                </div>

                <div className="w-full flex flex-col gap-1 max-w-md">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700" htmlFor="category">Category / Aisle</label>
                    <select
                        onChange={(e) => setCategory(e.target.value)}
                        value={category}
                        id="category"
                        className="outline-none py-2.5 px-3.5 rounded-xl border border-slate-200 focus:border-primary text-slate-800 text-sm capitalize bg-white cursor-pointer"
                        required
                    >
                        <option value="">Select Category</option>
                        {categories.map((item, index) => (
                            <option value={item.path} key={index} className="capitalize">{item.text || item.path}</option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-3 gap-3 max-w-md">
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700" htmlFor="product-price">MRP (₹)</label>
                        <input
                            onChange={(e) => setPrice(e.target.value)}
                            value={price}
                            id="product-price"
                            type="number"
                            placeholder="99"
                            className="outline-none py-2.5 px-3 rounded-xl border border-slate-200 focus:border-primary text-slate-800 text-sm bg-white"
                            required
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700" htmlFor="offer-price">Sale (₹)</label>
                        <input
                            onChange={(e) => setOfferPrice(e.target.value)}
                            value={offerPrice}
                            id="offer-price"
                            type="number"
                            placeholder="79"
                            className="outline-none py-2.5 px-3 rounded-xl border border-slate-200 focus:border-primary text-slate-800 text-sm bg-white"
                            required
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700" htmlFor="product-stock">Stock Units</label>
                        <input
                            onChange={(e) => setStock(e.target.value)}
                            value={stock}
                            id="product-stock"
                            type="number"
                            min="0"
                            placeholder="25"
                            className="outline-none py-2.5 px-3 rounded-xl border border-slate-200 focus:border-primary text-slate-800 text-sm bg-white"
                            required
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="px-8 cursor-pointer py-3 bg-primary hover:bg-primary-dull transition text-white font-bold rounded-xl shadow-md shadow-emerald-600/20 disabled:opacity-50 text-sm"
                >
                    {loading ? "Uploading to Cloudinary..." : "Publish Product to Grocify"}
                </button>
            </form>
        </div>
    );
};

export default AddProduct;