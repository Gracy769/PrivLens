import type { AnonymizedLeaseFacts, LanguageCode, RegionCode } from '../types/lease';

export interface MonthlyExtraFee {
  id: string;
  label: string;
  monthlyAmount: number;
}

export interface SavedAnonymizedLease {
  id: string;
  userId?: string;
  label: string;
  region: RegionCode;
  currencySymbol: string;
  monthlyRent: number;
  securityDeposit: number;
  monthlyExtras: number;
  extraItems?: MonthlyExtraFee[];
  leaseTermMonths: number;
  noticePeriodDays: number;
  lateFeePercent: number;
  hasAutoRenewal: boolean;
  flagCount: number;
  highFlagCount: number;
  facts: AnonymizedLeaseFacts;
  createdAt: string;
}

export interface RenterProfile {
  userId: string;
  displayName: string;
  preferredLanguage: LanguageCode;
  preferredRegion: RegionCode;
  preferredCurrency: string;
  targetMonthlyBudget: number;
  defaultAnnualIncreasePct: number;
  updatedAt: string;
}

export interface CostBreakdown {
  currencySymbol: string;
  baseMonthlyRent: number;
  monthlyExtras: number;
  effectiveMonthlyCost: number;
  securityDeposit: number;
  dayOneMoveInCash: number;
  annualBaseRent: number;
  annualExtras: number;
  annualTotalOutlay: number;
  oneLateFeeRisk: number;
  shares: {
    baseRentPct: number;
    extrasPct: number;
    depositPct: number;
  };
  budgetDeltaMonthly: number | null;
}

export interface YearlyProjectionPoint {
  year: number;
  label: string;
  conservativeMonthly: number;
  selectedMonthly: number;
  steepMonthly: number;
  selectedAnnualTotal: number;
  cumulativeSelected: number;
}

export interface RenewalForecast {
  currencySymbol: string;
  selectedAnnualIncreasePct: number;
  points: YearlyProjectionPoint[];
  threeYearSelectedTotal: number;
  threeYearExtraOverFlat: number;
  noticeDeadlineDay: number | null;
  noticePeriodDays: number;
  leaseTermDays: number;
  hasAutoRenewal: boolean;
}

export interface LeaseComparisonResult {
  leaseA: SavedAnonymizedLease;
  leaseB: SavedAnonymizedLease;
  costA: CostBreakdown;
  costB: CostBreakdown;
  twelveMonthDiff: number; // positive means B costs more than A
  moveInDiff: number;
  lowerCostWinnerId: string | 'tie';
  lowerRiskWinnerId: string | 'tie';
  annualSavingsIfChoosingLowerCost: number;
}

export interface NegotiationBrief {
  headline: string;
  estimatedAnnualSavings: number;
  currencySymbol: string;
  talkingPoints: NegotiationTalkingPoint[];
  renewalWatchout: string;
  disclaimer: string;
  modelUsed: string;
  cached: boolean;
  cacheLayer: 'memory' | 'neon' | 'live';
}

export interface NegotiationTalkingPoint {
  topic: string;
  currentTerm: string;
  suggestedAsk: string;
  potentialImpact: string;
  estimatedAnnualSavings: number;
}

export const UNQUANTIFIED_NEGOTIATION_IMPACT =
  'Any savings depend on what the landlord accepts; the amount cannot be determined from the lease alone.';

/** Remove unsupported arithmetic from model-written impact prose. */
export function sanitizeNegotiationImpactText(value: string): string {
  const text = value.trim();
  if (!text || /\d/.test(text)) return UNQUANTIFIED_NEGOTIATION_IMPACT;
  return text;
}

/**
 * Clamp model estimates to a defensible annual cost ceiling and derive the
 * headline total from the displayed talking points, so they cannot disagree.
 */
