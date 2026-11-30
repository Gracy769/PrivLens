-- Privacy-preserving AI diagnostics. No user IDs, prompts, or lease content.
CREATE TABLE IF NOT EXISTS ai_diagnostics_daily (
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'analysis_completed', 'analysis_fallback',
    'negotiation_brief_completed', 'negotiation_brief_failed'
  )),
  inference_source TEXT NOT NULL CHECK (inference_source IN (
    'ON_DEVICE', 'IN_CLOUD', 'LOCAL_FALLBACK', 'NOT_APPLICABLE'
  )),
  error_category TEXT NOT NULL CHECK (error_category IN (
    'none', 'offline', 'app_check', 'quota', 'model', 'unknown'
  )),
  event_count BIGINT NOT NULL DEFAULT 0 CHECK (event_count >= 0),
  PRIMARY KEY (event_date, event_type, inference_source, error_category)
);

CREATE INDEX IF NOT EXISTS idx_ai_diagnostics_daily_date
  ON ai_diagnostics_daily (event_date DESC);
