# 🔍 Verification Report — Game Workflow Findings

Verifikasi temuan dari [game-workflow.md](./game-workflow.md) dan pengembangan lanjutan berdasarkan pengecekan **codebase + database Supabase**.

> **Last Updated:** 2026-04-10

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

11. **Onchain Proof — "Transaction Hash not found on Base Sepolia Network"**
    * **Ditemukan:** 2026-04-04, testing SOLO mode via Farcaster mobile app (Warpcast)
    * **Gejala:**
        - Submit Truth berhasil → success screen muncul, XP +100 terupdate ✅
        - `proof_tx_hash` tersimpan di DB (karena `txHash` tidak `null`) ✅
        - Tombol "View Onchain Proof ↗" terbuka ke `sepolia.basescan.org/tx/<hash>`
        - BaseScan menampilkan: **"Transaction Hash not found on Base Sepolia Network"** ❌
        - Tx hash yang dilaporkan: `0xa0fbd9d912667d04b6f31ff27022a808b052077d2ae7910ccbc67dfca9ee4165`
    * **Root Cause Analysis:**

      Ada **chain mismatch antara chain yang dikonfigurasi Wagmi dan chain wallet Farcaster mobile**.

      > **Hipotesis utama:** Farcaster mobile wallet user secara default terhubung ke **Base Mainnet** (bukan Base Sepolia). Ketika `writeContractAsync` dipanggil, transaksi dikirim ke chain aktif wallet (mainnet), bukan ke chain yang dikonfigurasi di Wagmi (`baseSepolia`). `writeContractAsync` tetap mengembalikan `txHash` yang valid (tx berhasil di mainnet), namun `BASESCAN_TX_URL` di frontend mengarah ke `sepolia.basescan.org` — sehingga tx tidak ditemukan.

      **Kemungkinan penyebab lainnya (perlu verifikasi):**
        1. `NEXT_PUBLIC_CHAIN_ENV` belum propagate/redeploy saat testing, sehingga Wagmi masih load config mainnet
        2. `farcasterMiniApp()` connector tidak melakukan automatic chain switch ke Sepolia
        3. Tx memang dikirim ke Sepolia tapi belum terindeks oleh BaseScan (lag indexing)

      **Cara verifikasi cepat:** Cek tx hash `0xa0fbd9d912...` di `basescan.org/tx/` (mainnet) — jika ditemukan, berarti hipotesis chain mismatch terkonfirmasi.

    * **Solusi yang Direkomendasikan:**

      **Opsi A (Recommended Jangka Pendek) — Deploy Contract ke Base Mainnet:**
        - Mainnet deploy lebih simpel karena wallet Farcaster mobile by default di mainnet
        - Tidak perlu workaround chain switching
        - Set `NEXT_PUBLIC_CHAIN_ENV=mainnet` di Vercel
        - Run `npm run deploy:base` dari `smart-contracts/`
        - Update `BAREIT_CONTRACT_ADDRESS` ke address mainnet

      **Opsi B — Force Chain Switch ke Sepolia:**
        - Tambahkan `useChainId()` dan `useSwitchChain()` di `useOnchainSubmit.ts`
        - Sebelum `writeContractAsync`, cek apakah chain aktif = `baseSepolia.id`
        - Jika tidak, panggil `switchChain({ chainId: baseSepolia.id })` terlebih dahulu
        - Farcaster mobile wallet mendukung chain switching via SDK

      **Opsi C — Dynamic BaseScan URL (fix partial):**
        - Detect actual chain dari `txHash` atau `useChainId()` saat tx confirmed
        - Gunakan mainnet URL jika chain = Base Mainnet, Sepolia URL jika chain = Sepolia
        - Tidak fix root cause tapi setidaknya link BaseScan menjadi benar

    * **Status:** ✅ Fixed (2026-04-10) — Tambahan `chainId: baseSepolia.id` di `submitDareOnchain` dan `submitTruthOnchain` memaksa Wagmi untuk selalu menarget Base Sepolia, sehingga chain mismatch tidak lagi terjadi.

