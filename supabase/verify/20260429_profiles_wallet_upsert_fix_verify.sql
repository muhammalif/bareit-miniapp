-- ============================================================================
-- Verify: 20260429_profiles_wallet_upsert_fix
-- Purpose: Confirm the unique index on wallet_address exists
-- Expected: One row showing idx_profiles_wallet_address_unique
-- ============================================================================

SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'profiles'
  AND indexname = 'idx_profiles_wallet_address_unique';
