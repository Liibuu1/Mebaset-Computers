import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  BadgeCheck,
  Box,
  Check,
  LogIn,
  MessageSquarePlus,
  Minus,
  Pencil,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildTelegramUrl,
  formatEtb,
  type ProductItem,
  type ShowcaseModelId,
} from '../data/catalog';
import type { GoogleSignInResult } from '../lib/firebase';
import {
  computeOverallRatingSummary,
  deleteReview,
  findEligibleVerifiedOrder,
  saveProductReview,
  type OrderRecord,
  type ReviewRecord,
} from '../lib/storeService';
import { StarDisplay, StarPicker, VerifiedBadge } from './StarRating';

interface QuickViewModalProps {
  product: ProductItem | null;
  telegramUsername?: string;
  outOfStockLabel?: string;
  addToCartLabel?: string;
  reviews?: ReviewRecord[];
  user?: User | null;
  isAdmin?: boolean;
  myOrders?: OrderRecord[];
  onSignIn?: () => Promise<GoogleSignInResult>;
  onReviewsChanged?: () => Promise<void>;
  onClose: () => void;
  onAddToBag: (product: ProductItem, quantity: number) => void;
  onViewIn3D: (modelId: ShowcaseModelId) => void;
}

export function QuickViewModal({
  product,
  telegramUsername,
  outOfStockLabel = 'Out of Stock',
  addToCartLabel = 'Add to Cart',
  reviews = [],
  user = null,
  isAdmin = false,
  myOrders = [],
  onSignIn,
  onReviewsChanged,
  onClose,
  onAddToBag,
  onViewIn3D,
}: QuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [addedFlash, setAddedFlash] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);

  const productReviews = useMemo(() => {
    if (!product) return [];
    return reviews.filter((r) => r.productId === product.id);
  }, [reviews, product]);

  const ratingSummary = useMemo(
    () => computeOverallRatingSummary(productReviews),
    [productReviews],
  );

  const myReview = useMemo(() => {
    if (!user) return null;
    return productReviews.find((r) => r.authorUid === user.uid) ?? null;
  }, [productReviews, user]);

  const eligibleOrder = useMemo(() => {
    if (!user || !product) return null;
    return findEligibleVerifiedOrder(myOrders, product.name);
  }, [myOrders, user, product]);

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setAddedFlash(false);
    setShowReviewForm(false);
    setReviewError(null);
    setReviewSuccess(null);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  useEffect(() => {
    if (user?.displayName && !reviewAuthor) {
      setReviewAuthor(user.displayName.slice(0, 80));
    }
  }, [user, reviewAuthor]);

  if (!product) return null;

  const isOut = product.inStock === false;

  const openInlineReviewForm = () => {
    if (myReview) {
      setReviewRating(myReview.rating);
      setReviewAuthor(myReview.authorName);
      setReviewTitle(myReview.title ?? '');
      setReviewComment(myReview.comment);
    } else {
      setReviewRating(5);
      setReviewTitle('');
      setReviewComment('');
      if (user?.displayName) setReviewAuthor(user.displayName.slice(0, 80));
    }
    setReviewError(null);
    setReviewSuccess(null);
    setShowReviewForm((prev) => !prev);
  };

  const handleReviewSignIn = async () => {
    if (!onSignIn || signingIn) return;
    setSigningIn(true);
    setReviewError(null);
    try {
      const result = await onSignIn();
      if (!result.ok && !result.cancelled && result.message) {
        setReviewError(result.message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !product) return;
    setReviewError(null);
    setReviewSuccess(null);
    setReviewSaving(true);
    try {
      await saveProductReview({
        productId: product.id,
        productName: product.name,
        authorName: reviewAuthor,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        verifiedOrderId: eligibleOrder?.id,
        preserveExistingVerified: Boolean(myReview?.verified && !myReview?.verifiedOrderId),
      });
      await onReviewsChanged?.();
      setShowReviewForm(false);
      setReviewSuccess(
        myReview
          ? 'Review updated.'
          : eligibleOrder
            ? 'Published with Verified Purchase badge.'
            : 'Thank you for your review!',
      );
    } catch (err) {
      setReviewError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not save review right now.',
      );
    } finally {
      setReviewSaving(false);
    }
  };

  const handleReviewDelete = async (reviewId: string) => {
    setReviewError(null);
    try {
      await deleteReview(reviewId);
      await onReviewsChanged?.();
      setReviewSuccess('Review removed.');
    } catch {
      setReviewError('Could not remove review.');
    }
  };

  const handlePlateMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || product.videoUrl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = plateRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const ry = (nx - 0.5) * 14;
    const rx = (0.5 - ny) * 12;
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };

  const handlePlateLeave = () => {
    const el = plateRef.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
  };

  const handleAdd = () => {
    if (isOut) return;
    onAddToBag(product, quantity);
    setAddedFlash(true);
    window.setTimeout(() => {
      setAddedFlash(false);
      onClose();
    }, 360);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={onClose}
    >
      <aside
        className="drawer-enter relative flex h-full w-full max-w-lg flex-col border-s border-white/10 bg-[#101114] shadow-[-24px_0_70px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#8d929b]">
            <span className="font-label font-semibold tracking-[0.12em] text-[#7aa4ff] uppercase truncate">
              {product.categoryLabel}
            </span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="truncate">{isOut ? outOfStockLabel : product.availability}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product preview"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* Interactive Tilt Plate or Video Player */}
          <div
            className="flex items-center justify-center py-2"
            onPointerMove={handlePlateMove}
            onPointerLeave={handlePlateLeave}
          >
            {product.videoUrl ? (
              <div className="w-full overflow-hidden rounded-2xl border border-white/12 bg-[#07080a] shadow-2xl shadow-black/70">
                <video
                  src={product.videoUrl}
                  poster={product.videoPosterUrl || product.imageUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  aria-label={product.imageAlt}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            ) : (
              <div
                ref={plateRef}
                className="relative flex aspect-square w-full max-w-[300px] items-center justify-center overflow-hidden rounded-full border border-white/12 bg-[radial-gradient(65%_65%_at_50%_38%,#1a1d24_0%,#0b0c0e_100%)] p-5 shadow-[0_26px_60px_-20px_rgba(0,0,0,0.9),0_0_40px_-14px_rgba(61,123,255,0.28)] transition-transform duration-200 ease-out"
              >
                <div
                  className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full ${
                    product.stageStyle === 'plinth-light' ? 'bg-[#eceff3] p-5' : 'bg-[#090a0d]'
                  }`}
                >
                  <img
                    src={product.imageUrl}
                    alt={product.imageAlt}
                    className={`h-full w-full ${
                      product.stageStyle === 'plinth-light' ? 'object-contain' : 'object-cover'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          <h2
            id="quick-view-title"
            className="font-display mt-5 text-3xl font-bold tracking-tight text-[#eef0f3] uppercase sm:text-[2.1rem]"
            style={{ textWrap: 'balance' }}
          >
            {product.name}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#a8adb8]">
            {product.summary}
          </p>

          {/* 2-Column Hardware Specifications Grid */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#8d929b] uppercase">
              Key Highlights
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {product.specs.map((spec) => (
                <li
                  key={spec}
                  className="border-b border-white/8 pb-2 font-mono-tech text-xs text-[#eef0f3]"
                >
                  {spec}
                </li>
              ))}
              <li className="border-b border-white/8 pb-2 font-mono-tech text-xs text-[#7aa4ff]">
                Bale Robe · In-Store Checked
              </li>
            </ul>
          </div>

          {product.modelId && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewIn3D(product.modelId!);
              }}
              className="font-label mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white"
            >
              <Box className="h-4 w-4" />
              <span>Inspect Matching Model in 360° 3D Viewer</span>
            </button>
          )}

          {/* Customer Reviews & Ratings */}
          <div className="mt-7 border-t border-white/10 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#8d929b] uppercase">
                  Customer Reviews
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StarDisplay
                    rating={ratingSummary.average}
                    size="sm"
                    showValue={ratingSummary.count > 0}
                    count={ratingSummary.count}
                  />
                  {ratingSummary.verifiedCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#7aa4ff]">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      <span>{ratingSummary.verifiedCount} verified</span>
                    </span>
                  )}
                </div>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={openInlineReviewForm}
                  className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white whitespace-nowrap shrink-0"
                >
                  {myReview ? (
                    <>
                      <Pencil className="h-3 w-3 text-[#7aa4ff]" />
                      <span>{showReviewForm ? 'Close' : 'Edit'}</span>
                    </>
                  ) : (
                    <>
                      <MessageSquarePlus className="h-3.5 w-3.5 text-[#7aa4ff]" />
                      <span>{showReviewForm ? 'Close' : 'Review'}</span>
                    </>
                  )}
                </button>
              ) : (
                onSignIn && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handleReviewSignIn}
                    className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{signingIn ? 'Opening...' : 'Sign in'}</span>
                  </button>
                )
              )}
            </div>

            {reviewSuccess && (
              <p
                role="status"
                className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200"
              >
                {reviewSuccess}
              </p>
            )}
            {reviewError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200"
              >
                {reviewError}
              </p>
            )}

            {user && showReviewForm && (
              <form
                onSubmit={handleReviewSubmit}
                className="mt-4 space-y-3 rounded-2xl border border-white/12 bg-[#121317] p-4"
              >
                {eligibleOrder && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-[#7aa4ff]">
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Verified Purchase · {eligibleOrder.orderCode}</span>
                  </p>
                )}

                <StarPicker value={reviewRating} onChange={setReviewRating} />

                <input
                  type="text"
                  required
                  maxLength={80}
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="Your display name *"
                  className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3 py-2 text-xs text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={100}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline (optional)"
                  className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3 py-2 text-xs text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
                />
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this item..."
                  className="w-full resize-y rounded-xl border border-white/12 bg-[#0b0c0e] px-3 py-2 text-xs text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={reviewSaving}
                  className="font-label inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#3d7bff] px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] disabled:opacity-60"
                >
                  {reviewSaving ? 'Saving...' : myReview ? 'Update Review' : 'Submit Review'}
                </button>
              </form>
            )}

            {productReviews.length === 0 ? (
              <p className="mt-3 text-xs text-[#8d929b]">
                No reviews for this item yet. Be the first buyer to rate it.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {productReviews.map((review) => {
                  const canDelete = Boolean(isAdmin || (user && review.authorUid === user.uid));
                  const dateMs = review.createdAt?.toMillis?.();
                  return (
                    <article
                      key={review.id}
                      className="border-b border-white/8 pb-3 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StarDisplay rating={review.rating} size="xs" />
                          {review.verified && <VerifiedBadge compact />}
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleReviewDelete(review.id)}
                            aria-label="Delete review"
                            className="cursor-pointer p-1 text-[#8d929b] transition-colors hover:text-rose-300"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#8d929b]">
                        <span className="font-medium text-[#eef0f3]">{review.authorName}</span>
                        {dateMs
                          ? ` · ${new Date(dateMs).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}`
                          : ''}
                      </p>
                      {review.title && (
                        <p className="mt-1 text-xs font-semibold text-[#eef0f3]">
                          {review.title}
                        </p>
                      )}
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#a8adb8]">
                        {review.comment}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Purchase Footer */}
        <div className="space-y-4 border-t border-white/10 bg-[#0b0c0e] px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-label text-[10px] font-semibold tracking-[0.16em] text-[#8d929b] uppercase">
                Store Price
              </p>
              <p
                className={`font-mono-tech mt-0.5 text-2xl font-semibold ${
                  isOut ? 'text-rose-300' : 'text-[#7aa4ff]'
                }`}
              >
                {formatEtb(product.priceEtb)}
              </p>
            </div>

            <div className="inline-flex items-center rounded-full border border-white/15 bg-[#121317]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-[#eef0f3] transition-colors hover:text-[#7aa4ff]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tech w-8 text-center text-sm font-medium text-[#eef0f3]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-[#eef0f3] transition-colors hover:text-[#7aa4ff]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={isOut}
              onClick={handleAdd}
              className={`font-label inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold tracking-wider text-white uppercase transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#8d929b] ${
                addedFlash ? 'bg-emerald-600' : 'bg-[#3d7bff] hover:bg-[#2d66e5]'
              }`}
            >
              {addedFlash ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {isOut
                      ? outOfStockLabel
                      : quantity > 1
                        ? `${addToCartLabel} (${quantity})`
                        : addToCartLabel}
                  </span>
                </>
              )}
            </button>

            <a
              href={buildTelegramUrl(product.inquiryText, telegramUsername)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-5 py-3 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5 text-[#7aa4ff]" />
              <span>Telegram</span>
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
