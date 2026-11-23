import React from 'react';
import { motion } from 'motion/react';
import { Plane, Wifi, WifiOff } from 'lucide-react';

interface OfflineToggleProps {
  offline: boolean;
  onToggle: () => void;
  nudgePulse?: boolean;
  reducedMotion?: boolean;
}

export function OfflineToggle({
  offline,
  onToggle,
  nudgePulse = false,
  reducedMotion = false,
}: OfflineToggleProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <motion.button
          type="button"
          role="switch"
          aria-checked={offline}
          onClick={onToggle}
          animate={
            nudgePulse && !reducedMotion && !offline
              ? { scale: [1, 1.05, 1] }
              : { scale: 1 }
          }
          transition={{ duration: 0.65, ease: 'easeInOut' }}
          className={`inline-flex items-center gap-2.5 cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] ${
            offline
              ? 'bg-[#E8F8F4] border border-[#00A88A]/45 text-[#007B65]'
              : 'bg-white border border-black/[0.14] text-[var(--pl-ink)] hover:border-[var(--pl-ink)]'
          }`}
        >
          <Plane className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Test Offline Mode</span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              offline ? 'bg-[var(--pl-teal)]' : 'bg-[#D6D3D1]'
            }`}
          >
            <span
              className="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200"
              style={{ transform: offline ? 'translateX(18px)' : 'translateX(2px)' }}
            />
          </span>
        </motion.button>
      </div>

      {/* Status Chip flipping between Cloud connected (teal outline) and Working on device (teal filled) */}
      <span
        data-testid="offline-status-chip"
        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
          offline
            ? 'bg-[var(--pl-teal)] text-white border border-[var(--pl-teal)]'
            : 'bg-white text-[#007B65] border border-[var(--pl-teal)]'
        }`}
      >
        {offline ? (
          <>
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Working on device
          </>
        ) : (
          <>
            <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Cloud connected
          </>
        )}
      </span>
    </div>
  );
}
