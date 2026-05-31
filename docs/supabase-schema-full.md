# Full Supabase Schema — BareIt

> Last updated: 2026-05-29
> Source: reverse-engineered from `app/lib/queries.ts`, `app/lib/types.ts`, `supabase/migrations/*`, and `supabase/README.md`

---

## Tabel `profiles`

Menyimpan identitas dan progress user. Primary identity: `wallet_address`.

### CREATE TABLE

```sql
CREATE TABLE public.profiles (
    wallet_address  text PRIMARY KEY,
    fid             bigint,                          -- legacy Farcaster ID (nullable, fase transisi)
    username        text NOT NULL,
    display_name    text,
    pfp_url         text,
    total_xp        integer NOT NULL DEFAULT 0,
    streak_count    integer NOT NULL DEFAULT 0,
    last_active     timestamptz NOT NULL DEFAULT now(),
    created_at      timestamptz NOT NULL DEFAULT now()
);
```

### Indexes

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_wallet_address_unique
    ON public.profiles (wallet_address);
```

### RLS Policies

Policy yang harus ada agar aplikasi berfungsi dengan anon key:

```sql
-- Anon: bisa SELECT semua row (untuk leaderboard)
CREATE POLICY "anon_select_profiles"
    ON public.profiles FOR SELECT
    TO anon
    USING (true);

-- Anon: bisa INSERT row baru (digunakan fallback upsert di ensureProfileExists)
CREATE POLICY "anon_insert_profiles"
    ON public.profiles FOR INSERT
    TO anon
    WITH CHECK (true);

-- Anon: bisa UPDATE (digunakan fallback upsert di ensureProfileExists)
CREATE POLICY "anon_update_profiles"
    ON public.profiles FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

-- Service role: full akses (via supabaseAdmin client)
CREATE POLICY "service_full_access_profiles"
    ON public.profiles ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
```

> **Catatan:** Policy di atas bersifat permisif untuk anon karena RPC `ensure_user_profile` (SECURITY DEFINER) jadi jalur utama. Jika ingin lebih ketat, batasi INSERT/UPDATE anon hanya melalui RPC (hapus policy anon INSERT/UPDATE, blokir akses langsung ke tabel).

---

## Tabel `challenges`

Menyimpan sesi game SOLO dan SOCIAL (truth_showdown + dare_chain). Identity wallet-first.

### CREATE TABLE

```sql
CREATE TABLE public.challenges (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    mode                text NOT NULL CHECK (mode IN ('SOLO', 'SOCIAL')),
    session_type        text CHECK (session_type IN ('solo_play', 'truth_showdown', 'dare_chain')),
    content_id          integer REFERENCES public.content_library(id),
    category            text NOT NULL CHECK (category IN ('DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS')),
    difficulty          text NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    challenger_wallet   text,                          -- primary identity (wallet-based)
    challenger_fid      bigint,                        -- legacy Farcaster ID (nullable)
    challenger_username text,
    challenger_answer   text,
    target_wallet       text,                          -- primary identity (wallet-based)
    target_fid          bigint,                        -- legacy Farcaster ID (nullable)
    target_username     text,
    target_answer       text,
    chain_root_id       uuid,                          -- root of dare chain (self-referencing)
    parent_id           uuid,                          -- parent in dare chain (self-referencing)
    chain_depth         integer NOT NULL DEFAULT 0,
    status              text NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED', 'DECLINED', 'EXPIRED')),
    proof_tx_hash       text,                          -- onchain transaction hash
    xp_challenger       integer NOT NULL DEFAULT 0,
    xp_target           integer NOT NULL DEFAULT 0,
    created_at          timestamptz NOT NULL DEFAULT now(),
    completed_at        timestamptz,
    expired_at          timestamptz NOT NULL DEFAULT (now() + interval '12 hours')
);
```

### Indexes

```sql
CREATE INDEX IF NOT EXISTS idx_challenges_challenger_wallet
    ON public.challenges (challenger_wallet);

CREATE INDEX IF NOT EXISTS idx_challenges_target_wallet
    ON public.challenges (target_wallet);

