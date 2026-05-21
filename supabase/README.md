# Supabase Notes (BareIt)

Dokumen ini menjelaskan kontrak schema Supabase yang saat ini dipakai aplikasi BareIt.

## Folder Structure

```
supabase/
  migrations/
    20260429_profiles_wallet_upsert_fix.sql
    20260429_wallet_based_challenge_xp.sql
  verify/
    20260429_profiles_wallet_upsert_fix_verify.sql
    20260429_wallet_based_challenge_xp_verify.sql
```

## App Schema Contract

Bagian ini adalah field minimal yang diasumsikan oleh `app/lib/queries.ts` dan `app/lib/types.ts`.

### `profiles`

Required columns:

- `wallet_address text` (identity utama, dipakai untuk lookup + upsert)
- `fid bigint` (legacy/fallback, nullable)
- `username text`
- `display_name text` (nullable)
- `pfp_url text` (nullable)
- `total_xp integer`
- `streak_count integer`
- `last_active timestamptz` (dipakai oleh logic streak di DB/RPC)
- `created_at timestamptz`

Required index/constraint:

- unique index pada `wallet_address` (`idx_profiles_wallet_address_unique`)

### `challenges`

Required columns:

- `id uuid`
- `mode text` (`SOLO` | `SOCIAL`)
- `session_type text` (`solo_play` | `truth_showdown` | `dare_chain`)
- `content_id integer`
- `category text`
- `difficulty text`
- `challenger_wallet text`
- `target_wallet text`
- `challenger_fid bigint` (legacy/fallback)
- `target_fid bigint` (legacy/fallback)
- `challenger_username text`
- `challenger_answer text`
- `target_username text`
- `target_answer text`
- `chain_root_id uuid`
- `parent_id uuid`
- `chain_depth integer`
- `status text` (`PENDING` | `COMPLETED` | `FAILED` | `DECLINED` | `EXPIRED`)
- `proof_tx_hash text`
- `xp_challenger integer`
- `xp_target integer`
- `created_at timestamptz`
- `completed_at timestamptz`
- `expired_at timestamptz`

Required indexes:

- `idx_challenges_challenger_wallet`
- `idx_challenges_target_wallet`

### `content_library`

Required columns:

- `id integer`
- `type text` (`TRUTH` | `DARE`)
- `category text` (`DEGEN` | `BUILDER` | `SOCIAL` | `CHAOS`)
- `mode text` (`SOLO` | `SOCIAL` | `BOTH`)
- `difficulty text` (`EASY` | `MEDIUM` | `HARD`)
- `content text`
- `requirement text` (`swap` | `cast` | `follow` | `mint` | `transfer` | `none`)

## Required DB Logic

### RPC `ensure_user_profile`

Frontend memanggil:

- `supabase.rpc("ensure_user_profile", { p_wallet_address, p_username, p_display_name, p_pfp_url })`

RPC ini harus:

- melakukan create/update row profile idempotent
- mendukung first-time user meski RLS aktif (umumnya `SECURITY DEFINER`)

### Trigger Function `handle_challenge_xp`

Migration `20260429_wallet_based_challenge_xp.sql` mendefinisikan ulang function ini dengan behavior:

- award XP saat `challenges` row masuk status `COMPLETED`
- wallet-first lookup (`challenger_wallet`/`target_wallet`)
- fallback ke `fid` jika wallet tidak ada

Pastikan trigger `trigger_award_challenge_xp` pada table `challenges` mengarah ke function ini.

## Seed Guidance

App membutuhkan data `content_library` agar gameplay bisa berjalan.

Contoh seed minimal:

```sql
insert into public.content_library (type, category, mode, difficulty, content, requirement)
values
  ('TRUTH', 'DEGEN', 'SOLO', 'EASY', 'What was your last panic buy?', 'none'),
  ('DARE', 'DEGEN', 'SOLO', 'EASY', 'Post your PnL screenshot.', 'cast'),
  ('TRUTH', 'SOCIAL', 'BOTH', 'MEDIUM', 'Who in your friend group is most likely to rage quit?', 'none'),
  ('DARE', 'CHAOS', 'SOCIAL', 'HARD', 'Mint the Coward NFT if you skip this.', 'mint');
```

Checklist seed:

- isi kombinasi `mode x category x difficulty`
- sediakan campuran `TRUTH` dan `DARE`
- pastikan `requirement` sesuai aksi yang didukung UI

## Verification Queries

Jalankan query di folder `verify/` setelah migration:

- `verify/20260429_profiles_wallet_upsert_fix_verify.sql`
- `verify/20260429_wallet_based_challenge_xp_verify.sql`

## Known Gaps

- DDL awal (create table/policy lengkap) belum tersimpan penuh di repo ini.
- Dokumen ini menangkap schema contract yang dibutuhkan aplikasi saat ini, bukan dump penuh database production.
