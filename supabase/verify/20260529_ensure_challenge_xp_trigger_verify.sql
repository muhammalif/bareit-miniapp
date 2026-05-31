-- ============================================================================
-- Verify: 20260529_ensure_challenge_xp_trigger
-- Purpose: Confirm the trigger exists and the function returns trigger type
-- Expected: One row for the trigger, one row for handle_challenge_xp()
-- ============================================================================

-- 1) Confirm the trigger exists and points to the correct function
SELECT
    trigger_name,
    event_manipulation AS event,
    action_timing AS timing,
    action_statement AS definition
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'challenges'
  AND trigger_name = 'trigger_award_challenge_xp';

-- 2) Confirm the referenced function exists and returns trigger
SELECT
    p.proname AS function_name,
    pg_get_function_result(p.oid) AS return_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'handle_challenge_xp';