-- Tambahan recommended index untuk query history
CREATE INDEX IF NOT EXISTS idx_challenges_created_at_desc
    ON public.challenges (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_challenges_status
    ON public.challenges (status);
```

### RLS Policies

```sql
-- Anon: bisa SELECT (history, incoming challenge by id)
CREATE POLICY "anon_select_challenges"
    ON public.challenges FOR SELECT
    TO anon
    USING (true);

-- Service role: full akses (via API routes yang pakai supabaseAdmin)
CREATE POLICY "service_full_access_challenges"
    ON public.challenges ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
```

> **Catatan:** Semua INSERT/UPDATE ke `challenges` dilakukan oleh API routes (`/api/challenges/create`, `/api/challenges/complete`) yang menggunakan `supabaseAdmin` (service role key). Anon key tidak perlu INSERT/UPDATE policy pada tabel ini.

### Triggers

```sql
-- Trigger: award XP on challenge completion
CREATE TRIGGER trigger_award_challenge_xp
    AFTER INSERT OR UPDATE ON public.challenges
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_challenge_xp();
```

---

## Tabel `content_library`

Menyimpan semua konten Truth dan Dare yang ditampilkan ke user.

### CREATE TABLE

```sql
CREATE TABLE public.content_library (
    id          integer PRIMARY KEY GENERATED BY DEFAULT AS IDENTITY,
    type        text NOT NULL CHECK (type IN ('TRUTH', 'DARE')),
    category    text NOT NULL CHECK (category IN ('DEGEN', 'BUILDER', 'SOCIAL', 'CHAOS')),
    mode        text NOT NULL CHECK (mode IN ('SOLO', 'SOCIAL', 'BOTH')),
    difficulty  text NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    content     text NOT NULL,
    requirement text NOT NULL DEFAULT 'none'
                CHECK (requirement IN ('swap', 'cast', 'follow', 'mint', 'transfer', 'none'))
);
```

### Indexes

```sql
-- Composite index untuk query filter: mode + difficulty + category + type
CREATE INDEX IF NOT EXISTS idx_content_library_filter
    ON public.content_library (mode, difficulty, category, type);
```

### RLS Policies

```sql
-- Anon: bisa SELECT (semua orang lihat konten)
CREATE POLICY "anon_select_content_library"
    ON public.content_library FOR SELECT
    TO anon
    USING (true);

-- Service role: full akses
CREATE POLICY "service_full_access_content_library"
    ON public.content_library ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
```

### Seed

Seed minimal (80 entries) ada di `supabase/migrations/20260529_seed_content_library.sql`.

---

## Functions

### `ensure_user_profile`

- **File:** `supabase/migrations/20260529_ensure_user_profile_rpc.sql`
- **Signature:** `ensure_user_profile(p_wallet_address text, p_username text, p_display_name text DEFAULT NULL, p_pfp_url text DEFAULT NULL) RETURNS void`
- **Security:** `SECURITY DEFINER` (bypasses RLS for first-time users)
- **Behavior:** Upsert row di `profiles`. Insert jika wallet_address belum ada, update username/display_name/pfp_url/last_active jika sudah ada. Set total_xp = 0, streak_count = 0 untuk user baru.

### `handle_challenge_xp`

- **File:** `supabase/migrations/20260429_wallet_based_challenge_xp.sql`
- **Signature:** `handle_challenge_xp() RETURNS trigger`
- **Called by:** Trigger `trigger_award_challenge_xp`
- **Behavior:**
  - **INSERT case:** Jika row inserted dengan status `COMPLETED`, award XP ke challenger dan/atau target.
  - **UPDATE case:** Jika status berubah menjadi `COMPLETED`, award XP.
  - Lookup order: `challenger_wallet` / `target_wallet` first → fallback ke `challenger_fid` / `target_fid`.

---

## Summary Relasi

```
profiles.wallet_address  ──< challenges.challenger_wallet
profiles.wallet_address  ──< challenges.target_wallet
content_library.id        ──< challenges.content_id
challenges.id             ──< challenges.chain_root_id  (self-ref, dare chain)
challenges.id             ──< challenges.parent_id      (self-ref, dare chain)
```

---

## Migration Files yang Ada

| File | Isi |
|---|---|
| `20260429_profiles_wallet_upsert_fix.sql` | Unique index `idx_profiles_wallet_address_unique` |
| `20260429_wallet_based_challenge_xp.sql` | Add wallet columns, backfill, redefine `handle_challenge_xp()`, wallet indexes |
| `20260529_ensure_user_profile_rpc.sql` | Create RPC `ensure_user_profile` (SECURITY DEFINER) |
| `20260529_ensure_challenge_xp_trigger.sql` | Create trigger `trigger_award_challenge_xp` |
| `20260529_seed_content_library.sql` | Seed 80 content entries |
| `20260530_rls_policies.sql` | RLS policies (anon + service_role) untuk 3 tabel |

## Catatan Penting

1. **Urutan migrasi:** Jalankan sesuai timestamp. Trigger migration (20260529) dependen pada function `handle_challenge_xp()` yang dibuat di 20260429.
2. **RLS policies** — sudah di-commit di `supabase/migrations/20260530_rls_policies.sql`. Jalankan via Supabase SQL Editor setelah semua tabel dibuat.
3. **`fid` kolom retained as nullable** untuk backward compatibility selama transisi.
4. **Service role key** (`supabaseAdmin`) dipakai di semua API routes untuk bypass RLS.
5. **Anon key** dipakai di client queries (SELECT dari content_library, dll) dan untuk fallback upsert profile.
