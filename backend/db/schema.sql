-- ANVORA database schema (PostgreSQL 13+).
-- Idempotent: runs on every server start. {{schema}} is replaced with DB_SCHEMA (default "public").
-- New modules add their tables here.

CREATE SCHEMA IF NOT EXISTS "{{schema}}";

CREATE TABLE IF NOT EXISTS "{{schema}}"."users" (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           varchar(60)  NOT NULL CHECK (char_length(trim(name)) >= 2),
  email          varchar(254) NOT NULL UNIQUE CHECK (email = lower(email) AND email ~ '^\S+@\S+\.\S+$'),
  password_hash  text,
  google_id      text UNIQUE,
  avatar         text,
  home_city      varchar(60),
  interests      text[]      NOT NULL DEFAULT '{}',
  travel_style   varchar(10) NOT NULL DEFAULT 'standard' CHECK (travel_style IN ('budget', 'standard', 'luxury')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "{{schema}}"."destinations" (
  id              serial PRIMARY KEY,
  slug            varchar(60)  NOT NULL UNIQUE CHECK (slug = lower(slug)),
  name            varchar(80)  NOT NULL,
  state           varchar(80)  NOT NULL,
  region          varchar(20)  CHECK (region IN ('North', 'South', 'East', 'West', 'Central', 'North-East', 'Islands')),
  categories      text[]       NOT NULL DEFAULT '{}',
  lat             double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng             double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  tagline         text,
  description     text,
  best_months     int[]        NOT NULL DEFAULT '{}',
  best_time_text  text,
  ideal_days      int          CHECK (ideal_days >= 1),
  cost_per_day    jsonb        NOT NULL DEFAULT '{}',
  rating          numeric(2,1) CHECK (rating BETWEEN 0 AND 5),
  image           text,
  attractions     jsonb        NOT NULL DEFAULT '[]',
  foods           text[]       NOT NULL DEFAULT '{}',
  created_at      timestamptz  NOT NULL DEFAULT now(),
  updated_at      timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS destinations_categories_idx ON "{{schema}}"."destinations" USING gin (categories);

CREATE TABLE IF NOT EXISTS "{{schema}}"."trips" (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES "{{schema}}"."users"(id) ON DELETE CASCADE,
  destination_id    int  REFERENCES "{{schema}}"."destinations"(id) ON DELETE SET NULL,
  destination_name  varchar(80)  NOT NULL,
  title             varchar(120) NOT NULL,
  start_date        date NOT NULL,
  end_date          date NOT NULL,
  travellers        int  NOT NULL CHECK (travellers BETWEEN 1 AND 50),
  budget            numeric(12,2) NOT NULL CHECK (budget >= 0),
  travel_style      varchar(10) NOT NULL DEFAULT 'standard' CHECK (travel_style IN ('budget', 'standard', 'luxury')),
  interests         text[]      NOT NULL DEFAULT '{}',
  plan              jsonb       NOT NULL,
  source            varchar(10) NOT NULL CHECK (source IN ('ai', 'demo')),
  provider          varchar(40),
  status            varchar(10) NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trips_dates_check CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS trips_user_start_idx ON "{{schema}}"."trips" (user_id, start_date DESC);

-- Cache for third-party lookups (OpenStreetMap places, Open-Meteo climate), so each is fetched rarely.
CREATE TABLE IF NOT EXISTS "{{schema}}"."external_cache" (
  key         varchar(200) PRIMARY KEY,
  data        jsonb        NOT NULL,
  fetched_at  timestamptz  NOT NULL DEFAULT now()
);

-- Messages sent from the Contact page.
CREATE TABLE IF NOT EXISTS "{{schema}}"."contact_messages" (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        varchar(80)  NOT NULL,
  email       varchar(254) NOT NULL,
  topic       varchar(30)  NOT NULL DEFAULT 'general',
  message     text         NOT NULL CHECK (char_length(message) BETWEEN 10 AND 4000),
  user_id     uuid REFERENCES "{{schema}}"."users"(id) ON DELETE SET NULL,
  created_at  timestamptz  NOT NULL DEFAULT now()
);

-- Sign in with Apple links an account by Apple's stable user id (Google uses google_id above).
ALTER TABLE "{{schema}}"."users" ADD COLUMN IF NOT EXISTS apple_id text UNIQUE;

-- When the password was last changed. Sign-in tokens issued before it stop working.
ALTER TABLE "{{schema}}"."users" ADD COLUMN IF NOT EXISTS password_changed_at timestamptz;

-- Optional phone number on the profile. Only the account's owner can see or change it (GET/PATCH /api/auth/me).
ALTER TABLE "{{schema}}"."users" ADD COLUMN IF NOT EXISTS phone varchar(20);

-- Who a destination suits, for the Explore page's Children / Adults / Both filter.
ALTER TABLE "{{schema}}"."destinations" ADD COLUMN IF NOT EXISTS audience varchar(10) NOT NULL DEFAULT 'both'
  CHECK (audience IN ('children', 'adults', 'both'));

-- Remembers which schema and destination data are already applied, so a cold start can skip that work.
CREATE TABLE IF NOT EXISTS "{{schema}}"."app_meta" (key text PRIMARY KEY, value text NOT NULL);
REVOKE ALL ON "{{schema}}"."app_meta" FROM PUBLIC;
