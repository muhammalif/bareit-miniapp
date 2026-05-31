-- ============================================================================
-- Migration: ensure_challenge_xp_trigger
-- Date: 2026-05-29
-- Purpose:
--   Ensures the `trigger_award_challenge_xp` trigger exists on the
--   `public.challenges` table. The trigger function handle_challenge_xp()
--   was redefined in the 20260429 migration, but the CREATE TRIGGER statement
--   itself may not have been committed. This migration guarantees the trigger
--   is present regardless of how it was originally created.
--
-- Trigger behavior:
--   - Fires AFTER INSERT OR UPDATE on challenges
--   - Calls handle_challenge_xp() which awards XP to challenger/target
--     when status transitions to COMPLETED
--
-- Idempotent:
--   Drops the trigger first if it already exists, then re-creates it.
--   Safe to run multiple times.
-- ============================================================================

BEGIN;

DROP TRIGGER IF EXISTS trigger_award_challenge_xp ON public.challenges;

CREATE TRIGGER trigger_award_challenge_xp
    AFTER INSERT OR UPDATE ON public.challenges
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_challenge_xp();

COMMIT;
