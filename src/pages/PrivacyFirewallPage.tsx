import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Lock, ShieldCheck, Terminal } from 'lucide-react';
import { DualDeviceFirewallIllustration } from '../components/LemonadeIllustrations';
import { ReactiveFloatObject } from '../components/ReactiveFloatObjects';
import {
  applyRedactions,
  auditPayloadForLeaks,
  buildTwoLayerRedactions,
} from '../lib/redaction';

interface PrivacyFirewallPageProps {
  onStartCheck: () => void;
}

const DEFAULT_SANDBOX = `Landlord: Harbor View Apartments LLC
Tenant: Jordan Rivera
Tenant SSN: 555-01-9942
Phone: (415) 555-0188
Email: jordan.rivera@example.com
Property Address: 742 Evergreen Terrace, Apt 4B, 94107
Bank Routing / Account: ACCT-884920144
Monthly Rent: $2,350 with a 10% late fee after 3 days.`;

export function PrivacyFirewallPage({ onStartCheck }: PrivacyFirewallPageProps) {
  const [sandboxText, setSandboxText] = useState(DEFAULT_SANDBOX);

  const spans = useMemo(() => buildTwoLayerRedactions(sandboxText, []), [sandboxText]);
  const redacted = useMemo(() => applyRedactions(sandboxText, spans), [sandboxText, spans]);
  const audit = useMemo(() => auditPayloadForLeaks(redacted, spans), [redacted, spans]);

  return (
    <div className="bg-white text-[#4A4A4A]">
      {/* Hero Band */}
      <section className="relative overflow-hidden bg-white py-16 md:py-20 border-b border-black/[0.05]">
        <div className="hidden lg:block absolute left-10 top-20 w-28 h-28 opacity-85">
          <ReactiveFloatObject kind="shieldWatch" direction="left" label="Local privacy watch" />
        </div>
        <div className="hidden lg:block absolute right-10 bottom-12 w-28 h-28 opacity-85">
          <ReactiveFloatObject kind="keys" direction="right" label="Protected home keys" />
        </div>

        <div className="mx-auto max-w-[1040px] px-6 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B9E83]">
            Zero-Leak Hybrid Architecture
          </p>
          <h1
            className="mt-3 font-editorial text-[34px] sm:text-[46px] font-bold leading-tight text-[#4A4A4A]"
            style={{ textWrap: 'balance' }}
          >
            Your personal identity never leaves your browser
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-[#636363]">
            PrivLens splits lease review into two hard-separated stages: Stage 1 runs strictly
            on-device (Gemini Nano + deterministic regex), and Stage 2 only runs after you inspect
            and approve the compact anonymized JSON.
          </p>

          <div className="mt-8">
            <DualDeviceFirewallIllustration />
          </div>
        </div>
      </section>

      {/* Interactive Live PII Redaction Sandbox */}
      <section className="bg-[#F7F7F7] py-16 md:py-20">
        <div className="mx-auto max-w-[1080px] px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.09em] text-[#FF0083]">
              Live Local Test
            </p>
            <h2 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-bold text-[#4A4A4A]">
              Try the on-device redaction engine right now
            </h2>
            <p className="mt-2 text-[15px] text-[#636363]">
              Type any fake name, SSN, phone, email, address, or account number below — watch it
              get masked instantaneously with zero network requests.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lemonade-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="sandbox-input" className="text-xs font-extrabold uppercase tracking-wider text-[#4A4A4A]">
                  Raw Local Input (Browser Memory Only)
                </label>
                <span className="text-xs font-semibold text-[#7A7A7A] tabular-nums">
                  {spans.length} PII items caught
                </span>
              </div>
              <textarea
                id="sandbox-input"
                rows={9}
                value={sandboxText}
                onChange={(e) => setSandboxText(e.target.value)}
                className="w-full rounded-xl border border-black/[0.12] bg-[#FCFCFC] p-4 font-mono-code text-xs leading-relaxed text-[#4A4A4A] focus:border-[#FF0083] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="lemonade-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B9E83]">
                  Redacted Output Preview
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B9E83]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {audit.passed ? 'Zero Leaks Verified' : 'Review Needed'}
                </span>
              </div>
              <pre className="min-h-[212px] whitespace-pre-wrap rounded-xl border border-[#14D8B4]/40 bg-[#F4FDFB] p-4 font-mono-code text-xs leading-relaxed text-[#2D4F48]">
                {redacted}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Judge / User DevTools Verification Guide */}
      <section className="bg-white py-16 md:py-20 border-t border-black/[0.05]">
        <div className="mx-auto max-w-[1080px] px-6">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#4A4A4A] text-center">
            How to verify zero leaks yourself in 30 seconds
          </h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="lemonade-card rounded-2xl p-6 space-y-2.5">
              <Terminal className="h-6 w-6 text-[#FF0083]" />
              <h3 className="text-base font-bold text-[#4A4A4A]">1. Open DevTools Network</h3>
              <p className="text-sm leading-relaxed text-[#636363]">
                Press F12 and open the Network tab before pasting a synthetic lease on the Lease
                Check page.
              </p>
            </div>

            <div className="lemonade-card rounded-2xl p-6 space-y-2.5">
              <Lock className="h-6 w-6 text-[#14D8B4]" />
              <h3 className="text-base font-bold text-[#4A4A4A]">2. Run Stage 1 Redaction</h3>
              <p className="text-sm leading-relaxed text-[#636363]">
                Watch the Network tab stay completely empty while Gemini Nano (ONLY_ON_DEVICE) and
                deterministic regex strip every sensitive field.
              </p>
            </div>

            <div className="lemonade-card rounded-2xl p-6 space-y-2.5">
              <Eye className="h-6 w-6 text-[#4A4A4A]" />
              <h3 className="text-base font-bold text-[#4A4A4A]">3. Inspect Approved Payload</h3>
              <p className="text-sm leading-relaxed text-[#636363]">
                Click Approve &amp; Analyze and search outgoing requests for your fake name or SSN —
                0 matches, only compact numeric JSON facts.
              </p>
            </div>
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={onStartCheck}
              className="btn-magenta inline-flex items-center gap-2 cursor-pointer rounded-md px-9 py-4 text-xs font-extrabold uppercase tracking-[0.08em]"
            >
              <ShieldCheck className="h-4 w-4" />
              Scan Your Lease Privately
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
