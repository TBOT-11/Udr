-- Dwaar content + privacy-friendly counters. Run in Neon (free tier). Idempotent.
CREATE TABLE IF NOT EXISTS content (
  key         text PRIMARY KEY,            -- 'places' | 'offers' | 'events' | 'news'
  data        jsonb NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
-- Tap counts are not stored here: /api/hit writes to Cloudflare Analytics Engine (free, no DB wake-ups).
