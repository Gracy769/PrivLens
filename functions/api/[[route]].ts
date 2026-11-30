/**
 * PrivLens — Cloudflare Pages Functions Backend (/api/*)
 *
 * Automatically deployed by Cloudflare Pages alongside `dist/` so every
 * `/api/insights/*` route works natively on Cloudflare Edge with:
 *   - Verified Firebase Auth ID tokens (required in production)
 *   - Parameterized Neon PostgreSQL HTTP queries (`@neondatabase/serverless`)
 *   - Server-side Zero-PII gate (`auditPayloadForLeaks`)
 *   - Firebase ID-token verification for account and vault operations
 *   - Firebase AI Logic is called directly by the web client and protected by App Check
 *
 * Required Cloudflare Pages Secrets / Environment Variables:
 *   - DATABASE_URL           (Neon PostgreSQL pooled connection string)
 *   - FIREBASE_WEB_API_KEY   (Firebase Web API key for verifying Firebase Auth ID tokens)
 */

import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { auditPayloadForLeaks } from '../../src/lib/redaction';
import {
  type RenterProfile,
  type SavedAnonymizedLease,
} from '../../src/lib/insightsMath';
import {
  sanitizeUntrustedDocumentText,
} from '../../src/lib/nanoEngine';

interface CloudflareEnv {
  DATABASE_URL?: string;
  FIREBASE_WEB_API_KEY?: string;
  VITE_FIREBASE_API_KEY?: string;
  PRIVLENS_ADMIN_EMAILS?: string;
}

interface PagesContext {
  request: Request;
  env: CloudflareEnv;
  params: { route?: string | string[] };
}

interface VerifiedUser {
  uid: string;
  email: string;
  displayName: string;
}


const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cache-Control': 'no-store',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: SECURITY_HEADERS,
  });
}

const MAX_JSON_BODY_BYTES = 256 * 1024;
const DIAGNOSTICS_WINDOW_MS = 15 * 60 * 1000;
const DIAGNOSTICS_MAX_PER_WINDOW = 120;
const edgeDiagnosticBuckets = new Map<string, number[]>();

function checkDiagnosticsRateLimit(uid: string): boolean {
  const now = Date.now();
  const recent = (edgeDiagnosticBuckets.get(uid) ?? []).filter(
    (timestamp) => now - timestamp < DIAGNOSTICS_WINDOW_MS
  );
  if (recent.length >= DIAGNOSTICS_MAX_PER_WINDOW) return false;
  recent.push(now);
  if (edgeDiagnosticBuckets.size >= 1000 && !edgeDiagnosticBuckets.has(uid)) {
    const oldest = edgeDiagnosticBuckets.keys().next().value;
    if (oldest) edgeDiagnosticBuckets.delete(oldest);
  }
  edgeDiagnosticBuckets.set(uid, recent);
  return true;
}

async function readBoundedJson<T>(
  request: Request
): Promise<{ data: T | null; tooLarge: boolean }> {
  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return { data: null, tooLarge: true };
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_JSON_BODY_BYTES) {
    return { data: null, tooLarge: true };
  }
  if (!text.trim()) return { data: null, tooLarge: false };
  try {
    return { data: JSON.parse(text) as T, tooLarge: false };
  } catch {
    return { data: null, tooLarge: false };
  }
}

