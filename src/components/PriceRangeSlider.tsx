import { useMemo } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { formatEtb } from '../data/catalog';

interface PriceRangeSliderProps {
  prices: number[];
  value: [number, number] | null;
  matchingCount: number;
  resetLabel?: string;
  onChange: (next: [number, number] | null) => void;
}

const HISTOGRAM_BUCKETS = 14;

export function PriceRangeSlider({
  prices,
  value,
  matchingCount,
  resetLabel = 'Reset',
  onChange,
}: PriceRangeSliderProps) {
  const bounds = useMemo(() => {
    const valid = prices.filter((p) => Number.isFinite(p) && p >= 0);
    if (valid.length === 0) {
      return { min: 0, max: 100000, step: 500 };
    }
    const rawMin = Math.min(...valid);
    const rawMax = Math.max(...valid);
    const span = Math.max(1000, rawMax - rawMin);
    const step = span > 20000 ? 500 : span > 5000 ? 250 : 100;
    const min = Math.floor(rawMin / step) * step;
    const max = Math.max(min + step, Math.ceil(rawMax / step) * step);
    return { min, max, step };
  }, [prices]);

  const currentMin = value ? Math.max(bounds.min, Math.min(value[0], bounds.max - bounds.step)) : bounds.min;
  const currentMax = value ? Math.min(bounds.max, Math.max(value[1], currentMin + bounds.step)) : bounds.max;
  const isFiltered = value !== null && (currentMin > bounds.min || currentMax < bounds.max);

  const totalSpan = Math.max(bounds.step, bounds.max - bounds.min);
  const startPct = ((currentMin - bounds.min) / totalSpan) * 100;
  const endPct = ((currentMax - bounds.min) / totalSpan) * 100;

  const histogram = useMemo(() => {
    const counts = new Array<number>(HISTOGRAM_BUCKETS).fill(0);
    const span = Math.max(1, bounds.max - bounds.min);
    for (const p of prices) {
      if (!Number.isFinite(p) || p < 0) continue;
      const ratio = Math.max(0, Math.min(0.9999, (p - bounds.min) / span));
      const idx = Math.floor(ratio * HISTOGRAM_BUCKETS);
      counts[idx] += 1;
    }
    const peak = Math.max(1, ...counts);
    return counts.map((count, idx) => {
      const bucketMin = bounds.min + (idx / HISTOGRAM_BUCKETS) * span;
      const bucketMax = bounds.min + ((idx + 1) / HISTOGRAM_BUCKETS) * span;
      const inRange = bucketMax >= currentMin && bucketMin <= currentMax;
      return {
        idx,
        count,
        heightPct: count > 0 ? Math.max(18, Math.round((count / peak) * 100)) : 8,
        inRange,
      };
    });
  }, [prices, bounds.min, bounds.max, currentMin, currentMax]);

  const presets = useMemo(() => {
    const candidates: Array<{ id: string; label: string; range: [number, number] }> = [
      { id: 'under-5k', label: '≤ 5k', range: [bounds.min, Math.min(bounds.max, 5000)] },
      { id: '5k-25k', label: '5k – 25k', range: [Math.max(bounds.min, 5000), Math.min(bounds.max, 25000)] },
      { id: '25k-60k', label: '25k – 60k', range: [Math.max(bounds.min, 25000), Math.min(bounds.max, 60000)] },
      { id: '60k-plus', label: '60k+', range: [Math.max(bounds.min, 60000), bounds.max] },
    ];
    return candidates.filter((preset) => {
      if (preset.range[1] <= preset.range[0]) return false;
      return prices.some((p) => p >= preset.range[0] && p <= preset.range[1]);
    });
  }, [bounds.min, bounds.max, prices]);

  const commitRange = (nextMin: number, nextMax: number) => {
    const clampedMin = Math.max(bounds.min, Math.min(nextMin, bounds.max - bounds.step));
    const clampedMax = Math.min(bounds.max, Math.max(nextMax, clampedMin + bounds.step));
    if (clampedMin <= bounds.min && clampedMax >= bounds.max) {
      onChange(null);
    } else {
      onChange([clampedMin, clampedMax]);
    }
  };

  return (
    <div
      className="mt-4 flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:gap-8"
      aria-label="Filter products by budget in Ethiopian Birr"
    >
      {/* Label & Live ETB Readout */}
      <div className="flex items-center justify-between gap-4 lg:w-64 lg:shrink-0 lg:flex-col lg:items-start lg:gap-1.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#7aa4ff]" aria-hidden="true" />
          <span className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#a8adb8] uppercase">
            Budget Range (ETB)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono-tech text-xs font-medium text-[#eef0f3] tabular-nums">
            <span>{formatEtb(currentMin)}</span>
            <span className="mx-1.5 text-white/30" aria-hidden="true">—</span>
            <span className="text-[#7aa4ff]">{formatEtb(currentMax)}</span>
          </p>
          {isFiltered && (
            <span className="font-mono-tech text-[11px] text-[#8d929b] tabular-nums">
              ({matchingCount})
            </span>
          )}
        </div>
      </div>

      {/* Interactive Dual-Thumb Slider with Live Distribution Bars */}
      <div className="flex-1">
        {/* Micro price distribution histogram */}
        <div className="mb-1.5 flex h-6 items-end gap-[3px] px-1" aria-hidden="true">
          {histogram.map((bar) => (
            <div
              key={bar.idx}
              className={`flex-1 rounded-t-[2px] transition-colors duration-200 ${
                bar.inRange
                  ? bar.count > 0
                    ? 'bg-[#3d7bff]/75'
                    : 'bg-white/10'
                  : 'bg-white/[0.06]'
              }`}
              style={{ height: `${bar.heightPct}%` }}
            />
          ))}
        </div>

        {/* Dual-thumb track */}
        <div className="relative flex h-6 items-center">
          <div className="h-[3px] w-full rounded-full bg-white/12" aria-hidden="true" />
          <div
            className="pointer-events-none absolute h-[3px] rounded-full bg-[#3d7bff] shadow-[0_0_12px_rgba(61,123,255,0.55)]"
            style={{
              insetInlineStart: `${startPct}%`,
              width: `${Math.max(0, endPct - startPct)}%`,
            }}
            aria-hidden="true"
          />

          <input
            type="range"
            min={bounds.min}
            max={bounds.max}
            step={bounds.step}
            value={currentMin}
            aria-label="Minimum price in Ethiopian Birr"
            onChange={(e) => {
              const raw = Number(e.target.value);
              const nextMin = Math.min(raw, currentMax - bounds.step);
              commitRange(nextMin, currentMax);
            }}
            className="etb-range-input"
            style={{ zIndex: currentMin > bounds.max - totalSpan * 0.15 ? 4 : 3 }}
          />
          <input
            type="range"
            min={bounds.min}
            max={bounds.max}
            step={bounds.step}
            value={currentMax}
            aria-label="Maximum price in Ethiopian Birr"
            onChange={(e) => {
              const raw = Number(e.target.value);
              const nextMax = Math.max(raw, currentMin + bounds.step);
              commitRange(currentMin, nextMax);
            }}
            className="etb-range-input"
            style={{ zIndex: 3 }}
          />
        </div>

        {/* Axis tick endpoints */}
        <div className="mt-1 flex items-center justify-between font-mono-tech text-[10px] text-[#8d929b] tabular-nums">
          <span>{formatEtb(bounds.min)}</span>
          <span>{formatEtb(bounds.max)}</span>
        </div>
      </div>

      {/* Quick Budget Presets */}
      <div className="flex flex-wrap items-center gap-1.5 lg:shrink-0 lg:justify-end">
        {presets.map((preset) => {
          const active =
            isFiltered &&
            currentMin === preset.range[0] &&
            currentMax === preset.range[1];
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                active ? onChange(null) : commitRange(preset.range[0], preset.range[1])
              }
              className={`font-mono-tech cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#3d7bff] text-white'
                  : 'border border-white/12 bg-[#121317] text-[#a8adb8] hover:border-white/30 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          );
        })}

        {isFiltered && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="font-label inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{resetLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
