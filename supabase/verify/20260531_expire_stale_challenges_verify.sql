-- ============================================================================
-- Verify: 20260531_expire_stale_challenges
-- Purpose: Confirm the RPC exists and test dry-run count
--
-- Expected:
--   1) Function expire_stale_challenges exists, returns integer
--   2) Dry-run: shows how many PENDING challenges are past expiry
-- ============================================================================

-- 1) Confirm function exists
SELECT
    p.proname AS function_name,
    pg_get_function_result(p.oid) AS return_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'expire_stale_challenges';

-- 2) Dry-run: count how many PENDING challenges would be affected
SELECT COUNT(*) AS pending_expired
FROM public.challenges
WHERE status = 'PENDING'
  AND expired_at < now();
