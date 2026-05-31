# Supabase Schema Contract — BareIt

This document describes the Supabase schema contract expected by the BareIt application code (`app/lib/queries.ts`, `app/lib/types.ts`).

---

## Folder Structure

```
supabase/
  migrations/           # 7 SQL migrations (run in order)
    20260429_profiles_wallet_upsert_fix.sql
    20260429_wallet_based_challenge_xp.sql
    20260529_ensure_challenge_xp_trigger.sql
    20260529_ensure_user_profile_rpc.sql
    20260529_seed_content_library.sql
    20260530_rls_policies.sql
    20260531_expire_stale_challenges.sql
  verify/               # Verification queries for each migration
    20260429_profiles_wallet_upsert_fix_verify.sql
    20260429_wallet_based_challenge_xp_verify.sql
    20260529_ensure_challenge_xp_trigger_verify.sql
    20260529_ensure_user_profile_rpc_verify.sql
    20260529_seed_content_library_verify.sql
    20260531_expire_stale_challenges_verify.sql
```

---

## Table: `profiles`

Identity, XP, and streak tracking.

### Required Columns

| Column | Type | Notes |
|---|---|---|
| `wallet_address` | `text` | Primary identity — used for all lookups and upserts |
| `fid` | `bigint` | Legacy/fallback, nullable (pre-wallet-migration) |
| `username` | `text` | Display handle |
| `display_name` | `text` | Nullable |
| `pfp_url` | `text` | Nullable — profile picture URL |
| `total_xp` | `integer` | Cumulative XP — auto-updated by trigger |
| `streak_count` | `integer` | Consecutive play streak |
| `last_active` | `timestamptz` | Used by streak logic |
| `created_at` | `timestamptz` | Row creation timestamp |

### Required Constraints

- Unique index on `wallet_address`: `idx_profiles_wallet_address_unique`

### Called From

- `app/lib/queries.ts` → `ensureProfileExists()`, `fetchUserProfile()`
- `app/hooks/useProfile.ts` → profile display, leaderboard

---

## Table: `challenges`

Game sessions — SOLO plays, Truth Showdowns, Dare Chains.

### Required Columns

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `mode` | `text` | `SOLO` or `SOCIAL` |
| `session_type` | `text` | `solo_play`, `truth_showdown`, or `dare_chain` |
| `content_id` | `integer` | FK → `content_library.id` |
| `category` | `text` | `DEGEN`, `BUILDER`, `SOCIAL`, `CHAOS` |
| `difficulty` | `text` | `EASY`, `MEDIUM`, `HARD` |
| `challenger_wallet` | `text` | Primary identity (wallet-first) |
| `target_wallet` | `text` | Nullable — filled when target responds |
| `challenger_fid` | `bigint` | Legacy/fallback, nullable |
| `target_fid` | `bigint` | Legacy/fallback, nullable |
| `challenger_username` | `text` | Cached at creation time |
| `challenger_answer` | `text` | Truth answer or dare description |
| `target_username` | `text` | Filled when target responds |
| `target_answer` | `text` | Filled when target responds |
| `chain_root_id` | `uuid` | Dare chain: root session ID |
| `parent_id` | `uuid` | Dare chain: parent session ID |
| `chain_depth` | `integer` | Dare chain: depth level |
| `status` | `text` | `PENDING`, `COMPLETED`, `EXPIRED` |
| `proof_tx_hash` | `text` | Nullable — onchain tx hash from submitTruth/Dare |
| `xp_challenger` | `integer` | XP awarded to challenger on completion |
| `xp_target` | `integer` | XP awarded to target on completion |
| `created_at` | `timestamptz` | Session creation |
| `completed_at` | `timestamptz` | Nullable — completion timestamp |
| `expired_at` | `timestamptz` | Auto-set to created_at + 12 hours |

### Required Indexes

- `idx_challenges_challenger_wallet` — history lookup by challenger
- `idx_challenges_target_wallet` — history lookup by target

### Called From

- `app/lib/queries.ts` → `createTruthChallenge()`, `createDareChainEntry()`, `createSoloSession()`, `fetchChallenge()`, `completeTruthChallenge()`, `fetchChainByRoot()`, `fetchUserChallengeHistory()`
- `app/api/challenges/create/route.ts` — INSERT (server-side via service_role)
- `app/api/challenges/complete/route.ts` — UPDATE (server-side via service_role)
- `app/api/cron/expire-challenges/route.ts` — mass UPDATE to EXPIRED