function sanitizeIncomingFacts(raw: unknown): SavedAnonymizedLease['facts'] | null {
  if (!raw || typeof raw !== 'object') return null;
  const f = raw as Record<string, unknown>;
  const validRegions = new Set(['general', 'california', 'new_york', 'texas', 'ontario', 'uk']);
  const validLangs = new Set(['en', 'es', 'fr']);
  const region =
    typeof f.region === 'string' && validRegions.has(f.region)
      ? (f.region as SavedAnonymizedLease['region'])
      : 'general';
  const language =
    typeof f.language === 'string' && validLangs.has(f.language)
      ? (f.language as SavedAnonymizedLease['facts']['language'])
      : 'en';

  const detectedClauseCategories = Array.isArray(f.detectedClauseCategories)
    ? f.detectedClauseCategories
        .filter((c): c is string => typeof c === 'string')
        .map((c) => sanitizeUntrustedDocumentText(c).slice(0, 48))
        .slice(0, 24)
    : [];

  const anonymizedClauses = Array.isArray(f.anonymizedClauses)
    ? f.anonymizedClauses
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .slice(0, 30)
        .map((c) => ({
          sectionRef: sanitizeUntrustedDocumentText(String(c.sectionRef ?? 'Clause')).slice(0, 60),
          category: sanitizeUntrustedDocumentText(String(c.category ?? 'general')).slice(0, 40),
          redactedExcerpt: sanitizeUntrustedDocumentText(String(c.redactedExcerpt ?? '')).slice(0, 600),
        }))
    : [];

  return {
    documentType: 'residential_rental_lease',
    region,
    language,
    currencySymbol: typeof f.currencySymbol === 'string' ? f.currencySymbol.slice(0, 6) : '$',
    monthlyRentUsd:
      typeof f.monthlyRentUsd === 'number' && Number.isFinite(f.monthlyRentUsd)
        ? Math.max(0, Math.round(f.monthlyRentUsd))
        : null,
    securityDepositUsd:
      typeof f.securityDepositUsd === 'number' && Number.isFinite(f.securityDepositUsd)
        ? Math.max(0, Math.round(f.securityDepositUsd))
        : null,
    depositToRentRatio:
      typeof f.depositToRentRatio === 'number' && Number.isFinite(f.depositToRentRatio)
        ? Math.max(0, Math.min(20, Number(f.depositToRentRatio)))
        : null,
    leaseTermMonths:
      typeof f.leaseTermMonths === 'number' && Number.isFinite(f.leaseTermMonths)
        ? Math.max(1, Math.min(36, Math.round(f.leaseTermMonths)))
        : null,
    noticePeriodDays:
      typeof f.noticePeriodDays === 'number' && Number.isFinite(f.noticePeriodDays)
        ? Math.max(0, Math.min(180, Math.round(f.noticePeriodDays)))
        : null,
    lateFeeDescription:
      typeof f.lateFeeDescription === 'string'
        ? sanitizeUntrustedDocumentText(f.lateFeeDescription).slice(0, 140)
        : null,
    lateFeePercentEstimate:
      typeof f.lateFeePercentEstimate === 'number' && Number.isFinite(f.lateFeePercentEstimate)
        ? Math.max(0, Math.min(100, Number(f.lateFeePercentEstimate)))
        : null,
    gracePeriodDays:
      typeof f.gracePeriodDays === 'number' && Number.isFinite(f.gracePeriodDays)
        ? Math.max(0, Math.min(60, Math.round(f.gracePeriodDays)))
        : null,
    landlordEntryNoticeHours:
      typeof f.landlordEntryNoticeHours === 'number' && Number.isFinite(f.landlordEntryNoticeHours)
        ? Math.max(0, Math.min(240, Math.round(f.landlordEntryNoticeHours)))
        : null,
    hasAutoRenewal: Boolean(f.hasAutoRenewal),
    hasNonRefundableFeeOrDeposit: Boolean(f.hasNonRefundableFeeOrDeposit),
    hasRepairWaiver: Boolean(f.hasRepairWaiver),
    hasUnilateralEntry: Boolean(f.hasUnilateralEntry),
    hasStrictNoSublet: Boolean(f.hasStrictNoSublet),
    hasJointSeveralLiability: Boolean(f.hasJointSeveralLiability),
    hasEarlyTerminationPenalty: Boolean(f.hasEarlyTerminationPenalty),
    detectedClauseCategories,
    anonymizedClauses,
  };
}

async function verifyFirebaseBearer(
  request: Request,
  env: CloudflareEnv
): Promise<VerifiedUser | null> {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) return null;

  const apiKey = (env.FIREBASE_WEB_API_KEY || env.VITE_FIREBASE_API_KEY || '').trim();
  if (!apiKey || apiKey === '$API_KEY') return null;

  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      displayName?: string;
      disabled?: boolean;
    }>;
  };
  const u = data.users?.[0];
  if (!u?.localId || !u?.email || u.disabled === true) return null;

  return {
    uid: u.localId,
    email: u.email,
    displayName: u.displayName || u.email.split('@')[0] || 'Renter',
  };
}

