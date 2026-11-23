import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  Columns2,
  Copy,
  Download,
  Info,
  Printer,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { buildChecklistText } from '../lib/leaseAnalyzer';
import { speakClauseAloud, stopActiveAudio } from '../lib/hybridAiService';
import type { AnalysisReport, FlagSeverity } from '../types/lease';

interface AnalysisReportPanelProps {
  report: AnalysisReport;
  isOffline: boolean;
  optInSaved: boolean;
  onToggleOptInSave: (enabled: boolean) => void;
  onBackToFirewall: () => void;
  onDeleteEverything: () => void;
}

export function AnalysisReportPanel({
  report,
  isOffline,
  optInSaved,
  onToggleOptInSave,
  onBackToFirewall,
  onDeleteEverything,
}: AnalysisReportPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | FlagSeverity>('all');
  const [slowPace, setSlowPace] = useState(true);
  const [playingFlagId, setPlayingFlagId] = useState<string | null>(null);
  const [audioEngineLabel, setAudioEngineLabel] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCompareIds, setExpandedCompareIds] = useState<Record<string, boolean>>({});

  const filteredFlags = useMemo(() => {
    if (severityFilter === 'all') return report.flags;
    return report.flags.filter((f) => f.severity === severityFilter);
  }, [report.flags, severityFilter]);

  const highCount = report.flags.filter((f) => f.severity === 'high').length;
  const clarifyCount = report.flags.filter((f) => f.severity === 'clarify').length;

  const handleCopyQuestion = async (flagId: string, question: string) => {
    try {
      await navigator.clipboard.writeText(question);
      setCopiedId(flagId);
      setTimeout(() => setCopiedId((prev) => (prev === flagId ? null : prev)), 2200);
    } catch {
      setCopiedId(flagId);
      setTimeout(() => setCopiedId((prev) => (prev === flagId ? null : prev)), 2200);
    }
  };

  const handleReadClause = (flagId: string, spokenText: string) => {
    if (playingFlagId === flagId) {
      stopActiveAudio();
      setPlayingFlagId(null);
      setAudioEngineLabel('');
      return;
    }

    setPlayingFlagId(flagId);
    void speakClauseAloud({
      text: spokenText,
      language: report.facts.language,
      slowPace,
      simulateOffline: isOffline,
      onStart: (engine) => setAudioEngineLabel(engine),
      onEnd: () => {
        setPlayingFlagId(null);
      },
    });
  };

  const handleExportTxt = () => {
    const content = buildChecklistText(report);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `privlens-lease-checklist-${report.facts.language}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleCompare = (flagId: string) => {
    setExpandedCompareIds((prev) => ({ ...prev, [flagId]: !prev[flagId] }));
  };

  const formatStageLabel = (origin: AnalysisReport['stage1Source']) => {
    if (origin === 'ON_DEVICE') return 'On-device (Gemini Nano)';
    if (origin === 'IN_CLOUD') return 'Cloud (Firebase AI Logic)';
    return 'Local offline engine';
  };

  return (
    <div className="space-y-7" data-testid="analysis-report-panel">
      {/* Top Header + Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-black/[0.06] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#FF0083] mb-1.5">
            Step 3 of 3 · Things to Check
          </p>
          <h3 className="font-editorial text-2xl md:text-[28px] font-bold text-[#4A4A4A]">
            Your plain-language lease review
          </h3>
          <p className="mt-1.5 text-[15px] text-[#636363] max-w-2xl">{report.summary}</p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={() => {
              stopActiveAudio();
              onBackToFirewall();
            }}
            className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] px-3 py-2 text-xs font-semibold text-[#4A4A4A] hover:bg-black/[0.03] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Firewall
          </button>
          <button
            type="button"
            onClick={handleExportTxt}
            className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] px-3 py-2 text-xs font-semibold text-[#4A4A4A] hover:bg-black/[0.03] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export .txt
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] px-3 py-2 text-xs font-semibold text-[#4A4A4A] hover:bg-black/[0.03] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Prominent Calm Non-Legal-Advice Precaution Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 text-sm text-[#5C491A]">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
        <p>{report.disclaimer}</p>
      </div>

      {/* Quiet Hybrid Inference Transparency Line */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#737373]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-[#4A4A4A]">Hybrid pipeline:</span>
          <span>Stage 1 Redaction: {formatStageLabel(report.stage1Source)}</span>
          <span aria-hidden="true">·</span>
          <span>Stage 2 Analysis: {formatStageLabel(report.stage2Source)}</span>
          <span aria-hidden="true">·</span>
          <span>{report.modelUsed}</span>
        </div>
        {audioEngineLabel && (
          <span className="font-medium text-[#0B9E83]">Audio: {audioEngineLabel}</span>
        )}
      </div>

      {/* Key Anonymized Lease Facts Strip (Tabular Numerals) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          {
            label: 'Monthly Rent',
            value: report.facts.monthlyRentUsd
              ? `$${report.facts.monthlyRentUsd.toLocaleString()}`
              : 'Not stated',
          },
          {
            label: 'Security Deposit',
            value: report.facts.securityDepositUsd
              ? `$${report.facts.securityDepositUsd.toLocaleString()}`
              : 'Not stated',
          },
          {
            label: 'Lease Term',
            value: report.facts.leaseTermMonths
              ? `${report.facts.leaseTermMonths} months`
              : 'Not stated',
          },
          {
            label: 'Notice Period',
            value: report.facts.noticePeriodDays
              ? `${report.facts.noticePeriodDays} days`
              : 'Not stated',
          },
          {
            label: 'Late Fee',
            value: report.facts.lateFeeDescription ?? 'Not stated',
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-black/[0.07] bg-[#FAFAFA] px-4 py-3.5"
          >
            <p className="text-[11px] font-semibold text-[#8C8C8C]">{metric.label}</p>
            <p className="mt-1 text-base font-bold text-[#4A4A4A] tabular-nums truncate">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter & Audio Pace Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div
          role="tablist"
          aria-label="Filter lease findings"
          className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F4] p-1"
        >
          {[
            { id: 'all' as const, label: `All (${report.flags.length})` },
            { id: 'high' as const, label: `High attention (${highCount})` },
            { id: 'clarify' as const, label: `Worth clarifying (${clarifyCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={severityFilter === tab.id}
              onClick={() => setSeverityFilter(tab.id)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                severityFilter === tab.id
                  ? 'bg-white text-[#4A4A4A] shadow-sm'
                  : 'text-[#6E6E6E] hover:text-[#4A4A4A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Audio pace toggle (great for elderly / low-literacy accessibility) */}
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-semibold text-[#636363]">Audio speed:</span>
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F4] p-1">
            <button
              type="button"
              onClick={() => setSlowPace(true)}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors whitespace-nowrap ${
                slowPace ? 'bg-white text-[#4A4A4A] shadow-sm' : 'text-[#6E6E6E]'
              }`}
            >
              Slow &amp; Clear (0.78x)
            </button>
            <button
              type="button"
              onClick={() => setSlowPace(false)}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors whitespace-nowrap ${
                !slowPace ? 'bg-white text-[#4A4A4A] shadow-sm' : 'text-[#6E6E6E]'
              }`}
            >
              Normal (1.0x)
            </button>
          </div>
        </div>
      </div>

      {/* Grounded Flag Cards OR Safe Empty State */}
      {filteredFlags.length === 0 ? (
        <div className="rounded-2xl border border-black/[0.08] bg-[#FAFAFA] p-8 text-center space-y-3">
          <p className="font-editorial text-xl font-bold text-[#4A4A4A]">
            {report.flags.length === 0
              ? 'No flags found in what I could read'
              : 'No items match this filter'}
          </p>
          <p className="mx-auto max-w-xl text-sm text-[#636363]">
            {report.flags.length === 0
              ? report.summary
              : 'Switch back to All to inspect every detected clause.'}
          </p>
          {report.flags.length === 0 && (
            <button
              type="button"
              onClick={() => handleReadClause('summary_empty', report.summary)}
              className="mt-2 inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] bg-white px-4 py-2 text-xs font-semibold text-[#4A4A4A] hover:border-[#FF0083] hover:text-[#FF0083]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Read summary aloud
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredFlags.map((flag) => {
            const isPlaying = playingFlagId === flag.id;
            const isCompareOpen = Boolean(expandedCompareIds[flag.id]);
            const spokenBundle = `${flag.title}. ${flag.plainLanguage} Suggested question to ask your landlord: ${flag.questionForLandlord}`;

            return (
              <article
                key={flag.id}
                data-testid={`flag-card-${flag.id}`}
                className="lemonade-card rounded-2xl p-6 space-y-4 print-break-avoid"
              >
                {/* Card top metadata + per-clause Read Aloud button */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      {flag.severity === 'high' ? (
                        <span className="inline-flex items-center gap-1 text-[#D1006B]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          High attention
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Worth clarifying
                        </span>
                      )}
                      <span className="text-[#BDBDBD]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#6E6E6E]">{flag.category}</span>
                      <span className="text-[#BDBDBD]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-code text-[#6E6E6E]">{flag.sectionRef}</span>
                    </div>
                    <h4 className="text-lg font-bold text-[#4A4A4A]">{flag.title}</h4>
                  </div>

                  {/* Per-clause audio button */}
                  <button
                    type="button"
                    onClick={() => handleReadClause(flag.id, spokenBundle)}
                    aria-label={`${isPlaying ? 'Stop reading' : 'Read aloud'}: ${flag.title}`}
                    className={`inline-flex items-center gap-1.5 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 no-print ${
                      isPlaying
                        ? 'bg-[#FF0083] text-white'
                        : 'border border-black/[0.12] bg-white text-[#4A4A4A] hover:border-[#FF0083] hover:text-[#FF0083]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        Stop audio
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        Read this aloud
                      </>
                    )}
                  </button>
                </div>

                {/* Plain-language explanation */}
                <p className="text-[15px] leading-relaxed text-[#4A4A4A]">{flag.plainLanguage}</p>

                {/* General typical terms comparison */}
                <p className="text-xs text-[#6E6E6E] leading-relaxed">{flag.typicalComparison}</p>

                {/* Grounding Quote + Side-by-Side Toggle */}
                <div className="rounded-xl bg-[#F8F8F8] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A7A7A]">
                      Grounded in your lease ({flag.sectionRef})
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(flag.id)}
                      aria-expanded={isCompareOpen}
                      className="inline-flex items-center gap-1 cursor-pointer text-xs font-semibold text-[#4A4A4A] hover:text-[#FF0083] no-print"
                    >
                      <Columns2 className="h-3.5 w-3.5" />
                      {isCompareOpen ? 'Hide side-by-side' : 'Original vs. plain language'}
                    </button>
                  </div>

                  {isCompareOpen ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="rounded-lg bg-white border border-black/[0.06] p-3">
                        <p className="text-[11px] font-bold text-[#8C8C8C] mb-1">
                          Redacted original excerpt
                        </p>
                        <p className="text-xs leading-relaxed text-[#555555] italic">
                          &ldquo;{flag.quotedClause}&rdquo;
                        </p>
                      </div>
                      <div className="rounded-lg bg-white border border-black/[0.06] p-3">
                        <p className="text-[11px] font-bold text-[#0B9E83] mb-1">
                          Plain-language meaning
                        </p>
                        <p className="text-xs leading-relaxed text-[#4A4A4A]">
                          {flag.plainLanguage}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <blockquote className="text-xs leading-relaxed text-[#5C5C5C] italic">
                      &ldquo;{flag.quotedClause}&rdquo;
                    </blockquote>
                  )}
                </div>

                {/* Ready-to-send "What to ask your landlord" action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#14D8B4]/35 bg-[#F2FDFB] px-4 py-3.5">
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B8F76]">
                      What to ask your landlord
                    </p>
                    <p className="text-sm font-medium text-[#2F4F48]">
                      &ldquo;{flag.questionForLandlord}&rdquo;
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyQuestion(flag.id, flag.questionForLandlord)}
                    aria-label={`Copy question for landlord about ${flag.title}`}
                    className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md bg-white border border-black/[0.1] px-3.5 py-2 text-xs font-bold text-[#4A4A4A] hover:border-[#0B9E83] hover:text-[#0B9E83] transition-colors whitespace-nowrap shrink-0 no-print"
                  >
                    {copiedId === flag.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0B9E83]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy question
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Privacy & Data Retention Controls (Opt-in only + Delete Everything) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-5 py-4 no-print">
        <label className="flex items-start gap-3 cursor-pointer text-xs text-[#555555]">
          <input
            type="checkbox"
            checked={optInSaved}
            onChange={(e) => onToggleOptInSave(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#FF0083] cursor-pointer"
          />
          <span>
            <strong className="text-[#4A4A4A]">Opt-in only:</strong> Save this anonymized summary
            on my device for later (off by default — raw lease text is never stored).
          </span>
        </label>

        <button
          type="button"
          onClick={() => {
            stopActiveAudio();
            onDeleteEverything();
          }}
          className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete Everything
        </button>
      </div>
    </div>
  );
}