export function normalizeNegotiationSavings(
  points: NegotiationTalkingPoint[],
  maxAnnualSavings: number
): { talkingPoints: NegotiationTalkingPoint[]; estimatedAnnualSavings: number } {
  const cap = Number.isFinite(maxAnnualSavings)
    ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(maxAnnualSavings)))
    : 0;
  const requested = points.map((point) => {
    const amount = Number(point.estimatedAnnualSavings);
    return Number.isFinite(amount) ? Math.min(cap, Math.max(0, Math.round(amount))) : 0;
  });
  const requestedTotal = requested.reduce((sum, amount) => sum + amount, 0);

  let normalized = requested;
  if (requestedTotal > cap && requestedTotal > 0) {
    const exact = requested.map((amount) => (amount / requestedTotal) * cap);
    normalized = exact.map(Math.floor);
    let remainder = cap - normalized.reduce((sum, amount) => sum + amount, 0);
    const remainderOrder = exact
      .map((amount, index) => ({ index, fraction: amount - Math.floor(amount) }))
      .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
    for (let index = 0; remainder > 0; index += 1, remainder -= 1) {
      normalized[remainderOrder[index % remainderOrder.length].index] += 1;
    }
  }

  const talkingPoints = points.map((point, index) => ({
    ...point,
    estimatedAnnualSavings: normalized[index] ?? 0,
  }));
  return {
    talkingPoints,
    estimatedAnnualSavings: normalized.reduce((sum, amount) => sum + amount, 0),
  };
}

/**
 * Extracts explicit recurring add-on fees (amenity, trash, parking, pet, admin)
 * from already-redacted lease excerpts when mentioned with a currency amount.
 */
export function extractMandatoryExtrasFromFacts(facts: AnonymizedLeaseFacts): MonthlyExtraFee[] {
  const combined = facts.anonymizedClauses.map((c) => c.redactedExcerpt).join(' ');
  const patterns: Array<{ id: string; label: string; regex: RegExp }> = [
    {
      id: 'amenity',
      label: 'Amenity / Building Fee',
      regex: /(?:amenity|building|facility|tech)\s+fee[^.]{0,35}?(?:CA\$|US\$|[$£€])\s*([\d,]+)/i,
    },
    {
      id: 'trash',
      label: 'Trash / Valet Service',
      regex: /(?:trash|valet|waste)\s+(?:fee|service|charge)[^.]{0,35}?(?:CA\$|US\$|[$£€])\s*([\d,]+)/i,
    },
    {
      id: 'parking',
      label: 'Parking Space',
      regex: /parking(?:\s+fee|\s+space)?[^.]{0,35}?(?:CA\$|US\$|[$£€])\s*([\d,]+)/i,
    },
    {
      id: 'pet',
      label: 'Monthly Pet Rent',
      regex: /pet\s+(?:rent|fee)[^.]{0,35}?(?:CA\$|US\$|[$£€])\s*([\d,]+)/i,
    },
    {
      id: 'utility',
      label: 'Flat Utility Charge',
      regex: /(?:water|utility|utilities)\s+(?:fee|charge)[^.]{0,35}?(?:CA\$|US\$|[$£€])\s*([\d,]+)/i,
    },
  ];

  const extras: MonthlyExtraFee[] = [];
  for (const p of patterns) {
    const m = combined.match(p.regex);
    if (m?.[1]) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0 && val <= 1500) {
        extras.push({ id: p.id, label: p.label, monthlyAmount: val });
      }
    }
  }
  return extras;
}

export function computeCostBreakdown(
  lease: Pick<
    SavedAnonymizedLease,
    'currencySymbol' | 'monthlyRent' | 'securityDeposit' | 'monthlyExtras' | 'leaseTermMonths' | 'lateFeePercent'
  >,
  targetMonthlyBudget?: number | null
): CostBreakdown {
  const cur = lease.currencySymbol || '$';
  const baseMonthlyRent = Math.max(0, Math.round(lease.monthlyRent || 0));
  const monthlyExtras = Math.max(0, Math.round(lease.monthlyExtras || 0));
  const securityDeposit = Math.max(0, Math.round(lease.securityDeposit || 0));
  const term = Math.max(1, Math.min(36, Math.round(lease.leaseTermMonths || 12)));

  const effectiveMonthlyCost = baseMonthlyRent + monthlyExtras;
  const dayOneMoveInCash = effectiveMonthlyCost + securityDeposit;
  const annualBaseRent = baseMonthlyRent * term;
  const annualExtras = monthlyExtras * term;
  const annualTotalOutlay = annualBaseRent + annualExtras + securityDeposit;
  const latePct = Math.max(0, lease.lateFeePercent || 0);
  const oneLateFeeRisk = Math.round((baseMonthlyRent * latePct) / 100);

  const safeTotal = annualTotalOutlay > 0 ? annualTotalOutlay : 1;
  const baseRentPct = Math.round((annualBaseRent / safeTotal) * 100);
  const extrasPct = Math.round((annualExtras / safeTotal) * 100);
  const depositPct = Math.max(0, 100 - baseRentPct - extrasPct);

  const budgetDeltaMonthly =
    typeof targetMonthlyBudget === 'number' && targetMonthlyBudget > 0
      ? effectiveMonthlyCost - Math.round(targetMonthlyBudget)
      : null;

  return {
    currencySymbol: cur,
    baseMonthlyRent,
    monthlyExtras,
    effectiveMonthlyCost,
    securityDeposit,
    dayOneMoveInCash,
    annualBaseRent,
    annualExtras,
    annualTotalOutlay,
    oneLateFeeRisk,
    shares: {
      baseRentPct,
      extrasPct,
      depositPct,
    },
    budgetDeltaMonthly,
  };
}

