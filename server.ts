import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { auditPayloadForLeaks } from './src/lib/redaction';
import type { SavedAnonymizedLease } from './src/lib/insightsMath';
import { issueSessionToken, requireAuth } from './server/authMiddleware';
import {
  deleteSavedLease,
  getRenterProfile,
  isNeonConfigured,
  listSavedLeases,
  saveAnonymizedLease,
  upsertRenterProfile,
} from './server/neonDb';
import { generateNegotiationBriefServer, SERVER_GEMINI_MODEL } from './server/aiBackend';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // =========================================================================
  // 1. Health & Backend Status (no secrets exposed)
  // =========================================================================
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      storage: isNeonConfigured() ? 'neon_postgres' : 'memory_preview',
      aiModel: SERVER_GEMINI_MODEL,
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== '$API_KEY'
      ),
    });
  });

  // =========================================================================
  // 2. Signed Session Issuance (holds Bearer token in React memory, not localStorage)
  // =========================================================================
  app.post('/api/auth/session', (req, res) => {
    const body = req.body as { uid?: unknown; email?: unknown; displayName?: unknown };
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 80)
        : email.split('@')[0] || 'Renter';

    if (!uid || uid.length > 128 || !email || !email.includes('@') || email.length > 160) {
      res.status(400).json({ error: 'Valid account identity is required to start a session.' });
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

  app.put('/api/insights/profile', requireAuth, async (req, res) => {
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

  app.post('/api/insights/leases', requireAuth, async (req, res) => {
    try {
      const user = req.authUser!;
      const payload = req.body as Partial<SavedAnonymizedLease>;

      if (!payload || typeof payload.label !== 'string' || !payload.facts) {
        res.status(400).json({ error: 'Missing required lease label or anonymized facts.' });
        return;
      }

      // SERVER-SIDE ZERO-PII GATE: Reject any payload containing raw SSN/email/phone/address
      const serialized = JSON.stringify({
        label: payload.label,
        facts: payload.facts,
      });
      const leakAudit = auditPayloadForLeaks(serialized, []);
      if (!leakAudit.passed) {
        res.status(400).json({
          error: 'Privacy Firewall rejected this payload because personal data patterns were detected.',
          leaks: leakAudit.potentialLeaks,
        });
        return;
      }

      const id =
        typeof payload.id === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(payload.id)
          ? payload.id
          : `lease_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const saved = await saveAnonymizedLease(user.uid, user.displayName, {
        id,
        userId: user.uid,
        label: payload.label,
        region: payload.region || 'general',
        currencySymbol: payload.currencySymbol || '$',
        monthlyRent: Number(payload.monthlyRent) || 0,
        securityDeposit: Number(payload.securityDeposit) || 0,
        monthlyExtras: Number(payload.monthlyExtras) || 0,
        leaseTermMonths: Number(payload.leaseTermMonths) || 12,
        noticePeriodDays: Number(payload.noticePeriodDays) || 30,
        lateFeePercent: Number(payload.lateFeePercent) || 0,
        hasAutoRenewal: Boolean(payload.hasAutoRenewal),
        flagCount: Number(payload.flagCount) || 0,
        highFlagCount: Number(payload.highFlagCount) || 0,
        facts: payload.facts,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({ lease: saved });
    } catch (err) {
      console.error('POST /api/insights/leases failed:', err);
      res.status(500).json({ error: 'Unable to save anonymized lease.' });
    }
  });

  app.delete('/api/insights/leases/:id', requireAuth, async (req, res) => {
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
  app.post('/api/insights/forecast', requireAuth, async (req, res) => {
    try {
      const body = req.body as {
        lease?: SavedAnonymizedLease;
        annualIncreasePct?: number;
      };

      if (!body?.lease || !body.lease.facts) {
        res.status(400).json({ error: 'Anonymized lease facts are required for forecasting.' });
        return;
      }

      // Server-side Zero-PII gate before touching Gemini or Neon cache
      const leakAudit = auditPayloadForLeaks(JSON.stringify(body.lease), []);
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

      const brief = await generateNegotiationBriefServer(body.lease, annualIncreasePct);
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
