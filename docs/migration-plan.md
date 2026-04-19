# BareIt: Migration Plan — Farcaster Mini App → Base Standard Web App

> **Refs:** [Base Docs](https://docs.base.org/apps/quickstart/migrate-to-standard-web-app) · [base.dev](https://www.base.dev) · [Base SKILL (referensi)](https://github.com/base/skills/blob/master/skills/convert-farcaster-miniapp-to-app/SKILL.md)  
> **Status:** Phase 0 prep done (identity decision + docs). Branch / base.dev: see Phase 0 checklist.  
> **Last Updated:** 2026-04-19

> [!NOTE]
> **Soal Base SKILL Tool (`npx skills add base/skills`):** Kita **tidak perlu install** skill ini. SKILL tersebut adalah instruksi generic untuk AI agent yang belum tahu konteks codebase. Migration plan ini sudah lebih spesifik, akurat untuk BareIt, dan sudah mengadopsi elemen-elemen berguna dari SKILL (provider stub, env vars cleanup, verification phase).

---

## 📋 Ringkasan Situasi

Base secara resmi memigrasikan ekosistem Mini App dari Farcaster SDK ke **Standard Web App** berbasis `wagmi` + `viem` + SIWE. BareIt saat ini masih sepenuhnya bergantung pada Farcaster SDK untuk:

- **Auth** → `sdk.quickAuth.fetch()` + `@farcaster/quick-auth`
- **Identity** → `sdk.context.user` (FID, username, pfpUrl)
- **Social Actions** → `sdk.actions.composeCast()`, `openUrl()`, `close()`
- **Wallet Connector** → `farcasterMiniApp()` dari `@farcaster/miniapp-wagmi-connector`
- **App Lifecycle** → `sdk.actions.ready()`, `sdk.isInMiniApp()`

Migrasi ini **tidak bisa dihindari** jika BareIt ingin tetap berjalan di Base App.

---

## 🔍 Hasil Audit Lengkap

### Dependency di `package.json`

| Package | Status | Keterangan |
|---|---|---|
| `@farcaster/miniapp-sdk` | 🔴 HAPUS | Inti semua SDK actions |
| `@farcaster/miniapp-wagmi-connector` | 🔴 HAPUS | Ganti ke `baseAccount` + `injected` |
| `@farcaster/quick-auth` | 🔴 HAPUS | Ganti ke SIWE |
| `@base-org/account` | 🟢 TAMBAH | wagmi connector Base Account |
| `wagmi`, `viem`, `@tanstack/react-query` | ✅ KEEP | Sudah sesuai standar baru |

---

### File yang Terdampak

#### 🔴 CRITICAL — Perlu Refactor Total

**`app/providers/MiniAppProvider.tsx`**
- `sdk.isInMiniApp()` → dihapus
- `sdk.context` → diganti `useAccount()` dari wagmi
- `sdk.actions.ready()` → deprecated, dihapus
→ **Solusi:** Ubah menjadi `AccountProvider.tsx` yang menggunakan `useAccount()`

---

**`app/hooks/useGame.ts`** (10+ titik SDK usage)
- L57: `sdk.quickAuth.fetch("/api/auth")` → SIWE flow
- L154, 196, 282, 311, 334, 392, 408, 420: `sdk.actions.composeCast(...)` → Warpcast intent URL
- L270, 349: `sdk.actions.openUrl(...)` → `window.open()`
- L478: `sdk.actions.close()` → dihapus / no-op

→ **Solusi:** Ganti auth ke SIWE session; ganti composeCast ke Warpcast intent URL via `window.open()`

---

**`app/api/auth/route.ts`**
- Seluruh logika auth berbasis `@farcaster/quick-auth` JWT verifikasi

→ **Solusi:** Ganti ke SIWE verification (sign message → verifikasi signature → return wallet address)

---

**`app/providers.tsx`** + **`app/rootProvider.tsx`**
- `connectors: [farcasterMiniApp()]` → harus diganti

→ **Solusi:** Ganti ke `[injected(), baseAccount({ appName: 'BareIt' })]`

---

#### 🟡 MEDIUM — Perlu Adaptasi

**`app/hooks/useProfile.ts`**
- FID, username, pfpUrl diambil dari `sdk.context` via `useMiniApp()`

→ **Solusi:** Ganti FID dengan `address` dari `useAccount()`. Profile data (username, pfp) disimpan di Supabase saat pertama connect wallet.

---

**`app/layout.tsx`**
- `fc:frame` meta tag (Farcaster frame embedding)
- Import `farcasterConfig`

→ **Solusi:** Ganti ke Open Graph standard meta. Register di Base.dev.

---

**`app/api/webhook/route.ts`**
- Handler untuk Farcaster frame events (`frame_added`, `notifications_enabled`)

→ **Solusi:** Hapus atau migrasi ke Base.dev Notification API.

---

**`farcaster.config.ts`**
- Seluruh config hanya untuk Farcaster spec

→ **Solusi:** Buat `app.config.ts` baru dengan metadata standar untuk Base.dev

---

**`app/success/page.tsx`**
- `sdk.actions.composeCast(...)` untuk share

→ **Solusi:** Ganti ke Warpcast compose intent URL

---

## 💡 Strategi Pengganti

### 1. Auth: Quick Auth → SIWE + useAccount

**Sekarang (Farcaster):**
```
Buka app → Farcaster inject JWT → sdk.quickAuth.fetch("/api/auth") → dapat FID
```

**Setelah Migrasi (Base Standard):**
```
Buka app → Connect wallet (Base Account / MetaMask) → Sign SIWE message → dapat wallet address
```

> **Implikasi:** Seluruh DB BareIt menggunakan `fid` sebagai primary key. Setelah migrasi, identity berubah ke `wallet_address`. Ini butuh **schema migration** di Supabase.

---

### 2. Identity: FID → Wallet Address

| Sekarang | Setelah Migrasi |
|---|---|
| `fid: number` | `address: 0x...` |
| `username` dari Farcaster | `basename/ens` atau input manual |
| `pfpUrl` dari Farcaster | Upload manual / NFT avatar |

---

### 3. Social Sharing: composeCast → Share Drawer (Multi-Platform)

> [!IMPORTANT]
> **Keputusan Arsitektur (Hasil Diskusi 2026-04-18)**
> Mengganti `sdk.actions.composeCast()` dengan **Share Drawer** UI component yang memberikan opsi share ke berbagai platform, bukan langsung auto-compose ke satu platform.

**Sekarang (Farcaster SDK):**
```
User klik Submit → Onchain proof (gas fee) → composeCast auto-terbuka → Cast ke Farcaster → Done
```

**Setelah Migrasi (Share Drawer):**
```
User klik Submit → Onchain proof (gas fee) → ✅ Success screen → Share Drawer muncul → User pilih platform → Done
```

#### Share Drawer Component

Drawer slide-up dari bawah layar. **Layout berbeda untuk Mobile vs Desktop** karena behavior `window.open()` di WebView tidak reliable untuk trigger native app.

##### Mobile (Base App WebView) — `navigator.share()` sebagai CTA utama

> [!WARNING]
> **WebView Limitation:** `window.open()` ke intent URL (Warpcast/X) di dalam WebView **tidak trigger Universal Links**. User akan melihat web version platform, bukan native app. `navigator.share()` adalah satu-satunya cara yang **selalu trigger native OS share sheet** di mobile, bahkan di dalam WebView.

```
┌─────────────────────────────────────┐
│                ─────                │  ← drag handle
│   🎉 Challenge Complete!           │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  📤 Share Your Proof        │   │  ← CTA UTAMA: navigator.share()
│   └─────────────────────────────┘   │
│                                     │
│   ┌─────────┐  ┌─────────┐         │
│   │ 🟣 Warp │  │ ✖️ X     │         │  ← Quick links (intent URLs)
│   └─────────┘  └─────────┘         │
│   ┌─────────┐                       │
│   │ 🔗 Copy │                       │
│   └─────────┘                       │
│       [ Maybe Later ]               │
└─────────────────────────────────────┘
```

##### Desktop — Platform buttons sebagai CTA utama

```
┌─────────────────────────────────────┐
│                ─────                │
│   🎉 Challenge Complete!           │
│                                     │
│   ┌─────────┐  ┌─────────┐         │
│   │ 🟣 Warp │  │ ✖️ X     │         │  ← CTA UTAMA: intent URLs (tab baru)
│   └─────────┘  └─────────┘         │
│   ┌─────────┐                       │
│   │ 🔗 Copy │                       │
│   └─────────┘                       │
│       [ Maybe Later ]               │
└─────────────────────────────────────┘
```

##### Button Reference

| Button | Target | Implementasi |
|---|---|---|
| 📤 Share Your Proof | Native OS share sheet | `navigator.share()` — **CTA utama di mobile** |
| 🟣 Warpcast | Farcaster feed | `https://warpcast.com/~/compose?text=...` via `window.open()` |
| ✖️ X/Twitter | Twitter feed | `https://x.com/intent/post?text=...` via `window.open()` |
| 🔗 Copy Link | Clipboard | `navigator.clipboard.writeText()` |
| Maybe Later | Dismiss drawer | Close drawer, game continues |

##### Reliability per Environment

| Method | Mobile WebView (Base App) | Mobile Browser | Desktop |
|---|---|---|---|
| `navigator.share()` | ✅ Native share sheet | ✅ Native share sheet | ❌ Limited/unavailable |
| `window.open()` intent URL | ⚠️ Buka di WebView (bukan native app) | ✅ Trigger native app | ✅ Tab baru |
| `navigator.clipboard` | ✅ Works | ✅ Works | ✅ Works |

##### Detection Logic

```typescript
const canNativeShare = typeof navigator !== 'undefined' && 'share' in navigator;
// canNativeShare === true  → tampilkan CTA "Share Your Proof" (mobile layout)
// canNativeShare === false → sembunyikan, tampilkan platform buttons saja (desktop layout)
```

#### Timing & Behavior

- **Auto-slide up** dengan delay 500ms setelah success screen muncul
- Dismissible via tombol "Maybe Later" atau swipe down
- Setelah dismiss, bisa dibuka lagi via tombol "Share" di success screen

#### Pemetaan Penggantian composeCast

| Line | Fungsi | Pola | Mode Drawer |
|---|---|---|---|
| L154 | `handleTruthSubmit` (truth showdown) | Post-Share | Standard drawer |
| L196 | `handleTruthSubmit` (solo truth) | Post-Share | Standard drawer |
| L282 | `handleDareAction` case `cast` | **Dare Completion** | ⚠️ Drawer dengan CTA khusus: "Complete your Dare — share it!" |
| L311 | `handleDareAction` case `mint` | Post-Share | Standard drawer |
| L334 | `handleDareAction` case `transfer` | Post-Share | Standard drawer |
| L392 | `handleVerifyDare` | Post-Share | Standard drawer |
| L408 | `handleChallengeFriend` | **Viral Invite** | Drawer dengan CTA prominent: "Challenge a Friend" |
| L420 | `handlePassTheChain` | **Viral Invite** | Drawer dengan CTA prominent: "Pass the Chain" |
| `success/page.tsx` L13 | `handleShare` | Post-Share | Standard drawer |

#### Catatan Penting per Pola

**Post-Share (opsional):** User bisa skip share tanpa mempengaruhi game state. Drawer murni untuk viral growth.

**Dare Completion (req: "cast"):** Share di-framing sebagai bagian dari dare. CTA berbeda: "Complete your Dare". User tetap bisa skip karena onchain proof sudah ada sebagai bukti utama.

**Viral Invite (SOCIAL mode):** CTA utama lebih besar/prominent. Copy Link sangat penting di sini — user bisa paste ke DM, Telegram, dsb. Format text perlu include deeplink `?challenge=ID`.

#### Format Text per Platform

Tiap platform punya format berbeda. Hook `useSocialShare` meng-handle formatting:
- **Warpcast**: Full text + deeplink embed, bisa @mention
- **X/Twitter**: Shorter text + hashtag `#BareIt` + deeplink
- **Copy Link**: Deeplink URL saja atau full text + URL

---

### 4. Wallet Connector: farcasterMiniApp → baseAccount + injected

**Sekarang:**
```typescript
import { farcasterMiniApp } from "@farcaster/miniapp-wagmi-connector";
connectors: [farcasterMiniApp()]
```

**Setelah Migrasi:**
```typescript
import { injected } from 'wagmi/connectors';
import { baseAccount } from '@base-org/account';
connectors: [injected(), baseAccount({ appName: 'BareIt' })]
```

---

## 🗺️ Rencana Implementasi (Bertahap)

> [!IMPORTANT]
> Migrasi ini memerlukan keputusan besar terkait identity layer. Direkomendasikan dikerjakan di branch terpisah.

### Phase 0: Persiapan & Keputusan Arsitektur
- [x] Buat branch `feat/base-standard-migration` (dari default branch: `git fetch origin && git checkout -b feat/base-standard-migration`)
- [x] Tentukan pendekatan identity: **dual-support transisi** — tambah `wallet_address`, pertahankan `fid` untuk data lama, backfill/linking manual bila perlu; baca prioritas di `app/lib/migration/identity-policy.ts`
- [ ] Register app di [base.dev](https://www.base.dev) (manual): siapkan nama app, URL production/staging, icon; setelah Phase 1–2 selesai, lengkapi metadata SIWE / domain allowlist sesuai panduan Base

### Phase 1: Ganti Wagmi Config & Provider
- [ ] Install `@base-org/account`, uninstall `@farcaster/miniapp-wagmi-connector`
- [ ] Update `app/providers.tsx` — ganti connector
- [ ] Update `app/rootProvider.tsx` — ganti connector
- [ ] **Stub `MiniAppProvider.tsx` dulu** (agar app tidak crash saat refactor bertahap), lalu hapus sepenuhnya setelah semua consumer diupdate

> **📌 Stub Pattern (dari Base SKILL):** Ganti isi `MiniAppProvider.tsx` dengan stub kompatibel yang preserve hook names agar semua consumer tidak perlu diubah sekaligus:
> ```tsx
> 'use client'
> import React, { createContext, useContext, useMemo } from "react";
> 
> interface MiniAppContextType {
>   context: undefined;
>   ready: boolean;
>   isInMiniApp: boolean;
> }
> 
> const MiniAppContext = createContext<MiniAppContextType | undefined>(undefined);
> 
> export function useMiniApp() {
>   const ctx = useContext(MiniAppContext);
>   if (!ctx) throw new Error("useMiniApp must be used within MiniAppProvider");
>   return ctx;
> }
> 
> export default function MiniAppProvider({ children }: { children: React.ReactNode }) {
>   const value = useMemo(() => ({ context: undefined, ready: true, isInMiniApp: false }), []);
>   return <MiniAppContext.Provider value={value}>{children}</MiniAppContext.Provider>;
> }
> ```
> Setelah Phase 2–4 selesai, replace stub ini dengan `AccountProvider.tsx` final berbasis `useAccount()`.

### Phase 2: Ganti Auth Layer
- [ ] Hapus `@farcaster/quick-auth` dari dependencies
- [ ] Buat SIWE auth flow di `/api/auth/route.ts`
- [ ] Update `useGame.ts` — ganti `sdk.quickAuth.fetch` → SIWE session hook
- [ ] Buat `/api/auth/siwe/route.ts` untuk nonce generation dan verification

### Phase 3: Ganti SDK Actions → Share Drawer
- [ ] Buat `ShareDrawer` component (slide-up, dismissible, multi-platform buttons)
- [ ] Buat `useSocialShare` hook (format text per platform, intent URL builders)
- [ ] Integrasikan Share Drawer ke success screen di `useGame.ts` (9 titik composeCast)
- [ ] Handle 3 pola drawer: Standard, Dare Completion (req: cast), Viral Invite (SOCIAL)
- [ ] Update `app/success/page.tsx` — ganti composeCast ke Share Drawer
- [ ] Update semua `sdk.actions.openUrl()` → `window.open()`
- [ ] Hapus `sdk.actions.close()` (no-op atau hapus)

### Phase 4: Update Identity Layer (Schema Migration)
- [ ] Tambah kolom `wallet_address` di tabel `user_profiles` Supabase
- [ ] Update semua query yang pakai `fid`
- [ ] Update `useProfile.ts` — ganti `context?.user?.fid` → `address`
- [ ] Update `useGame.ts` — semua tempat yang pakai `authData.user.fid`

### Phase 5: Update Metadata, Config & Cleanup Dependencies
- [ ] Buat `app.config.ts` menggantikan `farcaster.config.ts`
- [ ] Update `app/layout.tsx` — ganti `fc:frame` meta → Open Graph standard
- [ ] Update/hapus `app/api/webhook/route.ts`
- [ ] Pertahankan `.well-known/farcaster.json` (backward compat)

**Cleanup Dependencies & Env Vars (dari Base SKILL):**
- [ ] Hapus dari `package.json`: `@farcaster/miniapp-sdk`, `@farcaster/miniapp-wagmi-connector`, `@farcaster/quick-auth`
- [ ] Hapus dari semua `.env*` files variabel:
  - `FARCASTER_*`
  - `FC_*`
  - `NEXT_PUBLIC_FC_*`
  - `NEXT_PUBLIC_FARCASTER_*`
- [ ] Update env validation schema jika ada (`env.ts`, zod schema, dll)
- [ ] Hapus dead code: unused Farcaster types, helper functions, empty imports
- [ ] Jalankan `npm install` setelah semua package dihapus

### Phase 6: Verification (dari Base SKILL)

> [!IMPORTANT]
> Jalankan semua langkah ini **sebelum** deploy. Jangan skip.

**6A. Type Check**
```bash
npx tsc --noEmit
```
- [ ] Tidak ada TypeScript error

**6B. Build Check**
```bash
npm run build
```
- [ ] Build sukses tanpa error

**6C. Grep Remaining Farcaster References**
```bash
# Cek sisa referensi SDK yang mungkin terlewat
grep -r "@farcaster" ./app --include="*.ts" --include="*.tsx"
grep -r "sdk\.actions" ./app --include="*.ts" --include="*.tsx"
grep -r "sdk\.quickAuth" ./app --include="*.ts" --include="*.tsx"
grep -r "sdk\.context" ./app --include="*.ts" --include="*.tsx"
grep -r "useMiniApp" ./app --include="*.ts" --include="*.tsx"
grep -r "isInMiniApp" ./app --include="*.ts" --include="*.tsx"
grep -r "fc:frame\|fc:miniapp" ./app --include="*.ts" --include="*.tsx"
```
- [ ] Semua hasil grep: **0 match** di source files (kecuali yang memang disengaja dipertahankan)

**6D. Manual Testing**
- [ ] App load di mobile browser biasa (bukan Farcaster frame)
- [ ] Wallet connection flow berfungsi (Base Account / injected)
- [ ] SIWE flow end-to-end berhasil
- [ ] Share Drawer muncul setelah challenge selesai
- [ ] `navigator.share()` trigger native share sheet di mobile
- [ ] Warpcast & X/Twitter intent URL buka dengan text yang benar
- [ ] Copy Link berfungsi

### Phase 7: Deploy
- [ ] Deploy ke Vercel
- [ ] Register app di [Base.dev](https://www.base.dev)
- [ ] Test di Base App browser (production)

---

## ⚠️ Risiko & Keputusan Penting

> [!CAUTION]
> **Breaking Change pada Identity Layer**
> Seluruh game history, XP, dan leaderboard tersimpan berbasis `fid`. Migrasi ke `wallet_address` berarti existing data user tidak ter-link otomatis kecuali ada proses claiming manual.

> [!WARNING]
> **UX Social Sharing Berubah**
> `sdk.actions.composeCast()` memberikan pengalaman native in-app composer. Setelah migrasi ke Share Drawer, user akan diredirect ke tab/app baru saat memilih platform share. Namun, Share Drawer memberikan UX lebih baik karena user punya kontrol & pilihan platform. Di mobile, opsi `navigator.share()` tetap memberikan experience native share sheet.

> [!NOTE]
> **Backward Compatibility**
> BareIt bisa tetap listed di Farcaster/Warpcast selama `.well-known/farcaster.json` tetap ada, tapi fitur SDK-based tidak akan berfungsi.

---

## 📊 Estimasi Pekerjaan

| Phase | Kompleksitas | Estimasi |
|---|---|---|
| Phase 0: Persiapan | Rendah | 30 menit |
| Phase 1: Provider & Connector | Sedang | 1-2 jam |
| Phase 2: Auth Layer (SIWE) | Tinggi | 3-4 jam |
| Phase 3: SDK Actions | Sedang | 1-2 jam |
| Phase 4: Identity Schema | Tinggi | 4-6 jam |
| Phase 5: Metadata | Rendah | 30 menit |
| Phase 6: Testing | Sedang | 2-3 jam |
| **Total** | | **~12-18 jam** |

---

## ✅ Pre-flight Checklist (Base Docs + SKILL)

**Dari Base Docs:**
- [ ] Wallet & auth menggunakan wagmi + viem
- [ ] Auth menggunakan SIWE (bukan Farcaster Quick Auth)
- [ ] App bisa load di mobile browser biasa
- [ ] Registrasi & metadata lengkap di [Base.dev](https://www.base.dev)
- [ ] Notifikasi menggunakan Base.dev API (opsional)

**Dari Base SKILL (tambahan):**
- [ ] `npx tsc --noEmit` → 0 errors
- [ ] `npm run build` → sukses
- [ ] Grep `@farcaster`, `sdk.actions`, `sdk.quickAuth` → 0 matches di source
- [ ] Semua env vars Farcaster (`FC_*`, `FARCASTER_*`) sudah dihapus dari `.env*`
- [ ] Dead code (unused Farcaster types, hooks) sudah dibersihkan
- [ ] Share Drawer test: `navigator.share()` ✅ mobile, intent URLs ✅ desktop
