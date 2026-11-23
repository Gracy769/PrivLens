import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Lock, ShieldCheck, ShieldOff } from 'lucide-react';
import { PII_SPANS, SAFE_FACTS } from '../data/demoLease';

interface FirewallSceneProps {
  progress: number;
  reducedMotion: boolean;
}

export function FirewallScene({ progress, reducedMotion }: FirewallSceneProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SAFE_FACTS.map((f) => [f.id, true]))
  );

  const toggleFact = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const approvedCount = SAFE_FACTS.filter((f) => checkedIds[f.id]).length;
  const flowActive = reducedMotion || progress > 0.1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px_1fr] gap-6 lg:gap-8 items-center">
      {/* LEFT: Personal details that stay on your device */}
      <div className="rounded-[24px] bg-[#FAF9F8] border border-black/[0.08] p-6 sm:p-8 flex flex-col justify-between h-full">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.07]">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007B65]">
              <Lock className="h-4 w-4 text-[var(--pl-teal)]" aria-hidden="true" />
              Stays on your device
            </span>
            <span className="text-xs font-medium text-[var(--pl-muted)] tabular-nums">
              6 personal details
            </span>
          </div>

          <p className="mt-5 text-[15px] text-[var(--pl-muted)] leading-relaxed">
            Personal details detected on your device are blocked at the privacy gate and never join
            the outgoing summary.
          </p>

          <ul className="mt-5 space-y-2.5" aria-label="Personal details blocked on your device">
            {PII_SPANS.map((span) => (
              <li
                key={span.token}
                className="flex items-center justify-between gap-3 rounded-[14px] bg-white border border-[#E5484D]/25 px-4 py-3 min-h-[48px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ShieldOff className="h-4 w-4 shrink-0 text-[#E5484D]" aria-hidden="true" />
                  <span className="text-xs font-mono font-bold text-[#B42329] line-through whitespace-nowrap">
                    {span.token}
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#B42329] whitespace-nowrap shrink-0">
                  Stays here
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-6 pt-4 border-t border-black/[0.07] text-xs text-[var(--pl-muted)]">
          You can add or remove redactions before sending.
        </p>
      </div>

      {/* CENTER: Clean, spacious Privacy Gate bridge (light theme, zero clutter) */}
      <div className="flex flex-col items-center justify-center py-2 select-none" aria-hidden="true">
        {/* Top Clean Flow: Approved Facts -> Cloud */}
        <div className="w-full rounded-[16px] bg-[#F0FBF8] border border-[#00A88A]/30 px-4 py-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#007B65]">
            <span>{approvedCount} approved {approvedCount === 1 ? 'fact' : 'facts'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
          <div className="relative mt-2.5 h-2 w-full rounded-full bg-[#D9F4EC] overflow-hidden">
            {approvedCount > 0 ? (
              reducedMotion ? (
                <div className="h-full w-full bg-[var(--pl-teal)] rounded-full" />
              ) : (
                <motion.div
                  className="h-full w-1/2 rounded-full bg-[var(--pl-teal)]"
                  initial={{ x: '-100%' }}
                  animate={flowActive ? { x: ['-100%', '220%'] } : { x: '-100%' }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              )
            ) : (
              <div className="h-full w-0" />
            )}
          </div>
          <p className="mt-2 text-[11px] font-medium text-[#007B65]/80">
            {approvedCount > 0 ? 'Allowed to cloud' : 'Paused (0 selected)'}
          </p>
        </div>

        {/* Central Shield Gate Emblem */}
        <div className="my-4 flex flex-col items-center">
          <div className="h-4 w-px bg-black/15" />
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white border-2 border-[var(--pl-pink)] shadow-[0_6px_18px_rgba(255,0,131,0.14)]">
            <ShieldCheck className="h-6 w-6 text-[var(--pl-pink)]" />
          </div>
          <span className="mt-1.5 text-xs font-bold text-[var(--pl-ink)] tracking-tight">
            Privacy Gate
          </span>
          <div className="mt-1 h-4 w-px bg-black/15" />
        </div>

        {/* Bottom Clean Block: Personal Info Stopped */}
        <div className="w-full rounded-[16px] bg-[#FEF4F4] border border-[#E5484D]/30 px-4 py-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#B42329]">
            <ShieldOff className="h-3.5 w-3.5" />
            <span>Personal details</span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <div className="h-2 flex-1 rounded-full bg-[#FADBD8] overflow-hidden">
              <div className="h-full w-full bg-[#E5484D]/75 rounded-full" />
            </div>
            <div className="h-4 w-[3px] rounded-full bg-[#B42329]" />
            <div className="h-2 w-8 rounded-full bg-black/[0.06]" />
          </div>
          <p className="mt-2 text-[11px] font-medium text-[#B42329]/85">
            Stopped before cloud
          </p>
        </div>
      </div>

      {/* RIGHT: Interactive "What leaves your device" checklist */}
      <div className="rounded-[24px] bg-white border border-black/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.05)] p-6 sm:p-8 flex flex-col justify-between h-full">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.07]">
            <h3 className="text-sm font-bold text-[var(--pl-ink)]">What leaves your device</h3>
            <span className="text-xs font-bold text-[#007B65] tabular-nums">
              {approvedCount} of {SAFE_FACTS.length} selected
            </span>
          </div>

          <ul className="mt-5 space-y-2.5" aria-label="Facts approved to leave your device">
            {SAFE_FACTS.map((fact) => {
              const checked = Boolean(checkedIds[fact.id]);
              return (
                <li key={fact.id}>
                  <label
                    className={`flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3 cursor-pointer transition-all min-h-[48px] ${
                      checked
                        ? 'border-black/[0.08] bg-[#FAF9F8] opacity-100 hover:border-[#00A88A]/50'
                        : 'border-black/[0.06] bg-white opacity-60 hover:opacity-85'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFact(fact.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          checked
                            ? 'border-[var(--pl-teal)] bg-[var(--pl-teal)] text-white'
                            : 'border-black/25 bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <span className="text-sm font-medium text-[var(--pl-ink)]">{fact.label}</span>
                    </span>

                    <span className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                      {checked ? (
                        <span className="text-[var(--pl-ink)]">{fact.value}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B42329]">
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Stays here
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="mt-6 pt-4 border-t border-black/[0.07] text-xs text-[var(--pl-muted)]">
          Raw lease text stays in your browser. Only the approved facts above can go to the cloud.
        </p>
      </div>
    </div>
  );
}
