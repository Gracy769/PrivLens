export type LanguageCode = 'en' | 'es' | 'fr';

export type RegionCode =
  | 'general'
  | 'california'
  | 'new_york'
  | 'texas'
  | 'ontario'
  | 'uk';

export type PiiCategory =
  | 'NAME'
  | 'SSN'
  | 'PHONE'
  | 'EMAIL'
  | 'ADDRESS'
  | 'ACCOUNT'
  | 'ZIP'
  | 'CUSTOM';

export type RedactionSource = 'nano' | 'regex' | 'manual';

export interface RedactionSpan {
  id: string;
  start: number;
  end: number;
  original: string;
  token: string;
  category: PiiCategory;
  source: RedactionSource;
  active: boolean;
}

export interface LeaseClauseSnippet {
  sectionRef: string;
  category: string;
  redactedExcerpt: string;
}

export interface AnonymizedLeaseFacts {
  documentType: 'residential_rental_lease';
  region: RegionCode;
  language: LanguageCode;
  currencySymbol?: string;
  monthlyRentUsd: number | null;
  securityDepositUsd: number | null;
  depositToRentRatio: number | null;
  leaseTermMonths: number | null;
  noticePeriodDays: number | null;
  lateFeeDescription: string | null;
  lateFeePercentEstimate: number | null;
  gracePeriodDays: number | null;
  landlordEntryNoticeHours: number | null;
  hasAutoRenewal: boolean;
  hasNonRefundableFeeOrDeposit: boolean;
  hasRepairWaiver: boolean;
  hasUnilateralEntry: boolean;
  hasStrictNoSublet: boolean;
  hasJointSeveralLiability: boolean;
  hasEarlyTerminationPenalty: boolean;
  detectedClauseCategories: string[];
  anonymizedClauses: LeaseClauseSnippet[];
}

export type FlagSeverity = 'high' | 'clarify' | 'standard';

export interface LeaseCheckFlag {
  id: string;
  severity: FlagSeverity;
  category: string;
  title: string;
  plainLanguage: string;
  quotedClause: string;
  sectionRef: string;
  typicalComparison: string;
  questionForLandlord: string;
}

export type InferenceOrigin = 'ON_DEVICE' | 'IN_CLOUD' | 'LOCAL_FALLBACK';

export interface AnalysisReport {
  id: string;
  flags: LeaseCheckFlag[];
  summary: string;
  facts: AnonymizedLeaseFacts;
  stage1Source: InferenceOrigin;
  stage2Source: InferenceOrigin;
  modelUsed: string;
  generatedAt: string;
  disclaimer: string;
  fallbackReason?: 'offline' | 'cloud_unavailable' | 'firebase_unconfigured' | 'app_check_unconfigured' | 'local_only' | 'safety_gate';
  diagnosticErrorCategory?: 'offline' | 'app_check' | 'quota' | 'model' | 'unknown';
}

export interface LeakAuditResult {
  passed: boolean;
  potentialLeaks: string[];
  payloadBytes: number;
}

export interface SampleLease {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  description: string;
  defaultRegion: RegionCode;
  content: string;
}

export interface HybridCapabilities {
  chromePromptApiAvailable: boolean;
  nanoStatus: 'available' | 'downloadable' | 'downloading' | 'unavailable';
  downloadProgress: number | null;
  firebaseConfigured: boolean;
  appCheckConfigured: boolean;
  isOffline: boolean;
}
