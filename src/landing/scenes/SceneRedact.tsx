import React, { useRef, useState } from 'react';
import { Cpu, RotateCcw, ScanLine, Shield } from 'lucide-react';
import { getRedactedSpanCount, PII_SPANS } from '../data/demoLease';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { DemoStage } from '../components/DemoStage';
import { LeaseDocument } from '../components/LeaseDocument';

interface SceneRedactProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
}

const BEAT_SCAN_START = 0.08;
const BEAT_SCAN_END = 0.85;

export function SceneRedact({ reducedMotion, cinemaProgress }: SceneRedactProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [replayProgress, setReplayProgress] = useState<number | null>(null);

  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2600,
  });

  const activeProgress = replayProgress !== null ? replayProgress : progress;

  const redactedCount = reducedMotion
    ? PII_SPANS.length
    : getRedactedSpanCount(activeProgress, BEAT_SCAN_START, BEAT_SCAN_END);

  const scanTravel = Math.max(
    0,
    Math.min(1, (activeProgress - BEAT_SCAN_START) / (BEAT_SCAN_END - BEAT_SCAN_START))
  );
  const scanVisible =
    !reducedMotion && activeProgress > BEAT_SCAN_START && activeProgress < BEAT_SCAN_END + 0.05;

  const nanoActive = redactedCount >= 1;
  const patternActive = redactedCount >= 3;

  const handleReplayScan = () => {
    if (reducedMotion) return;
    const start = performance.now();
    const duration = 2200;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setReplayProgress(p);
      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => setReplayProgress(null), 500);
      }
    };
    window.requestAnimationFrame(tick);
  };

  return (
    <section
      id="scene-redact"
      ref={sectionRef}
      className="scene-anchor bg-white py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-8">
        {/* Spacious Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
              02. On-device redaction
            </p>
            <h2
              className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
              style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
            >
              Personal details come out first.
            </h2>
            <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[60ch]">
              Two checks run in your browser: Gemini Nano reads the document, then a fixed pattern
              check catches anything it missed, such as numbers and emails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              data-testid="scene-redact-counter"
              className="inline-flex items-center gap-2 rounded-full bg-[#FFF0F7] border border-[#FF0083]/25 px-4 py-2 text-sm font-bold text-[#B8005F] tabular-nums"
            >
              <ScanLine className="h-4 w-4 text-[var(--pl-pink)]" aria-hidden="true" />
              <span>
                {redactedCount} {redactedCount === 1 ? 'detail' : 'details'} removed
              </span>
            </div>

            {!reducedMotion && (
              <button
                type="button"
                onClick={handleReplayScan}
                className="inline-flex items-center gap-1.5 cursor-pointer rounded-full bg-[#F7F6F5] border border-black/[0.08] px-3.5 py-2 text-xs font-semibold text-[var(--pl-ink)] hover:border-[var(--pl-pink)] transition-colors min-h-[38px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay scan
              </button>
            )}
          </div>
        </div>

        {/* Clean Two-Column Light Layout — Zero Inner Scrollbars, Zero Overlap */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Pure White Paper Lease with Pink Scan Sweep */}
          <div className="lg:col-span-8">
            <DemoStage>
              <div className="relative p-7 sm:p-9 bg-white">
                <LeaseDocument
                  redactedCount={redactedCount}
                  reducedMotion={reducedMotion}
                />

                {/* Smooth pink scan sweep line on light paper */}
                {scanVisible && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                  >
                    <div
                      className="h-[3px] w-full bg-[var(--pl-pink)] shadow-[0_0_18px_4px_rgba(255,0,131,0.45)]"
                      style={{
                        transform: `translateY(${Math.round(scanTravel * 520)}px)`,
                        willChange: 'transform',
                      }}
                    />
                  </div>
                )}
              </div>
            </DemoStage>
          </div>

          {/* Right: Spacious Light Detection Layer Cards */}
          <div className="lg:col-span-4 space-y-5">
            <div
              className={`rounded-[20px] border p-6 transition-all duration-300 ${
                nanoActive
                  ? 'bg-[#F0FBF8] border-[#00A88A]/40 shadow-[0_6px_20px_rgba(0,168,138,0.08)]'
                  : 'bg-[#FAF9F8] border-black/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--pl-ink)]">
                  <Cpu className="h-4 w-4 text-[var(--pl-teal)]" aria-hidden="true" />
                  Layer 1: Gemini Nano
                </span>
                <span className="text-xs font-semibold text-[#007B65]">On-device</span>
              </div>
              <p className="mt-2.5 text-sm text-[var(--pl-muted)] leading-relaxed">
                Reads full sentences locally to spot names and street addresses in context.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {PII_SPANS.filter((s) => s.layer === 'nano').map((s) => {
                  const idx = PII_SPANS.indexOf(s);
                  const caught = idx < redactedCount;
                  return (
                    <span
                      key={s.token}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                        caught
                          ? 'bg-[#FFF0F7] text-[#C20064] border border-[#FF0083]/35'
                          : 'bg-white text-[var(--pl-muted)] border border-black/[0.08]'
                      }`}
                    >
                      {s.token}
                    </span>
                  );
                })}
              </div>
            </div>

            <div
              className={`rounded-[20px] border p-6 transition-all duration-300 ${
                patternActive
                  ? 'bg-[#FFF5FA] border-[#FF0083]/35 shadow-[0_6px_20px_rgba(255,0,131,0.07)]'
                  : 'bg-[#FAF9F8] border-black/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--pl-ink)]">
                  <Shield className="h-4 w-4 text-[var(--pl-pink)]" aria-hidden="true" />
                  Layer 2: Pattern check
                </span>
                <span className="text-xs font-semibold text-[var(--pl-pink)]">Fixed rules</span>
              </div>
              <p className="mt-2.5 text-sm text-[var(--pl-muted)] leading-relaxed">
                Catches phone numbers, emails, SSNs, and account numbers every time.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {PII_SPANS.filter((s) => s.layer === 'pattern').map((s) => {
                  const idx = PII_SPANS.indexOf(s);
                  const caught = idx < redactedCount;
                  return (
                    <span
                      key={s.token}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                        caught
                          ? 'bg-[#FFF0F7] text-[#C20064] border border-[#FF0083]/35'
                          : 'bg-white text-[var(--pl-muted)] border border-black/[0.08]'
                      }`}
                    >
                      {s.token}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
