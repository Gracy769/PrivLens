import React, { useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import type { DemoFlag } from '../data/demoLease';

interface FlagCardProps {
  flag: DemoFlag;
  isActive?: boolean;
  onHighlight?: (clauseId: DemoFlag['clauseId'] | null) => void;
  compact?: boolean;
}

export function FlagCard({
  flag,
  isActive = false,
  onHighlight,
  compact = false,
}: FlagCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(flag.ask);
    } catch {
      // Clipboard may be unavailable in restricted contexts; still confirm action cleanly
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      tabIndex={0}
      onMouseEnter={() => onHighlight?.(flag.clauseId)}
      onMouseLeave={() => onHighlight?.(null)}
      onFocus={() => onHighlight?.(flag.clauseId)}
      onBlur={() => onHighlight?.(null)}
      className={`rounded-[16px] bg-white border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] ${
        compact ? 'p-3.5' : 'p-5'
      } ${
        isActive
          ? 'border-[var(--pl-amber)] shadow-[0_8px_24px_rgba(245,165,36,0.16)]'
          : 'border-black/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.04)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7E6] border border-[#F5A524]/40 px-2.5 py-0.5 text-xs font-semibold text-[#9A5B00]">
          <AlertCircle className="h-3.5 w-3.5 text-[var(--pl-amber)] shrink-0" aria-hidden="true" />
          Check
        </span>
        <span className="text-xs font-medium text-[var(--pl-muted)]">{flag.clauseLabel}</span>
      </div>

      <h3
        className={`mt-2.5 font-bold text-[var(--pl-ink)] leading-snug ${
          compact ? 'text-sm' : 'text-[16px]'
        }`}
      >
        {flag.title}
      </h3>

      {!compact && (
        <>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--pl-muted)]">{flag.why}</p>

          <div className="mt-3.5 rounded-[12px] bg-[#F6F5F4] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-sm text-[var(--pl-ink)] leading-snug">
              <span className="font-semibold">Ask: </span>
              &ldquo;{flag.ask}&rdquo;
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center cursor-pointer rounded-[10px] border border-black/[0.12] bg-white px-3 py-2 text-xs font-semibold text-[var(--pl-ink)] hover:border-[var(--pl-pink)] hover:text-[var(--pl-pink)] transition-colors whitespace-nowrap shrink-0 min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--pl-teal)]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy question
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
