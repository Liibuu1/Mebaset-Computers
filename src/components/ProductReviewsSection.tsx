import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  BadgeCheck,
  CheckCircle2,
  LogIn,
  MessageSquarePlus,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import type { ProductItem } from '../data/catalog';
import type { GoogleSignInResult } from '../lib/firebase';
import {
  computeOverallRatingSummary,
  deleteReview,
  findEligibleVerifiedOrder,
  saveProductReview,
  toggleReviewVerifiedAdmin,
  type OrderRecord,
  type ReviewRecord,
} from '../lib/storeService';
import { Reveal } from './Reveal';
import { StarDisplay, StarPicker, VerifiedBadge } from './StarRating';

interface ProductReviewsSectionProps {
  products: ProductItem[];
  reviews: ReviewRecord[];
  user: User | null;
  isAdmin: boolean;
  myOrders: OrderRecord[];
  onSignIn: () => Promise<GoogleSignInResult>;
  onSelectProduct: (product: ProductItem) => void;
  onReviewsChanged: () => Promise<void>;
}

type ReviewSort = 'newest' | 'highest' | 'lowest';

function formatReviewDate(review: ReviewRecord): string {
  const millis = review.createdAt?.toMillis?.();
  if (!millis) return 'Just now';
  return new Date(millis).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProductReviewsSection({
  products,
  reviews,
  user,
  isAdmin,
  myOrders,
  onSignIn,
  onSelectProduct,
  onReviewsChanged,
}: ProductReviewsSectionProps) {
  const [filterProductId, setFilterProductId] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ReviewSort>('newest');

  const [composerOpen, setComposerOpen] = useState(false);
  const [targetProductId, setTargetProductId] = useState<string>(products[0]?.id ?? '');
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [authorName, setAuthorName] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!targetProductId && products.length > 0) {
      setTargetProductId(products[0].id);
    }
  }, [products, targetProductId]);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName.slice(0, 80));
    }
  }, [user, authorName]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const selectedProductForReview = useMemo(
    () => productMap.get(targetProductId) ?? products[0] ?? null,
    [productMap, products, targetProductId],
  );

  const existingUserReview = useMemo(() => {
    if (!user || !selectedProductForReview) return null;
    return (
      reviews.find(
        (r) => r.authorUid === user.uid && r.productId === selectedProductForReview.id,
      ) ?? null
    );
  }, [reviews, user, selectedProductForReview]);

  const eligibleOrder = useMemo(() => {
    if (!user || !selectedProductForReview) return null;
    return findEligibleVerifiedOrder(myOrders, selectedProductForReview.name);
  }, [myOrders, user, selectedProductForReview]);

  const filteredReviews = useMemo(() => {
    const base = reviews.filter((r) => {
      if (filterProductId !== 'all' && r.productId !== filterProductId) return false;
      if (verifiedOnly && !r.verified) return false;
      return true;
    });

    if (sortBy === 'highest') {
      return [...base].sort((a, b) => b.rating - a.rating);
    }
    if (sortBy === 'lowest') {
      return [...base].sort((a, b) => a.rating - b.rating);
    }
    return [...base].sort(
      (a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0),
    );
  }, [reviews, filterProductId, verifiedOnly, sortBy]);

  const summary = useMemo(
    () =>
      computeOverallRatingSummary(
        filterProductId === 'all'
          ? reviews
          : reviews.filter((r) => r.productId === filterProductId),
      ),
    [reviews, filterProductId],
  );

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setErrorMsg(null);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const openEditorForReview = (review: ReviewRecord) => {
    setTargetProductId(review.productId);
    setRating(review.rating);
    setAuthorName(review.authorName);
    setTitle(review.title ?? '');
    setComment(review.comment);
    setErrorMsg(null);
    setComposerOpen(true);
    document.getElementById('review-composer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleOpenNewComposer = () => {
    if (filterProductId !== 'all') {
      setTargetProductId(filterProductId);
    }
    if (existingUserReview) {
      setRating(existingUserReview.rating);
      setAuthorName(existingUserReview.authorName);
      setTitle(existingUserReview.title ?? '');
      setComment(existingUserReview.comment);
    } else {
      setRating(5);
      setTitle('');
      setComment('');
      if (user?.displayName) setAuthorName(user.displayName.slice(0, 80));
    }
    setErrorMsg(null);
    setComposerOpen((prev) => !prev);
  };

  const handleSignInClick = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const result = await onSignIn();
      if (!result.ok && !result.cancelled && result.message) {
        setErrorMsg(result.message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !selectedProductForReview) return;
    setErrorMsg(null);

    if (authorName.trim().length < 2) {
      setErrorMsg('Please enter your display name (at least 2 characters).');
      return;
    }
    if (comment.trim().length < 5) {
      setErrorMsg('Please write at least 5 characters sharing your experience.');
      return;
    }

    setSubmitting(true);
    try {
      await saveProductReview({
        productId: selectedProductForReview.id,
        productName: selectedProductForReview.name,
        authorName,
        rating,
        title,
        comment,
        verifiedOrderId: eligibleOrder?.id,
        preserveExistingVerified: Boolean(existingUserReview?.verified && !existingUserReview?.verifiedOrderId),
      });
      await onReviewsChanged();
      setComposerOpen(false);
      setTitle('');
      setComment('');
      showNotice(
        existingUserReview
          ? 'Your review has been updated.'
          : eligibleOrder
            ? 'Review published with a Verified Purchase badge.'
            : 'Thank you! Your review is now live.',
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not save your review right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    setBusyId(reviewId);
    setErrorMsg(null);
    try {
      await deleteReview(reviewId);
      await onReviewsChanged();
      showNotice('Review deleted.');
    } catch {
      setErrorMsg('Could not delete this review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerified = async (review: ReviewRecord) => {
    setBusyId(review.id);
    setErrorMsg(null);
    try {
      await toggleReviewVerifiedAdmin(review.id, !review.verified);
      await onReviewsChanged();
      showNotice(
        !review.verified ? 'Marked review as Verified Purchase.' : 'Removed Verified Purchase badge.',
      );
    } catch {
      setErrorMsg('Could not update verification status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section id="reviews" className="border-b border-white/10 bg-[#0d0e11] py-20 sm:py-24">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="font-label text-xs font-semibold tracking-[0.18em] text-[#7aa4ff] uppercase">
                Customer Feedback
              </p>
              <h2
                className="font-display mt-1.5 text-4xl font-bold tracking-tight text-[#eef0f3] uppercase sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Reviews &amp; Verified Ratings
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#a8adb8]">
                Real ratings from shoppers at Mebaset Computers. Reviews linked to confirmed
                orders or approved by our store desk carry the Verified Purchase badge.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {user ? (
                <button
                  type="button"
                  onClick={handleOpenNewComposer}
                  className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] whitespace-nowrap shrink-0"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  <span>{composerOpen ? 'Close Form' : 'Write a Review'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleSignInClick}
                  className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{signingIn ? 'Opening Google...' : 'Sign in to Review'}</span>
                </button>
              )}
            </div>
          </div>
        </Reveal>

        {feedback && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{feedback}</span>
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        {/* Review Composer */}
        {user && composerOpen && (
          <form
            id="review-composer"
            onSubmit={handleSubmit}
            className="mt-8 rounded-2xl border border-white/12 bg-[#121317] p-6 sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#eef0f3] uppercase">
                  {existingUserReview ? 'Update Your Review' : 'Share Your Experience'}
                </h3>
                <p className="mt-1 text-xs text-[#8d929b]">
                  Your email address stays private. Only your chosen display name is shown publicly.
                </p>
              </div>
              {eligibleOrder ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3d7bff]/40 bg-[#3d7bff]/10 px-3 py-1 text-xs text-[#7aa4ff]">
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Verified Purchase · {eligibleOrder.orderCode}</span>
                </div>
              ) : existingUserReview?.verified ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3d7bff]/40 bg-[#3d7bff]/10 px-3 py-1 text-xs text-[#7aa4ff]">
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Verified by Mebaset Store</span>
                </div>
              ) : null}
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="review-product"
                  className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
                >
                  Product or Service
                </label>
                <select
                  id="review-product"
                  value={targetProductId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setTargetProductId(nextId);
                    const found = reviews.find(
                      (r) => r.authorUid === user.uid && r.productId === nextId,
                    );
                    if (found) {
                      setRating(found.rating);
                      setAuthorName(found.authorName);
                      setTitle(found.title ?? '');
                      setComment(found.comment);
                    } else {
                      setTitle('');
                      setComment('');
                    }
                  }}
                  className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="review-author"
                  className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
                >
                  Display Name
                </label>
                <input
                  id="review-author"
                  type="text"
                  required
                  maxLength={80}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Dawit M."
                  className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5">
              <p className="font-label mb-1.5 text-xs font-semibold tracking-wider text-[#a8adb8] uppercase">
                Rating
              </p>
              <StarPicker value={rating} onChange={setRating} />
            </div>

            <div className="mt-5">
              <label
                htmlFor="review-title"
                className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
              >
                Headline (Optional)
              </label>
              <input
                id="review-title"
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Quick summary of your experience"
                className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
              />
            </div>

            <div className="mt-5">
              <label
                htmlFor="review-comment"
                className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
              >
                Review
              </label>
              <textarea
                id="review-comment"
                required
                rows={4}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How is the build quality, performance, price, or store service?"
                className="w-full resize-y rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
              />
              <p className="mt-1 text-end font-mono-tech text-[11px] text-[#8d929b]">
                {comment.length}/1000
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="font-label inline-flex cursor-pointer items-center justify-center rounded-full bg-[#3d7bff] px-7 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Saving...'
                  : existingUserReview
                    ? 'Save Changes'
                    : 'Publish Review'}
              </button>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="font-label cursor-pointer rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#a8adb8] uppercase transition-colors hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Rating Breakdown & Review Stream */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Summary Rail */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-[#121317] p-6">
              <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#8d929b] uppercase">
                    {filterProductId === 'all' ? 'Store Average' : 'Selected Item'}
                  </p>
                  <p className="font-display mt-1 text-6xl font-bold leading-none text-[#eef0f3] tabular-nums">
                    {summary.count > 0 ? summary.average.toFixed(1) : '—'}
                  </p>
                </div>
                <div className="text-end">
                  <StarDisplay rating={summary.average} size="sm" />
                  <p className="mt-1.5 font-mono-tech text-xs text-[#8d929b] tabular-nums">
                    {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#7aa4ff]">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    <span className="font-mono-tech tabular-nums">
                      {summary.verifiedCount} verified
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {([5, 4, 3, 2, 1] as const).map((stars) => {
                  const cnt = summary.distribution[stars];
                  const pct = summary.count > 0 ? Math.round((cnt / summary.count) * 100) : 0;
                  return (
                    <div key={stars} className="flex items-center gap-3 text-xs">
                      <span className="font-mono-tech inline-flex w-9 items-center gap-1 text-[#eef0f3] tabular-nums">
                        {stars}
                        <Star className="h-3 w-3 fill-[#7aa4ff] text-[#7aa4ff]" />
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#3d7bff] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-tech w-9 text-end text-[#8d929b] tabular-nums">
                        {cnt}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filters & Review List */}
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter reviews by product"
                  value={filterProductId}
                  onChange={(e) => setFilterProductId(e.target.value)}
                  className="max-w-[240px] cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-1.5 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                >
                  <option value="all">All Products ({reviews.length})</option>
                  {products.map((p) => {
                    const count = reviews.filter((r) => r.productId === p.id).length;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {count > 0 ? ` (${count})` : ''}
                      </option>
                    );
                  })}
                </select>

                <button
                  type="button"
                  aria-pressed={verifiedOnly}
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={`font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
                    verifiedOnly
                      ? 'border-[#7aa4ff] bg-[#3d7bff] text-white'
                      : 'border-white/15 bg-[#121317] text-[#a8adb8] hover:border-white/30 hover:text-white'
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  <span>Verified Only</span>
                </button>
              </div>

              <select
                aria-label="Sort reviews"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReviewSort)}
                className="cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-1.5 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#121317] px-6 py-14 text-center">
                <Star className="mx-auto h-9 w-9 text-[#8d929b]" strokeWidth={1.4} />
                <p className="font-display mt-4 text-2xl font-bold text-[#eef0f3] uppercase">
                  {reviews.length === 0 ? 'Be the First to Review' : 'No Matching Reviews'}
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#8d929b]">
                  {reviews.length === 0
                    ? 'Picked up a laptop, printer, accessory, or repair from our Bale Robe store? Share an honest rating to help fellow buyers.'
                    : 'Try clearing the product or Verified Only filter to view all customer reviews.'}
                </p>
                {reviews.length === 0 && (
                  <button
                    type="button"
                    onClick={user ? handleOpenNewComposer : handleSignInClick}
                    className="font-label mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5]"
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    <span>{user ? 'Write First Review' : 'Sign in to Review'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-5 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#121317]">
                {filteredReviews.map((review) => {
                  const isOwner = Boolean(user && review.authorUid === user.uid);
                  const product = productMap.get(review.productId);
                  return (
                    <article key={review.id} className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <StarDisplay rating={review.rating} size="sm" />
                            {review.verified && <VerifiedBadge />}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-medium text-[#eef0f3]">{review.authorName}</span>
                            <span className="text-white/25" aria-hidden="true">·</span>
                            <span className="font-mono-tech text-[#8d929b]">
                              {formatReviewDate(review)}
                            </span>
                            <span className="text-white/25" aria-hidden="true">·</span>
                            {product ? (
                              <button
                                type="button"
                                onClick={() => onSelectProduct(product)}
                                className="cursor-pointer font-medium text-[#7aa4ff] transition-colors hover:text-white"
                              >
                                {review.productName}
                              </button>
                            ) : (
                              <span className="text-[#8d929b]">{review.productName}</span>
                            )}
                          </div>
                        </div>

                        {(isOwner || isAdmin) && (
                          <div className="flex items-center gap-2">
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => openEditorForReview(review)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 px-2.5 py-1 text-[11px] text-[#a8adb8] transition-colors hover:border-[#7aa4ff] hover:text-white"
                              >
                                <Pencil className="h-3 w-3" />
                                <span>Edit</span>
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                disabled={busyId === review.id}
                                onClick={() => handleToggleVerified(review)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 px-2.5 py-1 text-[11px] text-[#7aa4ff] transition-colors hover:border-[#7aa4ff] hover:text-white disabled:opacity-50"
                              >
                                <ShieldCheck className="h-3 w-3" />
                                <span>{review.verified ? 'Unverify' : 'Verify'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === review.id}
                              onClick={() => handleDelete(review.id)}
                              aria-label="Delete review"
                              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/12 p-1.5 text-[#8d929b] transition-colors hover:border-rose-400/60 hover:text-rose-300 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {review.title && (
                        <h3 className="mt-3 text-sm font-semibold text-[#eef0f3]">
                          {review.title}
                        </h3>
                      )}

                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#a8adb8]">
                        {review.comment}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
