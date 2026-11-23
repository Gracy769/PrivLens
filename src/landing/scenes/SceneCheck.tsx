import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { FLAGS, PII_SPANS, type DemoFlag } from '../data/demoLease';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { DemoStage } from '../components/DemoStage';
import { LeaseDocument } from '../components/LeaseDocument';
import { FlagCard } from '../components/FlagCard';

interface SceneCheckProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
}

const CARD_THRESHOLDS = [0.02, 0.18, 0.36, 0.54];

export function SceneCheck({ reducedMotion, cinemaProgress }: SceneCheckProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [hoveredClause, setHoveredClause] = useState<DemoFlag['clauseId'] | null>(null);

  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2200,
  });

  const latestCardIdx = CARD_THRESHOLDS.reduce(
    (acc, t, idx) => (progress >= t ? idx : acc),
    0
  );
  const activeClause =
    hoveredClause ?? (cinemaProgress !== null ? FLAGS[latestCardIdx]?.clauseId ?? null : null);

  return (
    <section
      id="scene-check"
      ref={sectionRef}
      className="scene-anchor bg-white py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
            04. Plain-language review
          </p>
          <h2
            className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
          >
            Plain-language flags, tied to the exact clause.
          </h2>
          <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[60ch]">
            Each card points to where it came from in your lease and gives you a practical question
            you can ask. Hover or focus a card to highlight its clause.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Full Unclipped Redacted Lease (sticky gently on desktop while scanning cards) */}
          <div className="lg:col-span-6 lg:sticky lg:top-[104px]">
            <DemoStage>
              <div className="p-6 sm:p-8 bg-white">
                <LeaseDocument
                  redactedCount={PII_SPANS.length}
                  highlightedClauseId={activeClause}
                  compact
                  reducedMotion={reducedMotion}
                />
              </div>
            </DemoStage>
          </div>

          {/* Right: Spacious Staggered Flag Cards — Zero Inner Scrollbars */}
          <div className="lg:col-span-6 space-y-4">
            {FLAGS.map((flag, idx) => {
              const visible = reducedMotion || progress >= CARD_THRESHOLDS[idx];
              return (
                <motion.div
                  key={flag.id}
                  initial={false}
                  animate={{
                    opacity: visible ? 1 : 0.25,
                    y: visible ? 0 : 14,
                  }}
                  transition={{ duration: reducedMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
                >
                  <FlagCard
                    flag={flag}
                    isActive={activeClause === flag.clauseId}
                    onHighlight={setHoveredClause}
                  />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
