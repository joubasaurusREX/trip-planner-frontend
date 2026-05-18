-- ============================================================
-- Trip Planner – initial schema
-- ============================================================

-- UUID support (pre-installed on Supabase; kept for local dev)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------
-- Tables
-- ------------------------------------------------------------

CREATE TABLE public.trips (
  trip_id    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trip_name  TEXT        NOT NULL,
  start_date DATE,
  end_date   DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.locations (
  location_id    UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id        UUID             NOT NULL REFERENCES public.trips(trip_id) ON DELETE CASCADE,
  location_name  TEXT             NOT NULL,
  address        TEXT,
  latitude       DOUBLE PRECISION NOT NULL,
  longitude      DOUBLE PRECISION NOT NULL,
  order_index    INTEGER          NOT NULL DEFAULT 0,
  arrival_date   DATE,
  departure_date DATE,
  notes          TEXT             NOT NULL DEFAULT ''
);

CREATE TABLE public.trip_users (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id  UUID NOT NULL REFERENCES public.trips(trip_id) ON DELETE CASCADE,
  user_id  UUID NOT NULL REFERENCES auth.users(id)        ON DELETE CASCADE,
  role     TEXT NOT NULL DEFAULT 'viewer'
             CHECK (role IN ('viewer', 'editor', 'owner')),
  UNIQUE (trip_id, user_id)
);

-- ------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------

CREATE INDEX locations_trip_id_idx  ON public.locations(trip_id);
CREATE INDEX locations_order_idx    ON public.locations(trip_id, order_index);
CREATE INDEX trip_users_trip_id_idx ON public.trip_users(trip_id);
CREATE INDEX trip_users_user_id_idx ON public.trip_users(user_id);

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------

ALTER TABLE public.trips      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_users ENABLE ROW LEVEL SECURITY;

-- trips: owner can fully manage; shared users can read
CREATE POLICY "Owners can manage their trips"
  ON public.trips FOR ALL
  USING     (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Shared users can view trips"
  ON public.trips FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.trip_users tu
      WHERE tu.trip_id = trips.trip_id
        AND tu.user_id = auth.uid()
    )
  );

-- locations: owner of the parent trip can fully manage; shared users can read
CREATE POLICY "Owners can manage locations on their trips"
  ON public.locations FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.trips t
      WHERE t.trip_id = locations.trip_id
        AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.trips t
      WHERE t.trip_id = locations.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Shared users can view locations"
  ON public.locations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.trip_users tu
      WHERE tu.trip_id = locations.trip_id
        AND tu.user_id = auth.uid()
    )
  );

-- trip_users: trip owner can manage sharing; members can view their own record
CREATE POLICY "Owners can manage sharing"
  ON public.trip_users FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.trips t
      WHERE t.trip_id = trip_users.trip_id
        AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.trips t
      WHERE t.trip_id = trip_users.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can view their own sharing record"
  ON public.trip_users FOR SELECT
  USING (user_id = auth.uid());

-- ------------------------------------------------------------
-- Functions
-- ------------------------------------------------------------

-- Used by shareTrip() to resolve a user ID from an email address.
-- SECURITY DEFINER allows access to auth.users without exposing it via RLS.
CREATE OR REPLACE FUNCTION public.get_user_id_by_email(email TEXT)
RETURNS TABLE (id UUID)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT au.id
  FROM auth.users au
  WHERE au.email = get_user_id_by_email.email;
$$;
