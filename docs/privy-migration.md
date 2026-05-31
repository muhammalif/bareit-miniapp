# Migrasi Privy (Manual Connect/Disconnect, Wallet-Only, Base)

> **Last Updated:** 2026-05-28 — Sinkron dengan codebase aktual.
> **Status:** Stabil, live di production.

## Ringkasan Keputusan

- [x] Strategi auth: migrasi dari SIWE custom ke Privy.
- [x] Strategi onchain: tetap pakai wagmi + viem (tanpa rewrite layer onchain).
- [x] Policy koneksi: **Opsi A** (manual connect tanpa auto-popup, session restore valid saat reload).
- [x] Chain target: Base / Base Sepolia via `NEXT_PUBLIC_CHAIN_ENV`.
- [x] Builder Codes: dual-layer attribusi — wagmi `dataSuffix` + Privy `dataSuffix` plugin.
- [x] Anti-spam: Privy token verification + rate limiting di API routes untuk semua write operations.

## Arsitektur Keseluruhan

```
┌──────────────────────────────────────────────────────────────────┐
│ Client (Browser)                                                 │
│                                                                  │
│  Auth Layer:                                                     │
│    useAuth() → usePrivy() → login() / logout() / getAccessToken()│
│                                                                  │
│  Read Ops (langsung Supabase, tanpa rate limit):                 │
│    queries.ts → fetchRandomChallenge, fetchUserProfile,          │
│                  fetchLeaderboard, fetchUserChallengeHistory      │
│                                                                  │
│  Write Ops (via API route + Privy verify + rate limit):          │
│    queries.ts → POST /api/challenges/create   (SOLO/SOCIAL/dare) │
│              → POST /api/challenges/complete  (truth showdown)   │
│                                                                  │
│  Profile Upsert (langsung RPC, low risk):                        │
│    queries.ts → supabase.rpc('ensure_user_profile')              │
└──────────────────────────────────────────────────────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────┐    ┌──────────────────────────┐
│ Supabase (anon) │    │ API Routes (Next.js)      │
│                 │    │                          │
│ Read only       │    │ 1. Verify Privy token    │
│                 │    │ 2. Check rate limit (1h) │
│                 │    │ 3. Insert/update via      │
│                 │    │    supabaseAdmin           │
│                 │    │    (service role key)     │
│                 │    │ 4. Return 429 jika > 10   │
└─────────────────┘    └──────────────────────────┘
         │                        │
         └────────┬───────────────┘
                  ▼
         ┌─────────────────┐
         │  Supabase DB    │
         │  (profiles,     │
         │   challenges,   │
         │   content_lib)  │
         └─────────────────┘
```

## Scope Implementasi

### Provider (`app/providers.tsx`)

- [x] Provider root dipakai `PrivyProvider` + `@privy-io/wagmi` `createConfig`.
- [x] `loginMethods: ["wallet"]` — wallet-only, tanpa email/SMS/oauth.
- [x] `appearance.showWalletLoginFirst: true` — wallet list langsung, tanpa landing screen.
- [x] `appearance.walletChainType: "ethereum-only"`.
- [x] Wallet list hardening via `NEXT_PUBLIC_PRIVY_WALLET_MODE`:
  - `base_app_only`: `["base_account"]`.
  - `multi_wallet`: `["detected_ethereum_wallets", "wallet_connect_qr"]`.
  - `base_plus_ethereum`: `["base_account", "coinbase_wallet", "detected_ethereum_wallets", "wallet_connect_qr"]`.
- [x] Embedded wallet auto-create dimatikan (`createOnLogin: "off"`).
- [x] Builder Codes attribusi via `ox/erc8021` `Attribution.toDataSuffix` — dual-layer:
  - Layer 1 — wagmi `createConfig.dataSuffix` (untuk wagmi `useWriteContract`/`useSendTransaction`).
  - Layer 2 — Privy `config.plugins: [dataSuffix(...)]` (untuk Privy-managed tx: embedded wallet, smart wallet).
- [x] Chain config dinamis via `NEXT_PUBLIC_CHAIN_ENV`:
  - `mainnet`: `[base, baseSepolia]`.
  - `testnet`/default: `[baseSepolia, base]`.

### Flow Client Auth (`app/hooks/useAuth.ts`)

