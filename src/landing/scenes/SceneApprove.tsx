import React, { useRef } from 'react';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { FirewallScene } from '../components/FirewallScene';

interface SceneApproveProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
}

export function SceneApprove({ reducedMotion, cinemaProgress }: SceneApproveProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2200,
  });

  return (
    <section
      id="scene-approve"
      ref={sectionRef}
      className="scene-anchor bg-[#F8F7F6] py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
            03. Approve before send
          </p>
          <h2
            className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
          >
            You decide what leaves your device.
          </h2>
          <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[60ch]">
            You see the exact list before anything goes to the cloud. Untick anything you would
            rather keep back.
          </p>
        </div>

        <FirewallScene progress={progress} reducedMotion={reducedMotion} />
      </div>
    </section>
  );
}
