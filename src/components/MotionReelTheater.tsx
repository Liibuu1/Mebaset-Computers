import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pause,
  Play,
  Plus,
  Send,
} from 'lucide-react';
import {
  FILTER_OPTIONS,
  PRODUCTS,
  buildTelegramUrl,
  formatEtb,
  type ProductCategory,
  type ProductItem,
} from '../data/catalog';
import { ProductStage } from './ProductStage';

interface MotionReelTheaterProps {
  products?: ProductItem[];
  onAddToBag: (product: ProductItem) => void;
  onQuickView: (product: ProductItem) => void;
  getItemQuantity: (productId: string) => number;
}

const SLIDE_DURATION_MS = 4600;

export function MotionReelTheater({
  products = PRODUCTS,
  onAddToBag,
  onQuickView,
  getItemQuantity,
}: MotionReelTheaterProps) {
  const [reelCategory, setReelCategory] = useState<ProductCategory>('all');
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const slides = useMemo(() => {
    if (reelCategory === 'all') {
      const curated = products.filter((p) => p.featuredInReel);
      return curated.length > 0 ? curated : products;
    }
    return products.filter((p) => p.category === reelCategory);
  }, [reelCategory, products]);

  const safeIndex = slideIndex % Math.max(slides.length, 1);
  const activeProduct = slides[safeIndex];
  const activeQty = activeProduct ? getItemQuantity(activeProduct.id) : 0;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    setSlideIndex(0);
    setProgress(0);
  }, [reelCategory]);

  useEffect(() => {
    if (!isPlaying || isHoverPaused || slides.length <= 1) return;

    const tickMs = 80;
    const step = (tickMs / SLIDE_DURATION_MS) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 100) {
          setSlideIndex((idx) => (idx + 1) % slides.length);
          return 0;
        }
        return prev + step;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, isHoverPaused, slides.length]);

  const goPrev = () => {
    setSlideIndex((idx) => (idx - 1 + slides.length) % slides.length);
    setProgress(0);
  };

  const goNext = () => {
    setSlideIndex((idx) => (idx + 1) % slides.length);
    setProgress(0);
  };

  const animClass = `reel-anim-${safeIndex % 3}`;
  const isActuallyPaused = !isPlaying || isHoverPaused;

  if (!activeProduct) return null;

  return (
    <div
      className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0e11]"
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
    >
      {/* Playlist category tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#121317] px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Motion reel playlists"
          className="flex max-w-full flex-wrap items-center gap-1"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = opt.id === reelCategory;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setReelCategory(opt.id)}
                className={`font-label cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#3d7bff] text-white'
                    : 'text-[#a8adb8] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {opt.id === 'all' ? 'Featured Reel' : opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8d929b]">
          <span className="font-mono-tech text-[#eef0f3]">
            {String(safeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-pressed={isPlaying}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>

      {/* Main 3D Motion Stage */}
      <div className="grid items-stretch lg:grid-cols-12">
        <div className="relative overflow-hidden bg-[#08090b] lg:col-span-8">
          {/* Ambient radial glow */}
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_50%,rgba(61,123,255,0.2),rgba(122,164,255,0.06)_50%,transparent_78%)]"
            aria-hidden="true"
          />

          <div className="relative flex min-h-[320px] items-center justify-center p-6 sm:min-h-[420px] sm:p-10">
            <div
              key={`${reelCategory}-${activeProduct.id}-${safeIndex}`}
              className={`relative w-full max-w-[540px] ${animClass} ${
                isActuallyPaused ? 'reel-paused' : ''
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-white/12 shadow-2xl shadow-black/80">
                <ProductStage
                  src={activeProduct.imageUrl}
                  alt={activeProduct.imageAlt}
                  title={activeProduct.name}
                  stageStyle={activeProduct.stageStyle}
                  videoSrc={activeProduct.videoUrl}
                  posterSrc={activeProduct.videoPosterUrl}
                  isPaused={isActuallyPaused}
                  aspectClass="aspect-[4/3]"
                />
              </div>

              {/* Moving studio light sheen */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                aria-hidden="true"
              >
                <div
                  className={`reel-glare absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/14 to-transparent ${
                    isActuallyPaused ? 'reel-paused' : ''
                  }`}
                />
              </div>
            </div>

            {/* Prev / Next floating arrows */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous product slide"
              className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#121317]/90 text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white sm:left-4"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next product slide"
              className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#121317]/90 text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white sm:right-4"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Slim bottom progress rail */}
          <div className="h-0.5 w-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#3d7bff] to-[#7aa4ff] transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Active product spotlight panel */}
        <div className="flex flex-col justify-between border-t border-white/10 bg-[#121317] p-6 sm:p-8 lg:col-span-4 lg:border-t-0 lg:border-s">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#8d929b]">
              <span className="font-label font-semibold tracking-wider text-[#7aa4ff] uppercase">
                {activeProduct.categoryLabel}
              </span>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span>{activeProduct.availability}</span>
            </div>

            <h3 className="font-display mt-2.5 text-3xl font-bold tracking-tight text-[#eef0f3] uppercase">
              {activeProduct.name}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-[#a8adb8]">
              {activeProduct.summary}
            </p>

            <ul className="mt-5 space-y-2 border-t border-white/10 pt-5">
              {activeProduct.specs.map((spec) => (
                <li key={spec} className="font-mono-tech text-[13px] text-[#eef0f3]/90">
                  {spec}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 space-y-3">
            <p className="font-mono-tech text-xl font-semibold text-[#7aa4ff]">
              {formatEtb(activeProduct.priceEtb)}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onAddToBag(activeProduct)}
                className="font-label inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3d7bff] px-4 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{activeQty > 0 ? `Add More (${activeQty})` : 'Add to Bag'}</span>
              </button>

              <button
                type="button"
                onClick={() => onQuickView(activeProduct)}
                className="font-label inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white whitespace-nowrap shrink-0"
              >
                <Eye className="h-4 w-4 text-[#7aa4ff]" />
                <span>Inspect</span>
              </button>
            </div>

            <a
              href={buildTelegramUrl(activeProduct.inquiryText)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-[#0b0c0e] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white"
            >
              <Send className="h-3.5 w-3.5 text-[#7aa4ff]" />
              <span>Ask on Telegram</span>
            </a>
          </div>
        </div>
      </div>

      {/* Filmstrip scrubber thumbnails */}
      <div className="flex items-center gap-2 overflow-x-auto border-t border-white/10 bg-[#0b0c0e] px-4 py-3 sm:px-6">
        {slides.map((item, idx) => {
          const isCurrent = idx === safeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSlideIndex(idx);
                setProgress(0);
              }}
              aria-label={`View ${item.name} in motion reel`}
              className={`group relative w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all ${
                isCurrent
                  ? 'border-[#7aa4ff] ring-2 ring-[#3d7bff]/35'
                  : 'border-white/10 opacity-60 hover:opacity-100 hover:border-white/30'
              }`}
            >
              <ProductStage
                src={item.imageUrl}
                alt={item.imageAlt}
                title={item.name}
                stageStyle={item.stageStyle}
                aspectClass="aspect-[4/3]"
                compact
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
