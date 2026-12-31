import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Box, Film, Pause, Play, RotateCcw } from 'lucide-react';
import { HeroCanvas } from './HeroCanvas';

type HeroStageMode = 'welcome' | 'elitebook' | '3d';

const WELCOME_VIDEO_SRC = '/src/assets/media/welcome_hero_3d_loop.mp4';
const WELCOME_POSTER_SRC = '/src/assets/media/welcome_hero_3d_poster.jpg';
const ELITEBOOK_VIDEO_SRC = '/src/assets/media/elitebook_hero_loop.mp4';
const ELITEBOOK_POSTER_SRC = '/src/assets/media/elitebook_hero_poster.jpg';

interface HeroMediaStageProps {
  welcomeToText?: string;
  welcomeSubtitleText?: string;
}

export function HeroMediaStage({
  welcomeToText = 'Welcome to',
  welcomeSubtitleText = 'Laptops · Monitors · Printers · Software · Repair',
}: HeroMediaStageProps) {
  const [mode, setMode] = useState<HeroStageMode>('welcome');
  const [isPlaying, setIsPlaying] = useState(true);
  const [animKey, setAnimKey] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (mode === '3d') return;
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      video.pause();
    }
  }, [isPlaying, mode, animKey]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || mode === '3d') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const ry = (nx - 0.5) * 11;
    const rx = (0.5 - ny) * 8;
    el.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };

  const handlePointerLeave = () => {
    const el = frameRef.current;
    if (!el) return;
    el.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
  };

  const handleReplay = () => {
    setAnimKey((k) => k + 1);
    setIsPlaying(true);
    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }
  };

  const isVideoMode = mode !== '3d';
  const activeVideoSrc = mode === 'welcome' ? WELCOME_VIDEO_SRC : ELITEBOOK_VIDEO_SRC;
  const activePosterSrc = mode === 'welcome' ? WELCOME_POSTER_SRC : ELITEBOOK_POSTER_SRC;

  return (
    <div className="flex flex-col items-center gap-3.5">
      <div className="relative w-full">
        {/* Ambient blue/cyan studio glow behind the media frame */}
        <div
          className="pointer-events-none absolute -inset-3 -z-10 rounded-[2rem] bg-[radial-gradient(60%_55%_at_50%_50%,rgba(61,123,255,0.28),rgba(122,164,255,0.12)_52%,transparent_76%)] blur-2xl"
          aria-hidden="true"
        />

        {isVideoMode ? (
          <div
            ref={frameRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="welcome-stage-3d relative aspect-[1080/660] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#07080a] shadow-2xl shadow-black/80 transition-transform duration-200 ease-out"
          >
            <video
              key={mode}
              ref={videoRef}
              src={activeVideoSrc}
              poster={activePosterSrc}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              aria-label={
                mode === 'welcome'
                  ? 'Welcome to Mebaset Computers 3D animated laptop showcase video'
                  : 'HP EliteBook commercial showcase video'
              }
              className="h-full w-full object-cover"
            />

            {/* Measured contrast scrim so animated welcome typography stays crisp across every frame */}
            <div
              className={
                mode === 'welcome'
                  ? 'pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080a]/88 via-[#0b0c0e]/42 to-[#07080a]/48'
                  : 'pointer-events-none absolute inset-0 bg-[radial-gradient(92%_88%_at_50%_50%,transparent_58%,rgba(11,12,14,0.6)_100%)]'
              }
              aria-hidden="true"
            />

            {/* Floating 3D Animated Welcome Overlay */}
            {mode === 'welcome' && (
              <div
                key={animKey}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
              >
                <div className="welcome-float-layer flex flex-col items-center">
                  <p className="welcome-enter-1 font-label text-xs font-semibold tracking-[0.2em] text-[#7aa4ff] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-sm">
                    {welcomeToText}
                  </p>

                  <h2
                    className="welcome-enter-2 welcome-shimmer-text font-display mt-1.5 text-4xl font-bold leading-[0.98] tracking-tight uppercase drop-shadow-[0_6px_26px_rgba(0,0,0,0.85)] sm:text-6xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Mebaset Computers
                  </h2>

                  <p className="welcome-enter-3 mt-3 text-xs font-medium text-[#eef0f3]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-sm">
                    {welcomeSubtitleText}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0d0e11]">
            <HeroCanvas />
          </div>
        )}
      </div>

      {/* Clean segmented switcher below the media */}
      <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/12 bg-[#121317] p-1">
        <button
          type="button"
          onClick={() => setMode('welcome')}
          aria-pressed={mode === 'welcome'}
          className={`font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
            mode === 'welcome'
              ? 'bg-[#3d7bff] text-white'
              : 'text-[#a8adb8] hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Film className="h-3.5 w-3.5" />
          <span>3D Welcome Video</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('elitebook')}
          aria-pressed={mode === 'elitebook'}
          className={`font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
            mode === 'elitebook'
              ? 'bg-[#3d7bff] text-white'
              : 'text-[#a8adb8] hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Play className="h-3.5 w-3.5" />
          <span>Laptop Film</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('3d')}
          aria-pressed={mode === '3d'}
          className={`font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
            mode === '3d'
              ? 'bg-[#3d7bff] text-white'
              : 'text-[#a8adb8] hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>3D Model</span>
        </button>

        {isVideoMode && (
          <>
            <div className="mx-0.5 hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#a8adb8] transition-colors hover:bg-white/[0.06] hover:text-white whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            {mode === 'welcome' && (
              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay Welcome to Mebaset Computers animation"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#a8adb8] transition-colors hover:bg-white/[0.06] hover:text-white whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Replay</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
