import { getFirebaseAuthInstance, type AuthUser } from './authService';
import { generateNegotiationBriefWithFirebaseAI } from './hybridAiService';
import type { AnalysisReport } from '../types/lease';
import {
  extractMandatoryExtrasFromFacts,
  type NegotiationBrief,
  type RenterProfile,
  type SavedAnonymizedLease,
} from './insightsMath';

// Bearer session token is kept strictly in JS memory (never persisted to localStorage)
let memorySessionToken: string | null = null;
let memorySessionUid: string | null = null;

export function clearBackendSession(): void {
  memorySessionToken = null;
  memorySessionUid = null;
}

export interface AiDiagnosticEvent {
  eventType:
    | 'analysis_completed'
    | 'analysis_fallback'
    | 'negotiation_brief_completed'
    | 'negotiation_brief_failed';
  source: 'ON_DEVICE' | 'IN_CLOUD' | 'LOCAL_FALLBACK' | 'NOT_APPLICABLE';
  errorCategory: 'none' | 'offline' | 'app_check' | 'quota' | 'model' | 'unknown';
}

export interface AiDiagnosticRow {
  event_date: string;
  event_type: string;
  inference_source: string;
  error_category: string;
  event_count: number;
}

export function recordAiDiagnostic(event: AiDiagnosticEvent): void {
  const auth = getFirebaseAuthInstance();
  const currentUser = auth?.currentUser;
  if (!currentUser) return;
  void currentUser
    .getIdToken()
    .then((token) =>
      fetch('/api/diagnostics/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(event),
      })
    )
    .catch(() => undefined);
}

export function fetchAdminDiagnostics(
  user: AuthUser
): Promise<{ days: number; events: AiDiagnosticRow[] }> {
  return authedFetch(user, '/api/admin/diagnostics');
}

async function resolveBearerToken(user: AuthUser): Promise<string> {
  // 1. Prefer real Firebase ID token when Firebase Auth is live
  const fbAuth = getFirebaseAuthInstance();
  if (fbAuth?.currentUser && fbAuth.currentUser.uid === user.uid) {
    try {
      return await fbAuth.currentUser.getIdToken();
    } catch {
      // Fall through to signed session token
    }
  }

  // 2. Reuse in-memory HMAC-signed session token for this user
  if (memorySessionToken && memorySessionUid === user.uid) {
    return memorySessionToken;
  }

  const resp = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
    }),
  });
  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Unable to start authenticated session.');
  }
  const data = (await resp.json()) as { token: string };
  memorySessionToken = data.token;
  memorySessionUid = user.uid;
  return data.token;
}

async function authedFetch<T>(
  user: AuthUser,
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const token = await resolveBearerToken(user);
  const resp = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (resp.status === 401) {
    clearBackendSession();
  }

  const data = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export async function fetchRenterProfile(
  user: AuthUser
): Promise<{ profile: RenterProfile; storage: 'neon_postgres' | 'memory_preview' }> {
  return authedFetch(user, '/api/insights/profile');
}

export async function updateRenterProfile(
  user: AuthUser,
  patch: Partial<RenterProfile>
): Promise<{ profile: RenterProfile }> {
  return authedFetch(user, '/api/insights/profile', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function fetchSavedLeases(
  user: AuthUser
): Promise<{ leases: SavedAnonymizedLease[]; storage: 'neon_postgres' | 'memory_preview' }> {
  return authedFetch(user, '/api/insights/leases');
}

export async function saveLeaseToVault(
  user: AuthUser,
  lease: Omit<SavedAnonymizedLease, 'createdAt'> & { createdAt?: string }
): Promise<{ lease: SavedAnonymizedLease }> {
  return authedFetch(user, '/api/insights/leases', {
    method: 'POST',
    body: JSON.stringify(lease),
  });
}

export async function updateSavedLeaseInVault(
  user: AuthUser,
  leaseId: string,
  patch: { label?: string; monthlyExtras?: number }
): Promise<{ lease: SavedAnonymizedLease }> {
  return authedFetch(user, `/api/insights/leases/${encodeURIComponent(leaseId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteLeaseFromVault(
  user: AuthUser,
  leaseId: string
): Promise<{ deleted: boolean; id: string }> {
  return authedFetch(user, `/api/insights/leases/${encodeURIComponent(leaseId)}`, {
    method: 'DELETE',
  });
}

export async function requestNegotiationBrief(
  lease: SavedAnonymizedLease,
  annualIncreasePct: number
): Promise<{ brief: NegotiationBrief }> {
  return { brief: await generateNegotiationBriefWithFirebaseAI(lease, annualIncreasePct) };
}

/**
 * Converts a Step-3 AnalysisReport (already strictly anonymized) into a
 * SavedAnonymizedLease snapshot ready for the authenticated Insights Vault.
 */
export function buildSavedLeaseFromReport(
  report: AnalysisReport,
  label: string,
  overrideMonthlyExtras?: number
): SavedAnonymizedLease {
  const detectedExtras = extractMandatoryExtrasFromFacts(report.facts);
  const autoExtrasSum = detectedExtras.reduce((sum, item) => sum + item.monthlyAmount, 0);

  return {
    id: `lease_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: label.trim().slice(0, 80) || 'Checked Lease',
    region: report.facts.region,
    currencySymbol: report.facts.currencySymbol || '$',
    monthlyRent: report.facts.monthlyRentUsd ?? 0,
    securityDeposit: report.facts.securityDepositUsd ?? 0,
    monthlyExtras:
      typeof overrideMonthlyExtras === 'number' ? overrideMonthlyExtras : autoExtrasSum,
    extraItems: detectedExtras,
    leaseTermMonths: report.facts.leaseTermMonths ?? 12,
    noticePeriodDays: report.facts.noticePeriodDays ?? 30,
    lateFeePercent: report.facts.lateFeePercentEstimate ?? 0,
    hasAutoRenewal: report.facts.hasAutoRenewal,
    flagCount: report.flags.length,
    highFlagCount: report.flags.filter((f) => f.severity === 'high').length,
    facts: report.facts,
    createdAt: new Date().toISOString(),
  };
}