- [x] Connect via `login()` dari `usePrivy` — auth-first wallet flow.
- [x] Auth state via `usePrivy()` (`ready`, `authenticated`, `user`).
- [x] Wallet sync via `useWallets()` + `setActiveWallet()` dari `@privy-io/wagmi`.
- [x] Session check via `GET /api/auth` dengan `Authorization: Bearer <access_token>`.
- [x] `getWalletAddressFromUser()` — extract address dari `linkedAccounts` array.
- [x] Guard `-32002` error (`isAlreadyPendingWalletRequestError`) — cegah duplicate wallet request popup.
- [x] Disconnect via `logout()` dari `usePrivy`.
- [x] `getAccessToken()` di-export — dipakai oleh `useGame.ts` untuk kirim token ke API routes.
- [x] Flow SIWE custom lama dihapus dari runtime.

### Server Auth (`app/api/auth/route.ts`)

- [x] `PrivyClient` dari `@privy-io/node` — inisialisasi dengan `{ appId, appSecret, jwtVerificationKey }`.
- [x] `PRIVY_VERIFICATION_KEY` — mendukung format PEM (`-----BEGIN PUBLIC KEY-----`) dan raw key (auto-wrap).
- [x] `getAccessTokenFromRequest()` — ekstrak `Bearer` token dari header `authorization`.
- [x] `verifyAccessToken()` — validasi token, ambil `claims.user_id`.
- [x] `users()._get(claims.user_id)` — fetch user, ekstrak wallet dari `linked_accounts`.
- [x] Return: `{ success: true, user: { address, issuedAt, expiresAt } }` atau `401`.

### Anti-Spam Rate Limiting

Implementasi: **API Route + Privy token verification + Supabase COUNT query.**

#### File Baru

| File | Fungsi |
|---|---|
| `app/api/challenges/create/route.ts` | POST — verify token → rate limit check → insert SOLO/SOCIAL/dare chain |
| `app/api/challenges/complete/route.ts` | POST — verify token → rate limit check → complete truth showdown |
| `app/lib/supabase-admin.ts` | Supabase client dengan service role key (server-only) |

#### Rate Limit Rule

| Aturan | Value |
|---|---|
| Max | **10 per wallet per jam** (sliding window) |
| Scope | Semua create ops (SOLO + SOCIAL) — satu aturan |
| Teknis | `SELECT COUNT(*) FROM challenges WHERE (challenger_wallet = ? OR target_wallet = ?) AND created_at > NOW() - 1h` |
| Fail open | Kalo DB check error, request allowed (better UX) |

#### Alur Write Operation

```
useGame.ts
  → createSoloSession(input, accessToken)
  → createTruthChallenge(input, accessToken)
  → createDareChainEntry(input, accessToken)
  → completeTruthChallenge(id, targetData, accessToken)
      ↓
  fetch POST /api/challenges/create (atau /complete)
      ↓
  1. Extract Authorization: Bearer <token>
  2. verifyAccessToken(token) → dapat claims.user_id
  3. users()._get(claims.user_id) → dapat wallet address
  4. checkRateLimit(wallet): count in last 1h >= 10?
     - Ya → return 429 (throw RateLimitError di client)
     - Tidak → lanjut
  5. Insert/update ke Supabase via supabaseAdmin (service role key)
  6. Return { success: true, session: ChallengeSession }
```

#### Error Handling di Client (`useGame.ts`)

- `RateLimitError` di-catch → `toast.error("Rate limit exceeded. Max 10 challenges per hour.")`.
- Error lain → `toast.error("Failed to create challenge")`.

#### Write-Read Separation

| Operation | Route / Fungsi | Rate Limited? | Privy Verified? |
|---|---|---|---|
| `createSoloSession` | `POST /api/challenges/create` | ✅ 10/jam | ✅ |
| `createTruthChallenge` | `POST /api/challenges/create` | ✅ 10/jam | ✅ |
| `createDareChainEntry` | `POST /api/challenges/create` | ✅ 10/jam | ✅ |
| `completeTruthChallenge` | `POST /api/challenges/complete` | ✅ 10/jam | ✅ |
| `ensureProfileExists` | `supabase.rpc('ensure_user_profile')` | ❌ Low risk | ❌ Hanya upsert |
| `fetchRandomChallenge` | Langsung Supabase | ❌ Read-only | ❌ |
| `fetchUserProfile` | Langsung Supabase | ❌ Read-only | ❌ |
| `fetchLeaderboard` | Langsung Supabase | ❌ Read-only | ❌ |
| `fetchUserChallengeHistory` | Langsung Supabase | ❌ Read-only | ❌ |
| `fetchChallenge` | Langsung Supabase | ❌ Read-only | ❌ |

