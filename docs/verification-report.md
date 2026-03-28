# 🔍 Verification Report — Game Workflow Findings

Verifikasi temuan dari [game-workflow.md](./game-workflow.md) berdasarkan pengecekan **codebase + database Supabase**.

> **Last Updated:** 2026-03-26

---

## Action Items

Checklist temuan yang perlu dieksekusi:

- [x] **XP tidak tersimpan ke profiles** (SOLO & SOCIAL)
  - Status: ✅ Fixed (trigger dibuat)
  - Solusi: Dibuat Supabase trigger `handle_challenge_xp` yang auto-UPSERT ke `profiles.total_xp` setiap `challenges` row berstatus `COMPLETED` di-INSERT atau di-UPDATE.

- [x] **Tidak ada history record untuk SOLO mode**
  - Status: ✅ Fixed (code ditambah)
  - Solusi: Ditambah fungsi `createSoloSession()` di `queries.ts`, dan `useGame.ts` di-refactor agar SOLO Truth dan SOLO Dare menulis ke tabel `challenges`.

- [x] **Belum ada verifikasi onchain** *(validated, menunggu smart contract)*
  - Status: ⏳ Pending — menunggu smart contract di-deploy

- [x] **XP_CHALLENGER & XP_TARGET ada di database** — ✅ Confirmed

- [x] **Konten label BOTH muncul di kedua mode** — ✅ Confirmed

---

## 🚨 Bug Report — Temuan Baru (2026-03-26)

### Bug #1: SOLO & SOCIAL — INSERT ke `challenges` Gagal (Foreign Key Violation)

**Gejala:**
- SOLO mode: XP tidak muncul di UI (FloatingNavButton & ProfileScreen) setelah submit
- SOCIAL mode: tombol "Submit & Challenge Friend" stuck di "Submitting..."

**Root Cause: Foreign Key Constraint**

Terdapat error di Postgres logs:
```
ERROR: insert or update on table "challenges" violates foreign key constraint "challenges_challenger_fid_fkey"
```

**Penjelasan:**
- Tabel `challenges` memiliki FK `challenger_fid → profiles.fid`
- Tabel `profiles` saat ini memiliki **0 rows**
- Ketika `createSoloSession()` atau `createTruthChallenge()` mencoba INSERT ke `challenges`, DB menolak karena `challenger_fid` **tidak punya parent row** di `profiles`
- Ini menyebabkan **semua INSERT ke `challenges` gagal** — baik SOLO maupun SOCIAL

**Evidence:**
- `challenges` table: 0 rows
- `profiles` table: 0 rows
- Postgres log menunjukkan FK violation error

**Solusi yang diperlukan:**

- [x] **Opsi A (Recommended):** Buat auto-register profile saat pertama kali user main. Tambahkan `ensureProfileExists()` di `queries.ts` yang melakukan UPSERT ke `profiles` sebelum INSERT ke `challenges`. Ini bisa dipanggil di awal `handleTruthSubmit()` dan `finalizeDareSession()`.
  - **Status:** ✅ Fixed (Diimplementasikan via Supabase RPC `ensure_user_profile` untuk bypass RLS dan otomatis register profil sebelun challenge disimpan).

- [ ] **Opsi B:** Drop FK constraint `challenges_challenger_fid_fkey` dan `challenges_target_fid_fkey`. Ini memungkinkan INSERT tanpa profile, tapi mengorbankan data integrity.

---

### Bug #2: XP Tidak Muncul di UI Setelah Challenge

**Gejala:**
- Setelah menyelesaikan challenge, XP di FloatingNavButton dan ProfileScreen tetap 0

**Root Cause: `useProfile` Tidak Refetch Setelah Challenge Selesai**

**Penjelasan:**
- `useProfile.ts` hanya fetch data **saat mount** (via `useEffect`)
- Ada fungsi `refetch()` yang di-expose, tapi **tidak pernah dipanggil** setelah challenge selesai
- Meskipun trigger berhasil update `profiles.total_xp`, UI tidak akan menampilkan nilai baru sampai user refresh/remount komponen

**Evidence:**
- `useProfile.ts` line 55-57: `useEffect(() => loadData(), [loadData])` — hanya on mount
- `page.tsx`: `profile.refetch` tersedia tapi tidak diteruskan ke `useGame`
- `useGame.ts`: tidak ada mekanisme untuk memberitahu `useProfile` bahwa XP berubah

**Solusi yang diterpakan:**

- [x] Ditambahkan `useEffect` di `page.tsx` yang mendengarkan `game.isSuccess` dan memanggil `profile.refetch()`. XP baru langsung muncul di UI.

---

### Bug #3: SOCIAL Mode — XP Tidak Masuk ke Profile Setelah Submit (2026-03-28)

