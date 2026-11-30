import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { AuthUser } from '../lib/authService';
import { SAMPLE_LEASES } from '../data/sampleLeases';
import { applyRedactions, buildTwoLayerRedactions } from '../lib/redaction';
import { analyzeFactsLocally, extractLeaseFacts } from '../lib/leaseAnalyzer';
import {
  buildNegotiationBriefLetter,
  buildNoticeCutoffIcs,
  compareTwoLeases,
  computeCostBreakdown,
  computeNoticeCutoffDate,
  computeRenewalForecast,
  formatMoney,
  splitBreakdownByRoommates,
  type NegotiationBrief,
  type RenterProfile,
  type SavedAnonymizedLease,
} from '../lib/insightsMath';
import { buildMailtoHref } from '../lib/renterTools';
import {
  buildSavedLeaseFromReport,
  deleteLeaseFromVault,
  fetchRenterProfile,
  fetchSavedLeases,
  requestNegotiationBrief,
  recordAiDiagnostic,
  saveLeaseToVault,
  updateRenterProfile,
  updateSavedLeaseInVault,
} from '../lib/insightsApi';
import { InsightSticker } from '../components/InsightStickers';
import {
  CostBreakdownVisual,
  LeaseCompareVisual,
  RenewalForecastVisual,
} from '../components/InsightsVisuals';
import { ReactiveFloatObject } from '../components/ReactiveFloatObjects';

interface InsightsVaultPageProps {
  user: AuthUser | null;
  onNavigate: (path: string) => void;
  onRequireAuth: (targetMode: 'login' | 'signup') => void;
}

