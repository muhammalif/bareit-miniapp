-- Wallet-based challenge XP migration (idempotent)
-- Date: 2026-04-29
-- Purpose:
-- 1) Add wallet columns on challenges
-- 2) Backfill wallet values from legacy fid linkage
-- 3) Replace XP trigger function with wallet-first + fid fallback
-- 4) Add indexes for wallet-based challenge history reads

BEGIN;

-- 1) Add wallet columns (idempotent)
ALTER TABLE public.challenges
  ADD COLUMN IF NOT EXISTS challenger_wallet text,
  ADD COLUMN IF NOT EXISTS target_wallet text;

-- 2) Backfill historical rows from legacy fid -> profiles.wallet_address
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

-- 3) Replace trigger function in-place (trigger_award_challenge_xp keeps calling this)
CREATE OR REPLACE FUNCTION public.handle_challenge_xp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- INSERT case: award only if row is inserted already in COMPLETED state.
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'COMPLETED' THEN
      -- Challenger: wallet-first, fallback fid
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

      -- Target: wallet-first, fallback fid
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

  -- UPDATE case: award only once at transition to COMPLETED.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'COMPLETED'
       AND COALESCE(OLD.status, '') IS DISTINCT FROM 'COMPLETED' THEN
      -- Challenger: wallet-first, fallback fid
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

      -- Target: wallet-first, fallback fid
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

-- 4) Wallet indexes for history lookups
CREATE INDEX IF NOT EXISTS idx_challenges_challenger_wallet
  ON public.challenges (challenger_wallet);

CREATE INDEX IF NOT EXISTS idx_challenges_target_wallet
  ON public.challenges (target_wallet);
