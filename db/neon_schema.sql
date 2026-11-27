-- =============================================================================
-- PrivLens — Neon PostgreSQL Schema (Zero-Raw-PII Design)
-- =============================================================================
-- Run this SQL once in the Neon SQL Editor (https://console.neon.tech) after
-- creating your database.
--
-- PRIVACY CONTRACT:
--   * Raw lease text, tenant names, SSNs, phone numbers, bank accounts, and
--     street addresses are NEVER stored in Neon.
--   * Only user-approved anonymized lease metrics/facts, personal budget
--     preferences, and TTL-bounded Gemini response cache entries are stored.
-- =============================================================================

CREATE TABLE IF NOT EXISTS renter_profiles (
  user_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT 'Renter',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'es', 'fr')),
  preferred_region TEXT NOT NULL DEFAULT 'california',
  preferred_currency TEXT NOT NULL DEFAULT '$',
  target_monthly_budget INTEGER NOT NULL DEFAULT 2200 CHECK (target_monthly_budget >= 0 AND target_monthly_budget <= 100000),
  default_annual_increase_pct NUMERIC(4,2) NOT NULL DEFAULT 5.00 CHECK (default_annual_increase_pct >= 0 AND default_annual_increase_pct <= 25),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_anonymized_leases (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES renter_profiles(user_id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'general',
  currency_symbol TEXT NOT NULL DEFAULT '$',
  monthly_rent INTEGER NOT NULL DEFAULT 0,
  security_deposit INTEGER NOT NULL DEFAULT 0,
  monthly_extras INTEGER NOT NULL DEFAULT 0,
  lease_term_months INTEGER NOT NULL DEFAULT 12,
  notice_period_days INTEGER NOT NULL DEFAULT 30,
  late_fee_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  has_auto_renewal BOOLEAN NOT NULL DEFAULT FALSE,
  flag_count INTEGER NOT NULL DEFAULT 0,
  high_flag_count INTEGER NOT NULL DEFAULT 0,
  anonymized_facts JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_leases_user_created
  ON saved_anonymized_leases (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- Tier-2 Shared AI Cache (Neon PostgreSQL)
-- Caches strictly anonymized Gemini responses across serverless/Cloudflare
-- workers by SHA-256 input hash with automatic expiration (expires_at).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_response_cache (
  cache_key TEXT PRIMARY KEY,
  model_name TEXT NOT NULL,
  task_type TEXT NOT NULL,
  response_json JSONB NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_cache_expires_at
  ON ai_response_cache (expires_at);

-- Optional periodic cleanup query (can be run via pg_cron or scheduled worker):
-- DELETE FROM ai_response_cache WHERE expires_at < NOW();