export function InsightsVaultPage({
  user,
  onNavigate,
  onRequireAuth,
}: InsightsVaultPageProps) {
  const [profile, setProfile] = useState<RenterProfile | null>(null);
  const [leases, setLeases] = useState<SavedAnonymizedLease[]>([]);
  const [storageMode, setStorageMode] = useState<'neon_postgres' | 'memory_preview'>('memory_preview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Active controls
  const [selectedLeaseId, setSelectedLeaseId] = useState<string>('');
  const [compareLeaseId, setCompareLeaseId] = useState<string>('');
  const [monthlyBudgetInput, setMonthlyBudgetInput] = useState<string>('2200');
  const [annualIncreasePct, setAnnualIncreasePct] = useState<number>(5);
  const [monthlyExtrasOverride, setMonthlyExtrasOverride] = useState<number>(0);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSavedNotice, setPrefsSavedNotice] = useState(false);

  // Sample seeding state
  const [seedingSamples, setSeedingSamples] = useState(false);

  // Gemini negotiation brief state + client-side cache per lease/increase
  const briefCacheRef = useRef<Map<string, NegotiationBrief>>(new Map());
  const [brief, setBrief] = useState<NegotiationBrief | null>(null);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [briefError, setBriefError] = useState('');
  const [copiedBriefEmail, setCopiedBriefEmail] = useState(false);

  // Roommate split & notice cutoff calendar controls
  const [roommateCount, setRoommateCount] = useState<number>(1);
  const [moveInDateIso, setMoveInDateIso] = useState<string>(() => {
    const now = new Date();
    const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return nextMonth.toISOString().slice(0, 10);
  });
  const [icsDownloaded, setIcsDownloaded] = useState(false);

  // Inline saved-lease rename state
  const [renamingLeaseId, setRenamingLeaseId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');
  const [savingRename, setSavingRename] = useState(false);

  const loadVaultData = useCallback(async (activeUser: AuthUser) => {
    setLoading(true);
    setError('');
    try {
      const [profileRes, leasesRes] = await Promise.all([
        fetchRenterProfile(activeUser),
        fetchSavedLeases(activeUser),
      ]);
      setProfile(profileRes.profile);
      setStorageMode(profileRes.storage);
      setMonthlyBudgetInput(String(profileRes.profile.targetMonthlyBudget));
      setAnnualIncreasePct(profileRes.profile.defaultAnnualIncreasePct);
      setLeases(leasesRes.leases);
      if (leasesRes.leases.length > 0) {
        setSelectedLeaseId((prev) =>
          leasesRes.leases.some((l) => l.id === prev) ? prev : leasesRes.leases[0].id
        );
        if (leasesRes.leases.length > 1) {
          setCompareLeaseId((prev) =>
            leasesRes.leases.some((l) => l.id === prev) ? prev : leasesRes.leases[1].id
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your Renter Insights Vault.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadVaultData(user);
    } else {
      setProfile(null);
      setLeases([]);
      setBrief(null);
    }
  }, [user, loadVaultData]);

  const activeLease = useMemo(
    () => leases.find((l) => l.id === selectedLeaseId) ?? leases[0] ?? null,
    [leases, selectedLeaseId]
  );

  const secondaryLease = useMemo(() => {
    if (leases.length < 2) return null;
    const found = leases.find((l) => l.id === compareLeaseId && l.id !== activeLease?.id);
    return found ?? leases.find((l) => l.id !== activeLease?.id) ?? null;
  }, [leases, compareLeaseId, activeLease]);

  useEffect(() => {
    if (activeLease) {
      setMonthlyExtrasOverride(activeLease.monthlyExtras || 0);
      const cacheKey = `${activeLease.id}:${annualIncreasePct}:${activeLease.monthlyExtras || 0}`;
      setBrief(briefCacheRef.current.get(cacheKey) ?? null);
      setBriefError('');
      setCopiedBriefEmail(false);
    }
  }, [activeLease, annualIncreasePct]);

  const effectiveActiveLease = useMemo<SavedAnonymizedLease | null>(() => {
    if (!activeLease) return null;
    return {
      ...activeLease,
      monthlyExtras: monthlyExtrasOverride,
    };
  }, [activeLease, monthlyExtrasOverride]);

  const parsedBudget = Number(monthlyBudgetInput);
  const costBreakdown = useMemo(
    () =>
      effectiveActiveLease
        ? computeCostBreakdown(
            effectiveActiveLease,
            Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : null
          )
        : null,
    [effectiveActiveLease, parsedBudget]
  );

  const renewalForecast = useMemo(
    () =>
      effectiveActiveLease
        ? computeRenewalForecast(effectiveActiveLease, annualIncreasePct)
        : null,
    [effectiveActiveLease, annualIncreasePct]
  );

  const comparison = useMemo(
    () =>
      effectiveActiveLease && secondaryLease
        ? compareTwoLeases(effectiveActiveLease, secondaryLease)
        : null,
    [effectiveActiveLease, secondaryLease]
  );

  const roommateSplit = useMemo(
    () => (costBreakdown ? splitBreakdownByRoommates(costBreakdown, roommateCount) : null),
    [costBreakdown, roommateCount]
  );

  const cutoffDates = useMemo(
    () =>
      effectiveActiveLease
        ? computeNoticeCutoffDate(
            moveInDateIso,
            effectiveActiveLease.leaseTermMonths,
            effectiveActiveLease.noticePeriodDays
          )
        : null,
    [effectiveActiveLease, moveInDateIso]
  );

  const handleSavePreferences = async () => {
    if (!user || !profile) return;
    setSavingPrefs(true);
    setPrefsSavedNotice(false);
    setError('');
    try {
      const budget = Math.max(0, Math.min(100000, Math.round(Number(monthlyBudgetInput) || 0)));
      const profilePromise = updateRenterProfile(user, {
        targetMonthlyBudget: budget,
        defaultAnnualIncreasePct: annualIncreasePct,
      });

      const leasePatchPromise =
        activeLease && activeLease.monthlyExtras !== monthlyExtrasOverride
          ? updateSavedLeaseInVault(user, activeLease.id, {
              monthlyExtras: monthlyExtrasOverride,
            })
          : null;

      const [res, leaseRes] = await Promise.all([profilePromise, leasePatchPromise]);
      setProfile(res.profile);
      if (leaseRes?.lease) {
        setLeases((prev) => prev.map((l) => (l.id === leaseRes.lease.id ? leaseRes.lease : l)));
      }
      setPrefsSavedNotice(true);
      setTimeout(() => setPrefsSavedNotice(false), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleLoadSamplePair = async () => {
    if (!user) return;
    setSeedingSamples(true);
    setError('');
    try {
      const standardSample = SAMPLE_LEASES.find((l) => l.id === 'standard')!;
      const hiddenFeesSample = SAMPLE_LEASES.find((l) => l.id === 'hidden_fees')!;

      // Strictly redact on-device first so zero raw PII ever crosses the wire
      const buildClean = (
        sample: typeof standardSample,
        customLabel: string,
        extrasUsd: number
      ) => {
        const redacted = applyRedactions(sample.content, buildTwoLayerRedactions(sample.content));
        const facts = extractLeaseFacts(redacted, sample.defaultRegion, 'en');
        const report = analyzeFactsLocally(facts);
        return buildSavedLeaseFromReport(report, customLabel, extrasUsd);
      };

      const lease1 = buildClean(hiddenFeesSample, 'Apex Loft (Hidden Fees Sample)', 145);
      const lease2 = buildClean(standardSample, 'Harborview 1BR (Standard Sample)', 45);

      await saveLeaseToVault(user, lease1);
      await saveLeaseToVault(user, lease2);
      await loadVaultData(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample comparison.');
    } finally {
      setSeedingSamples(false);
    }
  };

  const handleDeleteLease = async (leaseId: string) => {
    if (!user) return;
    try {
      await deleteLeaseFromVault(user, leaseId);
      setLeases((prev) => prev.filter((l) => l.id !== leaseId));
      if (renamingLeaseId === leaseId) {
        setRenamingLeaseId(null);
        setRenameDraft('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove saved lease.');
    }
  };

  const handleStartRename = (lease: SavedAnonymizedLease) => {
    setError('');
    setRenamingLeaseId(lease.id);
    setRenameDraft(lease.label);
  };

  const handleSaveRename = async (leaseId: string) => {
    if (!user) return;
    const clean = renameDraft.trim().slice(0, 80);
    if (clean.length < 2) {
      setError('Lease nickname must be at least 2 characters.');
      return;
    }
    setSavingRename(true);
    setError('');
    try {
      const res = await updateSavedLeaseInVault(user, leaseId, { label: clean });
      setLeases((prev) => prev.map((l) => (l.id === leaseId ? res.lease : l)));
      setRenamingLeaseId(null);
      setRenameDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rename saved lease.');
    } finally {
      setSavingRename(false);
    }
  };

  const handleGenerateBrief = async () => {
    if (!user || !effectiveActiveLease) return;
    setLoadingBrief(true);
    setBriefError('');
    setCopiedBriefEmail(false);
    try {
      const res = await requestNegotiationBrief(effectiveActiveLease, annualIncreasePct);
      setBrief(res.brief);
      recordAiDiagnostic({
        eventType: 'negotiation_brief_completed',
        source: 'IN_CLOUD',
        errorCategory: 'none',
      });
      const cacheKey = `v3:${effectiveActiveLease.id}:${annualIncreasePct}:${effectiveActiveLease.monthlyExtras}`;
      briefCacheRef.current.set(cacheKey, res.brief);
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : '';
      recordAiDiagnostic({
        eventType: 'negotiation_brief_failed',
        source: 'NOT_APPLICABLE',
        errorCategory: message.includes('offline')
          ? 'offline'
          : message.includes('app check') || message.includes('appcheck')
          ? 'app_check'
          : message.includes('429') || message.includes('quota')
          ? 'quota'
          : message.includes('model') || message.includes('gemini')
          ? 'model'
          : 'unknown',
      });
      setBriefError(
        err instanceof Error
          ? err.message
          : 'Unable to generate the Firebase AI Logic brief right now.'
      );
    } finally {
      setLoadingBrief(false);
    }
  };

  const handleDownloadNoticeIcs = () => {
    if (!effectiveActiveLease) return;
    const ics = buildNoticeCutoffIcs({
      leaseLabel: effectiveActiveLease.label,
      moveInDateIso,
      leaseTermMonths: effectiveActiveLease.leaseTermMonths,
      noticePeriodDays: effectiveActiveLease.noticePeriodDays,
      hasAutoRenewal: effectiveActiveLease.hasAutoRenewal,
    });
    if (!ics) return;

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `privlens-notice-cutoff-${moveInDateIso}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setIcsDownloaded(true);
    setTimeout(() => setIcsDownloaded(false), 2400);
  };

  const handleCopyBriefEmail = async () => {
    if (!brief || !effectiveActiveLease) return;
    const { subject, body } = buildNegotiationBriefLetter(brief, effectiveActiveLease.label);
    const full = `Subject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedBriefEmail(true);
      setTimeout(() => setCopiedBriefEmail(false), 2400);
    } catch {
      setBriefError('Clipboard permission blocked. Please copy directly from the talking points.');
    }
  };

  // =========================================================================
  // ACCOUNT-LOCKED GATE (Shown whenever user is not signed in)
  // =========================================================================
  if (!user) {
    return (
      <section className="relative bg-[#F7F7F7] min-h-[calc(100vh-80px)] py-16 md:py-20 overflow-hidden">
        <div className="hidden xl:block absolute left-10 top-24 w-24 h-24 opacity-80">
          <ReactiveFloatObject kind="keys" direction="left" label="Member apartment keys" />
        </div>
        <div className="hidden xl:block absolute right-10 bottom-20 w-24 h-24 opacity-80">
          <ReactiveFloatObject kind="shieldWatch" direction="right" label="Zero-PII vault shield" />
        </div>

        <div className="mx-auto max-w-[1040px] px-6 space-y-10">
          {/* Primary Lock Card */}
          <div className="lemonade-card rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
            <div className="flex justify-center mb-5">
              <InsightSticker
                kind="vaultLock"
                size="lg"
                label="Account-locked Renter Insights Vault"
              />
            </div>

            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.09em] text-[#FF0083]">
              <Lock className="h-3.5 w-3.5" />
              Members-Only Renter Insights Vault
            </p>

            <h1 className="mt-2.5 font-editorial text-3xl sm:text-[38px] font-bold text-[#4A4A4A] leading-tight text-balance">
              Create a free account to unlock pictorial lease insights
            </h1>

            <p className="mt-3.5 text-[15px] leading-relaxed text-[#636363] max-w-xl mx-auto">
              Save strictly anonymized lease numbers across sessions, visualize true 12-month cash
              outlay, forecast 3-year rent renewals, compare two apartments side by side, and
              generate Gemini negotiation briefs.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onRequireAuth('signup')}
                data-testid="insights-create-account-btn"
                className="btn-magenta inline-flex items-center gap-2 cursor-pointer rounded-md px-6 py-3 text-xs font-extrabold uppercase tracking-[0.08em] whitespace-nowrap"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onRequireAuth('login')}
                data-testid="insights-login-btn"
                className="inline-flex items-center gap-2 cursor-pointer rounded-md border border-black/[0.14] bg-white px-5 py-3 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap"
              >
                Log In
              </button>
            </div>

            <p className="mt-5 text-xs text-[#7A7A7A]">
              Zero raw lease text stored · Only your approved anonymized numbers sync to your account.
            </p>
          </div>

          {/* 3-Card Pictorial Preview of What Unlocks Inside */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                sticker: 'piggyBank' as const,
                title: 'True 12-Month Cost Donut',
                desc: 'See base rent, upfront deposit, mandatory add-on fees, and Day-1 move-in cash against your monthly budget.',
              },
              {
                sticker: 'trendChart' as const,
                title: '3-Year Rent & Notice Forecast',
                desc: 'Project Year 1 to Year 3 rent under conservative or steep increases, plus an auto-renewal cutoff bar.',
              },
              {
                sticker: 'balanceScale' as const,
                title: 'Compare 2 Leases + AI Brief',
                desc: 'Put two apartments head-to-head on real cost & risk flags, and run cached Gemini negotiation tips.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="lemonade-card rounded-2xl p-6 flex flex-col items-start gap-3"
              >
                <InsightSticker kind={item.sticker} size="md" label={item.title} />
                <h2 className="font-editorial text-lg font-bold text-[#4A4A4A]">{item.title}</h2>
                <p className="text-sm leading-relaxed text-[#636363]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // UNLOCKED MEMBER DASHBOARD
  // =========================================================================
  return (
    <div className="relative bg-[#F7F7F7] min-h-[calc(100vh-80px)] pb-16 overflow-hidden">
      {/* Top White Header Strip */}
      <div className="bg-white border-b border-black/[0.06] py-7">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#0B9E83]">
              Renter Insights Vault · Zero-Raw-PII Account Sync
            </p>
            <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#4A4A4A]">
              Your lease numbers, visualized
            </h1>
            <p className="mt-1.5 text-xs text-[#7A7A7A]">
              <span>Signed in as {user.displayName}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{leases.length} saved anonymized {leases.length === 1 ? 'lease' : 'leases'}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>
                {storageMode === 'neon_postgres' ? 'Cloud Vault synced' : 'Zero-raw-PII vault'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            {leases.length > 0 && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-black/[0.12] bg-white px-3.5 py-2 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Summary
              </button>
            )}
            {leases.length < 2 && (
              <button
                type="button"
                disabled={seedingSamples}
                onClick={handleLoadSamplePair}
                data-testid="load-sample-pair-btn"
                className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-[#14D8B4] bg-[#F4FEFA] px-3.5 py-2 text-xs font-bold text-[#0B9E83] hover:bg-[#E7FBF4] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {seedingSamples ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Load 2 Sample Leases
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/lease-check')}
              className="btn-magenta inline-flex items-center gap-1.5 cursor-pointer rounded-md px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] whitespace-nowrap"
            >
              + Check New Lease
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 pt-8 space-y-8">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Personal Budget & Forecast Controls */}
        <div className="lemonade-card rounded-2xl p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            <div>
              <label htmlFor="target-budget" className="block text-xs font-bold text-[#4A4A4A] mb-1.5">
                Target monthly budget ({activeLease?.currencySymbol || '$'})
              </label>
              <input
                id="target-budget"
                type="number"
                min={0}
                max={100000}
                step={50}
                value={monthlyBudgetInput}
                onChange={(e) => setMonthlyBudgetInput(e.target.value)}
                className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2 text-sm font-mono font-semibold text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="annual-increase" className="flex items-center justify-between text-xs font-bold text-[#4A4A4A] mb-1.5">
                <span>Renewal increase assumption</span>
                <span className="font-mono text-[#FF0083] tabular-nums">{annualIncreasePct}% / yr</span>
              </label>
              <input
                id="annual-increase"
                type="range"
                min={0}
                max={15}
                step={1}
                value={annualIncreasePct}
                onChange={(e) => setAnnualIncreasePct(Number(e.target.value))}
                className="w-full accent-[#FF0083] cursor-pointer mt-2"
              />
            </div>

            <div>
              <label htmlFor="monthly-extras" className="flex items-center justify-between text-xs font-bold text-[#4A4A4A] mb-1.5">
                <span>Monthly add-ons (parking/pet/trash)</span>
                <span className="font-mono text-[#4A4A4A] tabular-nums">
                  {formatMoney(monthlyExtrasOverride, activeLease?.currencySymbol || '$')}
                </span>
              </label>
              <input
                id="monthly-extras"
                type="number"
                min={0}
                max={5000}
                step={10}
                value={monthlyExtrasOverride}
                onChange={(e) => setMonthlyExtrasOverride(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-black/[0.14] bg-white px-3.5 py-2 text-sm font-mono font-semibold text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={savingPrefs}
            onClick={handleSavePreferences}
            className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md border border-black/[0.14] bg-white px-4 py-2.5 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap shrink-0"
          >
            {prefsSavedNotice ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#0B9E83]" />
                Saved to Profile
              </>
            ) : savingPrefs ? (
              'Saving...'
            ) : (
              'Save Profile Preferences'
            )}
          </button>
        </div>

        {/* Loading Skeleton */}
        {loading && leases.length === 0 && (
          <div className="lemonade-card rounded-2xl p-10 text-center text-sm text-[#7A7A7A]">
            Loading your saved anonymized leases...
          </div>
        )}

        {/* Empty State */}
        {!loading && leases.length === 0 && (
          <div className="lemonade-card rounded-2xl p-10 sm:p-12 text-center space-y-4">
            <div className="flex justify-center">
              <InsightSticker kind="piggyBank" size="lg" label="Empty renter insights vault" />
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#4A4A4A]">
              No saved anonymized leases yet
            </h2>
            <p className="text-sm text-[#636363] max-w-lg mx-auto">
              Run any lease through Step 1 → Step 3 and click <strong>Save to Insights</strong>, or
              load two synthetic sample leases right now to explore all pictorial charts, 3-year
              predictions, and side-by-side comparisons.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={seedingSamples}
                onClick={handleLoadSamplePair}
                className="btn-magenta inline-flex items-center gap-2 cursor-pointer rounded-md px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.07em] whitespace-nowrap"
              >
                {seedingSamples ? 'Loading samples...' : 'Load 2 Sample Leases'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/lease-check')}
                className="inline-flex items-center gap-2 cursor-pointer rounded-md border border-black/[0.14] bg-white px-5 py-2.5 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] whitespace-nowrap"
              >
                Analyze My Own Lease
              </button>
            </div>
          </div>
        )}

        {/* Saved Lease Selector Bar */}
        {leases.length > 0 && activeLease && costBreakdown && renewalForecast && (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-[#7A7A7A] mr-1">Inspecting lease:</span>
              {leases.map((lease) => {
                const active = lease.id === activeLease.id;
                const isRenaming = renamingLeaseId === lease.id;

                if (isRenaming) {
                  return (
                    <form
                      key={lease.id}
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSaveRename(lease.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#FF0083] bg-white px-2 py-1"
                    >
                      <label htmlFor={`rename-lease-${lease.id}`} className="sr-only">
                        Rename saved lease
                      </label>
                      <input
                        id={`rename-lease-${lease.id}`}
                        type="text"
                        autoFocus
                        maxLength={80}
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setRenamingLeaseId(null);
                            setRenameDraft('');
                          }
                        }}
                        placeholder="e.g. Sunny 2BR Apt"
                        className="w-40 text-xs font-semibold text-[#4A4A4A] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={savingRename}
                        aria-label="Save lease nickname"
                        className="cursor-pointer rounded p-1 text-[#0B9E83] hover:bg-[#E7FBF4] disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingLeaseId(null);
                          setRenameDraft('');
                        }}
                        aria-label="Cancel rename"
                        className="cursor-pointer rounded p-1 text-[#8C8C8C] hover:text-[#4A4A4A]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  );
                }

                return (
                  <div
                    key={lease.id}
                    className={`inline-flex items-center rounded-md border transition-colors ${
                      active
                        ? 'border-[#FF0083] bg-[#FFF7FB]'
                        : 'border-black/[0.1] bg-white hover:border-[#4A4A4A]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLeaseId(lease.id)}
                      className={`cursor-pointer px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                        active ? 'text-[#FF0083]' : 'text-[#4A4A4A]'
                      }`}
                    >
                      {lease.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartRename(lease)}
                      aria-label={`Rename ${lease.label}`}
                      className="cursor-pointer px-1.5 py-1.5 text-[#9A9A9A] hover:text-[#4A4A4A]"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLease(lease.id)}
                      aria-label={`Remove ${lease.label}`}
                      className="cursor-pointer pr-2.5 pl-1 py-1.5 text-[#9A9A9A] hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* 1. True First-Term Cost Breakdown Card */}
            <section className="lemonade-card rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-5">
                <div>
                  <p className="text-xs font-bold text-[#FF0083]">01. True Cashflow Breakdown</p>
                  <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-bold text-[#4A4A4A]">
                    What {activeLease.label} really costs upfront &amp; over {activeLease.leaseTermMonths} months
                  </h2>
                  <p className="mt-1 text-sm text-[#636363]">
                    Calculated strictly from your extracted rent, security deposit, and recurring
                    monthly add-ons — zero guesswork.
                  </p>
                </div>
                <InsightSticker kind="piggyBank" size="md" label="True monthly & annual cost" />
              </div>

              <CostBreakdownVisual breakdown={costBreakdown} />

              {/* Roommate Split Strip */}
              <div className="rounded-xl border border-black/[0.07] bg-[#FAFAFA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-[#FF0083] shrink-0" />
                  <span className="text-xs font-bold text-[#4A4A4A]">Split with roommates:</span>
                  <div className="inline-flex items-center gap-1" role="group" aria-label="Roommate split count">
                    {[1, 2, 3, 4].map((count) => (
                      <button
                        key={count}
                        type="button"
                        data-testid={`roommate-split-${count}`}
                        onClick={() => setRoommateCount(count)}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                          roommateCount === count
                            ? 'bg-[#FF0083] text-white'
                            : 'bg-white border border-black/[0.12] text-[#4A4A4A] hover:border-[#4A4A4A]'
                        }`}
                      >
                        {count === 1 ? 'Solo' : `${count}x`}
                      </button>
                    ))}
                  </div>
                </div>

                {roommateSplit && roommateCount > 1 && (
                  <div
                    data-testid="roommate-split-summary"
                    className="flex flex-wrap items-center gap-4 text-xs text-[#4A4A4A]"
                  >
                    <span>
                      Per person monthly:{' '}
                      <strong className="font-mono text-[#FF0083] tabular-nums">
                        {formatMoney(roommateSplit.perPersonMonthly, costBreakdown.currencySymbol)}/mo
                      </strong>
                    </span>
                    <span>
                      Day-1 move-in share:{' '}
                      <strong className="font-mono text-[#0B9E83] tabular-nums">
                        {formatMoney(roommateSplit.perPersonDayOneCash, costBreakdown.currencySymbol)}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* 2. 3-Year Rent & Renewal Prediction Curve */}
            <section className="lemonade-card rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-5">
                <div>
                  <p className="text-xs font-bold text-[#0B9E83]">02. Multi-Year Prediction &amp; Cutoff</p>
                  <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-bold text-[#4A4A4A]">
                    3-year rent renewal curve &amp; non-renewal deadline
                  </h2>
                  <p className="mt-1 text-sm text-[#636363]">
                    Adjust the annual increase slider above to stress-test staying 3 years, and note
                    the exact cutoff day so auto-renewal never catches you off guard.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <InsightSticker kind="trendChart" size="sm" label="3-year rent forecast" />
                  <InsightSticker kind="calendarBell" size="sm" label="Non-renewal notice cutoff" />
                </div>
              </div>

              <RenewalForecastVisual forecast={renewalForecast} />

              {/* Calendar Reminder Bar (.ics export — 100% client-side) */}
              <div className="rounded-xl border border-[#14D8B4]/35 bg-[#F4FEFA] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="move-in-date" className="text-xs font-bold text-[#4A4A4A]">
                    Move-in date:
                  </label>
                  <input
                    id="move-in-date"
                    type="date"
                    value={moveInDateIso}
                    onChange={(e) => setMoveInDateIso(e.target.value)}
                    className="rounded-md border border-black/[0.14] bg-white px-2.5 py-1.5 text-xs font-mono font-semibold text-[#4A4A4A] focus:border-[#0B9E83] focus:outline-none"
                  />
                  {cutoffDates && (
                    <span className="text-xs text-[#4A4A4A]">
                      Written notice deadline:{' '}
                      <strong className="font-mono text-[#FF0083]">
                        {cutoffDates.noticeCutoffDate.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </strong>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadNoticeIcs}
                  data-testid="download-ics-btn"
                  className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md border border-[#0B9E83] bg-white px-3.5 py-2 text-xs font-bold text-[#0B9E83] hover:bg-[#E7FBF4] transition-colors whitespace-nowrap shrink-0"
                >
                  {icsDownloaded ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Calendar Alert Saved (.ics)
                    </>
                  ) : (
                    <>
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Add Cutoff Alert (.ics)
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* 3. Server-Side Gemini Negotiation Brief (2-Tier Neon Cached) */}
            <section className="lemonade-card rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.06] pb-5">
                <div className="flex items-start gap-4">
                  <InsightSticker kind="aiBrief" size="md" label="Gemini negotiation brief" />
                  <div>
                    <p className="text-xs font-bold text-[#FF0083]">
                      03. Gemini · Server-Cached Strategy
                    </p>
                    <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-bold text-[#4A4A4A]">
                      Personalized negotiation savings brief
                    </h2>
                    <p className="mt-1 text-sm text-[#636363]">
                      Runs server-side on strictly anonymized numbers only and caches identical
                      lease profiles in Neon for 24 hours.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loadingBrief}
                  onClick={handleGenerateBrief}
                  data-testid="generate-brief-btn"
                  className="btn-magenta inline-flex items-center justify-center gap-2 cursor-pointer rounded-md px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.07em] whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {loadingBrief ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      {brief ? 'Refresh Brief' : 'Generate Savings Brief'}
                    </>
                  )}
                </button>
              </div>

              {briefError && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-[#5C491A]"
                >
                  {briefError}
                </div>
              )}

              {brief && (
                <div className="space-y-5" data-testid="negotiation-brief-result">
                  <div className="rounded-xl bg-[#F4FEFA] border border-[#14D8B4]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#4A4A4A]">{brief.headline}</p>
                      <p className="text-xs text-[#636363]">
                        {brief.modelUsed}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {brief.cached
                          ? `Served from ${brief.cacheLayer === 'neon' ? 'Neon L2' : 'L1 memory'} cache`
                          : 'Freshly generated & cached'}
                      </p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="text-xs font-semibold text-[#0B9E83]">AI-estimated potential savings · 12 months</p>
                      <p className="text-2xl font-extrabold text-[#4A4A4A] font-mono tabular-nums">
                        {brief.estimatedAnnualSavings > 0
                          ? formatMoney(brief.estimatedAnnualSavings, brief.currencySymbol)
                          : 'Not estimated'}
                      </p>
                      <p className="text-[11px] text-[#636363]">
                        Conditional estimate; not guaranteed by the lease or landlord.
                      </p>
                    </div>
                  </div>

                  {brief.talkingPoints.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {brief.talkingPoints.map((tp, idx) => (
                        <div
                          key={`${tp.topic}-${idx}`}
                          className="rounded-xl border border-black/[0.08] bg-white p-4 space-y-2"
                        >
                          <p className="text-sm font-bold text-[#4A4A4A]">{tp.topic}</p>
                          <p className="text-xs text-[#7A7A7A]">
                            <strong className="text-[#4A4A4A]">Current:</strong> {tp.currentTerm}
                          </p>
                          <p className="text-xs text-[#4A4A4A]">
                            <strong className="text-[#FF0083]">Suggested ask:</strong> {tp.suggestedAsk}
                          </p>
                          <p className="text-xs text-[#0B9E83] font-bold">
                            Potential annual impact:{' '}
                            {tp.estimatedAnnualSavings > 0
                              ? formatMoney(tp.estimatedAnnualSavings, brief.currencySymbol)
                              : 'not estimated'}
                          </p>
                          <p className="text-xs text-[#0B9E83] font-semibold">{tp.potentialImpact}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#636363]">
                      <strong className="text-[#4A4A4A]">Renewal watch-out:</strong> {brief.renewalWatchout}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                      {(() => {
                        const letter = buildNegotiationBriefLetter(
                          brief,
                          (effectiveActiveLease ?? activeLease).label
                        );
                        return (
                          <a
                            href={buildMailtoHref(letter.subject, letter.body)}
                            className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md border border-black/[0.14] bg-white px-3 py-2 text-xs font-bold text-[#4A4A4A] hover:border-[#4A4A4A] transition-colors whitespace-nowrap shrink-0"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open in Mail App
                          </a>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={handleCopyBriefEmail}
                        data-testid="copy-brief-email-btn"
                        className="inline-flex items-center justify-center gap-1.5 cursor-pointer rounded-md border border-black/[0.14] bg-white px-3.5 py-2 text-xs font-bold text-[#4A4A4A] hover:border-[#FF0083] hover:text-[#FF0083] transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedBriefEmail ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0B9E83]" />
                            Landlord Email Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Negotiation Email
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="flex items-center gap-2 text-xs text-[#7A7A7A]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#14D8B4] shrink-0" />
                    {brief.disclaimer}
                  </p>
                </div>
              )}
            </section>

            {/* 4. Side-by-Side 2-Lease Comparison */}
            {leases.length >= 2 && secondaryLease && comparison && (
              <section className="lemonade-card rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-black/[0.06] pb-5">
                  <div className="flex items-start gap-4">
                    <InsightSticker kind="balanceScale" size="md" label="Compare two leases" />
                    <div>
                      <p className="text-xs font-bold text-[#0B9E83]">04. Head-to-Head Comparison</p>
                      <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-bold text-[#4A4A4A]">
                        Compare two apartments side by side
                      </h2>
                      <p className="mt-1 text-sm text-[#636363]">
                        Weigh true cash outlay, Day-1 move-in cash, and high-attention risk flags
                        before deciding where to sign.
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <label htmlFor="compare-lease-select" className="block text-xs font-bold text-[#4A4A4A] mb-1">
                      Compare {activeLease.label} against:
                    </label>
                    <select
                      id="compare-lease-select"
                      value={secondaryLease.id}
                      onChange={(e) => setCompareLeaseId(e.target.value)}
                      className="rounded-lg border border-black/[0.14] bg-white px-3 py-2 text-xs font-semibold text-[#4A4A4A] focus:border-[#FF0083] focus:outline-none"
                    >
                      {leases
                        .filter((l) => l.id !== activeLease.id)
                        .map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.label}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <LeaseCompareVisual comparison={comparison} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
