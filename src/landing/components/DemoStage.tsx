import React from 'react';

interface DemoStageProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Clean light-mode 24px-radius document stage container.
 * Always bright, airy, and readable on warm paper surfaces.
 */
export function DemoStage({ children, className = '' }: DemoStageProps) {
  return (
    <div
      className={`relative rounded-[24px] overflow-hidden bg-white border border-black/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.05)] text-[var(--pl-ink)] ${className}`}
    >
      {children}
    </div>
  );
}