function getSql(env: CloudflareEnv) {
  const url = (env.DATABASE_URL || '').trim();
  if (!url || url.includes('$API_KEY') || !/^postgres(?:ql)?:\/\//i.test(url)) {
    return null;
  }
  return neon(url);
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

async function ensureProfile(
  sql: NeonQueryFunction<false, false>,
  user: VerifiedUser
): Promise<RenterProfile> {
  const rows = (await sql`
    SELECT user_id, display_name, preferred_language, preferred_region, preferred_currency,
           target_monthly_budget, default_annual_increase_pct, updated_at
    FROM renter_profiles
    WHERE user_id = ${user.uid}
    LIMIT 1
  `) as Array<Record<string, unknown>>;

  if (rows.length > 0) {
    const r = rows[0];
    return {
      userId: String(r.user_id),
      displayName: String(r.display_name || user.displayName),
      preferredLanguage: (r.preferred_language as RenterProfile['preferredLanguage']) || 'en',
      preferredRegion: (r.preferred_region as RenterProfile['preferredRegion']) || 'california',
      preferredCurrency: String(r.preferred_currency || '$'),
      targetMonthlyBudget: Number(r.target_monthly_budget) || 2200,
      defaultAnnualIncreasePct: Number(r.default_annual_increase_pct) || 5,
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    };
  }

  await sql`
    INSERT INTO renter_profiles (user_id, display_name)
    VALUES (${user.uid}, ${user.displayName.slice(0, 80)})
    ON CONFLICT (user_id) DO NOTHING
  `;

  return {
    userId: user.uid,
    displayName: user.displayName,
    preferredLanguage: 'en',
    preferredRegion: 'california',
    preferredCurrency: '$',
    targetMonthlyBudget: 2200,
    defaultAnnualIncreasePct: 5,
    updatedAt: new Date().toISOString(),
  };
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  // 1. Health endpoint
  if (path === '/api/health' && method === 'GET') {
    return jsonResponse({
      ok: true,
      runtime: 'cloudflare_pages_functions',
      storage: getSql(env) ? 'neon_postgres' : 'unconfigured',
      authMode: 'firebase_verified',
      aiProvider: 'firebase_ai_logic',
      appCheckRequired: true,
    });
  }

  // 2. Reject preview session minting on Cloudflare production edge
  if (path === '/api/auth/session') {
    return jsonResponse(
      { error: 'Production Cloudflare deployment requires verified Firebase Auth ID tokens.' },
      403
    );
  }

  // 3. Authenticate every /api/insights/* request via Firebase Auth
  const user = await verifyFirebaseBearer(request, env);
  if (!user) {
    return jsonResponse(
      { error: 'Authentication required. Please sign in with Firebase Auth.' },
      401
    );
  }

  const sql = getSql(env);
  if (!sql) {
    return jsonResponse(
      { error: 'DATABASE_URL is not configured in Cloudflare Pages environment variables.' },
      503
    );
  }

  try {
    if (path === '/api/diagnostics/events' && method === 'POST') {
      if (!checkDiagnosticsRateLimit(user.uid)) {
        return jsonResponse({ error: 'Diagnostics event limit reached. Please pause briefly.' }, 429);
      }
      const parsedBody = await readBoundedJson<{
        eventType?: unknown;
        source?: unknown;
        errorCategory?: unknown;
      }>(request);
      if (parsedBody.tooLarge) {
        return jsonResponse({ error: 'Request payload exceeds 256 KB limit.' }, 413);
      }
      const body = parsedBody.data ?? {};
      const eventTypes = new Set([
        'analysis_completed',
        'analysis_fallback',
        'negotiation_brief_completed',
        'negotiation_brief_failed',
      ]);
      const sources = new Set(['ON_DEVICE', 'IN_CLOUD', 'LOCAL_FALLBACK', 'NOT_APPLICABLE']);
      const errors = new Set(['none', 'offline', 'app_check', 'quota', 'model', 'unknown']);
      if (
        typeof body.eventType !== 'string' || !eventTypes.has(body.eventType) ||
        typeof body.source !== 'string' || !sources.has(body.source) ||
        typeof body.errorCategory !== 'string' || !errors.has(body.errorCategory)
      ) {
        return jsonResponse({ error: 'Invalid diagnostics event.' }, 400);
      }
      await sql`
        INSERT INTO ai_diagnostics_daily (event_date, event_type, inference_source, error_category, event_count)
        VALUES (CURRENT_DATE, ${body.eventType}, ${body.source}, ${body.errorCategory}, 1)
        ON CONFLICT (event_date, event_type, inference_source, error_category)
        DO UPDATE SET event_count = ai_diagnostics_daily.event_count + 1
      `;
      if (Math.random() < 0.02) {
        await sql`DELETE FROM ai_diagnostics_daily WHERE event_date < CURRENT_DATE - INTERVAL '90 days'`.catch(() => []);
      }
      return jsonResponse({ recorded: true });
    }

    if (path === '/api/admin/diagnostics' && method === 'GET') {
      const administrators = new Set(
        (env.PRIVLENS_ADMIN_EMAILS || '')
          .split(',')
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean)
      );
      if (!user.email || !administrators.has(user.email.toLowerCase())) {
        return jsonResponse({ error: 'Admin access is required.' }, 403);
      }
      const rows = (await sql`
        SELECT event_date::text AS event_date, event_type, inference_source, error_category,
               SUM(event_count)::int AS event_count
        FROM ai_diagnostics_daily
        WHERE event_date >= CURRENT_DATE - INTERVAL '29 days'
        GROUP BY event_date, event_type, inference_source, error_category
        ORDER BY event_date DESC, event_type, inference_source
      `) as Array<{
        event_date: string;
        event_type: string;
        inference_source: string;
        error_category: string;
        event_count: number;
      }>;
      return jsonResponse({ days: 30, events: rows });
    }

    // GET /api/insights/profile
    if (path === '/api/insights/profile' && method === 'GET') {
      const profile = await ensureProfile(sql, user);
      return jsonResponse({ profile, storage: 'neon_postgres' });
    }

    // PUT /api/insights/profile
    if (path === '/api/insights/profile' && method === 'PUT') {
      const parsedBody = await readBoundedJson<Partial<RenterProfile>>(request);
      if (parsedBody.tooLarge) {
        return jsonResponse({ error: 'Request payload exceeds 256 KB limit.' }, 413);
      }
      const body = parsedBody.data ?? {};
      const existing = await ensureProfile(sql, user);
      const targetBudget =
        typeof body.targetMonthlyBudget === 'number' && Number.isFinite(body.targetMonthlyBudget)
          ? Math.max(0, Math.min(100000, Math.round(body.targetMonthlyBudget)))
          : existing.targetMonthlyBudget;
      const annualPct =
        typeof body.defaultAnnualIncreasePct === 'number' &&
        Number.isFinite(body.defaultAnnualIncreasePct)
          ? Math.max(0, Math.min(25, Number(body.defaultAnnualIncreasePct.toFixed(2))))
          : existing.defaultAnnualIncreasePct;

      await sql`
        UPDATE renter_profiles
        SET target_monthly_budget = ${targetBudget},
            default_annual_increase_pct = ${annualPct},
            updated_at = NOW()
        WHERE user_id = ${user.uid}
      `;
      return jsonResponse({
        profile: {
          ...existing,
          targetMonthlyBudget: targetBudget,
          defaultAnnualIncreasePct: annualPct,
          updatedAt: new Date().toISOString(),
        },
      });
    }

    // GET /api/insights/leases
    if (path === '/api/insights/leases' && method === 'GET') {
      const rows = (await sql`
        SELECT id, user_id, label, region, currency_symbol, monthly_rent, security_deposit,
               monthly_extras, lease_term_months, notice_period_days, late_fee_percent,
               has_auto_renewal, flag_count, high_flag_count, anonymized_facts, created_at
        FROM saved_anonymized_leases
        WHERE user_id = ${user.uid}
        ORDER BY created_at DESC
        LIMIT 20
      `) as Array<Record<string, unknown>>;
      return jsonResponse({ leases: rows.map(mapLeaseRow), storage: 'neon_postgres' });
    }

    // POST /api/insights/leases
    if (path === '/api/insights/leases' && method === 'POST') {
      const parsedBody = await readBoundedJson<Partial<SavedAnonymizedLease>>(request);
      if (parsedBody.tooLarge) {
        return jsonResponse({ error: 'Request payload exceeds 256 KB limit.' }, 413);
      }
      const payload = parsedBody.data;
      const cleanFacts = sanitizeIncomingFacts(payload?.facts);
      if (!payload || typeof payload.label !== 'string' || !cleanFacts) {
        return jsonResponse({ error: 'Missing required lease label or valid anonymized facts.' }, 400);
      }

      const leakAudit = auditPayloadForLeaks(
        JSON.stringify({ label: payload.label, facts: cleanFacts }),
        []
      );
      if (!leakAudit.passed) {
        return jsonResponse(
          {
            error: 'Privacy Firewall rejected this payload because personal data patterns were detected.',
            leaks: leakAudit.potentialLeaks,
          },
          400
        );
      }

      await ensureProfile(sql, user);
      const id = `lease_${crypto.randomUUID()}`;
      const cleanLabel = sanitizeUntrustedDocumentText(payload.label).trim().slice(0, 100) || 'Saved Lease';
      const factsJson = JSON.stringify(cleanFacts);
      const monthlyRent = Math.max(0, Math.round(Number(payload.monthlyRent) || 0));
      const securityDeposit = Math.max(0, Math.round(Number(payload.securityDeposit) || 0));
      const monthlyExtras = Math.max(0, Math.round(Number(payload.monthlyExtras) || 0));
      const leaseTermMonths = Math.max(1, Math.min(36, Math.round(Number(payload.leaseTermMonths) || 12)));
      const noticePeriodDays = Math.max(0, Math.min(180, Math.round(Number(payload.noticePeriodDays) || 30)));
      const lateFeePercent = Math.max(0, Math.min(100, Number(payload.lateFeePercent) || 0));
      const hasAutoRenewal = Boolean(payload.hasAutoRenewal);
      const flagCount = Math.max(0, Math.round(Number(payload.flagCount) || 0));
      const highFlagCount = Math.max(0, Math.round(Number(payload.highFlagCount) || 0));
      const createdAt = new Date().toISOString();

      await sql`
        INSERT INTO saved_anonymized_leases (
          id, user_id, label, region, currency_symbol, monthly_rent, security_deposit,
          monthly_extras, lease_term_months, notice_period_days, late_fee_percent,
          has_auto_renewal, flag_count, high_flag_count, anonymized_facts, created_at
        )
        VALUES (
          ${id},
          ${user.uid},
          ${cleanLabel},
          ${cleanFacts.region},
          ${cleanFacts.currencySymbol || '$'},
          ${monthlyRent},
          ${securityDeposit},
          ${monthlyExtras},
          ${leaseTermMonths},
          ${noticePeriodDays},
          ${lateFeePercent},
          ${hasAutoRenewal},
          ${flagCount},
          ${highFlagCount},
          ${factsJson}::jsonb,
          NOW()
        )
      `;

      return jsonResponse(
        {
          lease: {
            id,
            userId: user.uid,
            label: cleanLabel,
            region: cleanFacts.region,
            currencySymbol: cleanFacts.currencySymbol || '$',
            monthlyRent,
            securityDeposit,
            monthlyExtras,
            leaseTermMonths,
            noticePeriodDays,
            lateFeePercent,
            hasAutoRenewal,
            flagCount,
            highFlagCount,
            facts: cleanFacts,
            createdAt,
          },
        },
        201
      );
    }

    // PATCH or DELETE /api/insights/leases/:id
    if (path.startsWith('/api/insights/leases/')) {
      const leaseId = decodeURIComponent(path.slice('/api/insights/leases/'.length)).trim();
      if (!leaseId || leaseId.length > 80) {
        return jsonResponse({ error: 'Invalid lease id.' }, 400);
      }

      if (method === 'PATCH') {
        const parsedBody = await readBoundedJson<{
          label?: unknown;
          monthlyExtras?: unknown;
        }>(request);
        if (parsedBody.tooLarge) {
          return jsonResponse({ error: 'Request payload exceeds 256 KB limit.' }, 413);
        }
        const body = parsedBody.data ?? {};
        let cleanLabel: string | null = null;
        if (typeof body.label === 'string' && body.label.trim()) {
          const audit = auditPayloadForLeaks(body.label, []);
          if (!audit.passed) {
            return jsonResponse({ error: 'Lease label cannot include personal data.' }, 400);
          }
          cleanLabel = sanitizeUntrustedDocumentText(body.label).trim().slice(0, 100);
        }
        const cleanExtras =
          typeof body.monthlyExtras === 'number' && Number.isFinite(body.monthlyExtras)
            ? Math.max(0, Math.min(50000, Math.round(body.monthlyExtras)))
            : null;

        const rows = (await sql`
          UPDATE saved_anonymized_leases
          SET label = COALESCE(${cleanLabel}, label),
              monthly_extras = COALESCE(${cleanExtras}, monthly_extras)
          WHERE id = ${leaseId} AND user_id = ${user.uid}
          RETURNING id, user_id, label, region, currency_symbol, monthly_rent, security_deposit,
                    monthly_extras, lease_term_months, notice_period_days, late_fee_percent,
                    has_auto_renewal, flag_count, high_flag_count, anonymized_facts, created_at
        `) as Array<Record<string, unknown>>;

        if (rows.length === 0) return jsonResponse({ error: 'Saved lease not found.' }, 404);
        return jsonResponse({ lease: mapLeaseRow(rows[0]) });
      }

      if (method === 'DELETE') {
        const rows = (await sql`
          DELETE FROM saved_anonymized_leases
          WHERE id = ${leaseId} AND user_id = ${user.uid}
          RETURNING id
        `) as Array<Record<string, unknown>>;
        if (rows.length === 0) return jsonResponse({ error: 'Saved lease not found.' }, 404);
        return jsonResponse({ deleted: true, id: leaseId });
      }
    }

    return jsonResponse({ error: 'API route not found.' }, 404);
  } catch (err) {
    console.error('Cloudflare Pages Function error:', err);
    return jsonResponse({ error: 'Internal server error.' }, 500);
  }
}
