import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import type {
  AnonymizedLeaseFacts,
  InferenceOrigin,
  LeakAuditResult,
  PiiCategory,
  RedactionSpan,
} from '../types/lease';

interface ApproveBeforeSendPanelProps {
  rawLeaseText: string;
  spans: RedactionSpan[];
  facts: AnonymizedLeaseFacts;
  payloadJson: string;
  leakAudit: LeakAuditResult;
  stage1Source: InferenceOrigin;
  nanoEntityCount: number;
  regexEntityCount: number;
  stage1ExternalRequests?: number;
  isOffline: boolean;
  firebaseConfigured: boolean;
  appCheckConfigured: boolean;
  isAnalyzing: boolean;
  analysisError?: string;
  onAddManualRedaction: (term: string, category: PiiCategory) => void;
  onToggleSpan: (spanId: string) => void;
  onBack: () => void;
  onApproveAndAnalyze: (preferOnDeviceOnly: boolean) => void;
}

const PII_CATEGORIES: PiiCategory[] = [
  'CUSTOM',
  'NAME',
  'ADDRESS',
  'PHONE',
  'EMAIL',
  'SSN',
  'ACCOUNT',
  'ZIP',
];

export function ApproveBeforeSendPanel({
  rawLeaseText,
  spans,
  facts,
  payloadJson,
  leakAudit,
  stage1Source,
  nanoEntityCount,
  regexEntityCount,
  stage1ExternalRequests = 0,
  isOffline,
  firebaseConfigured,
  appCheckConfigured,
  isAnalyzing,
  analysisError,
  onAddManualRedaction,
  onToggleSpan,
  onBack,
  onApproveAndAnalyze,
}: ApproveBeforeSendPanelProps) {
  const [manualTerm, setManualTerm] = useState('');
  const [manualCategory, setManualCategory] = useState<PiiCategory>('CUSTOM');
  const [selectedTextHint, setSelectedTextHint] = useState('');
  const [showOriginalValues, setShowOriginalValues] = useState(false);

  const activeSpans = useMemo(() => spans.filter((s) => s.active), [spans]);
  const manualCount = useMemo(
    () => activeSpans.filter((s) => s.source === 'manual').length,
    [activeSpans]
  );

  // Build inline document segments with clickable redaction spans
  const inlineSegments = useMemo(() => {
    const sorted = [...spans].sort((a, b) => a.start - b.start);
    const segments: Array<
      | { kind: 'text'; key: string; content: string }
      | { kind: 'span'; key: string; span: RedactionSpan }
    > = [];

    let cursor = 0;
    for (const span of sorted) {
      if (span.start < cursor) continue;
      if (span.start > cursor) {
        segments.push({
          kind: 'text',
          key: `t_${cursor}`,
          content: rawLeaseText.slice(cursor, span.start),
        });
      }
      segments.push({ kind: 'span', key: span.id, span });
      cursor = span.end;
    }

    if (cursor < rawLeaseText.length) {
      segments.push({
        kind: 'text',
        key: `t_${cursor}_end`,
        content: rawLeaseText.slice(cursor),
      });
    }
    return segments;
  }, [rawLeaseText, spans]);

  const handleMouseUpInViewer = () => {
    if (typeof window === 'undefined') return;
    const selection = window.getSelection()?.toString().trim() ?? '';
    if (selection.length >= 2 && selection.length <= 80 && !selection.startsWith('[')) {
      setSelectedTextHint(selection);
    } else {
      setSelectedTextHint('');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualTerm.trim().length < 2) return;
    onAddManualRedaction(manualTerm.trim(), manualCategory);
    setManualTerm('');
    setSelectedTextHint('');
  };

  const wireBytes = useMemo(
    () => new TextEncoder().encode(JSON.stringify(facts)).length,
    [facts]
  );
  const payloadKb = (wireBytes / 1024).toFixed(2);
  const clauseCount = facts.anonymizedClauses.length;

  return (
    <div className="space-y-8" data-testid="approve-before-send-panel">
      {/* Header strip */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between border-b border-black/[0.06] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#0B9E83] mb-1.5">
            Step 2 of 3 · Visible Privacy Firewall
          </p>
          <h3 className="font-editorial text-2xl md:text-[28px] font-bold text-[#4A4A4A] leading-snug">
            Inspect &amp; approve what leaves your device
          </h3>
          <p className="mt-1.5 text-[15px] text-[#636363] max-w-2xl">
            Click any highlighted token to restore it, or add anything the model missed. Only the
            compact anonymized JSON on the right can leave your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 self-start md:self-auto cursor-pointer rounded-md border border-black/[0.12] px-4 py-2 text-sm font-semibold text-[#4A4A4A] hover:bg-black/[0.03] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Edit Lease Text
        </button>
      </div>

      {/* Quiet two-layer redaction summary line (no pill sandwich) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F7F7F7] px-5 py-3.5 text-[13px] text-[#636363]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span className="font-semibold text-[#4A4A4A]">
            Stage 1:{' '}
            {stage1Source === 'ON_DEVICE'
              ? 'On-Device Gemini Nano + Regex'
              : 'Local Deterministic Regex'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Nano catches: {nanoEntityCount}</span>
          <span aria-hidden="true">·</span>
          <span>Regex catches: {regexEntityCount}</span>
          <span aria-hidden="true">·</span>
          <span>Manual: {manualCount}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#0B9E83]">
            {activeSpans.length} active redactions
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowOriginalValues((v) => !v)}
          className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-[#4A4A4A] hover:text-[#FF0083] transition-colors whitespace-nowrap shrink-0"
        >
          {showOriginalValues ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              Hide original values
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              Peek original values locally
            </>
          )}
        </button>
      </div>

      {/* Split-pane: Left = Inline Interactive Redacted Document, Right = Exact Outbound JSON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LEFT PANE: Inline Redacted Lease + Manual Redaction Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Manual Add Redaction Form */}
          <form
            onSubmit={handleManualSubmit}
            className="rounded-xl border border-black/[0.08] bg-white p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="manual-redaction-input"
                className="text-sm font-semibold text-[#4A4A4A]"
              >
                Spot something missed? Add a manual redaction
              </label>
              {selectedTextHint && (
                <button
                  type="button"
                  onClick={() => {
                    onAddManualRedaction(selectedTextHint, 'CUSTOM');
                    setSelectedTextHint('');
                  }}
                  className="cursor-pointer text-xs font-bold text-[#FF0083] hover:underline"
                >
                  Redact selected: &ldquo;{selectedTextHint.slice(0, 28)}
                  {selectedTextHint.length > 28 ? '…' : ''}&rdquo;
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="manual-redaction-input"
                type="text"
                value={manualTerm}
                onChange={(e) => setManualTerm(e.target.value)}
                placeholder="Type a name, landlord LLC, unit number, or phrase..."
                className="flex-1 rounded-lg border border-black/[0.14] px-3.5 py-2.5 text-sm text-[#4A4A4A] placeholder:text-[#9B9B9B] focus:border-[#FF0083] focus:outline-none"
              />
              <select
                aria-label="Redaction category"
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as PiiCategory)}
                className="rounded-lg border border-black/[0.14] bg-white px-3 py-2.5 text-sm font-medium text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
              >
                {PII_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={manualTerm.trim().length < 2}
                className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-lg bg-[#4A4A4A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#333333] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Add Redaction
              </button>
            </div>
          </form>

          {/* Inline Highlighted Lease Document */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-black/[0.06]">
              <h4 className="text-sm font-bold text-[#4A4A4A]">
                Your Lease on This Device (Inline Redactions)
              </h4>
              <span className="text-xs text-[#8C8C8C]">
                Click any token to restore · Highlight text to redact
              </span>
            </div>

            <div
              onMouseUp={handleMouseUpInViewer}
              data-testid="inline-redacted-viewer"
              className="max-h-[380px] overflow-y-auto whitespace-pre-wrap text-[14px] leading-7 text-[#4A4A4A] pr-2"
            >
              {inlineSegments.map((seg) => {
                if (seg.kind === 'text') {
                  return <React.Fragment key={seg.key}>{seg.content}</React.Fragment>;
                }
                const { span } = seg;
                if (span.active) {
                  const isSensitive =
                    span.category === 'SSN' || span.category === 'ACCOUNT';
                  return (
                    <button
                      key={seg.key}
                      type="button"
                      onClick={() => onToggleSpan(span.id)}
                      title={`Redacted (${span.source}). Click to restore original text.`}
                      aria-label={`Remove redaction ${span.token}`}
                      className={`mx-0.5 inline-flex items-baseline gap-1 cursor-pointer rounded px-1.5 py-0.5 font-mono-code text-[12px] font-semibold transition-colors ${
                        isSensitive
                          ? 'bg-[#FF0083]/12 text-[#B8005F] hover:bg-[#FF0083]/20'
                          : 'bg-[#14D8B4]/18 text-[#0A7D68] hover:bg-[#14D8B4]/30'
                      }`}
                    >
                      <span>{span.token}</span>
                      {showOriginalValues && (
                        <span className="font-sans text-[11px] font-normal opacity-75">
                          ({span.original})
                        </span>
                      )}
                    </button>
                  );
                }

                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => onToggleSpan(span.id)}
                    title="Restored by user. Click to redact again."
                    aria-label={`Re-redact ${span.token}`}
                    className="mx-0.5 inline cursor-pointer rounded bg-amber-50 px-1 text-[#4A4A4A] underline decoration-dashed decoration-amber-500 hover:bg-amber-100"
                  >
                    {span.original}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Redaction Controls Table */}
          {spans.length > 0 && (
            <div className="rounded-xl border border-black/[0.08] bg-[#FAFAFA] p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A7A7A] mb-3">
                Detected &amp; Manual Redactions ({activeSpans.length} active of {spans.length})
              </h4>
              <div className="max-h-44 overflow-y-auto divide-y divide-black/[0.05]">
                {spans.map((span) => (
                  <div
                    key={span.id}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-code font-semibold text-[#4A4A4A] shrink-0">
                        {span.token}
                      </span>
                      <span className="text-[#8C8C8C] shrink-0">
                        {span.source === 'nano'
                          ? 'On-device AI'
                          : span.source === 'manual'
                          ? 'Manual'
                          : 'Regex'}
                      </span>
                      {showOriginalValues && (
                        <span className="truncate text-[#636363]">{span.original}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSpan(span.id)}
                      className="inline-flex items-center gap-1 cursor-pointer font-semibold text-[#4A4A4A] hover:text-[#FF0083] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {span.active ? 'Restore' : 'Re-redact'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: Exact Outbound JSON Inspector + Approval Gate */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-black/[0.08] bg-white p-5 space-y-4 shadow-[0_8px_28px_rgba(0,0,0,0.05)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-[#4A4A4A] flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#0B9E83]" />
                  What Leaves Your Device
                </h4>
                <p className="mt-1 text-xs text-[#636363]">
                  Compact JSON facts &amp; {clauseCount} anonymized clause{clauseCount === 1 ? '' : 's'} ({payloadKb} KB wire payload · 0 raw PII). Your raw lease stays strictly in browser memory.
                </p>
              </div>
            </div>

            {/* Live Zero-Leak Audit Result */}
            {leakAudit.passed ? (
              <div
                data-testid="leak-audit-status"
                className="flex items-start gap-2.5 rounded-xl bg-[#EBFBF7] px-3.5 py-3 text-xs text-[#0B6B59]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#14D8B4]" />
                <div>
                  <p className="font-bold">Zero-Leak Audit Passed</p>
                  <p className="mt-0.5 text-[#2E7D6F]">
                    Verified 0 SSNs, emails, phone numbers, or active redacted values in the
                    outbound JSON ({stage1ExternalRequests} external network{' '}
                    {stage1ExternalRequests === 1 ? 'call' : 'calls'} during Stage 1).
                  </p>
                </div>
              </div>
            ) : (
              <div
                data-testid="leak-audit-status"
                className="flex items-start gap-2.5 rounded-xl bg-rose-50 px-3.5 py-3 text-xs text-rose-800"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-bold">Potential Personal Info Detected in Payload</p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {leakAudit.potentialLeaks.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Exact Outbound JSON Preview */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C8C8C] mb-1.5">
                Exact Outbound JSON Payload
              </p>
              <pre
                data-testid="outbound-json-preview"
                className="font-mono-code max-h-[300px] overflow-auto rounded-xl border border-black/[0.08] bg-[#F9F9F9] p-3.5 text-[11.5px] leading-relaxed text-[#4A4A4A]"
              >
                {payloadJson}
              </pre>
            </div>

            {/* Approval Gate CTAs */}
            <div className="space-y-2.5 pt-1">
              {analysisError && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3.5 py-3 text-xs leading-relaxed text-rose-800">
                  {analysisError} Your reviewed anonymized payload is still here; you can retry without uploading the lease again.
                </p>
              )}
              <button
                type="button"
                disabled={isAnalyzing || !leakAudit.passed}
                onClick={() => onApproveAndAnalyze(false)}
                className="btn-magenta w-full cursor-pointer rounded-lg px-5 py-3.5 text-xs font-extrabold uppercase tracking-[0.07em] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                {isAnalyzing
                  ? 'Analyzing Anonymized Facts...'
                  : isOffline
                  ? 'Approve & Analyze Offline'
                  : firebaseConfigured && appCheckConfigured
                  ? 'Approve & Analyze with Hybrid AI'
                  : firebaseConfigured
                  ? 'Approve & Analyze On-Device / Locally'
                  : 'Approve & Analyze Anonymized Facts'}
              </button>

              {firebaseConfigured && !appCheckConfigured && !isOffline && (
                <p className="rounded-lg bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
                  App Check is not configured. This run will stay on-device or use the local analyzer; no cloud request will be made.
                </p>
              )}
              {firebaseConfigured && appCheckConfigured && !isOffline && (
                <p className="text-center text-[11px] leading-relaxed text-[#636363]">
                  After approval, Firebase AI Logic tries Gemini Nano on this device first and uses its App Check protected cloud model if needed. Only the anonymized JSON above is sent.
                </p>
              )}

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => onApproveAndAnalyze(true)}
                className="w-full cursor-pointer rounded-lg border border-black/[0.12] bg-white px-4 py-2.5 text-xs font-bold text-[#4A4A4A] hover:bg-[#F7F7F7] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
              >
                <WifiOff className="h-3.5 w-3.5 text-[#0B9E83]" />
                Stay 100% On-Device (Send Nothing to Cloud)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
