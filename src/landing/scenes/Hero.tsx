import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDown, Cpu, ShieldOff } from 'lucide-react';
import {
  FLAGS,
  PII_SPANS,
  SAFE_FACTS,
  SPEAK_TRANSLATIONS,
} from '../data/demoLease';
import { REEL_STEPS, useReelTimeline } from '../hooks/useReelTimeline';
import { DemoStage } from '../components/DemoStage';
import { LeaseDocument } from '../components/LeaseDocument';
import { PiiChip } from '../components/PiiChip';
import { FlagCard } from '../components/FlagCard';
import { WaveformBars } from '../components/WaveformBars';
import { SimulationBadge } from '../components/SimulationBadge';
import {
  HeroLeftApartmentIllustration,
  HeroRightTenantIllustration,
} from '../../components/LemonadeIllustrations';
import { detectHybridCapabilities } from '../../lib/hybridAiService';
import type { HybridCapabilities, LanguageCode } from '../../types/lease';

interface HeroProps {
  reducedMotion: boolean;
  recordingMode: boolean;
  onGoToLeaseCheck: () => void;
  onWatchItWork: () => void;
}

const SPEAK_CYCLE: LanguageCode[] = ['en', 'es', 'fr'];

export function Hero({
  reducedMotion,
  recordingMode,
  onGoToLeaseCheck,
  onWatchItWork,
}: HeroProps) {
  const [nanoCaps, setNanoCaps] = useState<HybridCapabilities | null>(null);

  // Sub-beats inside hero reel steps
  const [pasteParas, setPasteParas] = useState(5);
  const [scanCount, setScanCount] = useState(0);
  const [activeFlagIdx, setActiveFlagIdx] = useState(0);
  const [speakLangIdx, setSpeakLangIdx] = useState(0);

  // Real on-device Gemini Nano availability check (zero network calls)
  useEffect(() => {
    let active = true;
    void detectHybridCapabilities(false).then((caps) => {
      if (active) setNanoCaps(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  const reel = useReelTimeline({ reducedMotion });

  // Snappy step-internal micro timers aligned with the faster 5-step loop
  useEffect(() => {
    if (reducedMotion) {
      setPasteParas(5);
      setScanCount(6);
      setActiveFlagIdx(0);
      setSpeakLangIdx(0);
      return;
    }

    const timers: number[] = [];

    if (reel.step.id === 'paste') {
      setPasteParas(1);
      [2, 3, 4, 5].forEach((count, i) => {
        timers.push(window.setTimeout(() => setPasteParas(count), (i + 1) * 210));
      });
    } else if (reel.step.id === 'scan') {
      setPasteParas(5);
      setScanCount(0);
      [1, 2, 3, 4, 5, 6].forEach((count, i) => {
        timers.push(window.setTimeout(() => setScanCount(count), 150 + i * 210));
      });
    } else if (reel.step.id === 'approve') {
      setScanCount(6);
    } else if (reel.step.id === 'flags') {
      setScanCount(6);
      setActiveFlagIdx(0);
      timers.push(window.setTimeout(() => setActiveFlagIdx(1), 620));
      timers.push(window.setTimeout(() => setActiveFlagIdx(2), 1240));
    } else if (reel.step.id === 'speak') {
      setSpeakLangIdx(0);
      timers.push(window.setTimeout(() => setSpeakLangIdx(1), 540));
      timers.push(window.setTimeout(() => setSpeakLangIdx(2), 1080));
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [reel.step.id, reel.cycle, reducedMotion]);

  const activeSpeakLang = SPEAK_CYCLE[speakLangIdx] || 'en';
  const activeSpeakSample = SPEAK_TRANSLATIONS[activeSpeakLang];
  const heroFlags = [FLAGS[0], FLAGS[1], FLAGS[2]];
  const highlightedHeroClause =
    reel.step.id === 'flags' ? heroFlags[activeFlagIdx]?.clauseId ?? 'section-2' : null;

  const nanoLabel =
    nanoCaps?.nanoStatus === 'available'
      ? 'Gemini Nano available on this device'
      : nanoCaps?.nanoStatus === 'downloading'
      ? 'Gemini Nano downloading on this device'
      : nanoCaps?.nanoStatus === 'downloadable'
      ? 'Gemini Nano ready to enable in Chrome'
      : 'Local pattern redaction ready in this browser';

  return (
    <section className="bg-white pt-8 lg:pt-11 pb-0 border-b border-black/[0.06] overflow-x-clip">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT COLUMN: Clean Airy Hero Copy */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#007B65]">
              <Cpu className="h-4 w-4 text-[var(--pl-teal)] shrink-0" aria-hidden="true" />
              <span>{nanoLabel}</span>
            </div>

            <h1
              className="font-editorial font-bold text-[var(--pl-ink)] tracking-[-0.02em] leading-[1.08]"
              style={{
                fontSize: 'clamp(2.4rem, 4.8vw, 3.85rem)',
                textWrap: 'balance',
              }}
            >
              Understand your lease without handing over your data.
            </h1>

            <p className="text-[1.0625rem] leading-[1.65] text-[var(--pl-muted)] max-w-[52ch]">
              Paste a lease. Your name, address, and account numbers are removed on your device. You
              approve what leaves. You get a plain-language list of things to check, in your
              language.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onGoToLeaseCheck}
                className="btn-magenta cursor-pointer rounded-[12px] px-7 py-3.5 text-[15px] font-bold min-h-[48px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)]"
              >
                Check my lease
              </button>

              <button
                type="button"
                onClick={onWatchItWork}
                className="inline-flex items-center gap-2 cursor-pointer rounded-[12px] border border-black/[0.14] bg-white px-5 py-3.5 text-[15px] font-semibold text-[var(--pl-ink)] hover:border-[var(--pl-ink)] transition-colors min-h-[48px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)]"
              >
                <span>Watch it work</span>
                <ArrowDown className="h-4 w-4 text-[var(--pl-muted)]" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-[var(--pl-muted)]">
              General information only. Not legal advice.
            </p>
          </div>

          {/* RIGHT COLUMN: Always-Light Crisp 5-Step Autoplay Hero Reel */}
          <div className="lg:col-span-7 space-y-3">
            <DemoStage>
              {/* Clean Reel Top Bar (no Pause/Replay buttons) */}
              <div className="flex items-center gap-2 px-5 py-3.5 border-b border-black/[0.06] bg-[#FAF9F8]">
                <span className="text-xs font-bold text-[var(--pl-pink)] tabular-nums">
                  Step {reel.stepIndex + 1}/{REEL_STEPS.length}
                </span>
                <span aria-hidden="true" className="text-black/20">·</span>
                <span className="text-xs font-semibold text-[var(--pl-ink)]">
                  {reel.step.label}
                </span>
              </div>

              {/* Spacious Bright Stage Body */}
              <div
                role="img"
                aria-label="Animated preview showing a sample rental lease pasted locally, scanned on-device to replace personal details with chips, filtered so only non-personal facts leave your device, explained with clause-linked check cards, and switched across English, Spanish, and French."
                data-testid="hero-reel"
                className="relative p-6 sm:p-7 min-h-[420px] lg:h-[468px] flex flex-col justify-between bg-white"
              >
                <AnimatePresence mode="wait">
                  {/* STEP 1: PASTE */}
                  {reel.step.id === 'paste' && (
                    <motion.div
                      key="reel-paste"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3"
                    >
                      <p className="text-xs font-semibold text-[#007B65]">
                        Stays on your device · Nothing uploaded yet
                      </p>
                      <LeaseDocument
                        visibleParagraphs={pasteParas}
                        maxParagraphs={5}
                        compact
                        showCaret
                        reducedMotion={reducedMotion}
                      />
                    </motion.div>
                  )}

                  {/* STEP 2: SCAN (LIGHT PAPER + PINK SCAN LINE) */}
                  {reel.step.id === 'scan' && (
                    <motion.div
                      key="reel-scan"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="relative space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#007B65]">
                          On-device redaction running
                        </span>
                        <span className="text-xs font-bold text-[var(--pl-pink)] tabular-nums">
                          {scanCount} removed on this device
                        </span>
                      </div>

                      <div className="relative overflow-hidden rounded-xl bg-[#FAF9F8] border border-black/[0.06] p-4">
                        <LeaseDocument
                          visibleParagraphs={5}
                          maxParagraphs={5}
                          redactedCount={scanCount}
                          compact
                          reducedMotion={reducedMotion}
                        />
                        {!reducedMotion && (
                          <motion.div
                            aria-hidden="true"
                            initial={{ y: -8 }}
                            animate={{ y: 340 }}
                            transition={{ duration: 1.45, ease: 'easeInOut' }}
                            className="pointer-events-none absolute left-0 right-0 top-0 h-[3px] bg-[var(--pl-pink)] shadow-[0_0_16px_3px_rgba(255,0,131,0.45)]"
                          />
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: APPROVE (CLEAN LIGHT CARDS) */}
                  {reel.step.id === 'approve' && (
                    <motion.div
                      key="reel-approve"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch my-auto"
                    >
                      <div className="rounded-2xl bg-[#FAF9F8] border border-black/[0.08] p-4 space-y-3">
                        <p className="text-xs font-bold text-[var(--pl-ink)]">
                          Blocked on this device
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {PII_SPANS.slice(0, 4).map((s) => (
                            <PiiChip
                              key={s.token}
                              original={s.text}
                              token={s.token}
                              state="chip"
                              reducedMotion={reducedMotion}
                              showTooltip={false}
                            />
                          ))}
                        </div>
                        <motion.div
                          initial={reducedMotion ? false : { x: 0 }}
                          animate={reducedMotion ? undefined : { x: [0, -5, 5, -3, 2, 0] }}
                          transition={{ duration: 0.45, delay: 0.25 }}
                          className="inline-flex items-center gap-2 rounded-full bg-[#FDECEC] border border-[#E5484D]/35 px-3 py-1 text-xs font-semibold text-[#B42329]"
                        >
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="line-through">[SSN_1]</span>
                          <span>Blocked</span>
                        </motion.div>
                      </div>

                      <div className="rounded-2xl bg-[#F0FBF8] border border-[#00A88A]/30 p-4 space-y-2.5">
                        <p className="text-xs font-bold text-[#007B65]">What leaves your device</p>
                        <ul className="space-y-1.5">
                          {SAFE_FACTS.slice(0, 4).map((f) => (
                            <li
                              key={f.id}
                              className="flex items-center justify-between text-xs text-[var(--pl-ink)] bg-white border border-black/[0.06] rounded-lg px-2.5 py-2"
                            >
                              <span className="text-[var(--pl-muted)]">{f.label}</span>
                              <span className="font-semibold tabular-nums">{f.value}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 4: FLAGS (Also the static reduced-motion frame) */}
                  {reel.step.id === 'flags' && (
                    <motion.div
                      key="reel-flags"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start my-auto"
                    >
                      <div className="hidden sm:block sm:col-span-6 rounded-xl bg-[#FAF9F8] border border-black/[0.06] p-3.5">
                        <LeaseDocument
                          visibleParagraphs={5}
                          maxParagraphs={5}
                          redactedCount={6}
                          highlightedClauseId={highlightedHeroClause}
                          compact
                          reducedMotion={reducedMotion}
                        />
                      </div>
                      <div className="sm:col-span-6 space-y-2.5">
                        {heroFlags.map((flag, i) => (
                          <FlagCard
                            key={flag.id}
                            flag={flag}
                            isActive={i === activeFlagIdx}
                            onHighlight={() => setActiveFlagIdx(i)}
                            compact
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 5: SPEAK */}
                  {reel.step.id === 'speak' && (
                    <motion.div
                      key="reel-speak"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4 my-auto"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {SPEAK_CYCLE.map((code, i) => (
                          <span
                            key={code}
                            className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                              i === speakLangIdx
                                ? 'bg-[var(--pl-pink)] text-white'
                                : 'bg-[#F6F5F4] text-[var(--pl-muted)]'
                            }`}
                          >
                            {SPEAK_TRANSLATIONS[code].label}
                          </span>
                        ))}
                      </div>

                      <div className="rounded-2xl bg-[#FAF9F8] border border-black/[0.06] p-5 space-y-3">
                        <p className="text-xs font-semibold text-[var(--pl-muted)]">
                          {activeSpeakSample.clauseLabel}
                        </p>
                        <h3 className="text-base font-bold text-[var(--pl-ink)]">
                          {activeSpeakSample.heading}
                        </h3>
                        <p className="text-sm text-[var(--pl-muted)] leading-relaxed">
                          {activeSpeakSample.why}
                        </p>
                        <div className="pt-2">
                          <WaveformBars playing={!reducedMotion} reducedMotion={reducedMotion} />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Step progress bar at bottom of reel */}
                <div className="pt-4 flex items-center gap-1.5" aria-hidden="true">
                  {REEL_STEPS.map((s, idx) => (
                    <span
                      key={s.id}
                      className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                        idx <= reel.stepIndex ? 'bg-[var(--pl-pink)]' : 'bg-black/10'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </DemoStage>

            {/* Required Honest Simulation Badge */}
            <SimulationBadge
              onTryOwnLease={onGoToLeaseCheck}
              recordingMode={recordingMode}
            />
          </div>
        </div>
      </div>

      {/* DEDICATED SPACIOUS LEMONADE SVG NEIGHBORHOOD STRIP (Zero overlap with copy or reel!) */}
      <div className="mt-10 lg:mt-12 border-t border-black/[0.04] bg-gradient-to-b from-white to-[#FAF9F8]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 pt-6">
          <div className="flex flex-col md:flex-row items-end justify-between gap-6">
            {/* Left cartoon: Cozy House with Peeking Cat + Lease Document Card */}
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-[360px] mx-auto md:mx-0"
            >
              <HeroLeftApartmentIllustration className="w-full h-auto block" />
            </motion.div>

            {/* Center subtle caption on desktop */}
            <div className="hidden lg:flex flex-col items-center pb-10 text-center px-4 max-w-[300px]">
              <p className="text-xs font-semibold tracking-wide text-[var(--pl-muted)]">
                Built for everyday renters
              </p>
              <p className="mt-1.5 text-sm text-[var(--pl-ink)] leading-relaxed">
                Keep personal info at home while checking fees, deposits, and renewal traps.
              </p>
            </div>

            {/* Right cartoon: Boy checking mobile on bench + Dog looking up + Cozy House */}
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-[380px] mx-auto md:mx-0"
            >
              <HeroRightTenantIllustration className="w-full h-auto block" />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
