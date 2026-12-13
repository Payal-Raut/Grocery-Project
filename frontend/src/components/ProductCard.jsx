import React from 'react';
import { motion } from 'framer-motion';
import { assets } from '../assets/assets';
import { useAppContext } from '../context/AppContext';

const ProductCard = ({ product }) => {
  const {
    cartItems,
    addToCart,
    removeFromCart,
    currency,
    navigate,
    toggleWishlist,
    isInWishlist,
  } = useAppContext();

  if (!product) return null;

  const isInCart = Boolean(cartItems[product._id]);
  const currentQty = cartItems[product._id] || 0;
  const rating = product.ratingAverage > 0 ? product.ratingAverage : 4.0;
  const wishlisted = isInWishlist(product._id);

  const discountPercent = product.price > product.offerPrice
    ? Math.round(((product.price - product.offerPrice) / product.price) * 100)
    : 0;

  const isOutOfStock = product.inStock === false || (product.stock !== undefined && product.stock <= 0);
  const isLowStock = !isOutOfStock && product.stock !== undefined && product.stock <= 5;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      onClick={() => {
        navigate(`/products/${product.category.toLowerCase()}/${product._id}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className={`group relative bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 flex flex-col justify-between hover:shadow-card-hover hover:border-emerald-300 transition-colors duration-300 cursor-pointer overflow-hidden ${isOutOfStock ? 'opacity-85' : ''}`}
    >
      <div className="flex items-center justify-between w-full mb-2">
        {isOutOfStock ? (
          <span className="bg-rose-100 text-rose-700 text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            Sold Out
          </span>
        ) : discountPercent > 0 ? (
          <span className="bg-amber-100 text-amber-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            {discountPercent}% OFF
          </span>
        ) : (
          <span className="bg-emerald-50 text-emerald-700 text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full">
            Fresh
          </span>
        )}

        <motion.button
          whileTap={{ scale: 0.8 }}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product._id);
          }}
          aria-label="Toggle wishlist"
          className={`w-7 h-7 rounded-full flex items-center justify-center text-sm transition cursor-pointer ${wishlisted ? 'bg-rose-50 text-rose-500' : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50'
            }`}
        >
          {wishlisted ? '♥' : '♡'}
        </motion.button>
      </div>

      <div className="w-full aspect-square flex items-center justify-center p-2 mb-2 rounded-xl bg-slate-50/60 group-hover:bg-emerald-50/30 transition-colors relative">
        <img
          className={`max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300 ${isOutOfStock ? 'grayscale' : ''}`}
          src={product.image?.[0]}
          alt={product.name}
          loading="lazy"
        />
        {isOutOfStock && (
          <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px] rounded-xl flex items-center justify-center">
            <span className="bg-rose-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-md">
              OUT OF STOCK
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 justify-between mt-1">
        <div>
          <span className="text-[10px] text-slate-400 capitalize font-medium">{product.category}</span>
          <h3 className="text-slate-800 font-semibold text-sm sm:text-base line-clamp-1 group-hover:text-primary transition-colors" title={product.name}>
            {product.name}
          </h3>

          <div className="flex items-center gap-1 mt-1">
            {Array(5).fill('').map((_, i) => (
              <img key={i} className="w-3 sm:w-3.5 h-3 sm:h-3.5" src={i < Math.round(rating) ? assets.star_icon : assets.star_dull_icon} alt="star" />
            ))}
            <span className="text-[11px] text-slate-400 font-medium ml-1">{Number(rating).toFixed(1)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-slate-900 font-bold text-base sm:text-lg">{currency}{product.offerPrice}</span>
              {product.price > product.offerPrice && (
                <span className="line-through text-xs text-slate-400">{currency}{product.price}</span>
              )}
            </div>
            {isOutOfStock ? (
              <p className="text-[10px] text-rose-600 font-bold">Out of Stock</p>
            ) : isLowStock ? (
              <p className="text-[10px] text-amber-600 font-bold">Only {product.stock} left!</p>
            ) : (
              <p className="text-[10px] text-emerald-600 font-semibold">In Stock ({product.stock ?? 25})</p>
            )}
          </div>

          <div onClick={(e) => e.stopPropagation()}>
            {isOutOfStock ? (
              <button disabled className="bg-slate-100 text-slate-400 border border-slate-200 px-3 py-1.5 rounded-full text-xs font-bold cursor-not-allowed">
                Sold Out
              </button>
            ) : !isInCart ? (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => addToCart(product._id)}
                className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-primary hover:text-white text-emerald-800 border border-emerald-300 px-3 py-1.5 rounded-full text-xs font-bold transition-colors duration-200 cursor-pointer shadow-xs"
                aria-label={`Add ${product.name} to cart`}
              >
                <img src={assets.cart_icon} alt="cart" className="w-3.5 h-3.5 opacity-80" />
                <span>ADD</span>
              </motion.button>
            ) : (
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="flex items-center justify-between bg-primary text-white rounded-full px-2 py-1 gap-2 text-xs font-bold shadow-xs"
              >
                <button onClick={() => removeFromCart(product._id)} className="w-5 h-5 flex items-center justify-center hover:bg-black/20 rounded-full transition cursor-pointer text-sm font-black">−</button>
                <span className="min-w-[12px] text-center text-xs font-bold">{currentQty}</span>
                <button onClick={() => addToCart(product._id)} className="w-5 h-5 flex items-center justify-center hover:bg-black/20 rounded-full transition cursor-pointer text-sm font-black">+</button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;