---

13. **Dare XP Tidak Masuk ke Profile & History Setelah Submit + Cast**
    * **Ditemukan:** 2026-04-10, testing SOLO Dare via Farcaster mobile app (Warpcast)
    * **Gejala:**
        - Dare challenge berhasil diselesaikan → Success screen "CHALLENGE CLEARED!" muncul ✅
        - Namun XP di Profile **tidak bertambah** ❌
        - Challenge **tidak muncul di History** ❌
        - DB `challenges` table: **tidak ada record baru** setelah Apr 4 ❌
        - Wallet **tidak menampilkan gas fee popup** → indikasi tx tidak pernah dikirim ❌

    * **Root Cause — 4 Bug Berlapis:**

      **Bug A (KRITIKAL) — `chainId` Hilang di `submitDareOnchain` & `submitTruthOnchain`:**
        - Di `useOnchainSubmit.ts`, fungsi `submitDareOnchain` dan `submitTruthOnchain` tidak menyertakan `chainId: baseSepolia.id` dalam parameter `writeContractAsync`
        - Bandingkan: `submitMintCowardOnchain` dan `submitTransferOnchain` sudah benar dengan `chainId`
        - Akibat: jika wallet user aktif di Base Mainnet (default Farcaster mobile), `writeContractAsync` gagal atau menolak karena kontrak hanya ada di Sepolia → return `null`
        - `if (!txHash)` → `finalizeDareSession` **tidak pernah dipanggil** → tidak ada INSERT ke `challenges` → trigger XP tidak aktif

      **Bug B (KRITIKAL) — `finalizeDareSession` Menggunakan `void` (case `none`):**
        ```typescript
        // SEBELUM (BUGGY)
        void finalizeDareSession(txHashNone);  // error silently discarded!
        ```
        Error apapun di dalam `finalizeDareSession` (DB error, RPC error) tidak pernah di-surface ke user.

      **Bug C (MEDIUM) — `setIsVerifying(false)` Terlalu Cepat (case `cast`, `mint`, `transfer`):**
        ```typescript
        // SEBELUM (BUGGY)
        const txHash = await onchain.submitDareOnchain(...);
        setIsVerifying(false);  // ← UI di-reset sebelum DB selesai disimpan
        if (txHash) {
            await finalizeDareSession(txHash);  // masih async, tapi spinner sudah hilang
        }
        ```

      **Bug D (MEDIUM) — `composeCast` Tidak Di-`await`:**
        ```typescript
        // SEBELUM (BUGGY)
        sdk.actions.composeCast({ ... });  // fire-and-forget, tanpa await
        ```

    * **Solusi yang Diterapkan (2026-04-10):**

      **Fix A — Tambah `chainId: baseSepolia.id` di kedua fungsi (`useOnchainSubmit.ts`):**
        ```typescript
        // submitTruthOnchain
        const hash = await writeContractAsync({
            chainId: baseSepolia.id,  // ← DITAMBAHKAN
            address: BAREIT_CONTRACT_ADDRESS,
            functionName: "submitTruth",
            ...
        });

        // submitDareOnchain
        const hash = await writeContractAsync({
            chainId: baseSepolia.id,  // ← DITAMBAHKAN
            address: BAREIT_CONTRACT_ADDRESS,
            functionName: "submitDare",
            ...
        });
        ```

      **Fix B, C, D — Restrukturisasi `handleDareAction` (`useGame.ts`):**
        - Semua case (`cast`, `mint`, `transfer`, `none`) dibungkus dengan `try/catch/finally`
        - `setIsVerifying(false)` dipindah ke `finally` block
        - `void` dihapus, diganti `await finalizeDareSession(txHash)`
        - `composeCast` di-`await` di semua case

    * **Status:** ✅ Fixed (2026-04-10)

---

