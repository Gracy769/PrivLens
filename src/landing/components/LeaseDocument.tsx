import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  PARSED_DEMO_PARAGRAPHS,
  type DemoFlag,
  type ParsedLeaseParagraph,
} from '../data/demoLease';
import { PiiChip, type PiiChipState } from './PiiChip';

interface LeaseDocumentProps {
  /** Number of paragraphs revealed (1..PARSED_DEMO_PARAGRAPHS.length) */
  visibleParagraphs?: number;
  /** How many unique PII_SPANS indices (0..6) are currently collapsed into chips */
  redactedCount?: number;
  /** Override chip state for redacted spans (e.g., 'blocked' in Scene 3 or hero) */
  redactedChipState?: 'chip' | 'blocked';
  /** Optional clause to highlight with a soft amber band (Scene 4 & Hero step 4) */
  highlightedClauseId?: DemoFlag['clauseId'] | null;
  /** Dark stage styling for Scenes 2 and 3 */
  dark?: boolean;
  /** Compact density for Hero reel or side-by-side panels */
  compact?: boolean;
  /** Show blinking caret on the last visible paragraph (Hero step 1) */
  showCaret?: boolean;
  /** Limit to specific paragraph indices for compact Hero reel */
  maxParagraphs?: number;
  reducedMotion?: boolean;
  className?: string;
}

export function LeaseDocument({
  visibleParagraphs = PARSED_DEMO_PARAGRAPHS.length,
  redactedCount = 0,
  redactedChipState = 'chip',
  highlightedClauseId = null,
  dark = false,
  compact = false,
  showCaret = false,
  maxParagraphs,
  reducedMotion = false,
  className = '',
}: LeaseDocumentProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clauseRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const paragraphs: ParsedLeaseParagraph[] = maxParagraphs
    ? [
        PARSED_DEMO_PARAGRAPHS[0], // Header
        PARSED_DEMO_PARAGRAPHS[1], // Intro (NAME_1, ADDRESS_1)
        PARSED_DEMO_PARAGRAPHS[3], // Section 2 (Late fee)
        PARSED_DEMO_PARAGRAPHS[5], // Section 4 (Early exit)
        PARSED_DEMO_PARAGRAPHS[7], // Contact (PHONE_1, EMAIL_1, SSN_1, ACCOUNT_1)
      ].slice(0, maxParagraphs)
    : PARSED_DEMO_PARAGRAPHS;

  // Gently scroll highlighted clause into view within scrollable document panel
  useEffect(() => {
    if (!highlightedClauseId || reducedMotion) return;
    const target = clauseRefs.current[highlightedClauseId];
    const parent = containerRef.current;
    if (!target || !parent) return;
    const top = Math.max(0, target.offsetTop - 44);
    parent.scrollTo({ top, behavior: 'smooth' });
  }, [highlightedClauseId, reducedMotion]);

  return (
    <div
      ref={containerRef}
      className={`relative ${compact ? 'text-[12.5px] leading-[1.52] space-y-2' : 'text-[15px] sm:text-[16px] leading-[1.6] space-y-3'} ${className}`}
    >
      {paragraphs.map((para, idx) => {
        const isVisible = idx < visibleParagraphs;
        const isLastVisible = idx === Math.min(visibleParagraphs, paragraphs.length) - 1;
        const isHighlighted =
          highlightedClauseId !== null && para.clauseId === highlightedClauseId;
        const isHeader = para.clauseId === 'header';

        return (
          <motion.div
            key={para.id}
            ref={(el) => {
              if (para.clauseId.startsWith('section-')) {
                clauseRefs.current[para.clauseId] = el;
              }
            }}
            initial={false}
            animate={{
              opacity: isVisible ? 1 : 0.08,
            }}
            transition={{ duration: reducedMotion ? 0 : 0.28 }}
            className={`rounded-xl px-2.5 py-1 -mx-2.5 transition-colors duration-200 ${
              isHighlighted
                ? dark
                  ? 'bg-[#F5A524]/20 ring-1 ring-[#F5A524]/50'
                  : 'bg-[#FFF7E6] border-b-2 border-[var(--pl-amber)]'
                : ''
            }`}
          >
            <p
              className={`whitespace-pre-line ${
                isHeader
                  ? `font-bold tracking-wide text-[0.82em] ${
                      dark ? 'text-white/75' : 'text-[var(--pl-muted)]'
                    }`
                  : dark
                  ? 'text-white/90'
                  : 'text-[var(--pl-ink)]'
              }`}
            >
              {para.segments.map((seg, segIdx) => {
                if (seg.type === 'text') {
                  return <React.Fragment key={segIdx}>{seg.value}</React.Fragment>;
                }
                const piiIdx = seg.piiIndex ?? 0;
                const chipState: PiiChipState =
                  piiIdx < redactedCount ? redactedChipState : 'plain';
                return (
                  <PiiChip
                    key={`${seg.token}-${segIdx}`}
                    original={seg.value}
                    token={seg.token || '[REDACTED]'}
                    state={chipState}
                    dark={dark}
                    reducedMotion={reducedMotion}
                  />
                );
              })}
              {showCaret && isLastVisible && !reducedMotion && (
                <span
                  aria-hidden="true"
                  className="pl-caret inline-block ml-0.5 h-[1em] w-[2px] align-middle bg-[var(--pl-pink)]"
                />
              )}
            </p>
          </motion.div>
        );
      })}
    </div>
  );
}