export function computeRenewalForecast(
  lease: Pick<
    SavedAnonymizedLease,
    'currencySymbol' | 'monthlyRent' | 'monthlyExtras' | 'leaseTermMonths' | 'noticePeriodDays' | 'hasAutoRenewal'
  >,
  selectedAnnualIncreasePct = 5
): RenewalForecast {
  const cur = lease.currencySymbol || '$';
  const clampedPct = Math.max(0, Math.min(20, Number(selectedAnnualIncreasePct) || 0));
  const baseMonthly = Math.max(0, Math.round((lease.monthlyRent || 0) + (lease.monthlyExtras || 0)));

  const conservativeRate = 0.03;
  const selectedRate = clampedPct / 100;
  const steepRate = Math.max(0.08, selectedRate + 0.03);

  const points: YearlyProjectionPoint[] = [];
  let cumulativeSelected = 0;

  for (let yr = 1; yr <= 3; yr += 1) {
    const exp = yr - 1;
    const conservativeMonthly = Math.round(baseMonthly * Math.pow(1 + conservativeRate, exp));
    const selectedMonthly = Math.round(baseMonthly * Math.pow(1 + selectedRate, exp));
    const steepMonthly = Math.round(baseMonthly * Math.pow(1 + steepRate, exp));
    const selectedAnnualTotal = selectedMonthly * 12;
    cumulativeSelected += selectedAnnualTotal;

    points.push({
      year: yr,
      label: `Year ${yr}`,
      conservativeMonthly,
      selectedMonthly,
      steepMonthly,
      selectedAnnualTotal,
      cumulativeSelected,
    });
  }

  const flatThreeYear = baseMonthly * 36;
  const threeYearSelectedTotal = cumulativeSelected;
  const threeYearExtraOverFlat = Math.max(0, threeYearSelectedTotal - flatThreeYear);

  const termMonths = Math.max(1, Math.round(lease.leaseTermMonths || 12));
  const leaseTermDays = termMonths * 30;
  const noticePeriodDays = Math.max(0, Math.round(lease.noticePeriodDays || 30));
  const noticeDeadlineDay =
    noticePeriodDays > 0 && noticePeriodDays < leaseTermDays
      ? leaseTermDays - noticePeriodDays
      : null;

  return {
    currencySymbol: cur,
    selectedAnnualIncreasePct: clampedPct,
    points,
    threeYearSelectedTotal,
    threeYearExtraOverFlat,
    noticeDeadlineDay,
    noticePeriodDays,
    leaseTermDays,
    hasAutoRenewal: Boolean(lease.hasAutoRenewal),
  };
}

export function compareTwoLeases(
  leaseA: SavedAnonymizedLease,
  leaseB: SavedAnonymizedLease
): LeaseComparisonResult {
  const costA = computeCostBreakdown(leaseA);
  const costB = computeCostBreakdown(leaseB);

  const twelveMonthDiff = costB.annualTotalOutlay - costA.annualTotalOutlay;
  const moveInDiff = costB.dayOneMoveInCash - costA.dayOneMoveInCash;

  const lowerCostWinnerId =
    twelveMonthDiff === 0 ? 'tie' : twelveMonthDiff > 0 ? leaseA.id : leaseB.id;

  const riskScoreA = leaseA.highFlagCount * 3 + leaseA.flagCount;
  const riskScoreB = leaseB.highFlagCount * 3 + leaseB.flagCount;
  const lowerRiskWinnerId =
    riskScoreA === riskScoreB ? 'tie' : riskScoreA < riskScoreB ? leaseA.id : leaseB.id;

  return {
    leaseA,
    leaseB,
    costA,
    costB,
    twelveMonthDiff,
    moveInDiff,
    lowerCostWinnerId,
    lowerRiskWinnerId,
    annualSavingsIfChoosingLowerCost: Math.abs(twelveMonthDiff),
  };
}

export function formatMoney(amount: number, currencySymbol = '$'): string {
  return `${currencySymbol}${Math.round(amount).toLocaleString()}`;
}