---

## Table: `content_library`

Seed content for Truth and Dare prompts.

### Required Columns

| Column | Type | Notes |
|---|---|---|
| `id` | `integer` | Primary key |
| `type` | `text` | `TRUTH` or `DARE` |
| `category` | `text` | `DEGEN`, `BUILDER`, `SOCIAL`, `CHAOS` |
| `mode` | `text` | `SOLO`, `SOCIAL`, or `BOTH` |
| `difficulty` | `text` | `EASY`, `MEDIUM`, `HARD` |
| `content` | `text` | The challenge prompt text |
| `requirement` | `text` | Action type: `swap`, `cast`, `follow`, `mint`, `transfer`, `none` |

### Seed Data

- **80 entries** — 40 TRUTH + 40 DARE
- 20 per category (10 TRUTH + 10 DARE)
- All 3 difficulties covered per category
- Mapped to frontend action requirements:
  - `none` — simple text answer or no action
  - `cast` — post result onchain + share
  - `swap` — open Uniswap link
  - `follow` — open Warpcast profile
  - `mint` — mint Coward NFT
  - `transfer` — send small ETH amount

### Called From

- `app/lib/queries.ts` → `fetchRandomChallenge()`, `fetchChallengeContentById()`

---

## Database Logic

### RPC: `ensure_user_profile`

Called from frontend before first game action:

```sql
supabase.rpc('ensure_user_profile', {
  p_wallet_address: '0x...',
  p_username: 'degen',
  p_display_name: null,
  p_pfp_url: null
});
```

Behavior:
- `SECURITY DEFINER` — bypasses RLS for first-time user creation
- INSERT on conflict (wallet_address) → UPDATE username, display_name, pfp_url, last_active
- Sets total_xp = 0, streak_count = 0 for new users

### Trigger: `trigger_award_challenge_xp`

Fires `AFTER INSERT OR UPDATE ON challenges`, executes `handle_challenge_xp()`.

The function:
- Checks if NEW.status = `COMPLETED`
- Awards `xp_challenger` to the challenger's profile (wallet-first, fid fallback)
- Awards `xp_target` to the target's profile (wallet-first, fid fallback)
- Prevents double-award on UPDATE by checking status transition

### RPC: `expire_stale_challenges`

Called by cron (every 30 minutes) to expire stale PENDING challenges:

```sql
SELECT expire_stale_challenges();
```

Updates `challenges` SET status = `EXPIRED` WHERE status = `PENDING` AND expired_at < now().

### XP Values (from `app/lib/constants.ts`)

| Scenario | Challenger XP | Target XP |
|---|---|---|
| SOLO completion | 0 | 100 |
| Truth Showdown | 50 | 100 |
| Dare Chain (per member) | 50 | 0 |

---

## RLS Policies

Applied in migration `20260530_rls_policies.sql`:

| Table | anon | service_role |
|---|---|---|
| `profiles` | SELECT + INSERT + UPDATE | ALL |
| `challenges` | SELECT only | ALL |
| `content_library` | SELECT only | ALL |

---

## Migration Order

1. `20260429_profiles_wallet_upsert_fix.sql` — unique index on wallet_address
2. `20260429_wallet_based_challenge_xp.sql` — wallet columns + XP trigger function
3. `20260529_ensure_challenge_xp_trigger.sql` — creates the trigger on challenges
4. `20260529_ensure_user_profile_rpc.sql` — SECURITY DEFINER RPC
5. `20260529_seed_content_library.sql` — 80 content entries
6. `20260530_rls_policies.sql` — enable RLS + create policies
7. `20260531_expire_stale_challenges.sql` — cron RPC

---

## Verification

After applying migrations, run the corresponding verify SQL files to confirm everything is in place:

```sql
-- Example: verify the seed data
\i supabase/verify/20260529_seed_content_library_verify.sql
```

---

## Notes

- The full DDL (table creation, complete schema) is not stored in this repo — only the incremental migrations. The initial tables were created outside version control.
- The `docs/supabase-schema-full.md` file contains the complete DDL and RLS documentation (if present).
- All migrations are idempotent — safe to run multiple times on the same database.
- For a new Supabase project: create the 3 tables (`profiles`, `challenges`, `content_library`) first, then run all 7 migrations in order.