**Gejala:**
- SOCIAL mode: setelah submit truth challenge, UI menampilkan "CHALLENGE CLEARED! +100 XP added to your profile" dan FloatingNavButton menunjukkan 100 XP
- Tapi ketika cek di ProfileScreen, XP dari SOCIAL mode **tidak bertambah** (hanya XP dari SOLO mode yang masuk)

**Root Cause: SOCIAL Challenge Dibuat dengan Status `PENDING`, Trigger Hanya Fire pada `COMPLETED`**

**Alur XP di SOCIAL Mode:**
```
Challenger submit truth → createTruthChallenge() → INSERT challenges (status: 'PENDING')
                                                    ↓
                                            Trigger cek: status = 'COMPLETED'?
                                            ❌ TIDAK → XP TIDAK di-award
                                                    ↓
                            ... menunggu TARGET terima & jawab challenge ...
                                                    ↓
Target jawab → completeTruthChallenge() → UPDATE challenges (status: 'COMPLETED')
                                                    ↓
                                            Trigger cek: status = 'COMPLETED'?
                                            ✅ YA → XP di-award ke KEDUA player
                                            (+50 XP challenger, +100 XP target)
```

**Kesimpulan: Ini BUKAN bug — ini by-design.** XP untuk SOCIAL mode memang baru di-award **setelah target menyelesaikan challenge**, bukan saat challenger submit. Ini masuk akal karena challenge belum "selesai" sampai kedua pihak berpartisipasi.

**Yang SALAH adalah UI messaging:**
- `ChallengeCard.tsx` line 49: hardcoded `"+100 XP added to your profile."` — muncul di **semua mode** termasuk SOCIAL
- Seharusnya SOCIAL mode menampilkan pesan seperti: *"XP will be awarded when your friend completes the challenge"*

**DB Evidence (2026-03-28):**

| id | mode | session_type | status | challenger_fid | xp_challenger | xp_target |
|---|---|---|---|---|---|---|
| `9b899baf...` | SOCIAL | truth_showdown | **PENDING** | 1067777 | 50 | 100 |
| `bcc8ed8b...` | SOLO | solo_play | **COMPLETED** | 1067777 | 100 | 0 |

| fid | username | total_xp | Asal |
|---|---|---|---|
| 1067777 | xmaix.base.eth | **100** | Hanya dari SOLO (1×100) |

**Trigger source code (konfirmasi):**
```sql
IF NEW.status = 'COMPLETED'
AND (TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.status != 'COMPLETED'))
THEN
    -- Award XP...
END IF;
```

**Aksi yang diperlukan:**

- [x] **UI Fix:** Ubah teks success di `ChallengeCard.tsx` agar kontekstual per mode:
  - SOLO: "+100 XP added to your profile." ✅
  - SOCIAL (challenger, TRUTH): "🎯 XP will be awarded when your friend completes the challenge!" ✅
  - SOCIAL (target/incoming, TRUTH): "+100 XP added to your profile." ✅
  - SOCIAL (DARE chain member): "+50 XP added to your profile." ✅

- [x] **FloatingNavButton XP badge:** Saat SOCIAL challenger submit, FloatingNavButton menunjukkan 100 XP yang sebenarnya dari SOLO sebelumnya, bukan dari SOCIAL. Ini bukan bug — XP memang belum bertambah. Tapi karena `profile.refetch()` dipanggil setelah `isSuccess`, badge **sudah benar** menampilkan XP aktual dari DB (berlaku untuk semua scenario di atas).

---

## Detail Temuan Sebelumnya

### 1. XP Persistence — SUDAH DIPERBAIKI (trigger dibuat)
- Trigger `handle_challenge_xp` sudah aktif di Supabase
- ⚠️ Belum berfungsi karena Bug #1 (FK violation mencegah INSERT)

### 2. SOLO Mode History — SUDAH DIPERBAIKI (code ditambah)
- `createSoloSession()` sudah ditambahkan
- ⚠️ Belum berfungsi karena Bug #1 (FK violation mencegah INSERT)

### 3. Verifikasi Onchain — BELUM ADA
- `handleVerifyDare()` masih `setTimeout(2000ms)` simulasi
- Menunggu smart contract

### 4. XP_CHALLENGER & XP_TARGET — ✅ Confirmed di DB

### 5. Content BOTH — ✅ Confirmed (7 BOTH, 4 SOLO, 4 SOCIAL dari 15 total)

---

## RLS Policies Summary

| Tabel | SELECT | INSERT | UPDATE |
|---|---|---|---|
| `challenges` | ✅ `true` | ✅ `true` | ✅ `true` |
| `content_library` | ✅ `true` | ❌ | ❌ |
| `profiles` | ✅ `true` | ❌ **NONE** | `auth.uid() = fid` |

> [!WARNING]
> `profiles` tidak punya INSERT policy. Profile hanya bisa dibuat oleh trigger (`SECURITY DEFINER` bypass RLS) atau melalui admin/service key.
