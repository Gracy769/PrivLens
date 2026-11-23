import React, { useRef } from 'react';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { DemoStage } from '../components/DemoStage';
import { HybridDiagram } from '../components/HybridDiagram';

interface SceneHybridProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
}

export function SceneHybrid({ reducedMotion, cinemaProgress }: SceneHybridProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2500,
  });

  return (
    <section
      id="scene-hybrid"
      ref={sectionRef}
      className="scene-anchor bg-[#F8F7F6] py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1100px] px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
            07. Hybrid architecture
          </p>
          <h2
            className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
          >
            On your device where it matters. In the cloud where it helps.
          </h2>
          <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[60ch]">
            Private steps stay local. Only the approved facts go to the cloud model for the deeper
            explanation.
          </p>
        </div>

        <DemoStage>
          <div className="p-6 sm:p-10 bg-white">
            <HybridDiagram progress={progress} reducedMotion={reducedMotion} />
          </div>
        </DemoStage>
      </div>
    </section>
  );
}
