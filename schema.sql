-- CloudWise Neon Postgres schema (plain SQL, zero paid extensions).
-- Run this once in the Neon SQL Editor before saving scenarios.

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  workload JSONB NOT NULL,
  estimate JSONB NOT NULL,
  recommendation JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
