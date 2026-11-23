import React from 'react';

interface SimulationBadgeProps {
  onTryOwnLease: () => void;
  recordingMode?: boolean;
  dark?: boolean;
  className?: string;
}

export function SimulationBadge({
  onTryOwnLease,
  recordingMode = false,
  dark = false,
  className = '',
}: SimulationBadgeProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 text-xs ${className}`}
      data-testid="simulation-badge"
    >
      <span className="font-medium text-[var(--pl-muted)]">
        Simulated walkthrough with sample data
      </span>

      {!recordingMode && (
        <a
          href="/lease-check"
          onClick={(e) => {
            e.preventDefault();
            onTryOwnLease();
          }}
          className={`font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] rounded ${
            dark ? 'text-[#FF6EB8]' : 'text-[var(--pl-pink)]'
          }`}
        >
          Try it with your own lease
        </a>
      )}
    </div>
  );
}
