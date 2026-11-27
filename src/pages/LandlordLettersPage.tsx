import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Mail, Sparkles, X } from 'lucide-react';
import {
  buildMailtoHref,
  generateCombinedFlagsLetter,
  generateLandlordLetter,
  LETTER_SCENARIOS,
  type LetterScenarioId,
  type LetterTone,
} from '../lib/renterTools';
import type { LanguageCode, LeaseCheckFlag } from '../types/lease';
import { ReactiveFloatObject } from '../components/ReactiveFloatObjects';

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

type ActiveScenario = LetterScenarioId | 'detected_flags';

interface LandlordLettersPageProps {
  prefilledFlags?: LeaseCheckFlag[];
  prefilledLanguage?: LanguageCode;
  onClearPrefill?: () => void;
}

export function LandlordLettersPage({
  prefilledFlags = [],
  prefilledLanguage,
  onClearPrefill,
}: LandlordLettersPageProps) {
  const hasPrefilledFlags = prefilledFlags.length > 0;
  const [scenario, setScenario] = useState<ActiveScenario>(
    hasPrefilledFlags ? 'detected_flags' : 'late_fee'
  );
  const [language, setLanguage] = useState<LanguageCode>(prefilledLanguage ?? 'en');
  const [tone, setTone] = useState<LetterTone>('warm');
  const [moveInDate, setMoveInDate] = useState('');

  useEffect(() => {
    if (prefilledFlags.length > 0) {
      setScenario('detected_flags');
      if (prefilledLanguage) {
        setLanguage(prefilledLanguage);
      }
    } else {
      setScenario((prev) => (prev === 'detected_flags' ? 'late_fee' : prev));
    }
  }, [prefilledFlags, prefilledLanguage]);

  const activeMeta = useMemo(
    () =>
      LETTER_SCENARIOS.find((s) => s.id === scenario) || LETTER_SCENARIOS[0],
    [scenario]
  );

  const [proposedValue, setProposedValue] = useState(activeMeta.defaultProposedValue);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setProposedValue(activeMeta.defaultProposedValue);
  }, [activeMeta]);

  const letter = useMemo(() => {
    if (scenario === 'detected_flags' && hasPrefilledFlags) {
      return generateCombinedFlagsLetter({
        flags: prefilledFlags,
        language,
        tone,
        moveInDate,
      });
    }
    return generateLandlordLetter({
      scenario: scenario === 'detected_flags' ? 'late_fee' : scenario,
      language,
      tone,
      proposedValue,
      moveInDate,
    });
  }, [scenario, hasPrefilledFlags, prefilledFlags, language, tone, proposedValue, moveInDate]);

  const handleCopy = async () => {
    const full = `Subject: ${letter.subject}\n\n${letter.body}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(full);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = full;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const full = `Subject: ${letter.subject}\n\n${letter.body}\n\n---\nGeneral informational template from PrivLens (not legal advice).`;
    const blob = new Blob([full], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `privlens-landlord-letter-${scenario}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative bg-[#F7F7F7] min-h-[calc(100vh-80px)] py-14 md:py-18 overflow-hidden">
      <div className="hidden xl:block absolute right-10 top-16 w-28 h-28 opacity-80">
        <ReactiveFloatObject kind="coffeeMug" direction="right" label="Calm landlord email" />
      </div>

      <div className="mx-auto max-w-[1140px] px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#FF0083]">
            Renter Helper Tool · 100% On-Device
          </p>
          <h1 className="mt-2 font-editorial text-[32px] sm:text-[42px] font-bold text-[#4A4A4A] leading-tight">
            Polite landlord negotiation letters in 30 seconds
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#636363]">
            Found a steep late fee, auto-renewal trap, or vague deposit clause? Pick a scenario,
            choose your language and tone, and copy a calm, ready-to-send email — no personal data
            uploaded.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-5 lemonade-card rounded-2xl p-6 sm:p-7 space-y-6">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#4A4A4A] mb-3">
                1. What clause are you asking about?
              </p>
              <div className="space-y-2">
                {hasPrefilledFlags && (
                  <div
                    className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                      scenario === 'detected_flags'
                        ? 'border-[#14D8B4] bg-[#F4FEFA]'
                        : 'border-black/[0.08] bg-white hover:border-[#14D8B4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setScenario('detected_flags')}
                        className="flex-1 cursor-pointer text-left"
                      >
                        <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#0B9E83]">
                          From your lease check
                        </span>
                        <p className="mt-0.5 text-sm font-bold text-[#4A4A4A]">
                          All Detected Lease Flags ({prefilledFlags.length})
                        </p>
                        <p className="mt-0.5 text-xs text-[#6E6E6E]">
                          Combines every clause question from your latest report into one polite email.
                        </p>
                      </button>
                      {onClearPrefill && (
                        <button
                          type="button"
                          onClick={onClearPrefill}
                          aria-label="Clear prefilled lease flags"
                          className="cursor-pointer rounded p-1 text-[#8C8C8C] hover:text-[#FF0083]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {LETTER_SCENARIOS.map((item) => {
                  const active = item.id === scenario;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setScenario(item.id)}
                      className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-[#FF0083] bg-[#FFF7FB]'
                          : 'border-black/[0.08] bg-white hover:border-[#4A4A4A]'
                      }`}
                    >
                      <p className={`text-sm font-bold ${active ? 'text-[#FF0083]' : 'text-[#4A4A4A]'}`}>
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6E6E6E]">{item.shortDesc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language + Tone */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="letter-lang" className="block text-xs font-bold text-[#4A4A4A] mb-1.5">
                  Language
                </label>
                <select
                  id="letter-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="w-full rounded-lg border border-black/[0.14] bg-white px-3 py-2.5 text-sm font-medium text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
                >
                  {LANG_OPTIONS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#4A4A4A] mb-1.5">Tone</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['warm', 'firm'] as LetterTone[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`cursor-pointer rounded-lg py-2.5 text-xs font-bold capitalize transition-colors ${
                        tone === t
                          ? 'bg-[#4A4A4A] text-white'
                          : 'border border-black/[0.12] bg-white text-[#636363] hover:border-[#4A4A4A]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom proposed term (shown for single-clause templates) */}
            {scenario !== 'detected_flags' && (
              <div className="space-y-1.5">
                <label htmlFor="proposed-term" className="block text-xs font-bold text-[#4A4A4A]">
                  {activeMeta.valueLabel}
                </label>
                <input
                  id="proposed-term"
                  type="text"
                  value={proposedValue}
                  onChange={(e) => setProposedValue(e.target.value)}
                  className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2.5 text-sm text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="move-in-date" className="block text-xs font-bold text-[#4A4A4A]">
                Target move-in date (optional)
              </label>
              <input
                id="move-in-date"
                type="text"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                placeholder="e.g., September 1"
                className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2.5 text-sm text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
              />
            </div>
          </div>

          {/* Right Live Letter Preview */}
          <div className="lg:col-span-7 lemonade-card rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#4A4A4A]">
                <Mail className="h-4.5 w-4.5 text-[#FF0083]" />
                Ready-to-Send Draft
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildMailtoHref(letter.subject, letter.body)}
                  className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] bg-white px-3.5 py-2 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in Mail App
                </a>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] bg-white px-3.5 py-2 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save .txt
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-magenta inline-flex items-center gap-1.5 cursor-pointer rounded-md px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Email
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.06] px-4 py-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C8C8C]">
                Subject
              </span>
              <p className="mt-0.5 text-sm font-bold text-[#4A4A4A]">{letter.subject}</p>
            </div>

            <div className="rounded-xl bg-white border border-black/[0.08] p-5">
              <pre className="whitespace-pre-wrap font-sans text-[14.5px] leading-relaxed text-[#4A4A4A]">
                {letter.body}
              </pre>
            </div>

            <p className="flex items-center gap-2 text-xs text-[#7A7A7A]">
              <Sparkles className="h-3.5 w-3.5 text-[#14D8B4] shrink-0" />
              General informational draft only — not legal advice. Fill in your name after pasting
              into your email app.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