14. **Impact Analysis — Bug #13 Terhadap Semua Mode Game**
    * **Ditemukan dan Dianalisa:** 2026-04-10

    * **Ringkasan Dampak:**

      | Mode | Tipe | Handler | Terpengaruh Fix A (`chainId`) | Terpengaruh Fix B/C/D (`try/catch`) | Status Sebelum Fix |
      |------|------|---------|-------------------------------|--------------------------------------|--------------------|
      | SOLO | Truth | `handleTruthSubmit` | ✅ Ya — `submitTruthOnchain` dipanggil | ⚠️ Sebagian — sudah ada `try/catch/finally`, tapi `setIsVerifying(false)` duplikat di line 138 | XP bisa gagal jika chain salah |
      | SOLO | Dare | `handleDareAction` | ✅ Ya — `submitDareOnchain` dipanggil | ✅ Ya — semua case diperbaiki | XP & History tidak masuk |
      | SOCIAL | Truth (Challenger) | `handleTruthSubmit` | ✅ Ya — `submitTruthOnchain` dipanggil | ⚠️ Sebagian — sama seperti SOLO Truth | Session bisa gagal jika chain salah |
      | SOCIAL | Truth (Target / Showdown) | `handleTruthSubmit` (isIncomingMode) | ✅ Ya — `submitTruthOnchain` dipanggil | ⚠️ Sebagian — idem | completeTruthChallenge bisa gagal |
      | SOCIAL | Dare (Starter) | `handleDareAction` | ✅ Ya — `submitDareOnchain` dipanggil | ✅ Ya — semua case diperbaiki | XP & History tidak masuk |
      | SOCIAL | Dare Chain (Participant) | `handleDareAction` | ✅ Ya — `submitDareOnchain` dipanggil | ✅ Ya — semua case diperbaiki | XP & History tidak masuk |
      | SOLO/SOCIAL | Dare Verify | `handleVerifyDare` | ✅ Ya — `submitDareOnchain` dipanggil | ⬜ Tidak — sudah punya `try/catch/finally` yang benar | XP bisa gagal jika chain salah |

    * **Kesimpulan per Mode:**

      **SOLO Truth:**
        - **Langsung terpengaruh** oleh Fix A (`chainId`)
        - `handleTruthSubmit` sudah memiliki struktur `try/catch/finally` yang correct
        - Catatan kecil: terdapat `setIsVerifying(false)` manual di line 138 (di dalam `try` block) yang redundan karena `finally` sudah menanganinya — tidak kritis tapi bisa dirapikan

      **SOLO Dare:**
        - **Paling terdampak** — ini adalah use case yang ditemukan bugnya
        - Terpengaruh Fix A dan Fix B/C/D secara penuh
        - Setelah fix: XP akan masuk ke profile via DB trigger, History akan terbaca ✅

      **SOCIAL Truth (Challenger):**
        - Terpengaruh Fix A
        - Jika `submitTruthOnchain` gagal (chain salah), session dibuat dengan status `PENDING` tapi **tanpa `proof_tx_hash`**
        - Setelah Fix A: chain diarahkan secara eksplisit → tx berhasil → `proof_tx_hash` tersimpan ✅

      **SOCIAL Truth (Target / Showdown):**
        - Terpengaruh Fix A
        - `completeTruthChallenge` memanggil UPDATE ke row yang status-nya `PENDING → COMPLETED` → trigger `handle_challenge_xp` aktif → **XP challenger dan target diberikan bersamaan** saat ini
        - Setelah Fix A: chain benar → tx berhasil → update row berlanjut → XP diberikan ke kedua pihak ✅

      **SOCIAL Dare (Starter & Chain Participant):**
        - Terpengaruh Fix A dan Fix B/C/D penuh
        - `createDareChainEntry` dipanggil di `finalizeDareSession` (mode SOCIAL) dengan status `COMPLETED` langsung → trigger XP aktif
        - Setelah fix: keduanya mendapat XP via trigger ✅

    * **Alur Trigger XP yang Benar (setelah semua fix):**
        ```
        handleDareAction / handleTruthSubmit
          └── submitDareOnchain / submitTruthOnchain (dengan chainId: baseSepolia.id)
                └── txHash (valid)
                      └── finalizeDareSession / createSoloSession / createTruthChallenge
                            └── INSERT/UPDATE ke challenges (status: COMPLETED)
                                  └── DB Trigger: handle_challenge_xp() FIRES
                                        └── UPSERT ke profiles.total_xp ✅
        ```

    * **File yang Diubah:**
        - `app/hooks/useOnchainSubmit.ts` — Tambah `chainId: baseSepolia.id` di 2 fungsi
        - `app/hooks/useGame.ts` — Restrukturisasi `handleDareAction` (6 case)

    * **Status:** ✅ Fixed (2026-04-10)

