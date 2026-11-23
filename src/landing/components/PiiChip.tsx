import React from 'react';
import { motion } from 'motion/react';
import { ShieldOff } from 'lucide-react';

export type PiiChipState = 'plain' | 'chip' | 'blocked';

interface PiiChipProps {
  original: string;
  token: string;
  state: PiiChipState;
  dark?: boolean;
  reducedMotion?: boolean;
  showTooltip?: boolean;
}

export function PiiChip({
  original,
  token,
  state,
  dark = false,
  reducedMotion = false,
  showTooltip = true,
}: PiiChipProps) {
  if (state === 'plain') {
    return (
      <span
        className={
          dark
            ? 'rounded px-0.5 text-white/95 decoration-white/30'
            : 'rounded px-0.5 text-[var(--pl-ink)]'
        }
      >
        {original}
      </span>
    );
  }

  if (state === 'blocked') {
    return (
      <motion.span
        layout={!reducedMotion}
        initial={reducedMotion ? false : { scale: 0.92, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        title={showTooltip ? 'Stays here — blocked from leaving your device' : undefined}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.82em] font-semibold align-baseline mx-0.5 ${
          dark
            ? 'bg-[#E5484D]/22 text-[#FF9EA2] border border-[#E5484D]/55'
            : 'bg-[#FDECEC] text-[#B42329] border border-[#E5484D]/40'
        }`}
      >
        <ShieldOff className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span className="line-through opacity-80">{token}</span>
        <span className="text-[0.85em] font-bold">Stays here</span>
      </motion.span>
    );
  }

  // state === 'chip'
  return (
    <motion.span
      layout={!reducedMotion}
      initial={reducedMotion ? false : { scale: 0.92, opacity: 0.55 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      title={showTooltip ? 'Removed on your device before cloud analysis' : undefined}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.84em] font-semibold align-baseline mx-0.5 tabular-nums ${
        dark
          ? 'bg-[#FF0083]/22 text-[#FF8CC8] border border-[#FF0083]/50'
          : 'bg-[#FFF0F7] text-[#C20064] border border-[#FF0083]/35'
      }`}
    >
      {token}
    </motion.span>
  );
}