### FID Cleanup

Semua field `fid` di TypeScript sudah dihapus dari kode aplikasi:

| File | Perubahan |
|---|---|
| `app/lib/types.ts` | Hapus `fid` dari `AuthResponse`, `LeaderboardEntry`, `UserProfile`, `ChallengeSession` |
| `app/lib/queries.ts` | Hapus dari input types, inserts, selects, return types |
| `app/hooks/useProfile.ts` | Hapus mapping `entry.fid` |
| `app/components/screens/ProfileScreen.tsx` | `rowKey` fallback → `legacy-unknown-rank` |
| `app/hooks/useOnchainSubmit.ts` | Hapus `_fid: number` param |
| `app/hooks/useGame.ts` | Hapus argumen `0` untuk `_fid` |
| `app/.well-known/farcaster.json/route.ts` | **Dihapus** — manifest Farcaster lama |

Catatan: kolom `fid`/`challenger_fid`/`target_fid` di database Supabase masih ada (nullable) untuk row lama, tapi tidak lagi dibaca/ditulis oleh kode aplikasi.

### Dependencies (`package.json`)

- [x] `@privy-io/react-auth: ^3.27.1`
- [x] `@privy-io/wagmi: ^4.0.8`
- [x] `@privy-io/node: ^0.19.0`
- [x] `ox: ^0.14.20` (Builder Codes via `ox/erc8021`)
- [x] `wagmi: ^2.19.5`, `viem: ^2.48.11`
- [x] Hapus: package Upstash, `@farcaster/*`, SIWE-related.

### Identity Policy (`app/lib/migration/identity-policy.ts`)

- [x] `primaryKey: "wallet_address"` — wallet sebagai identitas utama.
- [x] `legacyKey: "fid"` — retained untuk dokumentasi historis.
- [x] `resolutionOrder: ["wallet_address", "fid"]` — prefer wallet saat query.

## Status Validasi

- [x] `npm run lint` lulus.
- [x] `npm run build` lulus.
- [x] `npx tsc --noEmit` lulus.
- [x] Session restore valid setelah reload (Opsi A).
- [x] Tidak ada auto-popup connect saat app load.
- [x] Tidak ada warning Farcaster (semua dependency Farcaster sudah dihapus).
- [x] Tidak ada request ke endpoint SIWE lama saat flow normal.
- [x] React key warning dari `CustomLandingScreenView`/`xe` tidak muncul karena `showWalletLoginFirst: true`.
- [x] Builder Codes dual-layer (wagmi + Privy plugin) sudah terintegrasi.
- [x] Anti-spam rate limiting: 10 challenge per wallet per jam via API routes.
- [x] `fid` fields di TypeScript sudah dibersihkan seluruhnya.

## Konfigurasi Env

### Wajib

| Variable | Deskripsi |
|---|---|
| `NEXT_PUBLIC_PRIVY_APP_ID` | Client-side Privy App ID |
| `PRIVY_APP_SECRET` | Server-side secret |
| `PRIVY_VERIFICATION_KEY` | Public key verifikasi JWT (PEM atau raw key) |
| `NEXT_PUBLIC_CHAIN_ENV` | `mainnet` atau `testnet` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (client-side) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side, untuk API routes) |

### Opsional

| Variable | Default | Deskripsi |
|---|---|---|
| `PRIVY_APP_ID` | fallback `NEXT_PUBLIC_PRIVY_APP_ID` | Explicit server app ID |
| `NEXT_PUBLIC_PRIVY_WALLET_MODE` | `multi_wallet` | `base_app_only` / `multi_wallet` / `base_plus_ethereum` |
| `NEXT_PUBLIC_BUILDER_CODES` | `""` | Builder Codes untuk attribusi onchain Base |
| `NEXT_PUBLIC_URL` | `http://localhost:3000` | Root URL app |

## Wallet Mode Matrix

### `base_app_only`
- `walletList: ["base_account"]`
- Cocok untuk Base App / mobile WebView.
- Single-source, tanpa detected/injected entry lain.

### `multi_wallet`
- `walletList: ["detected_ethereum_wallets", "wallet_connect_qr"]`
- Fallback wallet luas untuk desktop browser.
- Tidak campur dengan `base_account`.

### `base_plus_ethereum`
- `walletList: ["base_account", "coinbase_wallet", "detected_ethereum_wallets", "wallet_connect_qr"]`
- Base Account + wallet EVM eksternal.
- Urutan tetap, no duplicate.

