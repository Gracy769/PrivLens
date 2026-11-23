import React, { useEffect, useRef, useState } from 'react';
import { CloudOff, Sparkles } from 'lucide-react';
import { FLAGS } from '../data/demoLease';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { DemoStage } from '../components/DemoStage';
import { OfflineToggle } from '../components/OfflineToggle';
import { FlagCard } from '../components/FlagCard';

interface SceneOfflineProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
}

export function SceneOffline({ reducedMotion, cinemaProgress }: SceneOfflineProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [offline, setOffline] = useState(false);
  const [userToggled, setUserToggled] = useState(false);
  const [nudged, setNudged] = useState(false);

  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2200,
  });

  useEffect(() => {
    if (!nudged && progress >= 0.5) {
      setNudged(true);
    }
  }, [nudged, progress]);

  useEffect(() => {
    if (cinemaProgress === null || userToggled || reducedMotion) return;
    setOffline(cinemaProgress >= 0.35);
  }, [cinemaProgress, reducedMotion, userToggled]);

  return (
    <section
      id="scene-offline"
      ref={sectionRef}
      className="scene-anchor bg-white py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
            06. Works without signal
          </p>
          <h2
            className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
          >
            No signal? The private part still runs.
          </h2>
          <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[60ch]">
            Redaction and the quick checklist work on your device. Cloud explanations wait until
            you are back online.
          </p>
        </div>

        <DemoStage>
          <div className="p-7 sm:p-10 space-y-7 bg-white">
            {/* Real keyboard-accessible OfflineToggle */}
            <OfflineToggle
              offline={offline}
              onToggle={() => {
                setUserToggled(true);
                setOffline((v) => !v);
              }}
              nudgePulse={nudged}
              reducedMotion={reducedMotion}
            />

            {/* Cloud action button greys out cleanly when offline */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] bg-[#FAF9F8] border border-black/[0.06] px-5 py-4">
              <div className="text-sm text-[var(--pl-ink)]">
                {offline ? (
                  <span className="inline-flex items-center gap-2 font-medium">
                    <CloudOff className="h-4 w-4 text-[var(--pl-muted)]" aria-hidden="true" />
                    Local redaction and checklist flags remain available right here.
                  </span>
                ) : (
                  <span className="font-medium">
                    Ready to request a deeper plain-language breakdown on approved facts.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={offline}
                  title={offline ? 'Needs a connection' : 'Uses approved anonymized facts only'}
                  data-testid="deep-breakdown-btn"
                  className={`inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2.5 text-xs font-bold min-h-[40px] transition-opacity ${
                    offline
                      ? 'bg-[#E2E0DE] text-[#7A7A7A] cursor-not-allowed opacity-75'
                      : 'bg-[var(--pl-pink)] text-white cursor-pointer'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Deep breakdown
                </button>
                {offline && (
                  <span className="text-xs font-medium text-[var(--pl-muted)]">
                    Needs a connection
                  </span>
                )}
              </div>
            </div>

            {/* Flag cards stay fully visible and usable even when offline */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FlagCard flag={FLAGS[0]} />
              <FlagCard flag={FLAGS[2]} />
            </div>
          </div>
        </DemoStage>
      </div>
    </section>
  );
}
