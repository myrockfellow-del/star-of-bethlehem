-- Daily call tracking tables for Call Out Santa (Gemini Live API zero-billing guardrails)
CREATE TABLE IF NOT EXISTS santa_call_ip_daily (
  day_key TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (day_key, ip_hash)
);

CREATE TABLE IF NOT EXISTS santa_call_global_daily (
  day_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
