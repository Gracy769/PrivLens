import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Check,
  Columns2,
  Copy,
  Download,
  Info,
  LoaderCircle,
  Mail,
  Printer,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { buildChecklistText, hasDirectClauseEvidence } from '../lib/leaseAnalyzer';
import { speakClauseAloud, stopActiveAudio } from '../lib/hybridAiService';
import type {
  AnalysisReport,
  FlagSeverity,
  LanguageCode,
  LeaseCheckFlag,
} from '../types/lease';

const REPORT_UI: Record<
  LanguageCode,
  {
    stepTag: string;
    heading: string;
    draftEmail: string;
    monthlyRent: string;
    securityDeposit: string;
    leaseTerm: string;
    noticePeriod: string;
    lateFee: string;
    notStated: string;
    allTab: string;
    highTab: string;
    clarifyTab: string;
    audioSpeed: string;
    slowLabel: string;
    normalLabel: string;
    readAloud: string;
    stopAudio: string;
    askLandlord: string;
    copyQuestion: string;
    copied: string;
    ttsQuestionPrefix: string;
    highAttention: string;
    worthClarifying: string;
    standardNote: string;
    readFullReview: string;
    sourceMatched: string;
    sourceReview: string;
    retryAnalysis: string;
    retrying: string;
  }
> = {
  en: {
    stepTag: 'Step 3 of 3 · Things to Check',
    heading: 'Your plain-language lease review',
    draftEmail: 'Draft landlord email',
    monthlyRent: 'Monthly Rent',
    securityDeposit: 'Security Deposit',
    leaseTerm: 'Lease Term',
    noticePeriod: 'Notice Period',
    lateFee: 'Late Fee',
    notStated: 'Not stated',
    allTab: 'All',
    highTab: 'High attention',
    clarifyTab: 'Worth clarifying',
    audioSpeed: 'Audio speed:',
    slowLabel: 'Slow & Clear (0.78x)',
    normalLabel: 'Normal (1.0x)',
    readAloud: 'Read this aloud',
    stopAudio: 'Stop audio',
    askLandlord: 'What to ask your landlord',
    copyQuestion: 'Copy question',
    copied: 'Copied',
    ttsQuestionPrefix: 'Suggested question to ask your landlord: ',
    highAttention: 'High attention',
    worthClarifying: 'Worth clarifying',
    standardNote: 'Standard note',
    readFullReview: 'Read full review',
    sourceMatched: 'Quote matched to extracted clause',
    sourceReview: 'Check this source text',
    retryAnalysis: 'Retry hybrid analysis',
    retrying: 'Retrying with approved facts…',
  },
  es: {
    stepTag: 'Paso 3 de 3 · Puntos para revisar',
    heading: 'Tu revisión del contrato en lenguaje claro',
    draftEmail: 'Redactar correo',
    monthlyRent: 'Alquiler mensual',
    securityDeposit: 'Depósito',
    leaseTerm: 'Duración',
    noticePeriod: 'Aviso previo',
    lateFee: 'Recargo por mora',
    notStated: 'No indicado',
    allTab: 'Todos',
    highTab: 'Alta atención',
    clarifyTab: 'Para aclarar',
    audioSpeed: 'Velocidad de audio:',
    slowLabel: 'Lento y claro (0.78x)',
    normalLabel: 'Normal (1.0x)',
    readAloud: 'Leer en voz alta',
    stopAudio: 'Detener audio',
    askLandlord: 'Qué preguntarle al propietario',
    copyQuestion: 'Copiar pregunta',
    copied: 'Copiado',
    ttsQuestionPrefix: 'Pregunta sugerida para tu propietario: ',
    highAttention: 'Alta atención',
    worthClarifying: 'Para aclarar',
    standardNote: 'Nota estándar',
    readFullReview: 'Leer resumen completo',
    sourceMatched: 'Cita vinculada a la cláusula extraída',
    sourceReview: 'Revisa el texto de origen',
    retryAnalysis: 'Reintentar el análisis híbrido',
    retrying: 'Reintentando con los datos aprobados…',
  },
  fr: {
    stepTag: 'Étape 3 sur 3 · Points à vérifier',
    heading: 'Votre analyse de bail en langage clair',
    draftEmail: 'Rédiger un e-mail',
    monthlyRent: 'Loyer mensuel',
    securityDeposit: 'Dépôt de garantie',
    leaseTerm: 'Durée du bail',
    noticePeriod: 'Préavis',
    lateFee: 'Frais de retard',
    notStated: 'Non précisé',
    allTab: 'Tous',
    highTab: 'Priorité élevée',
    clarifyTab: 'À clarifier',
    audioSpeed: 'Vitesse audio :',
    slowLabel: 'Lent et clair (0.78x)',
    normalLabel: 'Normal (1.0x)',
    readAloud: 'Lire à voix haute',
    stopAudio: 'Arrêter l’audio',
    askLandlord: 'Question à poser au propriétaire',
    copyQuestion: 'Copier la question',
    copied: 'Copié',
    ttsQuestionPrefix: 'Question suggérée pour votre propriétaire : ',
    highAttention: 'Priorité élevée',
    worthClarifying: 'À clarifier',
    standardNote: 'Note standard',
    readFullReview: 'Lire tout le résumé',
    sourceMatched: 'Citation liée à la clause extraite',
    sourceReview: 'Vérifiez le texte source',
    retryAnalysis: 'Réessayer l’analyse hybride',
    retrying: 'Nouvel essai avec les faits approuvés…',
  },
};

