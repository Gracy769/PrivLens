import crypto from 'node:crypto';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { auditPayloadForLeaks } from './src/lib/redaction';
import { sanitizeUntrustedDocumentText } from './src/lib/nanoEngine';
import type { SavedAnonymizedLease } from './src/lib/insightsMath';
import {
  isFirebaseAuthRequired,
  issueSessionToken,
  requireAuth,
} from './server/authMiddleware';
import {
  deleteSavedLease,
  getRenterProfile,
  isNeonConfigured,
  listSavedLeases,
  saveAnonymizedLease,
  updateSavedLease,
  upsertRenterProfile,
} from './server/neonDb';
import { generateNegotiationBriefServer, SERVER_GEMINI_MODEL } from './server/aiBackend';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Lightweight sliding-window rate limiter (zero external dependencies).
 * Keys by authenticated user ID when available, otherwise client IP.
 */
function createRateLimiter(options: { windowMs: number; maxRequests: number; label: string }) {
  const buckets = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = req.authUser?.uid || req.ip || req.socket.remoteAddress || 'unknown';
    const recent = (buckets.get(key) ?? []).filter((ts) => now - ts < options.windowMs);

    if (recent.length >= options.maxRequests) {
      res.status(429).json({
        error: `Too many ${options.label} requests. Please pause briefly and try again.`,
      });
      return;
    }

    recent.push(now);
    if (buckets.size >= 2000 && !buckets.has(key)) {
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
    buckets.set(key, recent);
    next();
  };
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Baseline HTTP Security Headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=()');
    next();
  });

  const sessionRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    label: 'session',
  });
  const forecastRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 18,
    label: 'AI forecast',
  });
  const vaultWriteRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 60,
    label: 'vault update',
  });

  // =========================================================================
  // 1. Health & Backend Status (no secrets exposed)
  // =========================================================================
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      storage: isNeonConfigured() ? 'neon_postgres' : 'memory_preview',
      authMode: isFirebaseAuthRequired() ? 'firebase_verified' : 'preview_signed',
      aiModel: SERVER_GEMINI_MODEL,
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== '$API_KEY'
      ),
    });
  });

  // =========================================================================
  // 2. Signed Session Issuance (DISABLED when live Firebase Auth is configured)
  // =========================================================================
  app.post('/api/auth/session', sessionRateLimit, (req, res) => {
    if (isFirebaseAuthRequired()) {
      res.status(403).json({
        error: 'Preview session minting is disabled in production. Use a verified Firebase Auth ID token.',
      });
      return;
    }

    const body = req.body as { uid?: unknown; email?: unknown; displayName?: unknown };
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 80)
        : email.split('@')[0] || 'Renter';

    // Strictly restrict preview sessions to preview_* UIDs so real Firebase UIDs cannot be spoofed
    if (
      !uid ||
      !uid.startsWith('preview_') ||
      uid.length > 80 ||
      !email ||
      !email.includes('@') ||
      email.length > 160
    ) {
      res.status(400).json({ error: 'Valid preview account identity is required to start a session.' });
      return;
    }

    const token = issueSessionToken({ uid, email, displayName });
    res.json({ token, user: { uid, email, displayName } });
  });

  // =========================================================================
  // 3. Authenticated Renter Profile (Neon `renter_profiles`)
  // =========================================================================
  app.get('/api/insights/profile', requireAuth, async (req, res) => {
    try {
      const user = req.authUser!;
      const profile = await getRenterProfile(user.uid, user.displayName);
      res.json({ profile, storage: isNeonConfigured() ? 'neon_postgres' : 'memory_preview' });
    } catch (err) {
      console.error('GET /api/insights/profile failed:', err);
      res.status(500).json({ error: 'Unable to load renter profile.' });
    }
  });

  app.put('/api/insights/profile', requireAuth, vaultWriteRateLimit, async (req, res) => {
    try {
      const user = req.authUser!;
      const body = req.body as Partial<{
        displayName: string;
        preferredLanguage: 'en' | 'es' | 'fr';
        preferredRegion: 'general' | 'california' | 'new_york' | 'texas' | 'ontario' | 'uk';
        preferredCurrency: string;
        targetMonthlyBudget: number;
        defaultAnnualIncreasePct: number;
      }>;

      const existing = await getRenterProfile(user.uid, user.displayName);
      const validLangs = new Set(['en', 'es', 'fr']);
      const validRegions = new Set(['general', 'california', 'new_york', 'texas', 'ontario', 'uk']);
      const validCurrencies = new Set(['$', '£', '€', 'CA$']);

      const updated = await upsertRenterProfile({
        userId: user.uid,
        displayName:
          typeof body.displayName === 'string' && body.displayName.trim()
            ? body.displayName.trim()
            : existing.displayName,
        preferredLanguage:
          typeof body.preferredLanguage === 'string' && validLangs.has(body.preferredLanguage)
            ? body.preferredLanguage
            : existing.preferredLanguage,
        preferredRegion:
          typeof body.preferredRegion === 'string' && validRegions.has(body.preferredRegion)
            ? body.preferredRegion
            : existing.preferredRegion,
        preferredCurrency:
          typeof body.preferredCurrency === 'string' && validCurrencies.has(body.preferredCurrency)
            ? body.preferredCurrency
            : existing.preferredCurrency,
        targetMonthlyBudget:
          typeof body.targetMonthlyBudget === 'number' && Number.isFinite(body.targetMonthlyBudget)
            ? body.targetMonthlyBudget
            : existing.targetMonthlyBudget,
        defaultAnnualIncreasePct:
          typeof body.defaultAnnualIncreasePct === 'number' &&
          Number.isFinite(body.defaultAnnualIncreasePct)
            ? body.defaultAnnualIncreasePct
            : existing.defaultAnnualIncreasePct,
        updatedAt: new Date().toISOString(),
      });

      res.json({ profile: updated });
    } catch (err) {
      console.error('PUT /api/insights/profile failed:', err);
      res.status(500).json({ error: 'Unable to save renter profile.' });
    }
  });

  // =========================================================================
  // 4. Authenticated Saved Anonymized Leases (Neon `saved_anonymized_leases`)
  // =========================================================================
  app.get('/api/insights/leases', requireAuth, async (req, res) => {
    try {
      const user = req.authUser!;
      const leases = await listSavedLeases(user.uid);
      res.json({
        leases,
        storage: isNeonConfigured() ? 'neon_postgres' : 'memory_preview',
      });
    } catch (err) {
      console.error('GET /api/insights/leases failed:', err);
      res.status(500).json({ error: 'Unable to load saved anonymized leases.' });
    }
  });

  app.post('/api/insights/leases', requireAuth, vaultWriteRateLimit, async (req, res) => {
    try {
      const user = req.authUser!;
      const payload = req.body as Partial<SavedAnonymizedLease>;
      const cleanFacts = sanitizeIncomingFacts(payload?.facts);

      if (!payload || typeof payload.label !== 'string' || !cleanFacts) {
        res.status(400).json({ error: 'Missing required lease label or valid anonymized facts.' });
        return;
      }

      // SERVER-SIDE ZERO-PII GATE: Reject any payload containing raw SSN/email/phone/address
      const serialized = JSON.stringify({
        label: payload.label,
        facts: cleanFacts,
      });
      const leakAudit = auditPayloadForLeaks(serialized, []);
      if (!leakAudit.passed) {
        res.status(400).json({
          error: 'Privacy Firewall rejected this payload because personal data patterns were detected.',
          leaks: leakAudit.potentialLeaks,
        });
        return;
      }

      // Always generate a cryptographic UUID server-side (prevents cross-user ID collisions)
      const id = `lease_${crypto.randomUUID()}`;

      const saved = await saveAnonymizedLease(user.uid, user.displayName, {
        id,
        userId: user.uid,
        label: payload.label,
        region: cleanFacts.region,
        currencySymbol: cleanFacts.currencySymbol || '$',
        monthlyRent: Number(payload.monthlyRent) || 0,
        securityDeposit: Number(payload.securityDeposit) || 0,
        monthlyExtras: Number(payload.monthlyExtras) || 0,
        leaseTermMonths: Number(payload.leaseTermMonths) || 12,
        noticePeriodDays: Number(payload.noticePeriodDays) || 30,
        lateFeePercent: Number(payload.lateFeePercent) || 0,
        hasAutoRenewal: Boolean(payload.hasAutoRenewal),
        flagCount: Number(payload.flagCount) || 0,
        highFlagCount: Number(payload.highFlagCount) || 0,
        facts: cleanFacts,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({ lease: saved });
    } catch (err) {
      console.error('POST /api/insights/leases failed:', err);
      res.status(500).json({ error: 'Unable to save anonymized lease.' });
    }
  });

  app.patch('/api/insights/leases/:id', requireAuth, vaultWriteRateLimit, async (req, res) => {
    try {
      const user = req.authUser!;
      const leaseId = String(req.params.id || '').trim();
      if (!leaseId || leaseId.length > 80) {
        res.status(400).json({ error: 'Invalid lease id.' });
        return;
      }

      const body = req.body as { label?: unknown; monthlyExtras?: unknown };
      const patch: { label?: string; monthlyExtras?: number } = {};
      if (typeof body.label === 'string' && body.label.trim()) {
        const leakAudit = auditPayloadForLeaks(body.label, []);
        if (!leakAudit.passed) {
          res.status(400).json({
            error: 'Lease label cannot include personal data (email, phone, address, or SSN).',
          });
          return;
        }
        patch.label = body.label.trim().slice(0, 100);
      }
      if (typeof body.monthlyExtras === 'number' && Number.isFinite(body.monthlyExtras)) {
        patch.monthlyExtras = Math.max(0, Math.min(50000, Math.round(body.monthlyExtras)));
      }

      const updated = await updateSavedLease(user.uid, leaseId, patch);
      if (!updated) {
        res.status(404).json({ error: 'Saved lease not found.' });
        return;
      }
      res.json({ lease: updated });
    } catch (err) {
      console.error('PATCH /api/insights/leases/:id failed:', err);
      res.status(500).json({ error: 'Unable to update saved lease.' });
    }
  });

  app.delete('/api/insights/leases/:id', requireAuth, vaultWriteRateLimit, async (req, res) => {
    try {
      const user = req.authUser!;
      const leaseId = String(req.params.id || '').trim();
      if (!leaseId || leaseId.length > 80) {
        res.status(400).json({ error: 'Invalid lease id.' });
        return;
      }
      const deleted = await deleteSavedLease(user.uid, leaseId);
      if (!deleted) {
        res.status(404).json({ error: 'Saved lease not found.' });
        return;
      }
      res.json({ deleted: true, id: leaseId });
    } catch (err) {
      console.error('DELETE /api/insights/leases/:id failed:', err);
      res.status(500).json({ error: 'Unable to delete saved lease.' });
    }
  });

  // =========================================================================
  // 5. Gemini 4 Hydrogen Negotiation & Savings Forecast (2-Tier Neon Cached)
  // =========================================================================
  app.post('/api/insights/forecast', requireAuth, forecastRateLimit, async (req, res) => {
    try {
      const body = req.body as {
        lease?: SavedAnonymizedLease;
        annualIncreasePct?: number;
      };

      const cleanFacts = sanitizeIncomingFacts(body?.lease?.facts);
      if (!body?.lease || !cleanFacts) {
        res.status(400).json({ error: 'Anonymized lease facts are required for forecasting.' });
        return;
      }

      // Server-side Zero-PII gate before touching Gemini or Neon cache
      const sanitizedLease: SavedAnonymizedLease = {
        ...body.lease,
        facts: cleanFacts,
      };
      const leakAudit = auditPayloadForLeaks(JSON.stringify(sanitizedLease), []);
      if (!leakAudit.passed) {
        res.status(400).json({
          error: 'Privacy Firewall blocked this forecast because personal data patterns were detected.',
          leaks: leakAudit.potentialLeaks,
        });
        return;
      }

      const annualIncreasePct =
        typeof body.annualIncreasePct === 'number' && Number.isFinite(body.annualIncreasePct)
          ? Math.max(0, Math.min(20, body.annualIncreasePct))
          : 5;

      const brief = await generateNegotiationBriefServer(sanitizedLease, annualIncreasePct);
      res.json({ brief });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate negotiation brief.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 502;
      res.status(status).json({ error: message });
    }
  });

  // =========================================================================
  // 6. Vite Dev Middleware OR Production Static Serving
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PrivLens full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PrivLens server:', err);
  process.exit(1);
});
