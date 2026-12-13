import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Link, useParams } from 'react-router-dom';
import { assets } from '../assets/assets';
import ProductCard from '../components/ProductCard';
import { productApi } from '../api';
import { toast } from 'react-hot-toast';

const ProductDetails = () => {
  const { products, currency, navigate, addToCart, user, setShowUserLogin, toggleWishlist, isInWishlist } = useAppContext();
  const { id } = useParams();

  const [relatedProducts, setRelatedProducts] = useState([]);
  const [frequentlyBought, setFrequentlyBought] = useState([]);
  const [thumbnail, setThumbnail] = useState(null);

  // DB-backed Reviews state
  const [reviews, setReviews] = useState([]);
  const [ratingAverage, setRatingAverage] = useState(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [reviewerComment, setReviewerComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const product = products.find((item) => item._id === id);

  useEffect(() => {
    if (!id) return;
    setThumbnail(product?.image?.[0] || null);

    // Track recently viewed IDs in localStorage
    try {
      const raw = localStorage.getItem('grocify_recently_viewed');
      const prev = raw ? JSON.parse(raw) : [];
      const updated = [id, ...prev.filter((pid) => pid !== id)].slice(0, 6);
      localStorage.setItem('grocify_recently_viewed', JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }

    // Load DB reviews
    productApi.getReviews(id)
      .then((res) => {
        if (res?.success) {
          setReviews(res.reviews || []);
          setRatingAverage(res.ratingAverage || 0);
        }
      })
      .catch(() => setReviews([]));

    // Load server-side recommendations (related + frequently bought together)
    productApi.getRecommendations(id)
      .then((res) => {
        if (res?.success) {
          setRelatedProducts(res.related || []);
          setFrequentlyBought(res.frequentlyBoughtTogether || []);
        }
      })
      .catch(() => {
        if (products.length > 0 && product) {
          setRelatedProducts(
            products.filter((item) => item.category === product.category && item._id !== product._id).slice(0, 5)
          );
        }
      });
  }, [id, product?.image?.[0]]);

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to submit a review");
      setShowUserLogin(true);
      return;
    }
    if (!reviewerComment.trim()) {
      toast.error("Please write your review comment");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await productApi.addReview({
        productId: id,
        rating: userRating,
        comment: reviewerComment.trim(),
      });
      if (res.success && res.review) {
        setReviews((prev) => [res.review, ...prev.filter((r) => r._id !== res.review._id)]);
        setRatingAverage(res.ratingAverage || userRating);
        setReviewerComment('');
        setShowReviewForm(false);
        toast.success("Thank you! Your review has been published.");
      }
    } catch (err) {
      toast.error(err.message || "Failed to save review");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
        <p className="text-lg font-semibold text-slate-700">Product not found</p>
        <Link to="/products" className="mt-4 px-6 py-2.5 bg-primary text-white rounded-full text-sm font-bold">
          Back to Groceries
        </Link>
      </div>
    );
  }

  const discountPercent = product.price > product.offerPrice
    ? Math.round(((product.price - product.offerPrice) / product.price) * 100)
    : 0;

  const displayRating = ratingAverage > 0 ? ratingAverage.toFixed(1) : (product.ratingAverage > 0 ? product.ratingAverage.toFixed(1) : "4.0");
  const isOutOfStock = product.inStock === false || (product.stock !== undefined && product.stock <= 0);
  const isLowStock = !isOutOfStock && product.stock !== undefined && product.stock <= 5;
  const wishlisted = isInWishlist(product._id);

  return (
    <div className="mt-6 mb-20">
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-8 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-primary transition">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-primary transition">Groceries</Link>
        <span>/</span>
        <Link to={`/products/${product.category.toLowerCase()}`} className="capitalize hover:text-primary transition">
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-[200px]">{product.name}</span>
      </nav>

      {/* Main Product Card */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-14 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="md:col-span-6 flex flex-col-reverse sm:flex-row gap-4 items-center sm:items-start justify-center">
          <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-y-auto">
            {(product.image || []).map((image, index) => (
              <button
                key={index}
                onClick={() => setThumbnail(image)}
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 p-1.5 transition-all cursor-pointer bg-slate-50 shrink-0 ${thumbnail === image ? "border-primary shadow-sm scale-105" : "border-slate-200 hover:border-slate-300"
                  }`}
              >
                <img src={image} alt={`View ${index + 1}`} className="w-full h-full object-contain" />
              </button>
            ))}
          </div>

          <div className="flex-1 w-full max-w-md aspect-square rounded-2xl bg-slate-50/70 border border-slate-200/60 p-6 flex items-center justify-center relative overflow-hidden group">
            {isOutOfStock ? (
              <span className="absolute top-4 left-4 bg-rose-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-full">
                Sold Out
              </span>
            ) : discountPercent > 0 ? (
              <span className="absolute top-4 left-4 bg-accent text-slate-950 font-extrabold text-xs px-2.5 py-1 rounded-full">
                {discountPercent}% OFF
              </span>
            ) : null}
            <img
              src={thumbnail || product.image?.[0]}
              alt={product.name}
              className={`max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300 ${isOutOfStock ? 'grayscale' : ''}`}
            />
          </div>
        </div>

        <div className="md:col-span-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full capitalize">
                  {product.category}
                </span>
                {isOutOfStock ? (
                  <span className="text-xs text-rose-600 font-bold">✕ Out of Stock</span>
                ) : isLowStock ? (
                  <span className="text-xs text-amber-600 font-bold">⚡ Only {product.stock} left!</span>
                ) : (
                  <span className="text-xs text-emerald-600 font-bold">✓ In Stock</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product._id)}
                className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${wishlisted
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-rose-200'
                  }`}
              >
                {wishlisted ? '♥ Saved' : '♡ Save'}
              </button>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{product.name}</h1>

            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-0.5">
                {Array(5).fill('').map((_, i) => (
                  <img
                    key={i}
                    className="w-4 h-4"
                    src={i < Math.round(Number(displayRating)) ? assets.star_icon : assets.star_dull_icon}
                    alt="star"
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-slate-600">{displayRating}</span>
              <span className="text-xs text-slate-400">({reviews.length} reviews)</span>
            </div>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-3xl font-black text-slate-900">{currency}{product.offerPrice}</span>
              {product.price > product.offerPrice && (
                <span className="text-lg line-through text-slate-400">{currency}{product.price}</span>
              )}
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">About this Item</h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                {(product.description || []).map((desc, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    <span>{desc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mt-6 pt-6 border-t border-slate-100 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-base">🌱</span>
                <p className="text-[11px] font-bold text-slate-700 mt-1">100% Fresh</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-base">⚡</span>
                <p className="text-[11px] font-bold text-slate-700 mt-1">15-Min Delivery</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-base">🛡️</span>
                <p className="text-[11px] font-bold text-slate-700 mt-1">Easy Returns</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-8 pt-4">
            {isOutOfStock ? (
              <button disabled className="w-full py-4 px-6 rounded-full font-bold text-sm bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed">
                Currently Out of Stock
              </button>
            ) : (
              <>
                <button
                  onClick={() => addToCart(product._id)}
                  className="flex-1 py-3.5 px-6 rounded-full font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                >
                  Add to Basket
                </button>
                <button
                  onClick={() => {
                    addToCart(product._id);
                    navigate("/cart");
                  }}
                  className="flex-1 py-3.5 px-6 rounded-full font-bold text-sm bg-primary hover:bg-primary-dull text-white shadow-lg shadow-emerald-600/20 transition cursor-pointer"
                >
                  Buy Now
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Frequently Bought Together */}
      {frequentlyBought.length > 0 && (
        <section className="mt-14">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Pairs Well With</span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Frequently Bought Together</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {frequentlyBought.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* DB-Backed Customer Reviews */}
      <section className="mt-14 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Customer Reviews & Ratings</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Real feedback from Grocify shoppers.</p>
          </div>
          <button
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="px-5 py-2.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 rounded-full font-bold text-xs transition cursor-pointer"
          >
            {showReviewForm ? "Cancel" : "✍️ Write a Review"}
          </button>
        </div>

        {showReviewForm && (
          <form onSubmit={handleAddReview} className="my-6 p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Your Rating:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setUserRating(star)} className="p-1 cursor-pointer">
                    <img src={star <= userRating ? assets.star_icon : assets.star_dull_icon} alt={`${star} star`} className="w-5 h-5" />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              placeholder="Share how fresh and crisp this item arrived..."
              value={reviewerComment}
              onChange={(e) => setReviewerComment(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-primary"
              required
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="px-6 py-2.5 bg-primary hover:bg-primary-dull text-white text-xs font-bold rounded-full cursor-pointer disabled:opacity-50"
            >
              {submittingReview ? "Publishing..." : "Submit Review"}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No reviews yet. Be the first to review this item!</p>
        ) : (
          <div className="divide-y divide-slate-100 mt-4">
            {reviews.map((rev) => (
              <div key={rev._id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">{rev.userName}</span>
                    {rev.isVerifiedPurchase && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                        ✓ Verified Purchase
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {Array(5).fill('').map((_, i) => (
                    <img key={i} className="w-3.5 h-3.5" src={i < rev.rating ? assets.star_icon : assets.star_dull_icon} alt="star" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-slate-600 pt-1">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14">
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary">More from this aisle</span>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Related Fresh Items</h2>
            </div>
            <Link to="/products" className="text-xs sm:text-sm font-semibold text-primary hover:underline">View All →</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetails;