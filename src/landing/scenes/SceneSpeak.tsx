import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, Square, ArrowRight } from 'lucide-react';
import { SPEAK_TRANSLATIONS } from '../data/demoLease';
import { useSceneProgress } from '../hooks/useSceneProgress';
import { DemoStage } from '../components/DemoStage';
import { WaveformBars } from '../components/WaveformBars';
import type { LanguageCode } from '../../types/lease';

interface SceneSpeakProps {
  reducedMotion: boolean;
  cinemaProgress: number | null;
  onGoToLeaseCheck: () => void;
}

const LANGUAGES: LanguageCode[] = ['en', 'es', 'fr'];

export function SceneSpeak({
  reducedMotion,
  cinemaProgress,
  onGoToLeaseCheck,
}: SceneSpeakProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedLang, setSelectedLang] = useState<LanguageCode>('en');
  const [userInteracted, setUserInteracted] = useState(false);
  const [playingVisual, setPlayingVisual] = useState(false);

  const { progress } = useSceneProgress({
    targetRef: sectionRef,
    reducedMotion,
    cinemaProgress,
    mobileDurationMs: 2200,
  });

  // In Cinema Mode, cycle languages smoothly unless visitor manually clicked
  useEffect(() => {
    if (cinemaProgress === null || userInteracted || reducedMotion) return;
    if (cinemaProgress < 0.33) {
      setSelectedLang('en');
      setPlayingVisual(true);
    } else if (cinemaProgress < 0.66) {
      setSelectedLang('es');
      setPlayingVisual(true);
    } else {
      setSelectedLang('fr');
      setPlayingVisual(true);
    }
  }, [cinemaProgress, reducedMotion, userInteracted]);

  const sample = SPEAK_TRANSLATIONS[selectedLang];

  return (
    <section
      id="scene-speak"
      ref={sectionRef}
      className="scene-anchor bg-[#F8F7F6] py-20 lg:py-28 border-b border-black/[0.06]"
    >
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold text-[var(--pl-pink)] mb-2">
            05. Multilingual &amp; audio
          </p>
          <h2
            className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)', textWrap: 'balance' }}
          >
            Hear it in the language you think in.
          </h2>
          <p className="mt-3 text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[60ch]">
            Choose a language once. Read it, or have each clause read aloud at a calm pace.
          </p>
        </div>

        <DemoStage>
          <div className="p-7 sm:p-10 space-y-7 bg-white">
            {/* Language Tabs */}
            <div
              role="radiogroup"
              aria-label="Sample explanation language"
              className="flex flex-wrap items-center gap-2.5"
            >
              {LANGUAGES.map((code) => {
                const active = selectedLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setUserInteracted(true);
                      setSelectedLang(code);
                    }}
                    className={`cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] ${
                      active
                        ? 'bg-[var(--pl-pink)] text-white'
                        : 'bg-[#F6F5F4] text-[var(--pl-ink)] hover:bg-[#EAE8E6]'
                    }`}
                  >
                    {SPEAK_TRANSLATIONS[code].label}
                  </button>
                );
              })}
            </div>

            {/* Crossfading Sample Flag Card */}
            <div className="rounded-[18px] bg-[#FAF9F8] border border-black/[0.06] p-6 sm:p-8 min-h-[210px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedLang}
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-3.5"
                >
                  <p className="text-xs font-semibold text-[var(--pl-muted)]">
                    {sample.clauseLabel}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--pl-ink)] leading-snug">
                    {sample.heading}
                  </h3>
                  <p className="text-[16px] leading-[1.65] text-[var(--pl-muted)] max-w-[62ch]">
                    {sample.why}
                  </p>
                  <p className="pt-1 text-[15px] text-[var(--pl-ink)]">
                    <span className="font-semibold">{sample.askLabel}: </span>
                    &ldquo;{sample.ask}&rdquo;
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Visual Waveform + Read this aloud toggle + Honest link to real TTS */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-1">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setUserInteracted(true);
                    setPlayingVisual((p) => !p);
                  }}
                  aria-pressed={playingVisual}
                  className="btn-magenta inline-flex items-center gap-2 cursor-pointer rounded-[12px] px-5 py-2.5 text-sm font-bold min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)]"
                >
                  {playingVisual ? (
                    <>
                      <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                      {sample.stopLabel}
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      {sample.readAloudLabel}
                    </>
                  )}
                </button>

                <WaveformBars
                  playing={playingVisual || (!userInteracted && progress > 0.4 && progress < 0.95)}
                  reducedMotion={reducedMotion}
                />
              </div>

              <a
                href="/lease-check"
                onClick={(e) => {
                  e.preventDefault();
                  onGoToLeaseCheck();
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--pl-pink)] hover:underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] rounded"
              >
                Try real voice read-aloud
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <p className="text-xs text-[var(--pl-muted)]">{sample.voiceNote}</p>
          </div>
        </DemoStage>
      </div>
    </section>
  );
}
