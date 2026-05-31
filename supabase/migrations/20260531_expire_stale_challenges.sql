-- ============================================================================
-- Migration: expire_stale_challenges
-- Date: 2026-05-31
-- Purpose:
--   Creates the SECURITY DEFINER RPC `expire_stale_challenges()` that
--   updates all PENDING challenges past their expiry timestamp to EXPIRED
--   status. Designed to be called by a cron job (Vercel CRON, cron-job.org,
--   or pg_cron) every 30 minutes.
--
-- Returns:
--   integer — number of rows updated
--
-- Cron integration options:
--   1. Vercel CRON (vercel.json):  "crons": [{ "path": "/api/cron/expire-challenges", "schedule": "*/30 * * * *" }]
--   2. cron-job.org:               POST https://<app>/api/cron/expire-challenges
--   3. pg_cron (Supabase):         SELECT cron.schedule('expire-challenges', '*/30 * * * *', $$SELECT expire_stale_challenges()$$);
--   4. Manual:                     SELECT expire_stale_challenges();
--
-- Idempotent:
--   Uses CREATE OR REPLACE FUNCTION — safe to re-run.
--   UPDATE only affects rows WHERE status = 'PENDING' AND expired_at < now(),
--   so already-expired rows are not affected.
-- ============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.expire_stale_challenges()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    updated_count integer;
BEGIN
    UPDATE public.challenges
    SET status = 'EXPIRED'
    WHERE status = 'PENDING'
      AND expired_at < now();

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RETURN updated_count;
END;
$$;

COMMIT;
