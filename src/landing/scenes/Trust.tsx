import React, { useState } from 'react';
import { Check, Code2, Scale, Trash2 } from 'lucide-react';
import { clearAllStoredData } from '../../lib/storage';
import { stopActiveAudio } from '../../lib/hybridAiService';

interface TrustProps {
  onNavigate: (path: string) => void;
}

/**
 * Quiet trust section with asymmetric visual emphasis across three distinct cards.
 * Delete all is wired directly to the same storage-wipe function used in /lease-check.
 */
export function Trust({ onNavigate }: TrustProps) {
  const [wiped, setWiped] = useState(false);

  const handleDeleteAll = () => {
    stopActiveAudio();
    clearAllStoredData();
    setWiped(true);
    window.setTimeout(() => setWiped(false), 3200);
  };

  return (
    <section
      aria-label="Trust and boundaries"
      className="bg-[var(--pl-bg)] py-16 md:py-20 border-t border-black/[0.05]"
    >
      <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Card 1 (5 cols — soft warm paper emphasis): Not legal advice */}
          <div className="lg:col-span-5 rounded-[20px] bg-white border border-black/[0.07] p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#FFF7E6] text-[#9A5B00]">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-editorial text-xl font-bold text-[var(--pl-ink)]">
                Not legal advice.
              </h2>
              <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--pl-muted)]">
                PrivLens helps you understand lease wording and prepare practical questions. For
                legal decisions, talk to a qualified person or a local tenant organization.
              </p>
            </div>
          </div>

          {/* Card 2 (3 cols — quiet border card): Open source */}
          <div className="lg:col-span-3 rounded-[20px] bg-[#FAF9F8] border border-black/[0.08] p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-white border border-black/[0.08] text-[var(--pl-ink)]">
                <Code2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-editorial text-lg font-bold text-[var(--pl-ink)]">
                Open source.
              </h2>
              <p className="mt-2 text-[15px] leading-[1.6] text-[var(--pl-muted)]">
                Released under the Apache 2.0 license so anyone can inspect how redaction works.
              </p>
            </div>

            <a
              href="/privacy-firewall"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy-firewall');
              }}
              className="mt-5 inline-block text-sm font-semibold text-[var(--pl-pink)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] rounded"
            >
              See how redaction works
            </a>
          </div>

          {/* Card 3 (4 cols — teal-accented actionable control): You can wipe it */}
          <div className="lg:col-span-4 rounded-[20px] bg-white border border-[#00A88A]/30 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#E8F8F4] text-[#007B65]">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-editorial text-xl font-bold text-[var(--pl-ink)]">
                You can wipe it.
              </h2>
              <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--pl-muted)]">
                Nothing is saved unless you opt in. Clear any stored anonymized summaries in one
                click.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDeleteAll}
                className="inline-flex items-center gap-2 cursor-pointer rounded-[12px] border border-[#E5484D]/40 bg-[#FDECEC] px-4 py-2.5 text-sm font-semibold text-[#B42329] hover:bg-[#fbdada] transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)]"
              >
                {wiped ? (
                  <>
                    <Check className="h-4 w-4 text-[#007B65]" aria-hidden="true" />
                    Cleared from browser
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete all
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