### Guardrail
- Jangan gabung `base_account` dengan `detected_ethereum_wallets` di mode sama.
- Jangan gabung `detected_ethereum_wallets` dengan wallet eksplisit (`metamask`, `coinbase_wallet`, `rainbow`, dll).
- Wallet list deterministic, single-source dari mode env.
- Tidak ada merge runtime antar preset.

## Builder Codes Attribution

### Mekanisme Dual-Layer

- [x] **Layer 1 — wagmi:** `dataSuffix` di `createConfig` dari `@privy-io/wagmi`. Meliputi semua transaksi wagmi (`useWriteContract`, `useSendTransaction`, dll).
- [x] **Layer 2 — Privy:** `dataSuffix` plugin di `PrivyProvider.config.plugins`. Import dari `@privy-io/react-auth`, dipanggil dengan hex string dari `Attribution.toDataSuffix()`.
- [x] Input: `NEXT_PUBLIC_BUILDER_CODES` — comma-separated list.
- [x] Encoding: `ox/erc8021` `Attribution.toDataSuffix({ codes })` → `0x`-prefixed hex string.
- [x] Conditional: jika env kosong, kedua layer tidak dikirim.

### File: `app/providers.tsx`

```typescript
import { PrivyProvider, dataSuffix as privyDataSuffixPlugin } from "@privy-io/react-auth";
import { Attribution } from "ox/erc8021";

const BUILDER_CODES = process.env.NEXT_PUBLIC_BUILDER_CODES?.split(",") || [];
const DATA_SUFFIX = BUILDER_CODES.length > 0
  ? Attribution.toDataSuffix({ codes: BUILDER_CODES })
  : undefined;

// Layer 1: wagmi config
const config = createConfig({
  chains: defaultChains,
  transports: { ... },
  dataSuffix: DATA_SUFFIX,
});

// Layer 2: Privy plugins
<PrivyProvider
  appId={...}
  config={{
    ...,
    plugins: DATA_SUFFIX ? [privyDataSuffixPlugin(DATA_SUFFIX)] : undefined,
  }}
>
```

## Next Steps

### Tidak Blokir (Opsional)

- [ ] **Server-side auth middleware (`middleware.ts`):** Proteksi otomatis route di level Edge. Saat ini proteksi per-endpoint di `/api/auth` dan `/api/challenges/*` sudah cukup untuk write ops, tapi read ops tetap langsung ke Supabase tanpa guard. Middleware bisa nambah defense-in-depth.
- [ ] **Privy Webhook integration:** Event real-time dari Privy (user delete, wallet disconnect). Berguna untuk sync lifecycle akun, tapi tidak kritikal karena token verify sudah jalan di setiap request.

### Sudah Diselesaikan

- [x] Builder Codes dual-layer (wagmi + Privy plugin).
- [x] Anti-spam rate limiting: 10 challenge per wallet per jam via API routes.
- [x] FID cleanup: semua field `fid` di TypeScript dihapus, `farcaster.json` route dihapus, `_fid` params di `useOnchainSubmit.ts` dihapus.
- [x] `getAccessToken()` di-export dari `useAuth()` untuk digunakan API route calls.

## Troubleshooting

- Gunakan browser profile bersih / incognito untuk testing wallet.
- Saat verifikasi injected wallet, aktifkan satu extension EVM saja (contoh: MetaMask).
- Jika injected gagal, pakai fallback `wallet_connect_qr` dari modal Privy.
- `-32002` error: wallet request pending dari tab lain — useAuth sudah handle otomatis.
- Pastikan `localhost:3000` masuk allowed domains di Privy dashboard.
- Rate limit 429: "Max 10 challenges per hour" — tunggu 1 jam dari first request di window.
- `SUPABASE_SERVICE_ROLE_KEY` bisa diambil dari Supabase Dashboard → Project Settings → API.

## Catatan Perilaku UI

- [x] Connect/disconnect murni user-triggered.
- [x] Tidak ada auto-popup/auto-prompt connect saat app load.
- [x] Session restore diperbolehkan untuk sesi valid (Opsi A).
- [x] Wallet list langsung muncul tanpa landing screen (`showWalletLoginFirst: true`).
- [x] Rate limit error nampil toast "Rate limit exceeded. Max 10 challenges per hour."
- [x] Session expired error nampil toast "Session expired. Please reconnect."
