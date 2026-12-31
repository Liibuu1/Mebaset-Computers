import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Box, Eye, Film, Plus } from 'lucide-react';
import { formatEtb, type ProductItem, type ShowcaseModelId } from '../data/catalog';

interface PrecisionRingHeroProps {
  products: ProductItem[];
  storeName: string;
  cityLabel: string;
  heroEyebrow: string;
  heroHeadline: string;
  shopItemsLabel: string;
  inspectLabel: string;
  addToCartLabel: string;
  open3dLabel: string;
  onInspectProduct: (product: ProductItem) => void;
  onAddToBag: (product: ProductItem) => void;
  onViewIn3D: (modelId: ShowcaseModelId) => void;
  onJumpToSection: (sectionId: string) => void;
}

const FEATURED_HERO_IDS = [
  'hp-elitebook-1030-g2',
  'lenovo-ideapad-slim-3',
  'monitor-27-ips',
  'android-tablet-11-stylus',
  'epson-ecotank-aio',
  'repair-diagnostics-bench',
];

const ENGRAVED_RIM_TEXT =
  'MEBASET COMPUTERS · BALE ROBE · GEBEYA MAIKEL · LAPTOPS · PRINTERS · REPAIR · SOFTWARE · ';

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  radius: number,
  angleOffset: number,
) {
  ctx.save();
  ctx.font = '600 11px "Barlow Semi Condensed", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(238, 240, 243, 0.36)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const repeats = 2;
  const full = text.repeat(repeats);
  const step = (Math.PI * 2) / full.length;

  for (let i = 0; i < full.length; i++) {
    const ch = full[i];
    const theta = angleOffset + i * step;
    ctx.save();
    ctx.rotate(theta);
    ctx.translate(0, -radius);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

export function PrecisionRingHero({
  products,
  storeName,
  cityLabel,
  heroEyebrow,
  heroHeadline,
  shopItemsLabel,
  inspectLabel,
  addToCartLabel,
  open3dLabel,
  onInspectProduct,
  onAddToBag,
  onViewIn3D,
  onJumpToSection,
}: PrecisionRingHeroProps) {
  const featured = useMemo(() => {
    const picked = FEATURED_HERO_IDS.map((id) => products.find((p) => p.id === id)).filter(
      (p): p is ProductItem => Boolean(p),
    );
    if (picked.length >= 4) return picked;
    return products.slice(0, 6);
  }, [products]);

  const count = featured.length;
  const stepAngle = (Math.PI * 2) / Math.max(count, 1);

  const [activeIndex, setActiveIndex] = useState(0);
  const [stageHovered, setStageHovered] = useState(false);

  const discCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef(0);
  const targetRotationRef = useRef(0);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startRot: number;
    moved: boolean;
  }>({ active: false, startX: 0, startRot: 0, moved: false });
  const rafRef = useRef(0);

  const safeIndex = ((activeIndex % count) + count) % count;
  const activeProduct = featured[safeIndex];
  const prevProduct = featured[(safeIndex - 1 + count) % count];
  const nextProduct = featured[(safeIndex + 1) % count];

  const selectIndex = (nextIdx: number) => {
    const wrapped = ((nextIdx % count) + count) % count;
    let delta = wrapped - safeIndex;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    targetRotationRef.current -= delta * stepAngle;
    setActiveIndex(wrapped);
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderCanvases = (rot: number) => {
      const discCanvas = discCanvasRef.current;
      const ringCanvas = ringCanvasRef.current;
      if (!discCanvas || !ringCanvas) return;

      const size = Math.min(discCanvas.clientWidth || 680, 920);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const c of [discCanvas, ringCanvas]) {
        const w = Math.max(1, Math.round(size * dpr));
        if (c.width !== w || c.height !== w) {
          c.width = w;
          c.height = w;
        }
      }

      const dCtx = discCanvas.getContext('2d');
      const rCtx = ringCanvas.getContext('2d');
      if (!dCtx || !rCtx) return;

      const cx = (size * dpr) / 2;
      const cy = cx;
      const outerR = cx * 0.96;

      // Brushed dark-metal disc
      dCtx.setTransform(1, 0, 0, 1, 0, 0);
      dCtx.clearRect(0, 0, discCanvas.width, discCanvas.height);

      dCtx.save();
      dCtx.translate(cx, cy);

      const baseGrad = dCtx.createRadialGradient(0, -outerR * 0.25, outerR * 0.08, 0, 0, outerR);
      baseGrad.addColorStop(0, '#181b22');
      baseGrad.addColorStop(0.55, '#101216');
      baseGrad.addColorStop(0.86, '#0b0c0e');
      baseGrad.addColorStop(1, 'rgba(11,12,14,0)');

      dCtx.fillStyle = baseGrad;
      dCtx.beginPath();
      dCtx.arc(0, 0, outerR, 0, Math.PI * 2);
      dCtx.fill();

      // Concentric machining grooves
      const grooveRadii = [0.46, 0.56, 0.66, 0.74, 0.82, 0.9];
      grooveRadii.forEach((ratio, idx) => {
        dCtx.beginPath();
        dCtx.arc(0, 0, outerR * ratio, 0, Math.PI * 2);
        dCtx.strokeStyle =
          idx === 3 ? 'rgba(61, 123, 255, 0.22)' : 'rgba(255, 255, 255, 0.06)';
        dCtx.lineWidth = (idx === 3 ? 1.5 : 1) * dpr;
        dCtx.stroke();
      });

      // Soft electric cobalt top specular arc
      const topArc = dCtx.createLinearGradient(0, -outerR, 0, -outerR * 0.3);
      topArc.addColorStop(0, 'rgba(122, 164, 255, 0.28)');
      topArc.addColorStop(1, 'rgba(61, 123, 255, 0)');
      dCtx.beginPath();
      dCtx.arc(0, 0, outerR * 0.74, Math.PI * 1.15, Math.PI * 1.85);
      dCtx.strokeStyle = topArc;
      dCtx.lineWidth = 2.2 * dpr;
      dCtx.stroke();

      dCtx.restore();

      // Rotating knurled tick marks + curved engraved rim typography
      rCtx.setTransform(1, 0, 0, 1, 0, 0);
      rCtx.clearRect(0, 0, ringCanvas.width, ringCanvas.height);

      rCtx.save();
      rCtx.translate(cx, cy);
      rCtx.scale(dpr, dpr);

      const logicalOuter = size * 0.48;
      const tickInner = logicalOuter * 0.86;
      const tickOuterMajor = logicalOuter * 0.92;
      const tickOuterMinor = logicalOuter * 0.895;

      const totalTicks = 72;
      for (let i = 0; i < totalTicks; i++) {
        const theta = rot + (i / totalTicks) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const isAccent = i % 12 === 0;
        rCtx.save();
        rCtx.rotate(theta);
        rCtx.beginPath();
        rCtx.moveTo(0, -tickInner);
        rCtx.lineTo(0, -(isMajor ? tickOuterMajor : tickOuterMinor));
        rCtx.strokeStyle = isAccent
          ? 'rgba(122, 164, 255, 0.72)'
          : isMajor
            ? 'rgba(238, 240, 243, 0.45)'
            : 'rgba(255, 255, 255, 0.14)';
        rCtx.lineWidth = isMajor ? 1.5 : 1;
        rCtx.stroke();
        rCtx.restore();
      }

      drawCurvedText(rCtx, ENGRAVED_RIM_TEXT, logicalOuter * 0.8, rot * 0.72);
      rCtx.restore();
    };

    const tick = () => {
      if (prefersReduced) {
        rotationRef.current = targetRotationRef.current;
        renderCanvases(rotationRef.current);
        return;
      }
      const diff = targetRotationRef.current - rotationRef.current;
      rotationRef.current += diff * 0.1;
      renderCanvases(rotationRef.current);
      if (Math.abs(diff) > 0.0008 || dragStateRef.current.active) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    const startLoop = () => {
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    startLoop();
    const onResize = () => renderCanvases(rotationRef.current);
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [safeIndex, count]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (window.scrollY > window.innerHeight * 0.65) return;
      if (e.key === 'ArrowRight') {
        selectIndex(safeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        selectIndex(safeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startRot: targetRotationRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    targetRotationRef.current = dragStateRef.current.startRot + dx * 0.005;
    if (!rafRef.current) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReduced) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = 0;
          const ev = new Event('resize');
          window.dispatchEvent(ev);
        });
      }
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    if (wasMoved && Math.abs(dx) > 48) {
      selectIndex(dx < 0 ? safeIndex + 1 : safeIndex - 1);
    } else {
      targetRotationRef.current = -safeIndex * stepAngle;
    }
  };

  if (!activeProduct) return null;

  const isOut = activeProduct.inStock === false;
  const progressPct = ((safeIndex + 1) / Math.max(count, 1)) * 100;

  return (
    <section
      id="top"
      aria-label={`${storeName} interactive showcase`}
      className="hero-aperture-bg relative flex min-h-[calc(100svh-72px)] flex-col justify-between overflow-hidden border-b border-white/10 pt-24 pb-10 lg:pt-28 lg:pb-12"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Subtle architectural grid backdrop */}
      <div
        className="subtle-grid pointer-events-none absolute inset-0 opacity-45"
        aria-hidden="true"
      />

      {/* Top aperture readout & section eyebrow */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#8d929b]">
          <span className="font-label tracking-[0.14em] text-[#7aa4ff] uppercase">
            {heroEyebrow}
          </span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span>{cityLabel}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-tech text-xs text-[#eef0f3]">
            {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <div className="h-px w-20 overflow-hidden bg-white/15">
            <div
              className="h-full bg-[#3d7bff] transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Center Rotating Dial Stage */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1380px] flex-1 items-center gap-8 px-5 py-6 sm:px-8 lg:grid-cols-12 lg:py-4">
        {/* Left column: Display Title Wipe + Price + Actions */}
        <div className="order-2 flex flex-col items-start lg:order-1 lg:col-span-5">
          <p className="font-label text-xs font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
            {activeProduct.categoryLabel} · {isOut ? 'Out of Stock' : activeProduct.availability}
          </p>

          <h1
            className="font-display mt-2 overflow-hidden text-5xl font-bold leading-[0.94] tracking-[-0.01em] text-[#eef0f3] uppercase sm:text-6xl xl:text-[4.6rem]"
            style={{ textWrap: 'balance' }}
          >
            <span key={activeProduct.id} className="title-wipe-in block">
              {activeProduct.name}
            </span>
          </h1>

          <p
            key={`${activeProduct.id}-desc`}
            className="info-blur-in mt-4 max-w-md text-sm leading-relaxed text-[#a8adb8] sm:text-[15px]"
          >
            {activeProduct.summary}
          </p>

          <p className="mt-3 text-xs text-[#8d929b]">
            {heroHeadline}
          </p>

          <div
            key={`${activeProduct.id}-meta`}
            className="info-blur-in mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-t border-white/10 pt-4 w-full max-w-md"
          >
            <span
              className={`font-mono-tech text-2xl font-semibold ${
                isOut ? 'text-rose-300' : 'text-[#7aa4ff]'
              }`}
            >
              {formatEtb(activeProduct.priceEtb)}
            </span>
            <span className="font-mono-tech text-xs text-[#8d929b]">
              {activeProduct.specs[0]}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onInspectProduct(activeProduct)}
              className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-5 py-2.5 text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#2d66e5] whitespace-nowrap shrink-0"
            >
              <Eye className="h-4 w-4" />
              <span>{inspectLabel}</span>
            </button>

            <button
              type="button"
              disabled={isOut}
              onClick={() => onAddToBag(activeProduct)}
              className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold tracking-wide text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 text-[#7aa4ff]" />
              <span>{addToCartLabel}</span>
            </button>

            {activeProduct.modelId ? (
              <button
                type="button"
                onClick={() => onViewIn3D(activeProduct.modelId!)}
                className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold tracking-wide text-[#8d929b] uppercase transition-colors hover:text-[#eef0f3] whitespace-nowrap shrink-0"
              >
                <Box className="h-4 w-4 text-[#7aa4ff]" />
                <span>{open3dLabel}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onJumpToSection('welcome-film')}
                className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold tracking-wide text-[#8d929b] uppercase transition-colors hover:text-[#eef0f3] whitespace-nowrap shrink-0"
              >
                <Film className="h-4 w-4 text-[#7aa4ff]" />
                <span>3D Film</span>
              </button>
            )}
          </div>
        </div>

        {/* Center/Right column: Rotating Engraved Metal Ring + Floating Centerpiece */}
        <div className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-7">
          <div
            className="relative flex aspect-square w-full max-w-[460px] items-center justify-center select-none sm:max-w-[540px] lg:max-w-[600px]"
            onMouseEnter={() => setStageHovered(true)}
            onMouseLeave={() => setStageHovered(false)}
          >
            {/* Stationary brushed dark-metal disc */}
            <canvas
              ref={discCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Rotating engraved tick & text ring */}
            <canvas
              ref={ringCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Top index reticle pointer */}
            <div
              className="pointer-events-none absolute top-[3%] left-1/2 h-3.5 w-px -translate-x-1/2 bg-[#7aa4ff]"
              aria-hidden="true"
            />

            {/* Flanking satellite preview buttons (desktop) */}
            {prevProduct && (
              <button
                type="button"
                onClick={() => selectIndex(safeIndex - 1)}
                aria-label={`Previous: ${prevProduct.name}`}
                className="group absolute top-[18%] -left-2 z-20 hidden h-20 w-20 cursor-pointer overflow-hidden rounded-full border border-white/15 bg-[#121317] p-1 shadow-xl shadow-black/70 transition-all duration-300 hover:scale-105 hover:border-[#7aa4ff] sm:block lg:-left-6 lg:h-24 lg:w-24"
              >
                <img
                  src={prevProduct.imageUrl}
                  alt={prevProduct.imageAlt}
                  className="h-full w-full rounded-full object-cover opacity-75 transition-opacity group-hover:opacity-100"
                />
              </button>
            )}

            {nextProduct && (
              <button
                type="button"
                onClick={() => selectIndex(safeIndex + 1)}
                aria-label={`Next: ${nextProduct.name}`}
                className="group absolute right-0 bottom-[18%] z-20 hidden h-20 w-20 cursor-pointer overflow-hidden rounded-full border border-white/15 bg-[#121317] p-1 shadow-xl shadow-black/70 transition-all duration-300 hover:scale-105 hover:border-[#7aa4ff] sm:block lg:-right-5 lg:h-24 lg:w-24"
              >
                <img
                  src={nextProduct.imageUrl}
                  alt={nextProduct.imageAlt}
                  className="h-full w-full rounded-full object-cover opacity-75 transition-opacity group-hover:opacity-100"
                />
              </button>
            )}

            {/* Main Circular Aperture Centerpiece */}
            <button
              type="button"
              onClick={() => onInspectProduct(activeProduct)}
              aria-label={`Inspect ${activeProduct.name}`}
              className="group relative z-10 flex h-[62%] w-[62%] cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#0f1115] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.92),0_0_48px_-14px_rgba(61,123,255,0.28)] transition-transform duration-500 ease-out hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa4ff]"
            >
              {activeProduct.videoUrl ? (
                <video
                  key={activeProduct.videoUrl}
                  src={activeProduct.videoUrl}
                  poster={activeProduct.videoPosterUrl || activeProduct.imageUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-label={activeProduct.imageAlt}
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  key={activeProduct.id}
                  src={activeProduct.imageUrl}
                  alt={activeProduct.imageAlt}
                  className={`info-blur-in h-full w-full transition-transform duration-500 group-hover:scale-105 ${
                    activeProduct.stageStyle === 'plinth-light'
                      ? 'bg-[#eceff3] object-contain p-5'
                      : 'object-cover'
                  }`}
                />
              )}

              {/* Subtle viewfinder corner reticle on hover */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-4 transition-opacity duration-300 ${
                  stageHovered ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-[#7aa4ff]" />
                <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-[#7aa4ff]" />
                <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-[#7aa4ff]" />
                <span className="absolute right-0 bottom-0 h-5 w-5 border-r border-b border-[#7aa4ff]" />
              </div>
            </button>

            {/* Right-edge precision dot selector */}
            <div
              role="tablist"
              aria-label="Featured dial products"
              className="absolute -right-1 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2.5 lg:-right-12 lg:flex"
            >
              {featured.map((item, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={item.name}
                    onClick={() => selectIndex(idx)}
                    className={`cursor-pointer rounded-full transition-all duration-300 ${
                      active
                        ? 'h-5 w-1.5 bg-[#3d7bff]'
                        : 'h-1.5 w-1.5 bg-white/25 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Dial prev / next control bar */}
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={() => selectIndex(safeIndex - 1)}
              aria-label="Previous featured item"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#121317] text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <span className="font-mono-tech text-[11px] tracking-[0.14em] text-[#8d929b] uppercase">
              Drag or tap dial
            </span>

            <button
              type="button"
              onClick={() => selectIndex(safeIndex + 1)}
              aria-label="Next featured item"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#121317] text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom quiet jump bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 pt-4 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#8d929b]">
          <button
            type="button"
            onClick={() => onJumpToSection('products')}
            className="font-label inline-flex cursor-pointer items-center gap-1.5 font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:text-[#7aa4ff]"
          >
            <span>{shopItemsLabel}</span>
            <ArrowDown className="h-3.5 w-3.5 text-[#7aa4ff]" />
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('welcome-film')}
            className="cursor-pointer transition-colors hover:text-[#eef0f3]"
          >
            3D Welcome Film
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('services')}
            className="cursor-pointer transition-colors hover:text-[#eef0f3]"
          >
            Repair & Software
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('showcase')}
            className="cursor-pointer transition-colors hover:text-[#eef0f3]"
          >
            360° 3D Viewer
          </button>
        </div>

        <p className="font-mono-tech text-[11px] text-[#8d929b]">
          ETB pricing · Online checkout & Telegram desk
        </p>
      </div>
    </section>
  );
}
