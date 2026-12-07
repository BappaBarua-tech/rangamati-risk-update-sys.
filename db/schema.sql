-- Run this once in your database (Neon / Supabase SQL editor)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT        NOT NULL,
  phone         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  role          TEXT        NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  area          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS risk_zones (
  id          SERIAL PRIMARY KEY,
  reporter_id INTEGER     NOT NULL REFERENCES users(id),
  type        TEXT        NOT NULL,
  severity    TEXT        NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  description TEXT,
  area        TEXT        NOT NULL,
  lat         DOUBLE PRECISION,
  lng         DOUBLE PRECISION,
  radius_m    INTEGER     NOT NULL DEFAULT 500,
  status      TEXT        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS risk_zone_history (
  id           SERIAL PRIMARY KEY,
  risk_zone_id INTEGER     NOT NULL REFERENCES risk_zones(id) ON DELETE CASCADE,
  changed_by   INTEGER     NOT NULL REFERENCES users(id),
  action       TEXT        NOT NULL,   -- created | updated | resolved | reopened
  old_status   TEXT,
  new_status   TEXT,
  old_severity TEXT,
  new_severity TEXT,
  note         TEXT,
  changed_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zones_status  ON risk_zones(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_history_zone  ON risk_zone_history(risk_zone_id, changed_at DESC);
