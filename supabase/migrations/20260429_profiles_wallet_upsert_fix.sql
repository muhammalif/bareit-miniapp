-- Fix profiles upsert for wallet-based identity.
-- Prevents PostgREST 42P10 on `onConflict: 'wallet_address'`.
-- Date: 2026-04-29

BEGIN;

-- Ensure ON CONFLICT(wallet_address) has a matching unique arbiter.
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_wallet_address_unique
  ON public.profiles (wallet_address);

COMMIT;
