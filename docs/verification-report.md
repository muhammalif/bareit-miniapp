# 🔍 Verification Report — Game Workflow Findings

Verifikasi temuan dari [game-workflow.md](./game-workflow.md) berdasarkan pengecekan **codebase + database Supabase**.

> **Last Updated:** 2026-03-26 — Semua temuan telah dieksekusi dan diverifikasi.

---

## Action Items

Checklist temuan yang perlu dieksekusi:

- [x] **XP tidak tersimpan ke profiles** (SOLO & SOCIAL)
  - Status: ✅ Fixed
  - Solusi: Dibuat Supabase trigger `handle_challenge_xp` yang auto-UPSERT ke `profiles.total_xp` setiap `challenges` row berstatus `COMPLETED` di-INSERT atau di-UPDATE.
  - File terkait: migration `trigger_award_challenge_xp` di database

- [x] **Tidak ada history record untuk SOLO mode**
  - Status: ✅ Fixed
  - Solusi: Ditambah fungsi `createSoloSession()` di `queries.ts`, dan `useGame.ts` di-refactor agar SOLO Truth dan SOLO Dare menulis ke tabel `challenges` dengan `mode: 'SOLO'`, `session_type: 'solo_play'`.
  - File terkait: `app/lib/queries.ts`, `app/hooks/useGame.ts`

- [x] **Belum ada verifikasi onchain** *(validated, menunggu smart contract)*
  - Status: ⏳ Pending — menunggu smart contract di-deploy
  - Catatan: Kolom `proof_tx_hash` sudah tersedia di DB. `handleVerifyDare()` masih menggunakan `setTimeout(2000ms)` sebagai simulasi.

- [x] **XP_CHALLENGER & XP_TARGET ada di database** *(sudah sesuai)*
  - Status: ✅ Confirmed
  - Catatan: Sudah ter-aggregate ke `profiles.total_xp` via trigger (lihat item #1).

- [x] **Konten label BOTH muncul di kedua mode** *(sesuai desain)*
  - Status: ✅ Confirmed
  - Catatan: Tidak perlu aksi.

---

## Detail Temuan

### 1. XP Persistence — SUDAH DIPERBAIKI

**Masalah (sebelumnya):**
- Tidak ada trigger/function di database untuk update `profiles.total_xp`
- UI menampilkan "+100 XP added to your profile" tapi tidak ada write ke DB

**Solusi yang diterapkan:**
- Dibuat function `handle_challenge_xp()` + trigger `trigger_award_challenge_xp` di Supabase
- Trigger berjalan `AFTER INSERT OR UPDATE` pada tabel `challenges`
- Jika status = `COMPLETED`, trigger akan:
  - UPSERT `challenger_fid` → tambah `xp_challenger` ke `profiles.total_xp`
  - UPSERT `target_fid` → tambah `xp_target` ke `profiles.total_xp`
- Menggunakan `ON CONFLICT (fid) DO UPDATE` sehingga otomatis membuat profile baru jika belum ada

---

### 2. SOLO Mode History — SUDAH DIPERBAIKI

**Masalah (sebelumnya):**
- `finalizeDareSession()` punya guard `if (mode !== "SOCIAL") return`
- `handleTruthSubmit()` langsung `composeCast()` tanpa DB write di SOLO mode

**Solusi yang diterapkan:**
- Ditambah `createSoloSession()` di `queries.ts` — INSERT ke `challenges` dengan `mode: 'SOLO'`, `session_type: 'solo_play'`, `status: 'COMPLETED'`
- `handleTruthSubmit()` sekarang memanggil `createSoloSession()` sebelum `composeCast()` di SOLO mode
- `finalizeDareSession()` guard diubah: jika `mode === "SOLO"` → panggil `createSoloSession()` lalu return
- XP SOLO: `xp_challenger = XP_TARGET (100)`, `xp_target = 0`

---

### 3. Verifikasi Onchain — BELUM ADA

**Evidence:**
- `handleVerifyDare()` menggunakan `setTimeout(2000ms)` — hanya simulasi
- Kolom `proof_tx_hash` di tabel `challenges` selalu NULL
- Button text "Verifying Onchain 🔍" adalah placeholder UI
- Menunggu smart contract di-deploy

---

### 4. XP_CHALLENGER & XP_TARGET di Database

| Kolom | Type | Default | Sumber di Code |
|---|---|---|---|
| `xp_challenger` | integer | `50` | `constants.ts: XP_CHALLENGER = 50` |
| `xp_target` | integer | `100` | `constants.ts: XP_TARGET = 100` |

Nilai di-INSERT ke tabel `challenges` saat `createTruthChallenge()`, `createDareChainEntry()`, dan `createSoloSession()`.
Sekarang sudah ter-aggregate ke `profiles.total_xp` via trigger `handle_challenge_xp`.

---

### 5. Konten Label BOTH Muncul di Kedua Mode

**Distribusi `content_library`** (15 total entries):

| Mode | Count | IDs |
|---|---|---|
| `BOTH` | 7 | 1, 2, 4, 8, 10, 12, 13 |
| `SOCIAL` | 4 | 3, 7, 11, 14 |
| `SOLO` | 4 | 5, 6, 9, 15 |

**Query:** `mode.eq.{selected_mode} OR mode.eq.BOTH`
- SOLO player: 4 SOLO + 7 BOTH = **11 challenges**
- SOCIAL player: 4 SOCIAL + 7 BOTH = **11 challenges**
