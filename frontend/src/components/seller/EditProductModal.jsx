import React, { useState } from 'react';
import { categories } from '../../assets/assets';
import { productApi } from '../../api';
import { toast } from 'react-hot-toast';

const EditProductModal = ({ product, onClose, onSaved }) => {
    const [name, setName] = useState(product?.name || "");
    const [category, setCategory] = useState(product?.category || "");
    const [price, setPrice] = useState(product?.price || 0);
    const [offerPrice, setOfferPrice] = useState(product?.offerPrice || 0);
    const [stock, setStock] = useState(product?.stock ?? 25);
    const [description, setDescription] = useState(
        Array.isArray(product?.description) ? product.description.join("\n") : (product?.description || "")
    );
    const [files, setFiles] = useState([]);
    const [saving, setSaving] = useState(false);

    if (!product) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        const formData = new FormData();
        formData.append("name", name);
        formData.append("category", category.toLowerCase());
        formData.append("price", price);
        formData.append("offerPrice", offerPrice);
        formData.append("stock", stock);
        formData.append("description", description);
        files.slice(0, 4).forEach((f) => formData.append("images", f));

        try {
            const res = await productApi.update(product._id, formData);
            if (res.success && res.product) {
                toast.success("Product updated!");
                onSaved(res.product);
                onClose();
            }
        } catch (err) {
            toast.error(err.message || "Failed to update product");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleSubmit}
                className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto"
            >
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold text-slate-900">Edit Product</h3>
                    <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Product Name</label>
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Category</label>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm capitalize bg-white outline-none focus:border-primary"
                    >
                        {categories.map((c, idx) => (
                            <option key={idx} value={c.path}>{c.text || c.path}</option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">MRP (₹)</label>
                        <input
                            type="number"
                            required
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Sale (₹)</label>
                        <input
                            type="number"
                            required
                            value={offerPrice}
                            onChange={(e) => setOfferPrice(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Stock</label>
                        <input
                            type="number"
                            min="0"
                            required
                            value={stock}
                            onChange={(e) => setStock(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Highlights (one per line)</label>
                    <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-primary resize-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Replace Images (Optional)</label>
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 4))}
                        className="text-xs text-slate-600"
                    />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
                        Cancel
                    </button>
                    <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-dull text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditProductModal;