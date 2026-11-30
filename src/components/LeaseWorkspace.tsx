import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Cpu,
  DownloadCloud,
  FileText,
  Globe,
  MapPin,
  Shield,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { SAMPLE_LEASES } from '../data/sampleLeases';
import {
  addManualRedaction,
  applyRedactions,
  auditPayloadForLeaks,
  toggleRedactionSpan,
} from '../lib/redaction';
import { extractLeaseFacts } from '../lib/leaseAnalyzer';
import {
  detectHybridCapabilities,
  runStage1OnDeviceRedaction,
  runStage2FactsAnalysis,
  stopActiveAudio,
  warmUpOnDeviceModel,
} from '../lib/hybridAiService';
import {
  clearAllStoredData,
  loadSavedSummaries,
  loadUserPreferences,
  saveOptInSummary,
  saveUserPreferences,
  type SavedAnonymizedSummary,
} from '../lib/storage';
import { extractTextFromPdfFile } from '../lib/pdfExtractor';
import { recordAiDiagnostic } from '../lib/insightsApi';
import {
  sanitizeUntrustedDocumentText,
  TOKEN_BUDGETS,
  trimFactsToTokenBudget,
} from '../lib/nanoEngine';
import { ApproveBeforeSendPanel } from './ApproveBeforeSendPanel';
import { AnalysisReportPanel } from './AnalysisReportPanel';
import type {
  AnalysisReport,
  HybridCapabilities,
  InferenceOrigin,
  LanguageCode,
  LeaseCheckFlag,
  PiiCategory,
  RedactionSpan,
  RegionCode,
} from '../types/lease';

const MAX_PASTE_CHARS = 120_000;

interface LeaseWorkspaceProps {
  userId?: string | null;
  selectedSampleId: string | null;
  onSelectSampleId: (id: string | null) => void;
  onDraftEmailFromFlags?: (flags: LeaseCheckFlag[], language: LanguageCode) => void;
  onSaveToInsights?: (report: AnalysisReport) => Promise<void> | void;
}

type Step = 1 | 2 | 3;

const LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

const REGIONS: Array<{ code: RegionCode; label: string }> = [
  { code: 'general', label: 'General (Varies by region)' },
  { code: 'california', label: 'California (US)' },
  { code: 'new_york', label: 'New York (US)' },
  { code: 'texas', label: 'Texas (US)' },
  { code: 'ontario', label: 'Ontario (Canada)' },
  { code: 'uk', label: 'United Kingdom' },
];

