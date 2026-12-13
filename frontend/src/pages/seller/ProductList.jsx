import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { toast } from 'react-hot-toast';
import { productApi } from '../../api';
import EditProductModal from '../../components/seller/EditProductModal';

const ProductList = () => {
    const { products, setProducts, currency } = useAppContext();
    const [editingProduct, setEditingProduct] = useState(null);
    const [stockDrafts, setStockDrafts] = useState({});

    const handleToggleStock = async (product) => {
        const updatedStatus = !product.inStock;
        try {
            const data = await productApi.toggleStock(product._id, updatedStatus);
            if (data && data.success) {
                setProducts(products.map((p) => (p._id === product._id ? { ...p, inStock: updatedStatus } : p)));
                toast.success(data.message);
            }
        } catch (err) {
            toast.error(err.message || "Failed to update stock status");
        }
    };

    const handleSaveStockQty = async (product) => {
        const qty = Math.max(0, parseInt(stockDrafts[product._id] ?? product.stock ?? 25, 10) || 0);
        try {
            const res = await productApi.update(product._id, { stock: qty });
            if (res.success && res.product) {
                setProducts(products.map((p) => (p._id === product._id ? res.product : p)));
                toast.success(`Stock updated to ${qty} units`);
            }
        } catch (err) {
            toast.error(err.message || "Failed to update stock");
        }
    };

    const handleDelete = async (product) => {
        if (!window.confirm(`Delete "${product.name}" from Grocify catalog?`)) return;
        try {
            const res = await productApi.delete(product._id);
            if (res.success) {
                setProducts(products.filter((p) => p._id !== product._id));
                toast.success("Product deleted");
            }
        } catch (err) {
            toast.error(err.message || "Failed to delete product");
        }
    };

    return (
        <div className="no-scrollbar flex-1 h-[95vh] overflow-y-scroll flex flex-col justify-between bg-slate-50/50">
            <EditProductModal
                product={editingProduct}
                onClose={() => setEditingProduct(null)}
                onSaved={(updated) => setProducts(products.map((p) => (p._id === updated._id ? updated : p)))}
            />

            <div className="w-full md:p-10 p-4">
                <h2 className="pb-4 text-2xl font-black text-slate-900 tracking-tight">Product Catalog ({products.length})</h2>
                <div className="max-w-5xl w-full overflow-x-auto rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <table className="w-full text-left">
                        <thead className="text-slate-600 bg-slate-50 text-xs uppercase font-bold">
                            <tr>
                                <th className="px-4 py-3.5">Product</th>
                                <th className="px-4 py-3.5">Category</th>
                                <th className="px-4 py-3.5">Price</th>
                                <th className="px-4 py-3.5">Inventory</th>
                                <th className="px-4 py-3.5">Status</th>
                                <th className="px-4 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm text-slate-600 divide-y divide-slate-100">
                            {products.map((product) => (
                                <tr key={product._id} className="hover:bg-slate-50/60 transition">
                                    <td className="px-4 py-3 flex items-center space-x-3">
                                        <div className="border border-slate-200 rounded-xl p-1.5 w-12 h-12 flex items-center justify-center shrink-0">
                                            <img src={product.image?.[0]} alt={product.name} className="max-h-full max-w-full object-contain" />
                                        </div>
                                        <span className="font-bold text-slate-800 truncate max-w-[180px]">{product.name}</span>
                                    </td>
                                    <td className="px-4 py-3 capitalize text-xs font-medium text-slate-500">{product.category}</td>
                                    <td className="px-4 py-3 font-bold text-slate-800">
                                        {currency}{product.offerPrice}
                                        {product.price > product.offerPrice && (
                                            <span className="block text-[11px] line-through text-slate-400 font-normal">{currency}{product.price}</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5">
                                            <input
                                                type="number"
                                                min="0"
                                                value={stockDrafts[product._id] ?? product.stock ?? 25}
                                                onChange={(e) => setStockDrafts({ ...stockDrafts, [product._id]: e.target.value })}
                                                className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-primary"
                                            />
                                            <button
                                                onClick={() => handleSaveStockQty(product)}
                                                className="px-2 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg text-[11px] font-bold cursor-pointer"
                                            >
                                                Save
                                            </button>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(product.inStock && (product.stock === undefined || product.stock > 0))}
                                                onChange={() => handleToggleStock(product)}
                                                className="sr-only peer"
                                            />
                                            <div className="w-10 h-5 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                                        </label>
                                    </td>
                                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                                        <button
                                            onClick={() => setEditingProduct(product)}
                                            className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold cursor-pointer"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDelete(product)}
                                            className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold cursor-pointer"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ProductList;