export interface RoommateSplitResult {
  roommateCount: number;
  perPersonMonthly: number;
  perPersonDayOneCash: number;
  perPersonAnnualOutlay: number;
  perPersonLateFeeRisk: number;
}

export function splitBreakdownByRoommates(
  breakdown: CostBreakdown,
  roommateCount: number
): RoommateSplitResult {
  const count = Math.max(1, Math.min(6, Math.round(roommateCount || 1)));
  return {
    roommateCount: count,
    perPersonMonthly: Math.round(breakdown.effectiveMonthlyCost / count),
    perPersonDayOneCash: Math.round(breakdown.dayOneMoveInCash / count),
    perPersonAnnualOutlay: Math.round(breakdown.annualTotalOutlay / count),
    perPersonLateFeeRisk: Math.round(breakdown.oneLateFeeRisk / count),
  };
}

export function computeNoticeCutoffDate(
  moveInDateIso: string,
  leaseTermMonths: number,
  noticePeriodDays: number
): { leaseEndDate: Date; noticeCutoffDate: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(moveInDateIso)) return null;
  const [y, m, d] = moveInDateIso.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(start.getTime())) return null;

  const months = Math.max(1, Math.min(36, Math.round(leaseTermMonths || 12)));
  const end = new Date(Date.UTC(y, m - 1 + months, d));
  const noticeDays = Math.max(0, Math.min(180, Math.round(noticePeriodDays || 30)));
  const cutoff = new Date(end.getTime() - noticeDays * 24 * 60 * 60 * 1000);
  return { leaseEndDate: end, noticeCutoffDate: cutoff };
}

function formatIcsDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildNoticeCutoffIcs(params: {
  leaseLabel: string;
  moveInDateIso: string;
  leaseTermMonths: number;
  noticePeriodDays: number;
  hasAutoRenewal: boolean;
}): string | null {
  const dates = computeNoticeCutoffDate(
    params.moveInDateIso,
    params.leaseTermMonths,
    params.noticePeriodDays
  );
  if (!dates) return null;

  const { leaseEndDate, noticeCutoffDate } = dates;
  const nextDay = new Date(noticeCutoffDate.getTime() + 24 * 60 * 60 * 1000);
  const cleanLabel = params.leaseLabel.trim().slice(0, 80) || 'Apartment Lease';
  const summary = `PrivLens: Written Lease Notice Cutoff — ${cleanLabel}`;
  const description = params.hasAutoRenewal
    ? `Auto-renewal protection reminder: submit written non-renewal notice at least ${params.noticePeriodDays} days before your lease ends (${formatIcsDateUtc(leaseEndDate)}). General informational reminder from PrivLens.`
    : `Lease notice window reminder: notify your landlord in writing at least ${params.noticePeriodDays} days before your lease ends (${formatIcsDateUtc(leaseEndDate)}). General informational reminder from PrivLens.`;

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `privlens-notice-${formatIcsDateUtc(noticeCutoffDate)}-${cleanLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 24)}@privlens.app`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PrivLens//Renter Insights Vault//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${formatIcsDateUtc(noticeCutoffDate)}`,
    `DTEND;VALUE=DATE:${formatIcsDateUtc(nextDay)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P7D',
    `DESCRIPTION:${escapeIcsText(`7 days until lease notice cutoff for ${cleanLabel}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildNegotiationBriefLetter(
  brief: NegotiationBrief,
  leaseLabel: string
): { subject: string; body: string } {
  const cleanLabel = leaseLabel.trim().slice(0, 80) || 'Apartment Lease';
  const subject = `Questions Before Signing — ${cleanLabel}`;
  const bullets = brief.talkingPoints
    .map(
      (tp, i) =>
        `${i + 1}. ${tp.topic} (${tp.currentTerm}): ${tp.suggestedAsk}`
    )
    .join('\n');

  const body = [
    'Hello [Landlord / Property Manager Name],',
    '',
    `Thank you for sharing the lease agreement for ${cleanLabel}. I am excited about the unit and hope to finalize everything smoothly.`,
    '',
    'Before signing, could we clarify or confirm the following items in writing?',
    '',
    bullets || '1. Confirming all recurring monthly charges and move-out deposit return timelines.',
    '',
    `Additionally, regarding renewal timing: ${brief.renewalWatchout}`,
    '',
    'Thank you for your time and help — I look forward to your reply.',
    '',
    'Best regards,',
    '[Your Name]',
  ].join('\n');

  return { subject, body };
}
