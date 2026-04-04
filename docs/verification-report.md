# 🔍 Verification Report — Game Workflow Findings

Verifikasi temuan dari [game-workflow.md](./game-workflow.md) dan pengembangan lanjutan berdasarkan pengecekan **codebase + database Supabase**.

> **Last Updated:** 2026-03-28

---

## 📝 Daftar Laporan Temuan & Eksekusi

Berikut adalah ringkasan temuan, solusi yang telah diterapkan, beserta statusnya:

1. **XP tidak tersimpan ke profiles (SOLO & SOCIAL)**
   * **Solusi:** Dibuat Supabase trigger `handle_challenge_xp` yang melakukan *auto-UPSERT* nilai ke `profiles.total_xp` secara otomatis setiap kali row di tabel `challenges` berubah status menjadi `COMPLETED`.
   * **Status:** ✅ Fixed

2. **Tidak ada history record untuk SOLO mode**
   * **Solusi:** Menambahkan fungsi `createSoloSession()` di layer database (`queries.ts`), dan melakukan *refactor* pada `useGame.ts` agar sesi SOLO Truth maupun Dare tersimpan secara permanen ke tabel `challenges`.
   * **Status:** ✅ Fixed

3. **SOLO & SOCIAL — INSERT ke `challenges` Gagal (Foreign Key Violation)**
   * **Solusi:** Membuat mekanisme *auto-register* saat user pertama kali bermain. Ditambahkan Supabase RPC `ensure_user_profile` untuk mem-bypass RLS (karena tabel profiles tidak punya akses INSERT langsung), yang dipanggil setiap kali sebelum insert challenge.
   * **Status:** ✅ Fixed

4. **XP Tidak Muncul di UI Setelah Challenge Selesai Dikerjakan**
   * **Solusi:** Menambahkan *listener* `useEffect` di komponen utama `page.tsx` yang menunggu flag `game.isSuccess`. Saat sukses, UI otomatis memanggil `profile.refetch()` sehingga XP terbaru langsung tersinkronisasi.
   * **Status:** ✅ Fixed

5. **SOCIAL Mode — Pesan "+100 XP" Misleading Saat Submit Challenge**
   * **Solusi:** Mengubah teks success di `ChallengeCard.tsx`. Karena challenge SOCIAL awalnya berstatus `PENDING` (XP baru turun setelah target menjawab), teks di-update menjadi dinamis berdasarkan mode dan peran user *(contoh untuk challenger: "🎯 XP will be awarded when your friend completes the challenge!")*.
   * **Status:** ✅ Fixed

6. **Streak Selalu 0 (Tidak ada trigger/code yang melakukan increment)**
   * **Solusi:** Mengimplementasikan logika "Daily Streak" langsung di dalam RPC `ensure_user_profile` di database. Dengan mengevaluasi `last_active`: otomatis bertambah +1 jika main secara berturut-turut dari kemarin, dan di-reset ke 1 jika user absen lebih dari 1 hari kalender.
   * **Status:** ✅ Fixed

7. **Rank Selalu "—" (Tidak pernah dikalkulasi di ProfileScreen UI)**
   * **Solusi:** Memperbarui hook `useProfile.ts`. Setelah mem-fetch data leaderboard (*Top 20*), fungsi akan mencari *Farcaster ID* (fid) milik user di dalam array tersebut dan meng-extract urutannya untuk dijadikan value pada `userProfile.rank`.
   * **Status:** ✅ Fixed

8. **Belum ada verifikasi onchain untuk Dare Verification**
   * **Solusi:** Menunggu *smart contract* selesai di-deploy dan terintegrasi. Fungsi `handleVerifyDare()` saat ini masih menggunakan simulasi delay `setTimeout(2000ms)`.
   * **Status:** ⏳ Pending

9. **Keberadaan XP_CHALLENGER & XP_TARGET di Database**
   * **Solusi:** Pengecekan skema database memastikan bahwa value split pembagian XP antara challenger dan target sudah tersedia via enum.
   * **Status:** ✅ Confirmed

10. **Konten label 'BOTH' muncul dengan benar di kedua mode**
    * **Solusi:** Validasi bahwa library konten ('Truth'/'Dare') dengan label BOTH sudah ditarik secara logis saat bermain SOLO maupun SOCIAL.
    * **Status:** ✅ Confirmed

---

## 🔒 RLS Policies Summary

Sebagai referensi tambahan untuk keamanan database `bareit-miniapp`:

| Tabel | SELECT | INSERT | UPDATE |
|---|---|---|---|
| `challenges` | ✅ `true` | ✅ `true` | ✅ `true` |
| `content_library` | ✅ `true` | ❌ | ❌ |
| `profiles` | ✅ `true` | ❌ **NONE** | `auth.uid() = fid` |

> [!NOTE]
> *Table* `profiles` sengaja tidak memiliki *INSERT policy* untuk client-side. Profile baru **hanya bisa dibuat** melalui database trigger (`SECURITY DEFINER`), via RPC `ensure_user_profile` yang mem-bypass RLS, atau via admin/service key.
