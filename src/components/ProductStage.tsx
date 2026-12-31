import { useEffect, useRef, useState } from 'react';
import { Laptop, Play } from 'lucide-react';
import type { StageStyle } from '../data/catalog';

interface ProductStageProps {
  src: string;
  alt: string;
  title: string;
  stageStyle: StageStyle;
  videoSrc?: string;
  posterSrc?: string;
  isPaused?: boolean;
  aspectClass?: string;
  imgClassName?: string;
  compact?: boolean;
}

export function ProductStage({
  src,
  alt,
  title,
  stageStyle,
  videoSrc,
  posterSrc,
  isPaused = false,
  aspectClass = 'aspect-[4/3]',
  imgClassName = '',
  compact = false,
}: ProductStageProps) {
  const [failed, setFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setVideoFailed(false);
    setFailed(false);
  }, [src, videoSrc]);

  useEffect(() => {
    if (!videoSrc || videoFailed) return;
    const el = videoRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isPaused || prefersReduced) {
      el.pause();
    } else {
      el.play().catch(() => {
        // Autoplay might be blocked by browser policy; poster remains visible
      });
    }
  }, [videoSrc, videoFailed, isPaused]);

  if (videoSrc && !videoFailed) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#07080a] ${aspectClass}`}>
        <video
          ref={videoRef}
          src={videoSrc}
          poster={posterSrc || src}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-label={alt}
          onError={() => setVideoFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${imgClassName}`}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0c0e]/78 via-transparent to-[#0b0c0e]/22"
          aria-hidden="true"
        />
        {!compact && (
          <span
            className="font-label pointer-events-none absolute end-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-[#0b0c0e]/82 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase ring-1 ring-white/15"
            aria-hidden="true"
          >
            <Play className="h-2.5 w-2.5 fill-current text-[#7aa4ff]" />
            <span>Video</span>
          </span>
        )}
      </div>
    );
  }

  if (failed) {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br from-[#121317] via-[#171a22] to-[#0b0c0e] text-center ${aspectClass}`}
      >
        <Laptop className={compact ? 'h-5 w-5 text-[#7aa4ff]/80' : 'h-10 w-10 text-[#7aa4ff]/80'} strokeWidth={1.3} />
        {!compact && <span className="font-display px-4 text-sm font-semibold text-[#eef0f3]">{title}</span>}
      </div>
    );
  }

  if (stageStyle === 'plinth-light') {
    return (
      <div
        className={`plinth-stage relative flex w-full items-center justify-center overflow-hidden ${aspectClass} ${
          compact ? 'p-1.5' : 'p-3 sm:p-4'
        }`}
      >
        {!compact && (
          <div
            className="pointer-events-none absolute right-4 bottom-2.5 left-4 h-px bg-gradient-to-r from-transparent via-[#3d7bff]/40 to-transparent"
            aria-hidden="true"
          />
        )}

        <div
          className={`plinth-pedestal relative flex h-full w-full items-center justify-center overflow-hidden ${
            compact ? 'rounded-md p-1' : 'rounded-lg p-2'
          }`}
        >
          <img
            src={src}
            alt={alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.05] ${imgClassName}`}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-[#0b0c0e] ${aspectClass}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${imgClassName}`}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0c0e]/75 via-transparent to-[#0b0c0e]/20"
        aria-hidden="true"
      />
    </div>
  );
}
