import { useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';

interface StarDisplayProps {
  rating: number;
  size?: 'xs' | 'sm' | 'md';
  showValue?: boolean;
  count?: number;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-3 w-3',
  sm: 'h-3.5 w-3.5',
  md: 'h-4.5 w-4.5',
};

export function StarDisplay({
  rating,
  size = 'sm',
  showValue = false,
  count,
  className = '',
}: StarDisplayProps) {
  const clamped = Math.max(0, Math.min(5, rating));
  const rounded = Math.round(clamped);
  const iconClass = SIZE_CLASSES[size];

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        className="inline-flex items-center gap-0.5"
        role="img"
        aria-label={`${clamped.toFixed(1)} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= rounded;
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled
                  ? 'fill-[#7aa4ff] text-[#7aa4ff]'
                  : 'fill-transparent text-white/20'
              }`}
              strokeWidth={1.7}
            />
          );
        })}
      </span>
      {showValue && (
        <span className="font-mono-tech text-[11px] font-medium text-[#eef0f3] tabular-nums">
          {clamped.toFixed(1)}
        </span>
      )}
      {typeof count === 'number' && (
        <span className="font-mono-tech text-[11px] text-[#8d929b] tabular-nums">
          ({count})
        </span>
      )}
    </div>
  );
}

interface StarPickerProps {
  value: number;
  onChange: (rating: 1 | 2 | 3 | 4 | 5) => void;
  idPrefix?: string;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export function StarPicker({ value, onChange }: StarPickerProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const active = hovered ?? value;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        role="radiogroup"
        aria-label="Star rating"
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHovered(null)}
      >
        {([1, 2, 3, 4, 5] as const).map((star) => {
          const selected = star === value;
          const lit = star <= active;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${star} star${star > 1 ? 's' : ''} - ${RATING_LABELS[star]}`}
              onMouseEnter={() => setHovered(star)}
              onClick={() => onChange(star)}
              className="cursor-pointer rounded-full p-1 transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa4ff]"
            >
              <Star
                className={`h-6 w-6 transition-colors ${
                  lit
                    ? 'fill-[#7aa4ff] text-[#7aa4ff]'
                    : 'fill-transparent text-white/25 hover:text-white/50'
                }`}
                strokeWidth={1.6}
              />
            </button>
          );
        })}
      </div>
      <span className="font-mono-tech text-xs text-[#7aa4ff] tabular-nums">
        {active}/5 · {RATING_LABELS[active] ?? 'Select rating'}
      </span>
    </div>
  );
}

interface VerifiedBadgeProps {
  compact?: boolean;
  label?: string;
}

export function VerifiedBadge({
  compact = false,
  label,
}: VerifiedBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7aa4ff] whitespace-nowrap shrink-0">
      <BadgeCheck className="h-3.5 w-3.5 text-[#3d7bff] shrink-0" strokeWidth={2.1} />
      <span>{label ?? (compact ? 'Verified' : 'Verified Purchase')}</span>
    </span>
  );
}
