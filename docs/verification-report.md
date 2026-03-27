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
