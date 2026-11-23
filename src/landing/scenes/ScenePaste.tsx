import React, { useRef } from 'react';
import { Lock } from 'lucide-react';
import { PARSED_DEMO_PARAGRAPHS } from '../data/demoLease';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { DemoStage } from '../components/DemoStage';
import { LeaseDocument } from '../components/LeaseDocument';

interface ScenePasteProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
}

const BEAT_REVEAL_END = 0.8;

export function ScenePaste({ reducedMotion, cinemaProgress }: ScenePasteProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2000,
  });

  const totalParas = PARSED_DEMO_PARAGRAPHS.length;
  const visibleCount = reducedMotion
    ? totalParas
    : Math.max(2, Math.min(totalParas, Math.ceil((progress / BEAT_REVEAL_END) * totalParas)));

  return (
    <section
      id="scene-paste"
      ref={sectionRef}
      className="scene-anchor bg-[#F8F7F6] py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
              01. Paste locally
            </p>
            <h2
              className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
              style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
            >
              Start with the lease you were handed.
            </h2>
            <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[58ch]">
              Paste the text or upload a .txt copy. At this point nothing has been sent anywhere.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#007B65] shrink-0">
            <Lock className="h-4 w-4 text-[var(--pl-teal)]" aria-hidden="true" />
            <span>Stays on your device</span>
          </div>
        </div>

        <DemoStage>
          <div className="p-7 sm:p-10">
            <LeaseDocument
              visibleParagraphs={visibleCount}
              redactedCount={0}
              reducedMotion={reducedMotion}
            />
          </div>
        </DemoStage>
      </div>
    </section>
  );
}
