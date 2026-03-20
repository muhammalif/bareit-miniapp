# Social Mode E2E Test Checklist (TRUTH + DARE)

Date: 2026-03-20  
Scope: End-to-end manual verification for SOCIAL flow with deep link handoff.

## 1. Preflight

1. Run app locally.
```bash
npm run dev
```
2. Open app from two Farcaster accounts:
- Account A (challenger)
- Account B (target)
3. Ensure table exists and RLS allows read/insert/update (already configured by you).

## 2. Quick SQL Helpers

Use Supabase SQL Editor.

Get newest sessions:
```sql
select
  id,
  session_type,
  mode,
  status,
  challenger_username,
  challenger_answer,
  target_username,
  target_answer,
  chain_root_id,
  parent_id,
  chain_depth,
  created_at,
  completed_at,
  expired_at
from public.challenges
order by created_at desc
limit 20;
```

Inspect one challenge:
```sql
select * from public.challenges where id = 'PUT_UUID_HERE';
```

## 3. TRUTH Flow (Challenge a Friend)

## Expected Product Behavior
- A in SOCIAL mode gets TRUTH challenge.
- A submits answer.
- Success screen shows `🎯 Challenge a Friend`.
- A posts deep link `...?challenge=<uuid>`.
- B opens link and sees incoming truth challenge.
- B answers same question.
- Session updates to `COMPLETED` with `target_*` fields filled.

## Steps
1. Account A: choose `SOCIAL`, play until TRUTH appears.
2. A submits truth answer.
3. Confirm success screen shows `🎯 Challenge a Friend`.
4. Click `🎯 Challenge a Friend` and publish cast.
5. Copy deep link from cast.
6. Account B: open the deep link.
7. B should see incoming banner `@A challenged you`.
8. B submits answer.
9. Confirm showdown cast is composed.

## SQL Assertions
```sql
-- After A submit (before B):
-- status should be PENDING, challenger_answer should be filled
select id, session_type, status, challenger_username, challenger_answer, target_username, target_answer
from public.challenges
where session_type = 'truth_showdown'
order by created_at desc
limit 1;
```

```sql
-- After B submit:
-- status should be COMPLETED + target fields filled
select id, session_type, status, challenger_username, challenger_answer, target_username, target_answer, completed_at
from public.challenges
where session_type = 'truth_showdown'
order by created_at desc
limit 1;
```

## 4. DARE Flow (Pass the Chain)

## Expected Product Behavior
- A in SOCIAL mode completes DARE.
- Success screen shows `🔗 Pass the Chain`.
- A posts deep link with challenge id.
- B opens link and receives a random NEW DARE (same category+difficulty).
- B completes it.
- New row inserted with `parent_id` = previous challenge id, incremented `chain_depth`.
- B can continue chain via `🔗 Continue the Chain`.

## Steps
1. Account A: choose `SOCIAL`, play until DARE appears.
2. Complete the dare flow (`Do The Dare`, then `Verify` if required).
3. Confirm success screen has `🔗 Pass the Chain`.
4. Click `🔗 Pass the Chain` and publish cast.
5. Copy deep link.
6. Account B opens link.
7. Confirm incoming banner for chain appears.
8. B completes dare.
9. Confirm success screen has `🔗 Continue the Chain`.
10. Optional: B clicks `Continue the Chain` and passes to account C.

## SQL Assertions
```sql
-- Latest chain rows:
select id, session_type, status, challenger_username, parent_id, chain_root_id, chain_depth, completed_at
from public.challenges
where session_type = 'dare_chain'
order by created_at desc
limit 10;
```

```sql
-- Verify parent-child integrity for a root:
select id, parent_id, chain_root_id, chain_depth, challenger_username, status
from public.challenges
where chain_root_id = 'PUT_CHAIN_ROOT_UUID_HERE'
order by chain_depth asc, created_at asc;
```

Expected:
- Root row: `parent_id` null, `chain_depth = 1`.
- Next row(s): `parent_id` points to previous row, depth increments.

## 5. Deep Link & Expiry Checks

1. Open invalid UUID link:
- `?challenge=invalid`
- App should fail gracefully (no crash).

2. Open completed TRUTH link again:
- Expect blocked or already-completed behavior.

3. Expiry check:
- Manually set one row expired in SQL:
```sql
update public.challenges
set status = 'EXPIRED', expired_at = now() - interval '1 minute'
where id = 'PUT_UUID_HERE';
```
- Open link, should show expired guard message.

## 6. Regression Checks (SOLO unaffected)

1. SOLO + TRUTH:
- Submit still works.
- No `Challenge a Friend` button.
2. SOLO + DARE:
- Complete still works.
- No `Pass the Chain` button.

## 7. Pass Criteria

- TRUTH social flow creates `PENDING` row then updates to `COMPLETED`.
- DARE chain inserts valid chain rows with correct parent/root/depth.
- Deep links load incoming state correctly.
- SOLO behavior unchanged.
