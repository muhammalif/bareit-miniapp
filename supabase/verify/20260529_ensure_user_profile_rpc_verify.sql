-- ============================================================================
-- Verify: 20260529_ensure_user_profile_rpc
-- Purpose: Confirm the RPC exists, is SECURITY DEFINER, and works
-- Expected:
--   1) Function ensure_user_profile exists with 4 params
--   2) Security is DEFINER
--   3) Calling the function creates a row that can be cleaned up
-- ============================================================================

-- 1) Check the function exists with correct definition
SELECT
    p.proname AS function_name,
    pg_get_functiondef(p.oid) AS function_definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'ensure_user_profile';

-- 2) Confirm it's SECURITY DEFINER
SELECT
    p.proname,
    CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END AS security
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'ensure_user_profile';

-- 3) Quick smoke test: call with a test address, then verify row exists
SELECT public.ensure_user_profile(
    '0x0000000000000000000000000000000000000001',
    'test_user',
    'Test User',
    NULL
);

SELECT wallet_address, username, display_name, total_xp, streak_count
FROM public.profiles
WHERE wallet_address = '0x0000000000000000000000000000000000000001';

-- Clean up test row (idempotent — safe to re-run)
DELETE FROM public.profiles
WHERE wallet_address = '0x0000000000000000000000000000000000000001';
