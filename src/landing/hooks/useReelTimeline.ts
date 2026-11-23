import { useEffect, useRef, useState } from 'react';

export type ReelStepId = 'paste' | 'scan' | 'approve' | 'flags' | 'speak';

export interface ReelStepDef {
  id: ReelStepId;
  durationMs: number;
  label: string;
}

export const REEL_STEPS: ReelStepDef[] = [
  { id: 'paste', durationMs: 1450, label: 'Paste lease locally' },
  { id: 'scan', durationMs: 1850, label: 'Redact on device' },
  { id: 'approve', durationMs: 1750, label: 'Approve what leaves' },
  { id: 'flags', durationMs: 2050, label: 'Review things to check' },
  { id: 'speak', durationMs: 1750, label: 'Switch language and listen' },
];

export interface UseReelTimelineOptions {
  reducedMotion: boolean;
}

/**
 * Continuous, snappy 5-step autoplay timeline for the Hero walkthrough reel.
 * Plays immediately on page load and loops smoothly without hover-freeze traps.
 */
export function useReelTimeline({ reducedMotion }: UseReelTimelineOptions) {
  const [stepIndex, setStepIndex] = useState<number>(() => (reducedMotion ? 3 : 0));
  const [tabHidden, setTabHidden] = useState<boolean>(false);
  const [cycle, setCycle] = useState<number>(0);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (reducedMotion) {
      setStepIndex(3);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      setTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const isRunning = !reducedMotion && !tabHidden;

  useEffect(() => {
    if (!isRunning) return;
    const current = REEL_STEPS[stepIndex];
    timerRef.current = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = (prev + 1) % REEL_STEPS.length;
        if (next === 0) setCycle((c) => c + 1);
        return next;
      });
    }, current.durationMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [isRunning, stepIndex]);

  return {
    stepIndex,
    step: REEL_STEPS[stepIndex],
    cycle,
    isRunning,
  };
}
