-- ============================================================================
-- Verify: 20260429_wallet_based_challenge_xp
-- Purpose: Confirm wallet columns, indexes, trigger function, and backfill
--
-- Checks:
--   0) challenger_wallet + target_wallet columns exist
--   1) Wallet indexes exist
--   2) trigger_award_challenge_xp points to handle_challenge_xp()
--   3) Backfill: no rows with fid but missing wallet
--   4) Wallet-based history query uses index scans
-- ============================================================================

-- 0) Check wallet columns exist
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'challenges'
  AND column_name IN ('challenger_wallet', 'target_wallet')
ORDER BY column_name;

-- 1) Check wallet indexes exist
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'challenges'
  AND indexname IN ('idx_challenges_challenger_wallet', 'idx_challenges_target_wallet')
ORDER BY indexname;

-- 2) Confirm trigger points to handle_challenge_xp()
SELECT trigger_name, action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'challenges'
  AND trigger_name = 'trigger_award_challenge_xp';

-- 3) Check backfill: rows with fid but still no wallet are anomalies
SELECT
  COUNT(*) FILTER (WHERE challenger_fid IS NOT NULL AND challenger_wallet IS NULL) AS challenger_missing_wallet_after_backfill,
  COUNT(*) FILTER (WHERE target_fid IS NOT NULL AND target_wallet IS NULL) AS target_missing_wallet_after_backfill
FROM public.challenges;

-- 4) Verify wallet history query uses wallet indexes
EXPLAIN
SELECT id
FROM public.challenges
WHERE challenger_wallet = '0x0000000000000000000000000000000000000000'
   OR target_wallet = '0x0000000000000000000000000000000000000000'
ORDER BY created_at DESC
LIMIT 50;
