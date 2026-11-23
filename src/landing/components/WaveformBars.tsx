import React from 'react';

interface WaveformBarsProps {
  playing: boolean;
  reducedMotion?: boolean;
  barCount?: number;
  className?: string;
}

const BAR_HEIGHTS = [
  38, 62, 85, 50, 94, 72, 42, 88, 100, 64, 48, 90, 76, 56, 92, 68, 44, 82, 96, 60, 46, 78, 54, 36,
];

/**
 * 24-bar audio waveform animated strictly via CSS transform: scaleY().
 * Visual preview only on the landing page (no audio file played).
 */
export function WaveformBars({
  playing,
  reducedMotion = false,
  barCount = 24,
  className = '',
}: WaveformBarsProps) {
  const bars = BAR_HEIGHTS.slice(0, barCount);

  return (
    <div
      className={`flex items-end gap-[3px] h-10 ${className}`}
      aria-hidden="true"
      data-playing={playing ? 'true' : 'false'}
    >
      {bars.map((heightPct, idx) => (
        <span
          key={idx}
          className={`pl-wave-bar block w-[4px] rounded-full bg-[var(--pl-pink)] ${
            playing && !reducedMotion ? 'pl-wave-bar-playing' : ''
          }`}
          style={{
            height: `${heightPct}%`,
            animationDuration: `${0.7 + (idx % 5) * 0.14}s`,
            animationDelay: `${(idx % 6) * 0.09}s`,
            opacity: playing ? 0.95 : 0.35,
          }}
        />
      ))}
    </div>
  );
}
