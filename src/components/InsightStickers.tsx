import React from 'react';
import { motion } from 'motion/react';

export type InsightStickerKind =
  | 'piggyBank'
  | 'trendChart'
  | 'balanceScale'
  | 'vaultLock'
  | 'calendarBell'
  | 'aiBrief';

interface InsightStickerProps {
  kind: InsightStickerKind;
  label: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
};

function renderStickerSvg(kind: InsightStickerKind) {
  switch (kind) {
    case 'piggyBank':
      return (
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full" aria-hidden="true">
          {/* Soft sticker backdrop */}
          <circle cx="60" cy="64" r="46" fill="#FFF7FB" stroke="#F0E3EA" strokeWidth="1.5" />
          {/* Dropping mint coin */}
          <circle cx="61" cy="24" r="10" fill="#E9FAF6" stroke="#0B9E83" strokeWidth="2" />
          <path d="M61 19V29M58.5 21.5H63.2M58.5 26.5H63.2" stroke="#0B9E83" strokeWidth="1.6" strokeLinecap="round" />
          {/* Piggy body */}
          <ellipse cx="60" cy="68" rx="30" ry="22" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          {/* Ear */}
          <path d="M41 51L35 41L49 47Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" strokeLinejoin="round" />
          {/* Snout */}
          <rect x="85" y="61" width="12" height="14" rx="5" fill="#FFF0F7" stroke="#4A4A4A" strokeWidth="2" />
          <circle cx="90" cy="66.5" r="1.4" fill="#FF0083" />
          <circle cx="90" cy="70.5" r="1.4" fill="#FF0083" />
          {/* Coin slot */}
          <line x1="53" y1="53" x2="69" y2="53" stroke="#FF0083" strokeWidth="2.6" strokeLinecap="round" />
          {/* Friendly eye */}
          <circle cx="74" cy="63" r="2.2" fill="#4A4A4A" />
          {/* Curly tail */}
          <path d="M30 67C24 67 23 61 28 60" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
          {/* Feet */}
          <rect x="44" y="86" width="8" height="10" rx="3" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
          <rect x="68" y="86" width="8" height="10" rx="3" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
        </svg>
      );

    case 'trendChart':
      return (
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="14" y="18" width="92" height="84" rx="18" fill="#F4FEFA" stroke="#D5F4EC" strokeWidth="1.5" />
          {/* Card frame */}
          <rect x="24" y="28" width="72" height="64" rx="10" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          {/* Grid lines */}
          <line x1="34" y1="76" x2="86" y2="76" stroke="#E5E5E5" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="34" y1="62" x2="86" y2="62" stroke="#F0F0F0" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="34" y1="48" x2="86" y2="48" stroke="#F0F0F0" strokeWidth="1.5" strokeLinecap="round" />
          {/* Bars */}
          <rect x="38" y="62" width="10" height="14" rx="2.5" fill="#E9FAF6" stroke="#14D8B4" strokeWidth="1.6" />
          <rect x="55" y="54" width="10" height="22" rx="2.5" fill="#E9FAF6" stroke="#14D8B4" strokeWidth="1.6" />
          <rect x="72" y="42" width="10" height="34" rx="2.5" fill="#FFF0F7" stroke="#FF0083" strokeWidth="1.6" />
          {/* Trend curve */}
          <path d="M40 56L58 46L78 36" stroke="#FF0083" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="78" cy="36" r="3.5" fill="#FF0083" />
        </svg>
      );

    case 'balanceScale':
      return (
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="#FAFAFA" stroke="#EAEAEA" strokeWidth="1.5" />
          {/* Center pillar */}
          <line x1="60" y1="28" x2="60" y2="92" stroke="#4A4A4A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M44 92H76" stroke="#4A4A4A" strokeWidth="2.6" strokeLinecap="round" />
          {/* Beam */}
          <line x1="26" y1="40" x2="94" y2="46" stroke="#4A4A4A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="60" cy="43" r="4.5" fill="#FF0083" />
          {/* Left mini-house (Mint winner) */}
          <line x1="32" y1="41" x2="32" y2="57" stroke="#A0A0A0" strokeWidth="1.6" />
          <path d="M20 68L32 57L44 68V80H20V68Z" fill="#E9FAF6" stroke="#0B9E83" strokeWidth="2" strokeLinejoin="round" />
          <rect x="29" y="71" width="6" height="9" rx="1" fill="#FFFFFF" stroke="#0B9E83" strokeWidth="1.4" />
          {/* Right mini-house (Magenta higher cost) */}
          <line x1="88" y1="46" x2="88" y2="62" stroke="#A0A0A0" strokeWidth="1.6" />
          <path d="M76 73L88 62L100 73V85H76V73Z" fill="#FFF0F7" stroke="#FF0083" strokeWidth="2" strokeLinejoin="round" />
          <rect x="85" y="76" width="6" height="9" rx="1" fill="#FFFFFF" stroke="#FF0083" strokeWidth="1.4" />
        </svg>
      );

    case 'vaultLock':
      return (
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="48" fill="#FFF7FB" stroke="#F5DCE9" strokeWidth="1.6" />
          {/* Shackle */}
          <path
            d="M42 52V38C42 28.5 50 22 60 22C70 22 78 28.5 78 38V52"
            stroke="#4A4A4A"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Padlock body */}
          <rect x="30" y="50" width="60" height="46" rx="12" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.4" />
          {/* Mini apartment inside lock */}
          <path d="M48 73L60 63L72 73V84H48V73Z" fill="#E9FAF6" stroke="#0B9E83" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="60" cy="75" r="2.8" fill="#FF0083" />
        </svg>
      );

    case 'calendarBell':
      return (
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="#FFFBF0" stroke="#F5E6C4" strokeWidth="1.5" />
          {/* Calendar card */}
          <rect x="26" y="30" width="68" height="62" rx="10" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          <path d="M26 46H94" stroke="#4A4A4A" strokeWidth="2" />
          {/* Rings */}
          <line x1="44" y1="23" x2="44" y2="35" stroke="#4A4A4A" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="76" y1="23" x2="76" y2="35" stroke="#4A4A4A" strokeWidth="2.6" strokeLinecap="round" />
          {/* Highlighted cutoff date */}
          <circle cx="60" cy="68" r="13" fill="#FFF0F7" stroke="#FF0083" strokeWidth="2.2" />
          <path d="M55 68L59 72L66 64" stroke="#FF0083" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'aiBrief':
      return (
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="#F4FEFA" stroke="#D5F4EC" strokeWidth="1.5" />
          {/* Brief sheet */}
          <rect x="30" y="24" width="52" height="68" rx="9" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          <line x1="41" y1="40" x2="71" y2="40" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
          <rect x="41" y="50" width="30" height="7" rx="3" fill="#14D8B4" fillOpacity="0.28" />
          <line x1="41" y1="67" x2="67" y2="67" stroke="#D4D4D4" strokeWidth="2" strokeLinecap="round" />
          <line x1="41" y1="77" x2="59" y2="77" stroke="#D4D4D4" strokeWidth="2" strokeLinecap="round" />
          {/* Magnifier lens */}
          <circle cx="80" cy="76" r="14" fill="#FFFFFF" stroke="#FF0083" strokeWidth="2.4" />
          <path d="M75 76L78.5 79.5L85.5 72.5" stroke="#0B9E83" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="90" y1="86" x2="99" y2="95" stroke="#4A4A4A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

export function InsightSticker({
  kind,
  label,
  size = 'md',
  className = '',
}: InsightStickerProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.07, rotate: -3 }}
      whileTap={{ scale: 0.95, rotate: 3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
      title={label}
      className={`shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {renderStickerSvg(kind)}
    </motion.div>
  );
}
