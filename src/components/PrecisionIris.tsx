import { useEffect, useRef, useState } from 'react';

interface PrecisionIrisProps {
  centerLabel?: string;
  readout?: string;
}

const BLADE_COUNT = 9;

export function PrecisionIris({
  centerLabel = 'MEBASET',
  readout = 'BALE ROBE BENCH',
}: PrecisionIrisProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [scrollOpen, setScrollOpen] = useState(0.45);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setScrollOpen(0.75);
      return;
    }

    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = 1 - Math.max(0, Math.min(1, rect.top / vh));
      setScrollOpen(Math.max(0.18, Math.min(0.95, progress)));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const aperture = hovered ? 0.96 : scrollOpen;
  const bladeAngle = -18 + aperture * 52;
  const glowOpacity = 0.16 + aperture * 0.34;
  const fLabel = (1.4 + (1 - aperture) * 6.6).toFixed(1);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex aspect-square w-full max-w-[340px] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#0d0e11] p-4 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9)] select-none"
      aria-label={`Interactive diagnostic iris, hover to open (${centerLabel})`}
    >
      {/* Electric cobalt radial backlight */}
      <div
        className="pointer-events-none absolute inset-6 rounded-full transition-opacity duration-500"
        style={{
          opacity: glowOpacity,
          background:
            'radial-gradient(circle, rgba(61,123,255,0.65) 0%, rgba(122,164,255,0.18) 42%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <svg
        viewBox="0 0 240 240"
        className="relative h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="irisBladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e2128" />
            <stop offset="55%" stopColor="#111317" />
            <stop offset="100%" stopColor="#08090b" />
          </linearGradient>
          <clipPath id="irisClip">
            <circle cx="120" cy="120" r="88" />
          </clipPath>
        </defs>

        {/* Outer knurled housing rings */}
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />
        <circle
          cx="120"
          cy="120"
          r="102"
          fill="none"
          stroke="rgba(122,164,255,0.28)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <circle
          cx="120"
          cy="120"
          r="90"
          fill="#07080a"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.2"
        />

        {/* Rotating precision aperture blades */}
        <g clipPath="url(#irisClip)">
          {Array.from({ length: BLADE_COUNT }).map((_, i) => {
            const baseRot = (360 / BLADE_COUNT) * i;
            return (
              <g key={i} transform={`translate(120 120) rotate(${baseRot})`}>
                <path
                  d="M 0 -92 L 96 -74 L 96 42 L 16 -2 Z"
                  fill="url(#irisBladeGrad)"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="0.9"
                  style={{
                    transformOrigin: '42px -76px',
                    transform: `rotate(${bladeAngle}deg)`,
                    transition: 'transform 480ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </g>
            );
          })}
        </g>

        {/* Subtle inner optical reticle ring */}
        <circle
          cx="120"
          cy="120"
          r="24"
          fill="none"
          stroke="rgba(122,164,255,0.45)"
          strokeWidth="0.8"
          className="transition-transform duration-500 group-hover:scale-125"
          style={{ transformOrigin: '120px 120px' }}
        />
      </svg>

      {/* Readout overlaid cleanly around the center */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono-tech text-[10px] tracking-[0.2em] text-[#7aa4ff]">
          f/{fLabel}
        </span>
        <span className="font-display mt-0.5 text-lg font-bold tracking-[0.14em] text-[#eef0f3]">
          {centerLabel}
        </span>
        <span className="font-label mt-0.5 text-[10px] tracking-[0.16em] text-[#8d929b] uppercase">
          {readout}
        </span>
      </div>
    </div>
  );
}
