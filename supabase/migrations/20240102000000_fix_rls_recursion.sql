-- ============================================================
-- Fix: infinite recursion in RLS policies
--
-- Root cause: trips policies query trip_users, and trip_users
-- policies query trips, creating a circular reference.
--
-- Fix: SECURITY DEFINER helper functions bypass RLS on their
-- inner queries, breaking the cycle.
-- ============================================================

-- ------------------------------------------------------------
-- Helper functions (SECURITY DEFINER = runs without RLS)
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

-- ------------------------------------------------------------
-- trips: replace the shared-users SELECT policy
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Shared users can view trips" ON public.trips;

CREATE POLICY "Shared users can view trips"
  ON public.trips FOR SELECT
  USING (public.is_trip_member(trip_id));

-- ------------------------------------------------------------
-- locations: replace both policies
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Owners can manage locations on their trips" ON public.locations;
DROP POLICY IF EXISTS "Shared users can view locations"            ON public.locations;

CREATE POLICY "Owners can manage locations on their trips"
  ON public.locations FOR ALL
  USING     (public.is_trip_owner(trip_id))
  WITH CHECK (public.is_trip_owner(trip_id));

CREATE POLICY "Shared users can view locations"
  ON public.locations FOR SELECT
  USING (public.is_trip_member(trip_id));

-- ------------------------------------------------------------
-- trip_users: replace the owner management policy
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Owners can manage sharing" ON public.trip_users;

CREATE POLICY "Owners can manage sharing"
  ON public.trip_users FOR ALL
  USING     (public.is_trip_owner(trip_id))
  WITH CHECK (public.is_trip_owner(trip_id));
