-- ============================================================================
-- Migration: ensure_user_profile_rpc
-- Date: 2026-05-29
-- Purpose:
--   Creates the SECURITY DEFINER RPC `ensure_user_profile` that lets
--   first-time users create their profile row before RLS has a chance to
--   reject the write. Since `anon` users can't INSERT into `profiles`
--   without going through RLS (which checks for existing rows they don't
--   have yet), this RPC bypasses RLS via SECURITY DEFINER.
--
-- Called from:
--   app/lib/queries.ts → supabase.rpc('ensure_user_profile', {...})
--
-- Fallback in code:
--   If this RPC fails, the frontend falls back to a direct upsert using
--   the anon key (which works after the RLS policies in the 20260530
--   migration are active).
--
-- Idempotent:
--   Uses CREATE OR REPLACE FUNCTION — safe to re-run.
-- ============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.ensure_user_profile(
    p_wallet_address text,
    p_username text,
    p_display_name text DEFAULT NULL,
    p_pfp_url text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (
        wallet_address,
        username,
        display_name,
        pfp_url,
        total_xp,
        streak_count,
        last_active,
        created_at
    ) VALUES (
        lower(p_wallet_address),
        p_username,
        p_display_name,
        p_pfp_url,
        0,
        0,
        now(),
        now()
    )
    ON CONFLICT (wallet_address) DO UPDATE SET
        username      = COALESCE(p_username, profiles.username),
        display_name  = COALESCE(p_display_name, profiles.display_name),
        pfp_url       = COALESCE(p_pfp_url, profiles.pfp_url),
        last_active   = now();
END;
$$;

COMMIT;
