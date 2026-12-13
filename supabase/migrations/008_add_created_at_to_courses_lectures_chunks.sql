-- Migration 008: Add created_at to courses, lectures, and chunks tables
--
-- Uses DEFAULT now() so:
--   • Existing rows are backfilled with the migration timestamp (never NULL)
--   • New rows are auto-stamped without any application-side change
--   • No application code changes required
--
-- IF NOT EXISTS guards make this idempotent (safe to re-run).

ALTER TABLE courses
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE lectures
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE chunks
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
