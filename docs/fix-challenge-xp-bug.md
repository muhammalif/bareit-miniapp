# Fix Challenge Submission & XP Recording Bugs

Fix 3 interrelated bugs: (1) "Failed to register profile" from RLS policy mismatch, (2) "Failed to save challenge result" from profile creation failure, (3) XP not recording despite challenge history existing due to missing profile row and broken XP trigger wallet fallback.

## Root Cause Analysis

**RLS Policy Mismatch:**
- `profiles` UPDATE policy: `auth.uid()::text = fid::text` — still uses fid-based auth
- App now wallet-based: `fid` is NULL, `wallet_address` is primary key
- No INSERT policy exists for creating new profiles

**ensure_user_profile Function Broken:**
- Current signature: `(p_fid bigint, p_username, p_display_name, p_pfp_url)`  
- Missing: `p_wallet_address` parameter
- App calls with wallet params → function not found (404)

**XP Trigger Gap:**
- Trigger `handle_challenge_xp` has wallet fallback logic
- But profile never created due to #1 and #2
- Challenge saved, XP update runs, no profile match → XP lost

## Implementation Steps

1. **Fix ensure_user_profile function** (add wallet_address param, SECURITY DEFINER)
2. **Fix RLS policies** (wallet-based INSERT/UPDATE for authenticated users)
3. **Create RPC fallback for profile creation** (bypass RLS for first-time users)
4. **Update client queries.ts** (match new RPC signature)
5. **Verify XP trigger works** (test end-to-end)

## Verification

- [ ] ensureProfileExists returns true for new wallet
- [ ] Challenge submission creates profile + challenge row
- [ ] XP increments in profiles.total_xp
- [ ] ChallengeHistoryScreen shows history + correct XP
