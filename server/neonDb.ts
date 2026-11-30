import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import type { RenterProfile, SavedAnonymizedLease } from '../src/lib/insightsMath';

const PLACEHOLDER_TOKEN = '$API_KEY';

function getDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes(PLACEHOLDER_TOKEN) || !/^postgres(?:ql)?:\/\//i.test(url)) {
    return null;
  }
  return url;
}

let cachedSql: NeonQueryFunction<false, false> | null = null;

function getNeonSql(): NeonQueryFunction<false, false> | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

export function isNeonConfigured(): boolean {
  return getDatabaseUrl() !== null;
}

// =============================================================================
// In-Memory Preview Fallback Store (used cleanly until DATABASE_URL is connected)
// =============================================================================
const memoryProfiles = new Map<string, RenterProfile>();
const memoryLeases = new Map<string, SavedAnonymizedLease[]>();

const MAX_SAVED_LEASES_PER_USER = 20;
const MAX_PREVIEW_USERS = 200;

function boundMapSize<K, V>(map: Map<K, V>, max: number): void {
  if (map.size >= max) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
}

function mapLeaseRow(r: Record<string, unknown>): SavedAnonymizedLease {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    label: String(r.label),
    region: (r.region as SavedAnonymizedLease['region']) || 'general',
    currencySymbol: String(r.currency_symbol || '$'),
    monthlyRent: Number(r.monthly_rent) || 0,
    securityDeposit: Number(r.security_deposit) || 0,
    monthlyExtras: Number(r.monthly_extras) || 0,
    leaseTermMonths: Number(r.lease_term_months) || 12,
    noticePeriodDays: Number(r.notice_period_days) || 30,
    lateFeePercent: Number(r.late_fee_percent) || 0,
    hasAutoRenewal: Boolean(r.has_auto_renewal),
    flagCount: Number(r.flag_count) || 0,
    highFlagCount: Number(r.high_flag_count) || 0,
    facts: r.anonymized_facts as SavedAnonymizedLease['facts'],
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function getRenterProfile(
  userId: string,
  fallbackDisplayName = 'Renter'
): Promise<RenterProfile> {
  const sql = getNeonSql();
  if (sql) {
    const rows = await sql`
      SELECT
        user_id,
        display_name,
        preferred_language,
        preferred_region,
        preferred_currency,
        target_monthly_budget,
        default_annual_increase_pct,
        updated_at
      FROM renter_profiles
      WHERE user_id = ${userId}
      LIMIT 1
    `;
    if (rows.length > 0) {
      const r = rows[0] as Record<string, unknown>;
      return {
        userId: String(r.user_id),
        displayName: String(r.display_name || fallbackDisplayName),
        preferredLanguage: (r.preferred_language as RenterProfile['preferredLanguage']) || 'en',
        preferredRegion: (r.preferred_region as RenterProfile['preferredRegion']) || 'california',
        preferredCurrency: String(r.preferred_currency || '$'),
        targetMonthlyBudget: Number(r.target_monthly_budget) || 2200,
        defaultAnnualIncreasePct: Number(r.default_annual_increase_pct) || 5,
        updatedAt: new Date(String(r.updated_at)).toISOString(),
      };
    }

    const created: RenterProfile = {
      userId,
      displayName: fallbackDisplayName,
      preferredLanguage: 'en',
      preferredRegion: 'california',
      preferredCurrency: '$',
      targetMonthlyBudget: 2200,
      defaultAnnualIncreasePct: 5,
      updatedAt: new Date().toISOString(),
    };
    return upsertRenterProfile(created);
  }

  const existing = memoryProfiles.get(userId);
  if (existing) return existing;

  const created: RenterProfile = {
    userId,
    displayName: fallbackDisplayName,
    preferredLanguage: 'en',
    preferredRegion: 'california',
    preferredCurrency: '$',
    targetMonthlyBudget: 2200,
    defaultAnnualIncreasePct: 5,
    updatedAt: new Date().toISOString(),
  };
  boundMapSize(memoryProfiles, MAX_PREVIEW_USERS);
  memoryProfiles.set(userId, created);
  return created;
}

export async function upsertRenterProfile(profile: RenterProfile): Promise<RenterProfile> {
  const nowIso = new Date().toISOString();
  const clean: RenterProfile = {
    ...profile,
    displayName: profile.displayName.trim().slice(0, 80) || 'Renter',
    targetMonthlyBudget: Math.max(0, Math.min(100000, Math.round(profile.targetMonthlyBudget || 0))),
    defaultAnnualIncreasePct: Math.max(
      0,
      Math.min(25, Number(Number(profile.defaultAnnualIncreasePct || 5).toFixed(2)))
    ),
    updatedAt: nowIso,
  };

  const sql = getNeonSql();
  if (sql) {
    await sql`
      INSERT INTO renter_profiles (
        user_id,
        display_name,
        preferred_language,
        preferred_region,
        preferred_currency,
        target_monthly_budget,
        default_annual_increase_pct,
        updated_at
      )
      VALUES (
        ${clean.userId},
        ${clean.displayName},
        ${clean.preferredLanguage},
        ${clean.preferredRegion},
        ${clean.preferredCurrency},
        ${clean.targetMonthlyBudget},
        ${clean.defaultAnnualIncreasePct},
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        preferred_language = EXCLUDED.preferred_language,
        preferred_region = EXCLUDED.preferred_region,
        preferred_currency = EXCLUDED.preferred_currency,
        target_monthly_budget = EXCLUDED.target_monthly_budget,
        default_annual_increase_pct = EXCLUDED.default_annual_increase_pct,
        updated_at = NOW()
    `;
    return clean;
  }

  if (!memoryProfiles.has(clean.userId)) {
    boundMapSize(memoryProfiles, MAX_PREVIEW_USERS);
  }
  memoryProfiles.set(clean.userId, clean);
  return clean;
}

export async function listSavedLeases(userId: string): Promise<SavedAnonymizedLease[]> {
  const sql = getNeonSql();
  if (sql) {
    const rows = await sql`
      SELECT
        id,
        user_id,
        label,
        region,
        currency_symbol,
        monthly_rent,
        security_deposit,
        monthly_extras,
        lease_term_months,
        notice_period_days,
        late_fee_percent,
        has_auto_renewal,
        flag_count,
        high_flag_count,
        anonymized_facts,
        created_at
      FROM saved_anonymized_leases
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${MAX_SAVED_LEASES_PER_USER}
    `;

    return (rows as Array<Record<string, unknown>>).map(mapLeaseRow);
  }

  return [...(memoryLeases.get(userId) ?? [])];
}

export async function saveAnonymizedLease(
  userId: string,
  displayName: string,
  lease: SavedAnonymizedLease
): Promise<SavedAnonymizedLease> {
  // Ensure parent renter_profiles row exists before FK insert
  await getRenterProfile(userId, displayName);

  const cleanLease: SavedAnonymizedLease = {
    ...lease,
    userId,
    label: lease.label.trim().slice(0, 100) || 'Saved Lease',
    monthlyRent: Math.max(0, Math.round(lease.monthlyRent || 0)),
    securityDeposit: Math.max(0, Math.round(lease.securityDeposit || 0)),
    monthlyExtras: Math.max(0, Math.round(lease.monthlyExtras || 0)),
    leaseTermMonths: Math.max(1, Math.min(36, Math.round(lease.leaseTermMonths || 12))),
    noticePeriodDays: Math.max(0, Math.min(180, Math.round(lease.noticePeriodDays || 30))),
    lateFeePercent: Math.max(0, Math.min(100, Number(lease.lateFeePercent || 0))),
    flagCount: Math.max(0, Math.round(lease.flagCount || 0)),
    highFlagCount: Math.max(0, Math.round(lease.highFlagCount || 0)),
    createdAt: lease.createdAt || new Date().toISOString(),
  };

  const sql = getNeonSql();
  if (sql) {
    const factsJson = JSON.stringify(cleanLease.facts);
    await sql`
      INSERT INTO saved_anonymized_leases (
        id,
        user_id,
        label,
        region,
        currency_symbol,
        monthly_rent,
        security_deposit,
        monthly_extras,
        lease_term_months,
        notice_period_days,
        late_fee_percent,
        has_auto_renewal,
        flag_count,
        high_flag_count,
        anonymized_facts,
        created_at
      )
      VALUES (
        ${cleanLease.id},
        ${userId},
        ${cleanLease.label},
        ${cleanLease.region},
        ${cleanLease.currencySymbol},
        ${cleanLease.monthlyRent},
        ${cleanLease.securityDeposit},
        ${cleanLease.monthlyExtras},
        ${cleanLease.leaseTermMonths},
        ${cleanLease.noticePeriodDays},
        ${cleanLease.lateFeePercent},
        ${cleanLease.hasAutoRenewal},
        ${cleanLease.flagCount},
        ${cleanLease.highFlagCount},
        ${factsJson}::jsonb,
        NOW()
      )
    `;
    return cleanLease;
  }

  if (!memoryLeases.has(userId)) {
    boundMapSize(memoryLeases, MAX_PREVIEW_USERS);
  }
  const existing = memoryLeases.get(userId) ?? [];
  const filtered = existing.filter((l) => l.id !== cleanLease.id);
  memoryLeases.set(userId, [cleanLease, ...filtered].slice(0, MAX_SAVED_LEASES_PER_USER));
  return cleanLease;
}

export async function updateSavedLease(
  userId: string,
  leaseId: string,
  patch: { label?: string; monthlyExtras?: number }
): Promise<SavedAnonymizedLease | null> {
  const cleanLabel =
    typeof patch.label === 'string' && patch.label.trim()
      ? patch.label.trim().slice(0, 100)
      : undefined;
  const cleanExtras =
    typeof patch.monthlyExtras === 'number' && Number.isFinite(patch.monthlyExtras)
      ? Math.max(0, Math.min(50000, Math.round(patch.monthlyExtras)))
      : undefined;

  const sql = getNeonSql();
  if (sql) {
    const rows = await sql`
      UPDATE saved_anonymized_leases
      SET
        label = COALESCE(${cleanLabel ?? null}, label),
        monthly_extras = COALESCE(${cleanExtras ?? null}, monthly_extras)
      WHERE id = ${leaseId} AND user_id = ${userId}
      RETURNING
        id,
        user_id,
        label,
        region,
        currency_symbol,
        monthly_rent,
        security_deposit,
        monthly_extras,
        lease_term_months,
        notice_period_days,
        late_fee_percent,
        has_auto_renewal,
        flag_count,
        high_flag_count,
        anonymized_facts,
        created_at
    `;
    if (rows.length === 0) return null;
    return mapLeaseRow(rows[0] as Record<string, unknown>);
  }

  const existing = memoryLeases.get(userId) ?? [];
  let updated: SavedAnonymizedLease | null = null;
  const next = existing.map((lease) => {
    if (lease.id !== leaseId) return lease;
    updated = {
      ...lease,
      label: cleanLabel ?? lease.label,
      monthlyExtras: cleanExtras ?? lease.monthlyExtras,
    };
    return updated;
  });
  if (!updated) return null;
  memoryLeases.set(userId, next);
  return updated;
}

export async function deleteSavedLease(userId: string, leaseId: string): Promise<boolean> {
  const sql = getNeonSql();
  if (sql) {
    const rows = await sql`
      DELETE FROM saved_anonymized_leases
      WHERE id = ${leaseId} AND user_id = ${userId}
      RETURNING id
    `;
    return rows.length > 0;
  }

  const existing = memoryLeases.get(userId) ?? [];
  const next = existing.filter((l) => l.id !== leaseId);
  if (next.length === existing.length) return false;
  memoryLeases.set(userId, next);
  return true;
}

export interface AiDiagnosticRow {
  event_date: string;
  event_type: string;
  inference_source: string;
  error_category: string;
  event_count: number;
}

export async function recordAiDiagnostic(event: {
  eventType: string;
  source: string;
  errorCategory: string;
}): Promise<void> {
  const sql = getNeonSql();
  if (!sql) throw new Error('Neon diagnostics storage is not configured.');
  await sql`
    INSERT INTO ai_diagnostics_daily (event_date, event_type, inference_source, error_category, event_count)
    VALUES (CURRENT_DATE, ${event.eventType}, ${event.source}, ${event.errorCategory}, 1)
    ON CONFLICT (event_date, event_type, inference_source, error_category)
    DO UPDATE SET event_count = ai_diagnostics_daily.event_count + 1
  `;
  if (Math.random() < 0.02) {
    await sql`DELETE FROM ai_diagnostics_daily WHERE event_date < CURRENT_DATE - INTERVAL '90 days'`.catch(() => []);
  }
}

export async function fetchAiDiagnostics(days = 30): Promise<AiDiagnosticRow[]> {
  const sql = getNeonSql();
  if (!sql) throw new Error('Neon diagnostics storage is not configured.');
  const windowDays = Math.max(1, Math.min(90, Math.floor(days)));
  return (await sql`
    SELECT event_date::text AS event_date, event_type, inference_source, error_category,
           SUM(event_count)::int AS event_count
    FROM ai_diagnostics_daily
    WHERE event_date >= CURRENT_DATE - (${windowDays - 1} * INTERVAL '1 day')
    GROUP BY event_date, event_type, inference_source, error_category
    ORDER BY event_date DESC, event_type, inference_source
  `) as AiDiagnosticRow[];
}
