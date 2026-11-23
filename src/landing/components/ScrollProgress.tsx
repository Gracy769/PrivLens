import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

interface ScrollProgressProps {
  reducedMotion: boolean;
}

/**
 * Clean 3px top reading progress bar directly beneath the 80px header.
 * No floating right-edge dots.
 */
export function ScrollProgress({ reducedMotion }: ScrollProgressProps) {
  const { scrollYProgress } = useScroll();
  const smoothScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.25,
  });

  return (
    <div
      aria-hidden="true"
      className="fixed left-0 right-0 top-[80px] z-30 h-[3px] bg-transparent pointer-events-none no-print"
    >
      <motion.div
        className="h-full w-full origin-left bg-[var(--pl-pink)]"
        style={{ scaleX: reducedMotion ? scrollYProgress : smoothScale }}
      />
    </div>
  );
}
