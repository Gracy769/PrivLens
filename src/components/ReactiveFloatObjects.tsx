import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

type FloatObjectKind = 'keys' | 'headphones' | 'shieldWatch' | 'leaseScroll' | 'coffeeMug' | 'plant';

interface ReactiveFloatObjectProps {
  kind: FloatObjectKind;
  className?: string;
  direction?: 'left' | 'right';
  label: string;
}

function renderObjectSvg(kind: FloatObjectKind) {
  switch (kind) {
    case 'keys':
      return (
        <svg viewBox="0 0 180 180" fill="none" className="w-full h-full" aria-hidden="true">
          {/* Keyring */}
          <circle cx="56" cy="56" r="24" stroke="#4A4A4A" strokeWidth="2.4" fill="#F8F8F8" />
          <circle cx="56" cy="56" r="17" stroke="#4A4A4A" strokeWidth="1.6" fill="#FFFFFF" />
          {/* Main apartment key */}
          <g transform="translate(68 62) rotate(36)">
            <circle cx="14" cy="14" r="16" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
            <circle cx="14" cy="14" r="5" fill="#F3F3F3" stroke="#4A4A4A" strokeWidth="1.6" />
            <path d="M29 10H98L104 16L98 22H88V28H80V22H70V30H62V22H29V10Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="36" y1="15" x2="92" y2="15" stroke="#D8D8D8" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          {/* Small mint tag */}
          <g transform="translate(26 84) rotate(-18)">
            <rect x="0" y="0" width="38" height="50" rx="8" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <circle cx="19" cy="10" r="3" fill="#14D8B4" stroke="#4A4A4A" strokeWidth="1.3" />
            <path d="M11 26L19 20L27 26V37H11V26Z" fill="#F4F4F4" stroke="#4A4A4A" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'headphones':
      return (
        <svg viewBox="0 0 180 180" fill="none" className="w-full h-full" aria-hidden="true">
          {/* Outer headband */}
          <path d="M36 106C36 60 60 32 90 32C120 32 144 60 144 106" stroke="#4A4A4A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M46 106C46 68 66 44 90 44C114 44 134 68 134 106" stroke="#4A4A4A" strokeWidth="2.2" strokeLinecap="round" />
          {/* Cushion detail */}
          <path d="M62 42C78 36 102 36 118 42" stroke="#E5E5E5" strokeWidth="6" strokeLinecap="round" />
          {/* Left Earcup */}
          <rect x="24" y="96" width="28" height="52" rx="14" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          <rect x="44" y="102" width="12" height="40" rx="6" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.8" />
          <circle cx="38" cy="122" r="5" fill="#FF0083" fillOpacity="0.18" stroke="#FF0083" strokeWidth="1.4" />
          {/* Right Earcup */}
          <rect x="128" y="96" width="28" height="52" rx="14" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
          <rect x="124" y="102" width="12" height="40" rx="6" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.8" />
          <circle cx="142" cy="122" r="5" fill="#14D8B4" fillOpacity="0.22" stroke="#14D8B4" strokeWidth="1.4" />
          {/* Subtle sound waves */}
          <path d="M76 122C80 116 84 116 88 122C92 128 96 128 100 122C102 119 104 119 106 122" stroke="#FF0083" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'shieldWatch':
      return (
        <svg viewBox="0 0 180 180" fill="none" className="w-full h-full" aria-hidden="true">
          <g transform="rotate(-14 90 90)">
            {/* Watch / Privacy device strap */}
            <path d="M64 26C64 18 116 18 116 26L112 56H68L64 26Z" fill="#F5F5F5" stroke="#4A4A4A" strokeWidth="2.1" />
            <path d="M68 124H112L116 154C116 162 64 162 64 154L68 124Z" fill="#F5F5F5" stroke="#4A4A4A" strokeWidth="2.1" />
            {/* Rounded square body */}
            <rect x="52" y="50" width="76" height="80" rx="20" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.4" />
            <rect x="61" y="59" width="58" height="62" rx="13" fill="#FAFAFA" stroke="#D9D9D9" strokeWidth="1.5" />
            {/* Crown dial */}
            <rect x="128" y="72" width="7" height="18" rx="3" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="1.8" />
            {/* Shield icon inside */}
            <path d="M90 71L107 78V90C107 101 99 109 90 112C81 109 73 101 73 90V78L90 71Z" fill="#E9FAF6" stroke="#14D8B4" strokeWidth="2" strokeLinejoin="round" />
            <path d="M84 91L88 95L97 86" stroke="#0B9E83" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'leaseScroll':
      return (
        <svg viewBox="0 0 180 180" fill="none" className="w-full h-full" aria-hidden="true">
          <g transform="rotate(8 90 90)">
            <rect x="40" y="28" width="92" height="120" rx="10" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.2" />
            <line x1="56" y1="52" x2="108" y2="52" stroke="#4A4A4A" strokeWidth="2" strokeLinecap="round" />
            <rect x="56" y="66" width="56" height="10" rx="3" fill="#14D8B4" fillOpacity="0.25" />
            <line x1="56" y1="90" x2="116" y2="90" stroke="#D8D8D8" strokeWidth="2" strokeLinecap="round" />
            <rect x="56" y="102" width="46" height="10" rx="3" fill="#FF0083" fillOpacity="0.18" />
            <line x1="56" y1="126" x2="96" y2="126" stroke="#D8D8D8" strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Fountain pen */}
          <g transform="translate(114 94) rotate(32)">
            <rect x="0" y="0" width="12" height="48" rx="4" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2" />
            <path d="M0 46L6 60L12 46H0Z" fill="#F2F2F2" stroke="#4A4A4A" strokeWidth="1.8" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'coffeeMug':
      return (
        <svg viewBox="0 0 180 180" fill="none" className="w-full h-full" aria-hidden="true">
          {/* Gentle steam */}
          <path d="M74 44C70 36 78 30 74 22" stroke="#BDBDBD" strokeWidth="2" strokeLinecap="round" />
          <path d="M94 42C90 34 98 28 94 20" stroke="#BDBDBD" strokeWidth="2" strokeLinecap="round" />
          {/* Mug body */}
          <path d="M48 62H120V118C120 135 106 146 84 146C62 146 48 135 48 118V62Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.3" strokeLinejoin="round" />
          <ellipse cx="84" cy="62" rx="36" ry="8" fill="#F5F5F5" stroke="#4A4A4A" strokeWidth="2" />
          {/* Handle */}
          <path d="M120 76H134C144 76 150 84 150 96C150 108 144 116 134 116H120" stroke="#4A4A4A" strokeWidth="2.4" strokeLinecap="round" />
          {/* Heart / Magenta accent */}
          <path d="M84 114C84 114 72 106 72 98C72 94 75 91 79 91C81.5 91 83.2 92.5 84 94C84.8 92.5 86.5 91 89 91C93 91 96 94 96 98C96 106 84 114 84 114Z" fill="#FF0083" fillOpacity="0.16" stroke="#FF0083" strokeWidth="1.7" />
        </svg>
      );

    case 'plant':
      return (
        <svg viewBox="0 0 180 180" fill="none" className="w-full h-full" aria-hidden="true">
          {/* Leaves */}
          <path d="M90 96C72 86 58 64 62 42C78 44 92 62 90 96Z" fill="#F4F4F4" stroke="#4A4A4A" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M90 96C108 82 126 62 124 38C106 42 94 64 90 96Z" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M90 96C84 72 86 44 96 28C104 46 102 74 90 96Z" fill="#EBFBF7" stroke="#4A4A4A" strokeWidth="2" strokeLinejoin="round" />
          {/* Pot */}
          <rect x="54" y="96" width="72" height="14" rx="4" fill="#FFFFFF" stroke="#4A4A4A" strokeWidth="2.1" />
          <path d="M60 110H120L112 152H68L60 110Z" fill="#F7F7F7" stroke="#4A4A4A" strokeWidth="2.1" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function ReactiveFloatObject({
  kind,
  className = '',
  direction = 'left',
  label,
}: ReactiveFloatObjectProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 22,
    mass: 0.35,
  });

  const y = useTransform(smoothProgress, [0, 1], direction === 'left' ? [26, -26] : [-22, 24]);
  const rotate = useTransform(
    smoothProgress,
    [0, 1],
    direction === 'left' ? [-8, 8] : [8, -8]
  );

  return (
    <motion.div
      ref={ref}
      style={{ y, rotate }}
      whileHover={{ scale: 1.09, rotate: direction === 'left' ? 6 : -6 }}
      whileTap={{ scale: 0.93, rotate: direction === 'left' ? -10 : 10 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      title={label}
      className={`cursor-pointer select-none touch-manipulation ${className}`}
    >
      {renderObjectSvg(kind)}
    </motion.div>
  );
}
