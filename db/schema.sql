-- ============================================================
-- Trip Planner – Neon schema
--
-- Requires Neon Auth (users live in neon_auth."user") and the
-- Neon Data API (requests run as the "authenticated" role, and
-- auth.uid() returns the signed-in user's id).
--
-- Safe to re-run: tables use IF NOT EXISTS, functions use
-- CREATE OR REPLACE, and policies are dropped before re-creating.
-- ============================================================

-- ------------------------------------------------------------
-- Tables
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.trips (
  trip_id    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  trip_name  TEXT        NOT NULL,
  start_date DATE,
  end_date   DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.locations (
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

CREATE TABLE IF NOT EXISTS public.trip_users (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id  UUID NOT NULL REFERENCES public.trips(trip_id)  ON DELETE CASCADE,
  user_id  UUID NOT NULL REFERENCES neon_auth."user"(id)   ON DELETE CASCADE,
  role     TEXT NOT NULL DEFAULT 'viewer'
             CHECK (role IN ('viewer', 'editor', 'owner')),
  UNIQUE (trip_id, user_id)
);

-- ------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------

CREATE INDEX IF NOT EXISTS trips_user_id_idx      ON public.trips(user_id);
CREATE INDEX IF NOT EXISTS locations_trip_id_idx  ON public.locations(trip_id);
CREATE INDEX IF NOT EXISTS locations_order_idx    ON public.locations(trip_id, order_index);
CREATE INDEX IF NOT EXISTS trip_users_trip_id_idx ON public.trip_users(trip_id);
CREATE INDEX IF NOT EXISTS trip_users_user_id_idx ON public.trip_users(user_id);

-- ------------------------------------------------------------
-- Table privileges for the Data API (RLS below filters rows)
-- ------------------------------------------------------------

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trips      TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.locations  TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_users TO authenticated;

-- ------------------------------------------------------------
-- Helper functions
-- SECURITY DEFINER lets these read the tables without RLS, which
-- stops trips <-> trip_users policies from recursing into each other.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_trip_owner(p_trip_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trips
    WHERE trip_id = p_trip_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_trip_member(p_trip_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trip_users
    WHERE trip_id = p_trip_id
      AND user_id = auth.uid()
  );
$$;

-- Used by shareTrip() to resolve a user id from an email address.
CREATE OR REPLACE FUNCTION public.get_user_id_by_email(email TEXT)
RETURNS TABLE (id UUID)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id
  FROM neon_auth."user" u
  WHERE lower(u.email) = lower(get_user_id_by_email.email);
$$;

REVOKE ALL ON FUNCTION public.get_user_id_by_email(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(TEXT) TO authenticated;

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------

ALTER TABLE public.trips      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_users ENABLE ROW LEVEL SECURITY;

-- trips: owner can fully manage; shared users can read
DROP POLICY IF EXISTS "Owners can manage their trips" ON public.trips;
CREATE POLICY "Owners can manage their trips"
  ON public.trips FOR ALL TO authenticated
  USING      (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Shared users can view trips" ON public.trips;
CREATE POLICY "Shared users can view trips"
  ON public.trips FOR SELECT TO authenticated
  USING (public.is_trip_member(trip_id));

-- locations: owner of the parent trip can fully manage; shared users can read
DROP POLICY IF EXISTS "Owners can manage locations on their trips" ON public.locations;
CREATE POLICY "Owners can manage locations on their trips"
  ON public.locations FOR ALL TO authenticated
  USING      (public.is_trip_owner(trip_id))
  WITH CHECK (public.is_trip_owner(trip_id));

DROP POLICY IF EXISTS "Shared users can view locations" ON public.locations;
CREATE POLICY "Shared users can view locations"
  ON public.locations FOR SELECT TO authenticated
  USING (public.is_trip_member(trip_id));

-- trip_users: trip owner can manage sharing; members can view their own record
DROP POLICY IF EXISTS "Owners can manage sharing" ON public.trip_users;
CREATE POLICY "Owners can manage sharing"
  ON public.trip_users FOR ALL TO authenticated
  USING      (public.is_trip_owner(trip_id))
  WITH CHECK (public.is_trip_owner(trip_id));

DROP POLICY IF EXISTS "Members can view their own sharing record" ON public.trip_users;
CREATE POLICY "Members can view their own sharing record"
  ON public.trip_users FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ------------------------------------------------------------
-- Bookings (flights, trains, stays, tours, ...) imported from
-- email or added by hand. Shown on the trip's Overview tab.
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.bookings (
  booking_id      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id         UUID        NOT NULL REFERENCES public.trips(trip_id) ON DELETE CASCADE,
  type            TEXT        NOT NULL DEFAULT 'other'
                    CHECK (type IN ('flight', 'train', 'stay', 'tour', 'car', 'other')),
  title           TEXT        NOT NULL,
  provider        TEXT,
  reference       TEXT,
  location_name   TEXT,
  from_location   TEXT,
  to_location     TEXT,
  start_date      DATE,
  start_time      TIME,
  end_date        DATE,
  end_time        TIME,
  source_email_id TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- The same email can only be imported into a trip once
  UNIQUE (trip_id, source_email_id)
);

CREATE INDEX IF NOT EXISTS bookings_trip_id_idx ON public.bookings(trip_id, start_date, start_time);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can manage bookings on their trips" ON public.bookings;
CREATE POLICY "Owners can manage bookings on their trips"
  ON public.bookings FOR ALL TO authenticated
  USING      (public.is_trip_owner(trip_id))
  WITH CHECK (public.is_trip_owner(trip_id));

DROP POLICY IF EXISTS "Shared users can view bookings" ON public.bookings;
CREATE POLICY "Shared users can view bookings"
  ON public.bookings FOR SELECT TO authenticated
  USING (public.is_trip_member(trip_id));
