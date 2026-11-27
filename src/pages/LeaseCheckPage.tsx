import React from 'react';
import { Check, LogOut, UserCheck } from 'lucide-react';
import { LeaseWorkspace } from '../components/LeaseWorkspace';
import { SAMPLE_LEASES } from '../data/sampleLeases';
import type { AuthUser } from '../lib/authService';
import type { AnalysisReport, LanguageCode, LeaseCheckFlag } from '../types/lease';
import { ReactiveFloatObject } from '../components/ReactiveFloatObjects';

interface LeaseCheckPageProps {
  user: AuthUser | null;
  selectedSampleId: string | null;
  onSelectSampleId: (id: string | null) => void;
  onSignOut: () => void;
  onNavigate: (path: string) => void;
  onDraftEmailFromFlags?: (flags: LeaseCheckFlag[], language: LanguageCode) => void;
  onSaveToInsights?: (report: AnalysisReport) => Promise<void> | void;
}

export function LeaseCheckPage({
  user,
  selectedSampleId,
  onSelectSampleId,
  onSignOut,
  onNavigate,
  onDraftEmailFromFlags,
  onSaveToInsights,
}: LeaseCheckPageProps) {
  return (
    <div className="relative bg-[#F7F7F7] min-h-[calc(100vh-80px)] overflow-hidden">
      {/* Subtle flanking reactive SVGs on very wide screens */}
      <div className="hidden 2xl:block pointer-events-auto fixed left-6 bottom-12 w-24 h-24 opacity-80 z-10 no-print">
        <ReactiveFloatObject kind="leaseScroll" direction="left" label="Lease document" />
      </div>
      <div className="hidden 2xl:block pointer-events-auto fixed right-6 bottom-12 w-24 h-24 opacity-80 z-10 no-print">
        <ReactiveFloatObject kind="headphones" direction="right" label="Audio read-aloud" />
      </div>

      {/* Top compact context + quick sample picker bar */}
      <div className="bg-white border-b border-black/[0.06] py-6 no-print">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#0B9E83]">
                PrivLens Lease Interpreter
              </p>
              <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#4A4A4A]">
                Review your lease privately
              </h1>
            </div>

            {user ? (
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F7F7F7] px-3 py-2 font-semibold text-[#4A4A4A]">
                  <UserCheck className="h-3.5 w-3.5 text-[#14D8B4]" />
                  {user.displayName}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 cursor-pointer font-semibold text-[#7A7A7A] hover:text-[#FF0083]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="self-start cursor-pointer text-xs font-bold text-[#FF0083] hover:underline"
              >
                Sign in to save preferences
              </button>
            )}
          </div>

          {/* Quick synthetic sample selector strip */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold text-[#7A7A7A] mr-1">Load sample:</span>
            {SAMPLE_LEASES.map((lease) => {
              const active = selectedSampleId === lease.id;
              return (
                <button
                  key={lease.id}
                  type="button"
                  onClick={() => onSelectSampleId(lease.id)}
                  className={`inline-flex items-center gap-1.5 cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#FF0083] text-white'
                      : 'border border-black/[0.1] bg-white text-[#4A4A4A] hover:border-[#FF0083]'
                  }`}
                >
                  {active && <Check className="h-3 w-3 stroke-[3]" />}
                  {lease.title}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onSelectSampleId('custom')}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                selectedSampleId === 'custom'
                  ? 'bg-[#4A4A4A] text-white'
                  : 'border border-dashed border-black/[0.2] bg-white text-[#636363] hover:border-[#4A4A4A]'
              }`}
            >
              + Paste My Own
            </button>
          </div>
        </div>
      </div>

      {/* Complete 3-Step Lease Workspace */}
      <LeaseWorkspace
        selectedSampleId={selectedSampleId}
        onSelectSampleId={onSelectSampleId}
        userId={user?.uid}
        onDraftEmailFromFlags={onDraftEmailFromFlags}
        onSaveToInsights={onSaveToInsights}
      />
    </div>
  );
}