export function LeaseWorkspace({
  userId,
  selectedSampleId,
  onSelectSampleId,
  onDraftEmailFromFlags,
  onSaveToInsights,
}: LeaseWorkspaceProps) {
  const [step, setStep] = useState<Step>(1);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [region, setRegion] = useState<RegionCode>('general');
  const [rawLeaseText, setRawLeaseText] = useState<string>('');
  const [inputError, setInputError] = useState<string>('');
  const [pdfNotice, setPdfNotice] = useState<string>('');
  const [isReadingFile, setIsReadingFile] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);

  // Hybrid AI capability state
  const [capabilities, setCapabilities] = useState<HybridCapabilities>({
    chromePromptApiAvailable: false,
    nanoStatus: 'unavailable',
    downloadProgress: null,
    firebaseConfigured: false,
    appCheckConfigured: false,
    isOffline: false,
  });
  const [nanoWarmupMessage, setNanoWarmupMessage] = useState<string>('');
  const [isWarmingNano, setIsWarmingNano] = useState<boolean>(false);

  // Stage 1 Redaction State
  const [isRedacting, setIsRedacting] = useState<boolean>(false);
  const [chunkProgressText, setChunkProgressText] = useState<string>('');
  const [hasCompletedStage1, setHasCompletedStage1] = useState<boolean>(false);
  const [stage1ExternalRequests, setStage1ExternalRequests] = useState<number>(0);
  const [spans, setSpans] = useState<RedactionSpan[]>([]);
  const [stage1Source, setStage1Source] = useState<InferenceOrigin>('LOCAL_FALLBACK');
  const [nanoEntityCount, setNanoEntityCount] = useState<number>(0);
  const [regexEntityCount, setRegexEntityCount] = useState<number>(0);

  // Stage 2 Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [analysisError, setAnalysisError] = useState('');

  // Opt-in local summaries & wipe confirmation
  const [optInSaved, setOptInSaved] = useState<boolean>(false);
  const [savedSummaries, setSavedSummaries] = useState<SavedAnonymizedSummary[]>(() =>
    loadSavedSummaries()
  );
  const [deleteToast, setDeleteToast] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Restore saved language/region preferences when signed in
  useEffect(() => {
    const saved = loadUserPreferences(userId);
    if (saved) {
      setLanguage(saved.language);
      setRegion(saved.region);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      saveUserPreferences({ language, region }, userId);
    }
  }, [userId, language, region]);

  // Detect browser / Firebase hybrid capabilities on mount and offline toggle
  useEffect(() => {
    let active = true;
    void detectHybridCapabilities(simulateOffline).then((caps) => {
      if (active) setCapabilities(caps);
    });
    const handleNetworkChange = () => {
      void detectHybridCapabilities(simulateOffline).then((caps) => {
        if (active) setCapabilities(caps);
      });
    };
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);
    return () => {
      active = false;
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
    };
  }, [simulateOffline]);

  // Load sample lease when user clicks a Lemonade lease card above
  useEffect(() => {
    if (!selectedSampleId) return;
    if (selectedSampleId === 'custom') {
      setRawLeaseText('');
      setStep(1);
      setHasCompletedStage1(false);
      setSpans([]);
      setReport(null);
      setInputError('');
      setPdfNotice('');
      return;
    }
    const found = SAMPLE_LEASES.find((l) => l.id === selectedSampleId);
    if (found) {
      setRawLeaseText(found.content);
      setRegion(found.defaultRegion);
      setStep(1);
      setHasCompletedStage1(false);
      setSpans([]);
      setReport(null);
      setInputError('');
      setPdfNotice('');
    }
  }, [selectedSampleId]);

  // Derived redacted text, structured facts JSON, and leak audit
  // Gated on step >= 2 so typing in Step 1 stays instant even on 20-page leases!
  const redactedText = useMemo(
    () => (step >= 2 ? applyRedactions(rawLeaseText, spans) : ''),
    [step, rawLeaseText, spans]
  );

  const facts = useMemo(
    () =>
      step >= 2
        ? extractLeaseFacts(redactedText, region, language)
        : extractLeaseFacts('', region, language),
    [step, redactedText, region, language]
  );

  const approvedFacts = useMemo(
    () =>
      step >= 2
        ? trimFactsToTokenBudget(facts, TOKEN_BUDGETS.NANO_STAGE2_FACTS_MAX_TOKENS).facts
        : facts,
    [step, facts]
  );

  const payloadJson = useMemo(
    () => (step >= 2 ? JSON.stringify(approvedFacts, null, 2) : '{}'),
    [step, approvedFacts]
  );

  const leakAudit = useMemo(
    () =>
      step >= 2
        ? auditPayloadForLeaks(payloadJson, spans)
        : { passed: true, potentialLeaks: [], payloadBytes: 0 },
    [step, payloadJson, spans]
  );

  const processUploadedFile = async (file: File) => {
    setInputError('');
    setPdfNotice('');
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      setIsReadingFile(true);
      setPdfNotice('Reading PDF locally on your device...');
      try {
        const extracted = await extractTextFromPdfFile(file, (page, total) => {
          setPdfNotice(`Reading PDF locally on your device (page ${page} of ${total})...`);
        });
        setRawLeaseText(extracted.text);
        onSelectSampleId(null);
        setPdfNotice(
          `Extracted ${extracted.pageCount} page${extracted.pageCount === 1 ? '' : 's'} locally in your browser (zero upload).${
            extracted.truncatedPages ? ' Stopped at 40-page safety limit.' : ''
          }`
        );
      } catch (err) {
        setPdfNotice('');
        setInputError(
          err instanceof Error
            ? err.message
            : 'Could not read that PDF. Please paste your lease text directly.'
        );
      } finally {
        setIsReadingFile(false);
      }
      return;
    }

    const lowerName = file.name.toLowerCase();
    const isAllowedText =
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md') ||
      file.type === 'text/plain' ||
      file.type === 'text/markdown';

    if (!isAllowedText) {
      setInputError('Unsupported file type. Please upload a .pdf, .txt, or .md lease file.');
      return;
    }

    if (file.size > 500_000) {
      setInputError('Please upload a plain-text lease file under 500 KB (or a PDF under 10 MB).');
      return;
    }
    try {
      const rawUploaded = await file.text();
      if (rawUploaded.includes('\x00')) {
        setInputError('This file looks like binary data rather than readable text. Please upload a .pdf or plain .txt lease.');
        return;
      }
      const text = sanitizeUntrustedDocumentText(rawUploaded).slice(0, MAX_PASTE_CHARS);
      setRawLeaseText(text);
      onSelectSampleId(null);
      setPdfNotice(`Loaded "${file.name}" locally in your browser (zero upload).`);
    } catch {
      setInputError('Could not read that file. Please paste your lease text directly.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processUploadedFile(file);
    e.target.value = '';
  };

  const handleDropFile = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processUploadedFile(file);
    }
  };

  const handleWarmUpNano = async () => {
    setIsWarmingNano(true);
    setNanoWarmupMessage('Checking Chrome Gemini Nano on-device model...');
    const res = await warmUpOnDeviceModel((pct) => {
      setCapabilities((prev) => ({ ...prev, downloadProgress: pct, nanoStatus: 'downloading' }));
      setNanoWarmupMessage(`Downloading Gemini Nano on-device: ${pct}%`);
    });
    setIsWarmingNano(false);
    setNanoWarmupMessage(res.message);
    const refreshed = await detectHybridCapabilities(simulateOffline);
    setCapabilities(refreshed);
  };

  const handleRunRedaction = async () => {
    const sanitized = sanitizeUntrustedDocumentText(rawLeaseText);
    const trimmed = sanitized.trim();
    if (trimmed.length < 40) {
      setInputError(
        'Please paste at least a short lease paragraph, upload a PDF/TXT, or pick a sample lease above.'
      );
      return;
    }
    if (trimmed !== rawLeaseText) {
      setRawLeaseText(trimmed);
    }
    setInputError('');
    setIsRedacting(true);
    setChunkProgressText('');
    try {
      const result = await runStage1OnDeviceRedaction(trimmed, (done, total) => {
        if (total > 1) {
          setChunkProgressText(`Redacting On-Device (${done}/${total})...`);
        }
      });
      setSpans(result.spans);
      setStage1Source(result.source);
      setNanoEntityCount(result.nanoEntityCount);
      setRegexEntityCount(result.regexEntityCount);
      setStage1ExternalRequests(result.externalRequestsCount ?? 0);
      setHasCompletedStage1(true);
      setStep(2);
    } catch (err) {
      setInputError(
        err instanceof Error ? err.message : 'On-device redaction could not finish. Please try again.'
      );
    } finally {
      setIsRedacting(false);
      setChunkProgressText('');
    }
  };

  const handleAddManualRedaction = (term: string, category: PiiCategory) => {
    setSpans((prev) => addManualRedaction(rawLeaseText, prev, term, category));
    setReport(null);
  };

  const handleToggleSpan = (spanId: string) => {
    setSpans((prev) => toggleRedactionSpan(prev, spanId));
    setReport(null);
  };

  const handleApproveAndAnalyze = async (preferOnDeviceOnly: boolean) => {
    setIsAnalyzing(true);
    setAnalysisError('');
    try {
      const nextReport = await runStage2FactsAnalysis(facts, {
        stage1Source,
        preferOnDeviceOnly,
        simulateOffline,
        spans,
      });
      setReport(nextReport);
      recordAiDiagnostic({
        eventType: nextReport.stage2Source === 'LOCAL_FALLBACK' ? 'analysis_fallback' : 'analysis_completed',
        source: nextReport.stage2Source,
        errorCategory: nextReport.diagnosticErrorCategory ??
          (nextReport.fallbackReason === 'offline' ? 'offline' : 'none'),
      });
      setOptInSaved(false);
      setStep(3);
    } catch (err) {
      recordAiDiagnostic({
        eventType: 'analysis_fallback',
        source: 'LOCAL_FALLBACK',
        errorCategory: 'unknown',
      });
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Analysis could not finish. Your reviewed facts are still available to retry.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetryCloudAnalysis = async () => {
    if (!leakAudit.passed || capabilities.isOffline) return;
    setIsAnalyzing(true);
    setAnalysisError('');
    try {
      const nextReport = await runStage2FactsAnalysis(facts, {
        stage1Source,
        preferOnDeviceOnly: false,
        simulateOffline: false,
        spans,
      });
      setReport(nextReport);
      recordAiDiagnostic({
        eventType: nextReport.stage2Source === 'LOCAL_FALLBACK' ? 'analysis_fallback' : 'analysis_completed',
        source: nextReport.stage2Source,
        errorCategory: nextReport.diagnosticErrorCategory ?? 'none',
      });
    } catch (err) {
      recordAiDiagnostic({
        eventType: 'analysis_fallback',
        source: 'LOCAL_FALLBACK',
        errorCategory: 'unknown',
      });
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Firebase AI Logic could not finish. Your reviewed facts remain available to retry.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleOptInSave = (enabled: boolean) => {
    setOptInSaved(enabled);
    if (enabled && report) {
      setSavedSummaries(saveOptInSummary(report));
    } else {
      clearAllStoredData();
      setSavedSummaries([]);
    }
  };

  const handleDeleteEverything = () => {
    stopActiveAudio();
    clearAllStoredData();
    setSavedSummaries([]);
    setRawLeaseText('');
    setSpans([]);
    setHasCompletedStage1(false);
    setReport(null);
    setOptInSaved(false);
    setInputError('');
    setPdfNotice('');
    onSelectSampleId(null);
    setStep(1);
    setDeleteToast('All lease text, redactions, cached AI results, and saved summaries have been wiped from this browser.');
    setTimeout(() => setDeleteToast(''), 4000);
  };

  const hybridStatusText = capabilities.isOffline
    ? 'Offline Mode · Local Regex & Offline Analyzer'
    : capabilities.nanoStatus === 'available'
    ? capabilities.firebaseConfigured
      ? capabilities.appCheckConfigured
        ? 'Hybrid Ready · Gemini Nano First + Firebase AI Logic'
        : 'Gemini Nano Ready · App Check Needed for Cloud'
      : 'Gemini Nano Ready · Local Privacy Mode'
    : capabilities.firebaseConfigured && capabilities.appCheckConfigured
    ? 'Local Regex Firewall · Firebase AI Logic After Approval'
    : 'Local Regex Firewall · Cloud Inference Unavailable';

  return (
    <section id="workspace" className="bg-[#F7F7F7] py-16 md:py-20">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        {/* Clean Stepper Header */}
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between no-print">
          <ol className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold">
            {[
              { num: 1 as Step, label: '1. Paste Lease' },
              { num: 2 as Step, label: '2. Approve Before Send' },
              { num: 3 as Step, label: '3. Things to Check' },
            ].map((item) => {
              const isCurrent = step === item.num;
              const isReachable =
                item.num === 1 ||
                (item.num === 2 && hasCompletedStage1) ||
                (item.num === 3 && report !== null);

              return (
                <li key={item.num}>
                  <button
                    type="button"
                    disabled={!isReachable}
                    onClick={() => isReachable && setStep(item.num)}
                    className={`cursor-pointer pb-1.5 transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'border-b-2 border-[#FF0083] text-[#4A4A4A]'
                        : isReachable
                        ? 'text-[#7A7A7A] hover:text-[#4A4A4A]'
                        : 'text-[#BDBDBD] cursor-not-allowed'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Honest Hybrid Status & Offline Simulator Toggle */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              data-testid="hybrid-status-indicator"
              className="inline-flex items-center gap-1.5 text-[#555555] font-medium"
            >
              <Cpu className="h-3.5 w-3.5 text-[#0B9E83]" />
              {hybridStatusText}
            </span>

            <span className="text-[#CCCCCC]" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={() => setSimulateOffline((v) => !v)}
              aria-pressed={simulateOffline}
              className={`inline-flex items-center gap-1.5 cursor-pointer rounded-md px-2.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                simulateOffline
                  ? 'bg-[#4A4A4A] text-white'
                  : 'bg-white border border-black/[0.1] text-[#4A4A4A] hover:border-[#4A4A4A]'
              }`}
            >
              {simulateOffline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-[#14D8B4]" />
                  Offline Simulated
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5 text-[#0B9E83]" />
                  Test Offline Mode
                </>
              )}
            </button>

            {(rawLeaseText.length > 0 || savedSummaries.length > 0) && (
              <button
                type="button"
                onClick={handleDeleteEverything}
                className="inline-flex items-center gap-1 cursor-pointer text-rose-700 font-semibold hover:underline whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete all
              </button>
            )}
          </div>
        </div>

        {/* Delete Confirmation Notice */}
        {deleteToast && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-[#14D8B4]/40 bg-[#EBFBF7] px-4 py-3 text-sm font-medium text-[#0B6B59]"
          >
            {deleteToast}
          </div>
        )}

        {/* Main Elevated Lemonade Card */}
        <div className="lemonade-card rounded-2xl p-6 sm:p-8 md:p-10">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#0B9E83] mb-1">
                      Step 1 of 3 · Stays 100% On Your Device
                    </p>
                    <h3 className="font-editorial text-2xl md:text-[28px] font-bold text-[#4A4A4A]">
                      Paste your lease or upload a PDF / text file
                    </h3>
                    <p className="mt-1 text-[15px] text-[#636363]">
                      PDF parsing and personal-info redaction run locally inside your browser. Next,
                      you inspect and approve every field before anything leaves.
                    </p>
                  </div>

                  {/* Chrome Nano Warm-up Trigger */}
                  {capabilities.chromePromptApiAvailable &&
                    capabilities.nanoStatus !== 'available' && (
                      <button
                        type="button"
                        disabled={isWarmingNano}
                        onClick={handleWarmUpNano}
                        className="inline-flex items-center gap-1.5 self-start cursor-pointer rounded-md border border-[#14D8B4] bg-[#EBFBF7] px-3.5 py-2 text-xs font-bold text-[#0B6B59] hover:bg-[#daf7f0] transition-colors whitespace-nowrap shrink-0"
                      >
                        <DownloadCloud className="h-4 w-4" />
                        {isWarmingNano ? 'Preparing Gemini Nano...' : 'Prepare On-Device Nano'}
                      </button>
                    )}
                </div>

                {nanoWarmupMessage && (
                  <p className="rounded-lg bg-[#F7F7F7] px-3.5 py-2 text-xs text-[#555555]">
                    {nanoWarmupMessage}
                  </p>
                )}

                {/* Language (pick once) + Region selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="language-select"
                      className="flex items-center gap-1.5 text-xs font-bold text-[#4A4A4A]"
                    >
                      <Globe className="h-3.5 w-3.5 text-[#FF0083]" />
                      Preferred language (applies to explanations &amp; audio)
                    </label>
                    <select
                      id="language-select"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                      className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2.5 text-sm font-medium text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="region-select"
                      className="flex items-center gap-1.5 text-xs font-bold text-[#4A4A4A]"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[#0B9E83]" />
                      Region context (general info only — laws vary locally)
                    </label>
                    <select
                      id="region-select"
                      value={region}
                      onChange={(e) => setRegion(e.target.value as RegionCode)}
                      className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2.5 text-sm font-medium text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
                    >
                      {REGIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Lease Input Box (Supports Drag-and-Drop PDF / TXT) */}
                <div
                  className="space-y-2"
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!isDragOver) setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDropFile}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="lease-textarea"
                      className="text-xs font-bold text-[#4A4A4A]"
                    >
                      Rental lease text (paste text or drop a .pdf / .txt file locally)
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.txt,.md,application/pdf,text/plain"
                        onChange={handleFileUpload}
                        className="sr-only"
                        aria-label="Upload lease PDF or text file"
                      />
                      <button
                        type="button"
                        disabled={isReadingFile}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-bold text-[#FF0083] hover:underline disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {isReadingFile ? 'Reading PDF locally...' : 'Upload .pdf or .txt'}
                      </button>
                      {rawLeaseText && (
                        <button
                          type="button"
                          onClick={() => {
                            setRawLeaseText('');
                            setPdfNotice('');
                            onSelectSampleId(null);
                          }}
                          className="cursor-pointer text-xs font-semibold text-[#8C8C8C] hover:text-[#4A4A4A]"
                        >
                          Clear text
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    id="lease-textarea"
                    rows={10}
                    maxLength={MAX_PASTE_CHARS}
                    value={rawLeaseText}
                    onChange={(e) => {
                      setRawLeaseText(e.target.value.slice(0, MAX_PASTE_CHARS));
                      if (inputError) setInputError('');
                    }}
                    placeholder="Paste your rental lease text here, drop a .pdf / .txt file onto this box, or pick one of the synthetic sample leases above..."
                    className={`w-full rounded-xl border p-4 text-sm leading-relaxed text-[#4A4A4A] placeholder:text-[#9B9B9B] focus:border-[#FF0083] focus:bg-white focus:outline-none transition-colors ${
                      isDragOver
                        ? 'border-dashed border-2 border-[#FF0083] bg-[#FFF7FB]'
                        : 'border-black/[0.14] bg-[#FCFCFC]'
                    }`}
                  />

                  {pdfNotice && (
                    <p role="status" className="text-xs font-semibold text-[#0B9E83]">
                      {pdfNotice}
                    </p>
                  )}

                  {inputError && (
                    <p role="alert" className="text-xs font-semibold text-rose-600">
                      {inputError}
                    </p>
                  )}
                </div>

                {/* Action Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-2 text-xs text-[#6E6E6E]">
                    <Shield className="h-4 w-4 text-[#14D8B4] shrink-0" />
                    <span>
                      Two-layer protection: On-device Gemini Nano + deterministic regex pass run
                      locally first.
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isRedacting || isReadingFile}
                    onClick={handleRunRedaction}
                    className="btn-magenta cursor-pointer rounded-md px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.08em] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {isRedacting
                      ? chunkProgressText || 'Redacting On-Device...'
                      : 'Run On-Device Redaction'}
                  </button>
                </div>

                {/* Opt-in Saved Anonymized Summaries (only if user previously opted in) */}
                {savedSummaries.length > 0 && (
                  <div className="border-t border-black/[0.06] pt-5">
                    <p className="text-xs font-bold text-[#7A7A7A] mb-2.5 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      Your opted-in anonymized summaries (stored locally, no raw text)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {savedSummaries.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-black/[0.07] bg-[#FAFAFA] px-4 py-3 text-xs text-[#555555]"
                        >
                          <div className="flex items-center justify-between font-semibold text-[#4A4A4A] tabular-nums">
                            <span>
                              {item.monthlyRentUsd
                                ? `$${item.monthlyRentUsd.toLocaleString()}/mo`
                                : 'Lease Summary'}
                            </span>
                            <span>
                              {item.flagCount} flag{item.flagCount === 1 ? '' : 's'} ·{' '}
                              {item.language.toUpperCase()}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[#6E6E6E]">{item.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <ApproveBeforeSendPanel
                  rawLeaseText={rawLeaseText}
                  spans={spans}
                  facts={approvedFacts}
                  payloadJson={payloadJson}
                  leakAudit={leakAudit}
                  stage1Source={stage1Source}
                  nanoEntityCount={nanoEntityCount}
                  regexEntityCount={regexEntityCount}
                  stage1ExternalRequests={stage1ExternalRequests}
                  isOffline={capabilities.isOffline}
                  firebaseConfigured={capabilities.firebaseConfigured}
                  appCheckConfigured={capabilities.appCheckConfigured}
                  isAnalyzing={isAnalyzing}
                  analysisError={analysisError}
                  onAddManualRedaction={handleAddManualRedaction}
                  onToggleSpan={handleToggleSpan}
                  onBack={() => setStep(1)}
                  onApproveAndAnalyze={handleApproveAndAnalyze}
                />
              </motion.div>
            )}

            {step === 3 && report && (
              <motion.div
                key="step3"
                className="w-full min-w-0"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <AnalysisReportPanel
                  report={report}
                  isOffline={capabilities.isOffline}
                  isSignedIn={Boolean(userId)}
                  optInSaved={optInSaved}
                  onToggleOptInSave={handleToggleOptInSave}
                  onBackToFirewall={() => setStep(2)}
                  onDeleteEverything={handleDeleteEverything}
                  onDraftEmailFromFlags={onDraftEmailFromFlags}
                  onSaveToInsights={onSaveToInsights}
                  onRetryAnalysis={handleRetryCloudAnalysis}
                  isRetrying={isAnalyzing}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
