import { useEffect, useState, type RefObject } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';

export interface UseSceneProgressOptions {
  targetRef: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
  /** When Cinema Mode is controlling this scene, provide 0..1 progress override */
  cinemaProgress?: number | null;
  /** Duration in ms for mobile IntersectionObserver auto-animation */
  mobileDurationMs?: number;
}

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return isMobile;
}

/**
 * Tracks smooth scroll progress (0..1) as a spacious, natural-height scene enters
 * and settles into the viewport. No tall sticky scroll traps or inner scrollbars.
 * Under prefers-reduced-motion, resolves immediately to 1.
 */
export function useSceneProgress({
  targetRef,
  reducedMotion,
  cinemaProgress = null,
  mobileDurationMs = 2400,
}: UseSceneProgressOptions): {
  progress: number;
  isMobile: boolean;
} {
  const isMobile = useIsMobileViewport();
  const [scrollProg, setScrollProg] = useState<number>(reducedMotion ? 1 : 0);
  const [mobileProg, setMobileProg] = useState<number>(reducedMotion ? 1 : 0);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 0.85', 'center 0.42'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (!reducedMotion && !isMobile) {
      setScrollProg(latest);
    }
  });

  // Mobile (<640px): drive smooth timed progression on first intersection
  useEffect(() => {
    if (reducedMotion || !isMobile || !targetRef.current) return;
    const el = targetRef.current;
    let rafId = 0;
    let started = false;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && !started) {
          started = true;
          const startTime = performance.now();
          const tick = (now: number) => {
            const elapsed = now - startTime;
            const next = Math.min(1, elapsed / mobileDurationMs);
            setMobileProg(next);
            if (next < 1) {
              rafId = window.requestAnimationFrame(tick);
            }
          };
          rafId = window.requestAnimationFrame(tick);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isMobile, mobileDurationMs, reducedMotion, targetRef]);

  if (reducedMotion) {
    return { progress: 1, isMobile };
  }

  if (typeof cinemaProgress === 'number') {
    return { progress: cinemaProgress, isMobile };
  }

  return {
    progress: isMobile ? mobileProg : scrollProg,
    isMobile,
  };
}
