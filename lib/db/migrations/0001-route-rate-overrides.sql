-- Additive migration required before deploying route-fare editing.
-- Apply this SQL to the Neon database used by the Vercel API.
CREATE TABLE IF NOT EXISTS route_rate_overrides (
  route_slug TEXT PRIMARY KEY,
  kilometres INTEGER NOT NULL,
  sedan INTEGER NOT NULL,
  ertiga INTEGER NOT NULL,
  kia_carens INTEGER NOT NULL,
  innova_crysta INTEGER NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
