-- Verification for 20260429_profiles_wallet_upsert_fix.sql

SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'profiles'
  AND indexname = 'idx_profiles_wallet_address_unique';
