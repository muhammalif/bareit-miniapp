-- ============================================================================
-- Migration: wallet_based_challenge_xp
-- Date: 2026-04-29
-- Purpose:
--   Phase 4 migration — transition from fid-based identity to wallet-based
--   identity for the challenges table.
--
-- Changes:
--   1) Add `challenger_wallet` and `target_wallet` columns (idempotent)
--   2) Backfill existing rows from legacy fid -> profiles.wallet_address
--   3) Rewrite handle_challenge_xp() trigger function with wallet-first
--      lookup + fid fallback for backward compatibility
--   4) Add wallet-based indexes for challenge history queries
--
-- Backward compatibility:
--   The trigger function checks wallet_address first. If the wallet column
--   is NULL or the lookup returns no match, it falls back to legacy fid.
--   This ensures historical rows (which may only have fid) still award XP.
-- ============================================================================

BEGIN;

-- 1) Add wallet columns (idempotent — safe to re-run)
ALTER TABLE public.challenges
  ADD COLUMN IF NOT EXISTS challenger_wallet text,
  ADD COLUMN IF NOT EXISTS target_wallet text;

-- 2) Backfill historical rows: join fid -> wallet_address from profiles
UPDATE public.challenges c
SET challenger_wallet = lower(p.wallet_address)
FROM public.profiles p
WHERE c.challenger_wallet IS NULL
  AND c.challenger_fid IS NOT NULL
  AND p.fid = c.challenger_fid
  AND p.wallet_address IS NOT NULL;

UPDATE public.challenges c
SET target_wallet = lower(p.wallet_address)
FROM public.profiles p
WHERE c.target_wallet IS NULL
  AND c.target_fid IS NOT NULL
  AND p.fid = c.target_fid
  AND p.wallet_address IS NOT NULL;

-- 3) Rewrite XP trigger function (idempotent — CREATE OR REPLACE)
--     Trigger name: trigger_award_challenge_xp (created in separate migration)
CREATE OR REPLACE FUNCTION public.handle_challenge_xp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- INSERT case: award XP if row is inserted already COMPLETED
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'COMPLETED' THEN
      -- Challenger: wallet-first, fallback to fid
      IF NEW.challenger_wallet IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_challenger, 0)
        WHERE lower(wallet_address) = lower(NEW.challenger_wallet);

        IF NOT FOUND AND NEW.challenger_fid IS NOT NULL THEN
          UPDATE public.profiles
          SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_challenger, 0)
          WHERE fid = NEW.challenger_fid;
        END IF;
      ELSIF NEW.challenger_fid IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_challenger, 0)
        WHERE fid = NEW.challenger_fid;
      END IF;

      -- Target: wallet-first, fallback to fid
      IF NEW.target_wallet IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_target, 0)
        WHERE lower(wallet_address) = lower(NEW.target_wallet);

        IF NOT FOUND AND NEW.target_fid IS NOT NULL THEN
          UPDATE public.profiles
          SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_target, 0)
          WHERE fid = NEW.target_fid;
        END IF;
      ELSIF NEW.target_fid IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_target, 0)
        WHERE fid = NEW.target_fid;
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  -- UPDATE case: award XP only once at transition to COMPLETED
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'COMPLETED'
       AND COALESCE(OLD.status, '') IS DISTINCT FROM 'COMPLETED' THEN
      -- Challenger: wallet-first, fallback to fid
      IF NEW.challenger_wallet IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_challenger, 0)
        WHERE lower(wallet_address) = lower(NEW.challenger_wallet);

        IF NOT FOUND AND NEW.challenger_fid IS NOT NULL THEN
          UPDATE public.profiles
          SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_challenger, 0)
          WHERE fid = NEW.challenger_fid;
        END IF;
      ELSIF NEW.challenger_fid IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_challenger, 0)
        WHERE fid = NEW.challenger_fid;
      END IF;

      -- Target: wallet-first, fallback to fid
      IF NEW.target_wallet IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_target, 0)
        WHERE lower(wallet_address) = lower(NEW.target_wallet);

        IF NOT FOUND AND NEW.target_fid IS NOT NULL THEN
          UPDATE public.profiles
          SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_target, 0)
          WHERE fid = NEW.target_fid;
        END IF;
      ELSIF NEW.target_fid IS NOT NULL THEN
        UPDATE public.profiles
        SET total_xp = COALESCE(total_xp, 0) + COALESCE(NEW.xp_target, 0)
        WHERE fid = NEW.target_fid;
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

COMMIT;

-- 4) Wallet indexes for challenge history lookups (idempotent)
CREATE INDEX IF NOT EXISTS idx_challenges_challenger_wallet
  ON public.challenges (challenger_wallet);

CREATE INDEX IF NOT EXISTS idx_challenges_target_wallet
  ON public.challenges (target_wallet);
