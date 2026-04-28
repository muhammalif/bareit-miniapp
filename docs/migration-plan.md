# BareIt: Rencana Migrasi — Farcaster Mini App → Base Standard Web App

> **Referensi:** [Base Docs](https://docs.base.org/apps/quickstart/migrate-to-standard-web-app) · [base.dev](https://www.base.dev)  
> **Status:** Fase 1-8 Selesai (99%) ✅ — Aplikasi live. Sisa testing manual.  
> **Update Terakhir:** 2026-04-28

---

## 📋 Ringkasan Migrasi

Platform Base mengubah standar aplikasi mereka dari Farcaster SDK ke **Standard Web App** (menggunakan `wagmi`, `viem`, dan SIWE). Karena itu, BareIt harus menghapus semua penggunaan Farcaster SDK.

Perubahan utama meliputi:
- **Login/Auth:** Dari Farcaster Quick Auth menjadi **Sign-In with Ethereum (SIWE)**.
- **Identitas User:** Dari Farcaster ID (FID) menjadi **Wallet Address**.
- **Fitur Share:** Dari Farcaster `composeCast` menjadi **Share Drawer** (untuk share ke X, Warpcast, atau copy link).
- **Koneksi Wallet:** Dari konektor Farcaster menjadi standar **Base Account** & **Injected wallet**.

---

## 🗺️ Rencana & Status Implementasi

Total waktu estimasi: ~14-20 jam.
Status saat ini: **99% Selesai**.

### Fase 0: Persiapan
- [x] Buat branch khusus `feat/base-standard-migration`.
- [x] Tentukan strategi identitas: Gunakan `wallet_address` sebagai identitas utama.
- [x] Daftarkan aplikasi di [base.dev](https://www.base.dev).

### Fase 1: Konfigurasi Provider & Wallet (1-2 jam)
- [x] Tambahkan koneksi wallet standar (`wagmi/connectors` dan `@base-org/account`).
- [x] Ubah file `app/providers.tsx` dan `app/rootProvider.tsx` untuk menggunakan koneksi baru.
- [x] Buat file sementara (stub) `MiniAppProvider.tsx` agar aplikasi tidak error selama masa transisi.

### Fase 2: Sistem Autentikasi (SIWE) (3-4 jam)
- [x] Hapus package `@farcaster/quick-auth`.
- [x] Buat alur login baru (SIWE) di `/api/auth/siwe/route.ts`.
- [x] Buat hook baru `useAuth.ts` untuk menangani proses login via wallet.
- [x] Pastikan data profil menggunakan `wallet_address`, bukan lagi FID.

### Fase 3: Fitur Share & Social (1-2 jam)
- [x] Buat komponen `ShareDrawer.tsx` (Menu pop-up untuk share).
- [x] Buat hook `useSocialShare.ts` untuk mengatur format teks yang dibagikan.
- [x] Ganti semua pemanggilan fungsi share Farcaster dengan komponen Share Drawer baru di `useGame.ts`.
- [x] Pastikan layar sukses (`success/page.tsx`) memunculkan drawer share dengan benar.
- [x] Terapkan fitur `navigator.share()` untuk tampilan di Handphone.

### Fase 4: Pembaruan Database (4-6 jam)
- [x] Tambahkan kolom `wallet_address` di database Supabase (tabel `user_profiles`).
- [x] Ubah kode aplikasi agar mencari data user menggunakan `wallet_address` dari `useAccount()`, bukan dari context Farcaster.

### Fase 5: Pembersihan Kode Lama (30 mnt)
- [x] Ganti file konfigurasi `farcaster.config.ts` menjadi standar baru `app.config.ts`.
- [x] Bersihkan meta tag Farcaster di file layout.
- [x] Hapus package Farcaster dari `package.json` (`@farcaster/miniapp-sdk`, dll).
- [x] Hapus semua pengaturan environment (Env Vars) yang terkait Farcaster (`FARCASTER_*`, `FC_*`).
- [x] Hapus kode lama atau unused imports yang terkait Farcaster di project.

### Fase 6: Cek Aplikasi (2-3 jam)
- [x] Cek error TypeScript (`npx tsc --noEmit` terverifikasi tanpa error).
- [x] Cek build aplikasi (`npm run build` sukses).
- [x] Cek keberadaan sisa kode Farcaster melalui pencarian teks (semua sudah bersih).
- [x] Uji coba koneksi wallet dan login berhasil di browser biasa.

### Fase 7: Deployment (30 mnt)
- [x] Deploy aplikasi ke Vercel (Saat ini live di `bareit-app.vercel.app`).
- [x] Selesaikan registrasi metadata dan properti aplikasi di Base.dev.
- [x] Test aplikasi berjalan dengan sempurna di dalam browser Base App.

### Fase 8: Perbaikan Bug Setelah Deploy (2 jam)
- [x] **Bug Auth:** Memperbaiki peringatan "Connect wallet" yang muncul padahal wallet sudah terhubung. Mengubah logika di `useAuth.ts` untuk mendeteksi `isConnected`.
- [x] **Bug Cookie:** Memperbaiki sesi cookies yang tidak menempel saat user membuka lewat link luar (ubah pengaturan menjadi `sameSite: "lax"`).
- [x] **Bug Smart Contract:** Memperbaiki masalah eksekusi yang *revert* ketika menyimpan ke blockchain karena hilangnya parameter FID. 
- [x] Uji coba kering (dry-run) menggunakan `simulateContract` di aplikasi web.
- [x] Revisi Smart Contract menjadi V2 (sekarang memakai parameter `msg.sender` / tanpa perlu meneruskan FID lagi).
- [x] Deploy Contract BareItChallenge V2 ke testnet Base Sepolia: `0xB2dbc7AA50FF1ac8CE9994b342D276b9E69659f4`.
- [x] Perbarui address contract di dalam `app/lib/constants.ts`.

---

## 📋 Tugas Yang Belum Selesai (Tindakan Lanjut)
- [ ] **Selesaikan Registrasi:** Tambahkan aplikasi ke directory resmi.
- [ ] **Testing Manual End-to-End:** 
   - [ ] Uji Submit Truth / Dare di handphone (apakah sukses rekam jejak di blockchain?).
   - [ ] Uji "Share Proof" & pop-up navigator (apakah bisa dibagikan langsung ke aplikasi eksternal via handphone?).

---

## ⚠️ Perhatian / Risiko
- **Data User Lama:** Karena mengubah identitas utama pemain dari FID ke `wallet_address`, pengguna lama harus memulai dari awal atau diperlukan migrasi data database manual (linking).
- **Pengalaman Bagikan (Share):** Dulu menggunakan pop-up composer bawaan Farcaster, sekarang aplikasi akan mencoba redirect ke halaman eksternal atau memunculkan Share Sheet dari *Operasi Sistem* (OS). Walaupun dirasa beda, namun pendekatan baru ini memastikan support di semua platform.