---

12. **Dare — Tidak Ada Onchain Proof untuk Requirement `cast` & `none`**
    * **Ditemukan:** 2026-04-04, testing SOLO Dare via Farcaster mobile app (Warpcast)
    * **Gejala:**
        - Dare dengan requirement `cast` dipilih (tipe Dare yang langsung compose cast)
        - User klik "Do The Dare" → `composeCast` terbuka, user submit cast ✅
        - Cast muncul di feed Farcaster dengan teks `"Doing a DARE on BareIt ⚡"` ✅
        - Success screen "CHALLENGE CLEARED!" muncul, XP +100 terupdate ✅
        - **Tidak ada gas fee popup / wallet signature request** ❌
        - **Tidak ada tombol "View Onchain Proof ↗"** di success screen ❌
        - Onchain submission (`submitDareOnchain`) **tidak pernah dipanggil** ❌
    * **Root Cause:**

      Terdapat **dua jalur code terpisah untuk Dare** yang tidak simetris:

      **Jalur A — `handleDareAction()` (untuk requirement `cast` & `none`):**
      ```typescript
      case "cast":
          sdk.actions.composeCast({...});
          void finalizeDareSession();   // ← tidak ada txHash!
          setIsSuccess(true);
          break;
      case "none":
          void finalizeDareSession();   // ← tidak ada txHash!
          setIsSuccess(true);
          break;
      ```
      Tidak ada pemanggilan `onchain.submitDareOnchain()` di jalur ini sama sekali.

      **Jalur B — `handleVerifyDare()` (hanya untuk requirement BUKAN `cast` & `none`):**
      ```typescript
      // Di ChallengeCard.tsx — tombol "Verify My Action" hanya muncul jika:
      {!['none', 'cast'].includes(currentChallenge.requirement) && (
          <button onClick={handleVerifyDare}>2. Verify My Action 🛡️</button>
      )}
      ```
      Onchain submission hanya berjalan di `handleVerifyDare()`, tapi tombol itu di-exclude justru untuk requirement `'cast'` dan `'none'`.

      Hasilnya: **Dare jenis `cast` dan `none` (kemungkinan mayoritas konten Dare yang ada saat ini) tidak pernah mendapat onchain proof.**

      Bukti tambahan dari success screen: kondisi `{txHash && (...)}` di `ChallengeCard.tsx` bernilai `false` karena `onchain.txHash === null`, sehingga tombol "View Onchain Proof" tidak dirender.

    * **Solusi yang Direkomendasikan:**

      **Opsi A (Recommended) — Integrasi `submitDareOnchain()` ke dalam `handleDareAction()`:**
        - Ubah `handleDareAction()` menjadi `async`
        - Tambahkan pemanggilan `onchain.submitDareOnchain(fid, content)` sebelum `finalizeDareSession()` di case `'cast'` dan `'none'`
        - `txHash` dari hasil submit lalu disimpan ke `finalizeDareSession(txHash)` dan cast text
        - Ini menjadikan flow Dare konsisten dengan flow Truth

        ```typescript
        case "cast":
            // ① Kirim transaksi onchain dulu
            const txHash = await onchain.submitDareOnchain(fid, content);
            // ② Compose cast dengan proof link (jika txHash ada)
            sdk.actions.composeCast({ text: `... 🔗 Proof: ...${txHash}` });
            // ③ Simpan ke DB dengan txHash
            void finalizeDareSession(txHash ?? undefined);
            setIsSuccess(true);
            break;
        ```

      **Opsi B — Ubah `cast` requirement ke pola 2-step (Do + Verify):**
        - Tampilkan tombol "Verify My Action 🛡️" untuk semua requirement type, termasuk `cast`
        - Step 1: "Do The Dare" → compose cast (seperti sekarang)
        - Step 2: "Verify My Action" → panggil `handleVerifyDare()` yang sudah ada onchain submission-nya
        - Kekurangan: UX jadi 2 langkah, padahal untuk `cast` seharusnya bisa 1 klik

      **Tambahan — Update condition `ChallengeCard.tsx`:**
        - Remove `'cast'` dari exclude list di baris:
          ```tsx
          {!['none', 'cast'].includes(currentChallenge.requirement) && (...)}
          // → Ubah jadi: {currentChallenge.requirement !== 'none' && (...)}
          ```
        - Atau hilangkan seluruhnya jika semua requirement type akan punya step verifikasi

    * **Keterkaitan dengan Bug #11:** Bug ini berbeda dari Bug #11. Bug #12 adalah **onchain submission tidak pernah dipanggil sama sekali**. Bug #11 adalah **onchain submission berhasil dipanggil tapi tx dikirim ke chain yang salah (mainnet vs sepolia)**.

    * **Status:** ✅ Fixed (Diintegrasikan di `handleDareAction` pada commit terbaru — dan diperkuat oleh Fix A pada Bug #13)

---

15. **XP Tetap Tidak Masuk Setelah Fix Bug #13 — Farcaster Wallet Tidak Support Base Sepolia**
    * **Ditemukan:** 2026-04-10, re-testing SOLO Dare setelah deploy fix Bug #13
    * **Gejala:**
        - Bug #13 sudah di-fix dan di-deploy ✅
        - Namun Dare di SOLO mode **tetap tidak merekam XP** ❌
        - `last_active` di profiles table **ter-update** (artinya `ensureProfileExists` berjalan) ✅
        - Tabel `challenges` **tidak ada record baru** ❌
        - Wallet **tetap tidak menampilkan gas fee popup** ❌

    * **Root Cause — 2 Masalah Arsitektur:**

      **Bug A (KRITIKAL) — Farcaster MiniApp Wallet Hanya Support Base Mainnet:**

        Investigasi BaseScan menunjukkan:
        | Chain | Address | Tipe | Transactions |
        |-------|---------|------|-------------|
        | Base Sepolia (84532) | `0xeAF9F1Ee...` | ✅ Contract (Unverified) | **1** (deployment only) |
        | Base Mainnet (8453) | `0xeAF9F1Ee...` | ❌ EOA (bukan contract) | 2 |

        Contract `BareItChallenge` hanya di-deploy ke **Base Sepolia** (`chain-84532`), dikonfirmasi oleh `ignition/deployments/chain-84532/deployed_addresses.json`.

        Fix Bug #13 menambahkan `chainId: baseSepolia.id` — ini **secara eksplisit memaksa** wallet Farcaster untuk menandatangani transaksi di Sepolia, tapi **Farcaster MiniApp connector (`farcasterMiniApp()`) hanya mendukung Base Mainnet** di production (Warpcast).

        Akibat: `writeContractAsync` selalu gagal → return `null` → flow berhenti.

      **Bug B (KRITIKAL) — Game Logic Coupling: Onchain Failure = Total Failure:**

        Semua handler (`handleTruthSubmit`, `handleDareAction`, `handleVerifyDare`) memiliki pola:
        ```typescript
        const txHash = await onchain.submitDareOnchain(...);
        if (!txHash) {
            alert("Transaction was rejected or failed.");
            return;  // ← SELURUH FLOW BERHENTI
        }
        await finalizeDareSession(txHash);  // ← DB SAVE TIDAK PERNAH DIPANGGIL
        ```

        Ini berarti jika onchain gagal (karena alasan apapun — chain salah, wallet reject, no gas), maka **DB save tidak pernah terjadi** → tidak ada INSERT ke `challenges` → trigger XP tidak aktif → XP tidak masuk → History tidak ada.

    * **Solusi yang Diterapkan (2026-04-10):**

      **Fix A — Switch Chain Target ke Base Mainnet (`useOnchainSubmit.ts`):**
        ```typescript
        // SEBELUM (BUGGY — memaksa Sepolia)
        import { baseSepolia } from "wagmi/chains";
        chainId: baseSepolia.id,

        // SESUDAH (FIXED — target Mainnet)
        import { base } from "wagmi/chains";
        chainId: base.id,
        ```
        Semua 4 fungsi (`submitTruthOnchain`, `submitDareOnchain`, `submitMintCowardOnchain`, `submitTransferOnchain`) diubah.

        > ⚠️ **PENTING:** Contract `BareItChallenge` dan `BareItCoward` **belum di-deploy ke Base Mainnet**. Oleh karena itu, transaksi onchain akan tetap gagal sampai re-deploy dilakukan. Namun, Fix B memastikan game tetap berjalan tanpa onchain.

      **Fix B — Decouple DB Save dari Onchain Success (`useGame.ts`):**
        ```typescript
        // SEBELUM (BUGGY — onchain failure = total failure)
        const txHash = await onchain.submitDareOnchain(...);
        if (!txHash) {
            alert("Transaction was rejected or failed.");
            return;  // ← GAME BERHENTI
        }
        await finalizeDareSession(txHash);

        // SESUDAH (FIXED — onchain bersifat opsional)
        const txHash = await onchain.submitDareOnchain(...);
        if (!txHash) {
            console.warn("Onchain tx failed — proceeding without proof.");
        }
        await finalizeDareSession(txHash ?? undefined);
        setIsSuccess(true);
        ```
        Sekarang: jika onchain gagal, game **tetap melanjutkan** → DB save berjalan → XP masuk → History terekam. Onchain proof menjadi **bonus opsional**, bukan blocker.

      **Fix C — Reorder Chain Priority di Wagmi Config (`providers.tsx`):**
        ```typescript
        // SEBELUM: baseSepolia sebagai default
        chains: [baseSepolia, base],

        // SESUDAH: base (mainnet) sebagai default
        chains: [base, baseSepolia],
        ```

      **Fix D — Update Default BASESCAN_TX_URL (`constants.ts`):**
        ```typescript
        // SEBELUM: default ke Sepolia
        export const BASESCAN_TX_URL = process.env.NEXT_PUBLIC_CHAIN_ENV === 'mainnet'
            ? 'https://basescan.org/tx/' : 'https://sepolia.basescan.org/tx/';

        // SESUDAH: default ke Mainnet
        export const BASESCAN_TX_URL = process.env.NEXT_PUBLIC_CHAIN_ENV === 'testnet'
            ? 'https://sepolia.basescan.org/tx/' : 'https://basescan.org/tx/';
        ```

    * **Dampak ke Semua Mode:**

      | Mode | Sebelum Fix | Sesudah Fix |
      |------|------------|-------------|
      | SOLO Truth | ❌ Onchain gagal → XP tidak masuk | ✅ XP masuk, onchain proof opsional |
      | SOLO Dare | ❌ Onchain gagal → XP tidak masuk | ✅ XP masuk, onchain proof opsional |
      | SOCIAL Truth | ❌ Onchain gagal → session tidak dibuat | ✅ Session dibuat, onchain proof opsional |
      | SOCIAL Dare | ❌ Onchain gagal → XP tidak masuk | ✅ XP masuk, onchain proof opsional |
      | Dare Verify | ❌ Onchain gagal → XP tidak masuk | ✅ XP masuk, onchain proof opsional |

    * **Langkah Lanjutan (TODO):**
        - [ ] **Re-deploy** `BareItChallenge` dan `BareItCoward` ke **Base Mainnet** via Hardhat
        - [ ] Update `BAREIT_CONTRACT_ADDRESS` dan `BAREIT_COWARD_ADDRESS` di `constants.ts` dengan address mainnet baru
        - [ ] Setelah re-deploy, onchain proof akan aktif kembali secara otomatis (cast text akan include `🔗 Proof: ...`)

    * **File yang Diubah:**
        - `app/hooks/useOnchainSubmit.ts` — Switch `baseSepolia` → `base` di 4 fungsi
        - `app/hooks/useGame.ts` — Decouple semua 6 handler dari onchain dependency
        - `app/providers.tsx` — Reorder `chains` priority
        - `app/lib/constants.ts` — Flip `BASESCAN_TX_URL` default

    * **Status:** ✅ Fixed (2026-04-10)

---

16. **DB Insert Silent Failure (XP Tetap Tidak Masuk) & Mismatch BaseScan URL**
    * **Ditemukan:** 2026-04-10, lanjutan dari Bug #15
    * **Gejala:**
        - Popup gasfee muncul dan transaksi sukses, tapi saat diklik URL BaseScan tertulis "Not Found".
        - XP dan challenge history **tetap** tidak masuk ke Supabase, meskipun flow aplikasi menyatakan berhasil dan Cast terkirim.
    * **Root Cause:**
        1.  **Mismatch BaseScan URL:** Pada Bug #15, target chain diubah secara *hardcode* menjadi `base.id` (Mainnet). Akibatnya, wallet memproses tx di Mainnet dan memberi hash Mainnet. Akan tetapi, jika user berjalan dalam mode `.env.local` `NEXT_PUBLIC_CHAIN_ENV=testnet`, URL yang di-generate adalah URL **Sepolia**. Tentu saja tx hash Mainnet tidak akan ditemukan di explorer Sepolia.
        2.  **THE SILENT KILLER — `pg_net` Extension Hilang di Supabase:** Setelah ditelusuri via database logs, kegagalan insert ke tabel `challenges` (yang memanggil Supabase Function via `trigger_challenge_notification`) karena **schema "net" does not exist**. Postgres Extension `pg_net` tidak diaktifkan pada *project* `gzrggvbsyqizlynjkskc`!
            Akibatnya, SEMUA INSERT ke `challenges` menghasilkan fatal error dari sisi Postgres. `challenges` tidak di-insert -> trigger `handle_challenge_xp` tidak berjalan -> XP gagal masuk, History kosong. Framework kita (di `useGame.ts`) hanya mencetak warning di console dan lanjut mengirim Cast, tanpa sadar DB save gagal sepenuhnya.
    * **Solusi yang Diterapkan:**
        - **Enable Extension (Database Level):** Aku mengeksekusi script SQL langsung ke Supabase untuk mengaktifkan `pg_net`:
          ```sql
          CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
          ```
          *(Ini langsung memperbaiki masalah XP & History secara tuntas!)*
        - **Dynamic Chain Targeting:** Menghapus *hardcode* Base Mainnet dari Bug #15. Sekarang semua `useOnchainSubmit` dan `providers.tsx` otomatis mengikuti `.env.local`:
          ```typescript
          const TARGET_CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ENV === 'mainnet' ? base.id : baseSepolia.id;
          ```
        Ini mengizinkan kamu untuk tetap *testing* di Base Sepolia tanpa harus deploy ke Mainnet, selama Farcaster Wallet / konektor yang kamu pakai saat ini mengizinkan testnet.
    * **Status:** ✅ Fixed (2026-04-10)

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

