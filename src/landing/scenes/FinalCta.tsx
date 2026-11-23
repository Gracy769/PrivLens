import React from 'react';

interface FinalCtaProps {
  onGoToLeaseCheck: () => void;
  onGoToFirewall: () => void;
}

export function FinalCta({ onGoToLeaseCheck, onGoToFirewall }: FinalCtaProps) {
  return (
    <section className="bg-white py-20 md:py-24 border-t border-black/[0.05]">
      <div className="mx-auto max-w-[820px] px-5 sm:px-8 text-center">
        <h2
          className="font-editorial font-bold text-[var(--pl-ink)] leading-tight"
          style={{
            fontSize: 'clamp(1.85rem, 3.8vw, 3rem)',
            textWrap: 'balance',
          }}
        >
          Bring the lease you were nervous to sign.
        </h2>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={onGoToLeaseCheck}
            className="btn-magenta cursor-pointer rounded-[12px] px-8 py-4 text-[15px] font-bold min-h-[52px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)]"
          >
            Check my lease
          </button>

          <a
            href="/privacy-firewall"
            onClick={(e) => {
              e.preventDefault();
              onGoToFirewall();
            }}
            className="text-[15px] font-semibold text-[var(--pl-ink)] underline underline-offset-4 hover:text-[var(--pl-pink)] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pl-pink)] rounded"
          >
            See how the privacy firewall works
          </a>
        </div>
      </div>
    </section>
  );
}