interface AnalysisReportPanelProps {
  report: AnalysisReport;
  isOffline: boolean;
  isSignedIn?: boolean;
  optInSaved: boolean;
  onToggleOptInSave: (enabled: boolean) => void;
  onBackToFirewall: () => void;
  onDeleteEverything: () => void;
  onDraftEmailFromFlags?: (flags: LeaseCheckFlag[], language: LanguageCode) => void;
  onSaveToInsights?: (report: AnalysisReport) => Promise<void> | void;
  onRetryAnalysis?: () => void;
  isRetrying?: boolean;
}

export function AnalysisReportPanel({
  report,
  isOffline,
  isSignedIn = false,
  optInSaved,
  onToggleOptInSave,
  onBackToFirewall,
  onDeleteEverything,
  onDraftEmailFromFlags,
  onSaveToInsights,
  onRetryAnalysis,
  isRetrying = false,
}: AnalysisReportPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | FlagSeverity>('all');
  const [savingVault, setSavingVault] = useState(false);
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
  const standardCount = report.flags.filter((f) => f.severity === 'standard').length;

  const fullReviewScript = useMemo(() => {
    if (report.flags.length === 0) return report.summary;
    const itemNotes = report.flags
      .slice(0, 6)
      .map((f, idx) => `${idx + 1}. ${f.title}. ${f.plainLanguage}`)
      .join(' ');
    return `${report.summary} ${itemNotes}`;
  }, [report.flags, report.summary]);

  const ui = REPORT_UI[report.facts.language] ?? REPORT_UI.en;
  const cur = report.facts.currencySymbol || '$';

  const handleCopyQuestion = async (flagId: string, question: string) => {
    let didCopy = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(question);
        didCopy = true;
      }
    } catch {
      // Fall back to execCommand copy for iframe/restricted contexts
    }

    if (!didCopy && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = question;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        didCopy = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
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

  const handleExportEvidencePack = () => {
    const evidencePack = {
      format: 'PrivLens redacted evidence pack',
      version: 1,
      exportedAt: new Date().toISOString(),
      privacy: 'Contains only the analyzed report and anonymized lease excerpts. Raw lease text is not included.',
      report: {
        generatedAt: report.generatedAt,
        summary: report.summary,
        stage1Source: report.stage1Source,
        stage2Source: report.stage2Source,
        modelUsed: report.modelUsed,
        disclaimer: report.disclaimer,
      },
      clauses: report.flags.map((flag) => ({
        severity: flag.severity,
        category: flag.category,
        title: flag.title,
        section: flag.sectionRef,
        sourceQuote: flag.quotedClause,
        quoteMatchedToExtractedClause: hasDirectClauseEvidence(flag, report.facts),
        explanation: flag.plainLanguage,
        questionForLandlord: flag.questionForLandlord,
      })),
      anonymizedLeaseExcerpts: report.facts.anonymizedClauses,
    };
    const blob = new Blob([JSON.stringify(evidencePack, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `privlens-redacted-evidence-${report.facts.language}.json`;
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
    <div className="w-full min-w-0 space-y-7" data-testid="analysis-report-panel">
      {/* Top Header + Actions */}
      <div className="flex w-full min-w-0 flex-col gap-4 border-b border-black/[0.06] pb-6">
        <div className="w-full min-w-0">
          <p className="text-xs font-semibold text-[#FF0083] mb-1.5">
            {ui.stepTag}
          </p>
          <h3 className="font-editorial text-2xl md:text-[28px] font-bold text-[#4A4A4A]">
            {ui.heading}
          </h3>
          <p className="mt-1.5 text-[15px] text-[#636363] max-w-2xl">{report.summary}</p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 no-print">
          {onDraftEmailFromFlags && report.flags.length > 0 && (
            <button
              type="button"
              onClick={() => {
                stopActiveAudio();
                onDraftEmailFromFlags(report.flags, report.facts.language);
              }}
              className="btn-magenta inline-flex items-center gap-1.5 cursor-pointer rounded-md px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.05em] whitespace-nowrap shrink-0"
            >
              <Mail className="h-3.5 w-3.5" />
              {ui.draftEmail}
            </button>
          )}
          {onSaveToInsights && (
            <button
              type="button"
              disabled={savingVault}
              onClick={async () => {
                stopActiveAudio();
                setSavingVault(true);
                try {
                  await onSaveToInsights(report);
                } finally {
                  setSavingVault(false);
                }
              }}
              className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-[#14D8B4] bg-[#F4FEFA] px-3 py-2 text-xs font-bold text-[#0B9E83] hover:bg-[#E7FBF4] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {savingVault
                ? 'Saving...'
                : isSignedIn
                ? 'Save to Insights'
                : 'Unlock Insights'}
            </button>
          )}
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
            onClick={handleExportEvidencePack}
            className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-[#14D8B4]/50 bg-[#F4FEFA] px-3 py-2 text-xs font-semibold text-[#0B6B59] hover:bg-[#E7FBF4] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Redacted evidence pack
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

      {report.fallbackReason && report.fallbackReason !== 'local_only' && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 text-sm text-[#5C491A] sm:flex-row sm:items-center sm:justify-between">
          <p>
            {report.fallbackReason === 'offline'
              ? 'This review was completed offline. Your approved facts remain in this browser; reconnect to retry the hybrid analysis.'
              : report.fallbackReason === 'safety_gate'
              ? 'The privacy audit blocked cloud analysis. Review the approved facts before trying again.'
              : report.fallbackReason === 'firebase_unconfigured'
              ? 'Firebase AI Logic is unavailable in this session. This result came from the local analyzer.'
              : report.fallbackReason === 'app_check_unconfigured'
              ? 'Firebase App Check is not configured, so cloud inference was not attempted. This result came from the local analyzer.'
              : 'Cloud analysis was unavailable. This result came from the local analyzer; your approved facts are still available to retry.'}
          </p>
          {onRetryAnalysis &&
            !isOffline &&
            (report.fallbackReason === 'offline' || report.fallbackReason === 'cloud_unavailable') && (
              <button
                type="button"
                disabled={isRetrying}
                onClick={onRetryAnalysis}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#4A4A4A] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#333333] disabled:cursor-wait disabled:opacity-60"
              >
                <LoaderCircle className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                {isRetrying ? ui.retrying : ui.retryAnalysis}
              </button>
            )}
        </div>
      )}

      {/* Key Anonymized Lease Facts Strip (Tabular Numerals, Multi-Currency) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          {
            label: ui.monthlyRent,
            value: report.facts.monthlyRentUsd
              ? `${cur}${report.facts.monthlyRentUsd.toLocaleString()}`
              : ui.notStated,
          },
          {
            label: ui.securityDeposit,
            value: report.facts.securityDepositUsd
              ? `${cur}${report.facts.securityDepositUsd.toLocaleString()}`
              : ui.notStated,
          },
          {
            label: ui.leaseTerm,
            value: report.facts.leaseTermMonths
              ? `${report.facts.leaseTermMonths} months`
              : ui.notStated,
          },
          {
            label: ui.noticePeriod,
            value: report.facts.noticePeriodDays
              ? `${report.facts.noticePeriodDays} days`
              : ui.notStated,
          },
          {
            label: ui.lateFee,
            value: report.facts.lateFeeDescription ?? ui.notStated,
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
            { id: 'all' as const, label: `${ui.allTab} (${report.flags.length})` },
            { id: 'high' as const, label: `${ui.highTab} (${highCount})` },
            { id: 'clarify' as const, label: `${ui.clarifyTab} (${clarifyCount})` },
            ...(standardCount > 0
              ? [{ id: 'standard' as const, label: `${ui.standardNote} (${standardCount})` }]
              : []),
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

        {/* Full-review audio + pace toggle (great for elderly / low-literacy accessibility) */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {report.flags.length > 0 && (
            <button
              type="button"
              onClick={() => handleReadClause('full_review', fullReviewScript)}
              data-testid="read-full-review-btn"
              className={`inline-flex items-center gap-1.5 cursor-pointer rounded-md px-3 py-1.5 font-bold transition-colors whitespace-nowrap shrink-0 ${
                playingFlagId === 'full_review'
                  ? 'bg-[#FF0083] text-white'
                  : 'border border-black/[0.12] bg-white text-[#4A4A4A] hover:border-[#FF0083] hover:text-[#FF0083]'
              }`}
            >
              {playingFlagId === 'full_review' ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  {ui.stopAudio}
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  {ui.readFullReview}
                </>
              )}
            </button>
          )}

          <span className="font-semibold text-[#636363]">{ui.audioSpeed}</span>
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F4] p-1">
            <button
              type="button"
              onClick={() => setSlowPace(true)}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors whitespace-nowrap ${
                slowPace ? 'bg-white text-[#4A4A4A] shadow-sm' : 'text-[#6E6E6E]'
              }`}
            >
              {ui.slowLabel}
            </button>
            <button
              type="button"
              onClick={() => setSlowPace(false)}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors whitespace-nowrap ${
                !slowPace ? 'bg-white text-[#4A4A4A] shadow-sm' : 'text-[#6E6E6E]'
              }`}
            >
              {ui.normalLabel}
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
            const spokenBundle = `${flag.title}. ${flag.plainLanguage} ${ui.ttsQuestionPrefix}${flag.questionForLandlord}`;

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
                          {ui.highAttention}
                        </span>
                      ) : flag.severity === 'standard' ? (
                        <span className="inline-flex items-center gap-1 text-[#0B9E83]">
                          <Info className="h-3.5 w-3.5" />
                          {ui.standardNote}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          {ui.worthClarifying}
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
                    aria-label={`${isPlaying ? ui.stopAudio : ui.readAloud}: ${flag.title}`}
                    className={`inline-flex items-center gap-1.5 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 no-print ${
                      isPlaying
                        ? 'bg-[#FF0083] text-white'
                        : 'border border-black/[0.12] bg-white text-[#4A4A4A] hover:border-[#FF0083] hover:text-[#FF0083]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        {ui.stopAudio}
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        {ui.readAloud}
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
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        hasDirectClauseEvidence(flag, report.facts)
                          ? 'bg-[#EBFBF7] text-[#0B6B59]'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {hasDirectClauseEvidence(flag, report.facts)
                        ? ui.sourceMatched
                        : ui.sourceReview}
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
                      {ui.askLandlord}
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
                        {ui.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        {ui.copyQuestion}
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
