-- ============================================================================
-- Migration: profiles_wallet_upsert_fix
-- Date: 2026-04-29
-- Purpose:
--   Fixes PostgREST error 42P10 ("conflict/or/using action...").
--   The `onConflict: 'wallet_address'` upsert in the JS client requires a
--   matching unique index on the target column. This migration ensures it.
--
-- Context:
--   After migrating to wallet-based identity (Phase 4), the profiles table
--   uses `wallet_address` as the primary upsert key. PG requires a unique
--   constraint for ON CONFLICT to reference. Since the primary key migration
--   may not have created this index explicitly, we add it here.
-- ============================================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_wallet_address_unique
  ON public.profiles (wallet_address);

COMMIT;
