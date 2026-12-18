import { memo } from 'react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export const FreeEntryTag = memo(function FreeEntryTag({
  size = 'md',
  className = '',
}: {
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const { t } = useLanguage();
  const sizeClasses =
    size === 'xs'
      ? 'px-2 py-0.5 text-[10px] gap-1'
      : size === 'sm'
        ? 'px-2.5 py-1 text-[11px] sm:text-xs gap-1.5'
        : 'px-3 py-1 text-xs sm:text-sm gap-1.5';
  const iconSize =
    size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <span
      className={`animate-free-entry inline-flex items-center rounded-full border border-amber-400/90 bg-gradient-to-r from-amber-200 via-rose-100 to-emerald-100 font-extrabold tracking-wide text-rose-900 shadow-xs select-none whitespace-nowrap ${sizeClasses} ${className}`}
    >
      <Sparkles
        className={`animate-free-entry-sparkle shrink-0 text-amber-600 ${iconSize}`}
        aria-hidden="true"
      />
      <span>{t.freeEntryTag}</span>
      <span
        className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0"
        aria-hidden="true"
      />
    </span>
  );
});

export const CarnivalBuntingSvg = memo(function CarnivalBuntingSvg({
  className = '',
}: {
  className?: string;
}) {
  const colors = ['#F43F5E', '#F59E0B', '#0D9488', '#0284C7', '#8B5CF6', '#16A34A'];
  const flags = Array.from({ length: 16 }, (_, idx) => {
    const x1 = idx * 50 + 4;
    const x2 = x1 + 42;
    const xm = x1 + 21;
    // Slight catenary curve along string
    const progress = (idx + 0.5) / 16;
    const sag = Math.sin(progress * Math.PI) * 10;
    const topY = 4 + sag;
    const tipY = topY + 26;
    return {
      points: `${x1},${topY.toFixed(1)} ${x2},${topY.toFixed(1)} ${xm},${tipY.toFixed(1)}`,
      fill: colors[idx % colors.length],
    };
  });

  return (
    <svg
      viewBox="0 0 800 44"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M0 4 Q400 24 800 4"
        stroke="#CBD5E1"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {flags.map((flag, i) => (
        <polygon key={i} points={flag.points} fill={flag.fill} opacity="0.9" />
      ))}
    </svg>
  );
});

export const FloatingBalloonsCluster = memo(function FloatingBalloonsCluster({
  className = '',
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <svg viewBox="0 0 120 140" fill="none" className="w-full h-full overflow-visible">
        <g className="animate-carnival-float">
          <path
            d="M34 62 Q30 92 42 128"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <ellipse cx="34" cy="36" rx="20" ry="25" fill="#F43F5E" opacity="0.88" />
          <ellipse cx="28" cy="27" rx="5" ry="8" fill="#FFE4E6" opacity="0.55" />
          <polygon points="31,61 37,61 34,65" fill="#E11D48" />
        </g>

        <g className="animate-carnival-float-slow">
          <path
            d="M78 52 Q72 88 58 130"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <ellipse cx="78" cy="28" rx="18" ry="22" fill="#F59E0B" opacity="0.9" />
          <ellipse cx="73" cy="20" rx="4.5" ry="7" fill="#FEF3C7" opacity="0.6" />
          <polygon points="75,50 81,50 78,54" fill="#D97706" />
        </g>

        <g className="animate-carnival-twinkle">
          <path
            d="M102 82 Q96 105 84 134"
            stroke="#94A3B8"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <ellipse cx="102" cy="64" rx="13" ry="16" fill="#0D9488" opacity="0.85" />
          <ellipse cx="98" cy="58" rx="3" ry="5" fill="#CCFBF1" opacity="0.6" />
          <polygon points="100,80 104,80 102,83" fill="#0F766E" />
        </g>
      </svg>
    </div>
  );
});

const CONFETTI_PIECES = [
  { left: '8%', dx: '-16px', delay: '0ms', color: '#F43F5E', size: 'w-2.5 h-2.5 rounded-sm' },
  { left: '16%', dx: '18px', delay: '60ms', color: '#F59E0B', size: 'w-2 h-3 rounded-xs' },
  { left: '25%', dx: '-12px', delay: '120ms', color: '#0D9488', size: 'w-2.5 h-2.5 rounded-full' },
  { left: '34%', dx: '20px', delay: '30ms', color: '#0284C7', size: 'w-2 h-3 rounded-xs' },
  { left: '44%', dx: '-18px', delay: '90ms', color: '#8B5CF6', size: 'w-2.5 h-2.5 rounded-sm' },
  { left: '54%', dx: '14px', delay: '40ms', color: '#16A34A', size: 'w-2 h-2 rounded-full' },
  { left: '63%', dx: '-14px', delay: '110ms', color: '#F43F5E', size: 'w-2 h-3 rounded-xs' },
  { left: '72%', dx: '16px', delay: '20ms', color: '#F59E0B', size: 'w-2.5 h-2.5 rounded-sm' },
  { left: '82%', dx: '-20px', delay: '80ms', color: '#0284C7', size: 'w-2.5 h-2.5 rounded-full' },
  { left: '91%', dx: '12px', delay: '50ms', color: '#8B5CF6', size: 'w-2 h-3 rounded-xs' },
] as const;

export const EligibilityConfettiBurst = memo(function EligibilityConfettiBurst({
  burstKey,
}: {
  burstKey: string;
}) {
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden select-none z-10"
    >
      {CONFETTI_PIECES.map((piece, idx) => (
        <span
          key={idx}
          style={{
            left: piece.left,
            backgroundColor: piece.color,
            animationDelay: piece.delay,
            ['--confetti-x' as string]: piece.dx,
          }}
          className={`absolute top-1 ${piece.size} animate-confetti-piece opacity-0`}
        />
      ))}
    </div>
  );
});
