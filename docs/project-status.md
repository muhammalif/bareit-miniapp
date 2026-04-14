# 📊 Project Status — BareIt Mini App

Status tahap pengembangan project **BareIt**, sebuah onchain Truth or Dare social game yang berjalan sebagai Farcaster MiniApp di Base chain.

> **Last Updated:** 2026-04-14

---

## 🏗️ Arsitektur Umum

```
┌─────────────────────────────────────────────────────────┐
│                   FARCASTER CLIENT                      │
│               (Warpcast / Supercast dll)                │
└──────────────────────┬──────────────────────────────────┘
                       │ MiniApp SDK
┌──────────────────────▼──────────────────────────────────┐
│              FRONTEND (Next.js 15 + React 19)           │
│         Deployed on Vercel (bareit-miniapp.vercel.app)  │
│                                                         │
│  Providers: MiniAppProvider, WagmiProvider, QueryClient  │
│  Hooks:     useGame, useProfile, useOnchainSubmit       │
│  Screens:   Lobby, Play, Profile, IncomingChallenge,    │
│             ChallengeHistory                            │
│  Components: ChallengeCard, FloatingNavButton,          │
│              AnimatedIcon, AnimatedNumber, SafeArea      │
└──────────────────────┬──────────────────────────────────┘
                       │ Supabase Client SDK
┌──────────────────────▼──────────────────────────────────┐
│                  BACKEND (Supabase)                      │
│             Project: gzrggvbsyqizlynjkskc               │
│                                                         │
│  Tables:   profiles, challenges, content_library        │
│  RPCs:     ensure_user_profile                          │
│  Triggers: handle_challenge_xp                          │
│  RLS:      Enabled on all tables                        │
│  Webhook:  /api/webhook → push notification target      │
└──────────────────────┬──────────────────────────────────┘
                       │ Wagmi + Viem (via useOnchainSubmit)
┌──────────────────────▼──────────────────────────────────┐
│              SMART CONTRACT (Base Chain)                  │
│                                                         │
│  BareItChallenge   → Base Sepolia ✅ (Mainnet ❌ TODO)  │
│  BareItCoward NFT  → Base Sepolia ✅ (Mainnet ❌ TODO)  │
│  Wallet: Auto-connect via farcasterMiniApp() connector  │
└─────────────────────────────────────────────────────────┘
```

---

## 📈 Progress Summary (Overall — 2026-04-14)

```
Frontend   ████████████████████░  96%
Backend    █████████████████████  92%
Contract   ████████████████░░░░░  78%
──────────────────────────────────
Overall    ████████████████████░  89%
```

---

## 🟢 Frontend — ~96% Complete

**Framework:** Next.js 15.3.6 + React 19 + TypeScript  
**Styling:** TailwindCSS 4 + Custom CSS (`globals.css` — 39KB design system)  
**Deployment:** Vercel → `bareit-miniapp.vercel.app`  
**Platform:** Farcaster MiniApp (via `@farcaster/miniapp-sdk`)

### ✅ Komponen & Screens

- [x] `page.tsx` — Root page, orchestrator game + profile + XP refetch listener
- [x] `layout.tsx` — HTML head, meta tags, font loading
- [x] `rootProvider.tsx` — Wagmi, QueryClient, MiniApp providers
- [x] `providers.tsx` — Provider composition, chain priority (base mainnet first)
- [x] `providers/MiniAppProvider.tsx` — Farcaster SDK context & initialization
- [x] `components/Lobby.tsx` — Mode/category/difficulty picker dengan animasi (9KB)
- [x] `components/ChallengeCard.tsx` — Game card UI — truth input, dare verification, success/fail states (11KB)
- [x] `components/FloatingNavButton.tsx` — Floating nav dengan Play/Profile/History tabs + XP badge
- [x] `components/AnimatedIcon.tsx` — Lottie animation wrapper
- [x] `components/AnimatedNumber.tsx` — Animated number counter untuk XP
- [x] `components/SafeArea.tsx` — Safe area inset wrapper untuk mobile
- [x] `screens/ProfileScreen.tsx` — Hero profile, stats bar (XP/Rank/Streak), leaderboard (6KB)
- [x] `screens/PlayScreen.tsx` — Wrapper screen untuk game
- [x] `screens/LoadingScreen.tsx` — Loading skeleton
- [x] `screens/IncomingChallengeScreen.tsx` — Render incoming SOCIAL challenge dari deep link
- [x] `screens/ChallengeHistoryScreen.tsx` — Riwayat challenge user dengan filter, stats, dan proof link (9KB)

### ✅ Hooks

- [x] `useGame.ts` — State machine lengkap untuk seluruh game flow (531 baris)
  - [x] SOLO Truth → `handleTruthSubmit()` (onchain + DB)
  - [x] SOLO Dare → `handleDareAction()` (6 requirement types: cast, mint, transfer, none, swap, follow)
  - [x] SOLO Dare Verify → `handleVerifyDare()` (onchain + DB)
  - [x] SOCIAL Truth (Challenger) — buat session + challenge a friend
  - [x] SOCIAL Truth (Target / Showdown) — complete truth challenge + cast
  - [x] SOCIAL Dare Chain (Starter + Participant) — `createDareChainEntry` + pass the chain
  - [x] Incoming Challenge via deep link — `loadIncomingChallenge()`
  - [x] Onchain decoupled dari DB save (onchain bersifat opsional, bukan blocker)
- [x] `useProfile.ts` — Fetch user profile + leaderboard, expose refetch, rank calculation
- [x] `useOnchainSubmit.ts` — Wrapper Wagmi hooks untuk semua onchain actions (171 baris)
  - [x] `submitTruthOnchain()` — keccak256 hash + `writeContractAsync` (BareItChallenge)
  - [x] `submitDareOnchain()` — keccak256 hash + `writeContractAsync` (BareItChallenge)  
  - [x] `submitMintCowardOnchain()` — check balance + mint NFT (BareItCoward ERC-721)
  - [x] `submitTransferOnchain()` — native ETH transfer ke `0x...dead`
  - [x] Dynamic chain target via `NEXT_PUBLIC_CHAIN_ENV` (mainnet/testnet)
  - [x] Status machine: `idle → pending → confirming → confirmed → error`

### ✅ Library / Utilities

- [x] `lib/queries.ts` — Database layer lengkap (369 baris)
  - [x] `fetchRandomChallenge()` — filter mode/difficulty/category
  - [x] `fetchChallengeContentById()` — fetch konten by ID
  - [x] `fetchUserProfile()` — profile fetch by FID
  - [x] `fetchLeaderboard()` — Top 20 by total_xp
  - [x] `createSoloSession()` — SOLO mode DB save
  - [x] `createTruthChallenge()` — SOCIAL truth session create
  - [x] `createDareChainEntry()` — Dare chain entry create
  - [x] `completeTruthChallenge()` — Complete showdown dengan target answer
  - [x] `fetchChallenge()` — Fetch single session by UUID
  - [x] `fetchChainByRoot()` — Fetch entire dare chain
  - [x] `fetchUserChallengeHistory()` — History per user dengan join ke `content_library`
  - [x] `ensureProfileExists()` — Auto-register profile via RPC
- [x] `lib/types.ts` — TypeScript interfaces (UserProfile, ChallengeSession, LeaderboardEntry, dll)
- [x] `lib/constants.ts` — Category/Difficulty/Mode maps, XP values, deep link base URL, contract addresses
- [x] `lib/supabase.ts` — Supabase client initialization
- [x] `lib/abi/BareItChallengeABI.ts` — ABI ter-import untuk BareItChallenge
- [x] `lib/abi/BareItCowardABI.ts` — ABI ter-import untuk BareItCoward NFT

### ✅ API Routes

- [x] `api/auth/` — Farcaster Quick Auth endpoint
- [x] `api/webhook/` — Webhook handler untuk Farcaster notification events

### ✅ Fitur Frontend

- [x] Mode SOLO (Self-Roast) — Truth submit + Dare verify flow lengkap
- [x] Mode SOCIAL (Chaos Dealer) — Challenge a Friend + Pass the Chain flow
- [x] Incoming Challenge (deep link) — Target bisa terima & jawab via deep link
- [x] Category picker (Degen/Builder/Social/Chaos) — 4 kategori dengan animasi
- [x] Difficulty picker (Chill/Spicy/Unhinged) — 3 level kesulitan
- [x] Content library integration — Fetch random content dari DB berdasarkan filter
- [x] Profile screen + avatar — Hero section dengan blurred avatar background
- [x] Leaderboard (Top 20) — Fetch & display dengan rank emoji
- [x] XP badge (FloatingNavButton) — Real-time XP sync setelah game
- [x] Rank calculation — Dihitung dari posisi di leaderboard
- [x] Streak display — Membaca dari DB (daily streak logic ada di backend)
- [x] XP success message (context-aware) — Dinamis berdasarkan mode & peran user
- [x] Farcaster SDK cast/share — Share hasil ke Farcaster feed via `sdk.actions.composeCast`
- [x] Onchain submission (Truth + Dare) — Terintegrasi di semua handler via `useOnchainSubmit`
- [x] Wallet auto-connect — Auto-connect via `farcasterMiniApp()` Wagmi connector
- [x] Transaction confirmation UI — Status `idle → pending → confirming → confirmed → error`
- [x] Onchain proof optional — Jika onchain gagal, game tetap lanjut (DB save tidak terblokir)
- [x] BaseScan proof link — Dynamic URL sesuai chain env (mainnet/testnet)
- [x] Challenge history screen — Filter, stats, proof link per entry
- [x] Animasi & micro-interactions — Framer Motion, Confetti Burst, Animated XP Counter, Shimmer Loading

### ⚠️ Frontend — Yang Masih Kurang

- [ ] Error handling & retry logic yang lebih robust (alert() masih digunakan)
- [ ] Onchain proof link tidak aktif sampai contract di-deploy ke Base Mainnet

---

## 🟡 Backend (Supabase) — ~92% Complete

**Platform:** Supabase (Hosted)  
**Project ID:** `gzrggvbsyqizlynjkskc`  
**Auth:** Tidak menggunakan Supabase Auth (menggunakan Farcaster FID sebagai identifier)

### ✅ Database Schema

#### Table: `profiles`

- [x] `fid` (bigint, PK) — Farcaster ID
- [x] `username` (text) — Username Farcaster
- [x] `display_name` (text) — Display name
- [x] `pfp_url` (text) — Profile picture URL
- [x] `wallet_address` (text) — Wallet address (belum digunakan aktif)
- [x] `total_xp` (integer, default 0) — Akumulasi XP dari trigger
- [x] `streak_count` (integer, default 0) — Daily streak, di-update oleh RPC
- [x] `last_active` (timestamptz) — Timestamp terakhir bermain
- [x] `created_at` (timestamptz)

#### Table: `challenges`

- [x] `id` (uuid, PK)
- [x] `mode` (text) — SOLO / SOCIAL
- [x] `session_type` (text) — truth_showdown / dare_chain / solo_play
- [x] `content_id` (integer, FK → content_library.id)
- [x] `category` (text) — DEGEN / BUILDER / SOCIAL / CHAOS
- [x] `difficulty` (text) — EASY / MEDIUM / HARD
- [x] `challenger_fid` (bigint, FK → profiles.fid)
- [x] `challenger_username`, `challenger_answer` (text)
- [x] `target_fid`, `target_username`, `target_answer` (nullable)
- [x] `chain_root_id`, `parent_id` (uuid, self-ref)
- [x] `chain_depth` (integer, default 1)
- [x] `status` (text) — PENDING / COMPLETED / FAILED / DECLINED / EXPIRED
- [x] `proof_tx_hash` (text) — Onchain proof hash (diisi saat tx confirmed)
- [x] `xp_challenger` (integer, default 50)
- [x] `xp_target` (integer, default 100)
- [x] `created_at`, `completed_at`, `expired_at` (timestamptz)

#### Table: `content_library`

- [x] `id` (integer, PK, auto-increment)
- [x] `type` (text) — truth / dare
- [x] `mode` (text) — SOLO / SOCIAL / BOTH
- [x] `category` (text) — DEGEN / BUILDER / SOCIAL / CHAOS
- [x] `difficulty` (text) — EASY / MEDIUM / HARD
- [x] `content` (text) — Teks challenge
- [x] `requirement` (text) — Requirement untuk dare (cast/mint/transfer/swap/follow/none)
- [x] 72 konten ter-seed (4 kategori × 3 difficulty, merata)

### ✅ Server-Side Functions

- [x] `handle_challenge_xp` — Trigger ON INSERT/UPDATE challenges, auto-UPSERT `profiles.total_xp` saat status → COMPLETED
- [x] `ensure_user_profile` — RPC (SECURITY DEFINER), auto-register/upsert profile + daily streak calculation + `last_active` update
- [x] `trigger_challenge_notification` — Trigger yang memanggil edge function `notify-challenger` untuk push notification ke target

### ✅ Extensions & Infra

- [x] `pg_cron` — Aktif, otomatis set PENDING → EXPIRED setiap 5 menit sesuai `expired_at`
- [x] `pg_net` — Aktif (diaktifkan 2026-04-10, sebelumnya menyebabkan silent insert failure)

### ✅ Edge Functions

- [x] `notify-challenger` — Push notification ke target Farcaster user saat ada incoming challenge

### ✅ Webhook

- [x] `/api/webhook` — Menerima Farcaster notification token + menyimpan ke DB untuk edge function

### ✅ RLS Policies

| Tabel | SELECT | INSERT | UPDATE |
|---|---|---|---|
| `challenges` | ✅ `true` | ✅ `true` | ✅ `true` |
| `content_library` | ✅ `true` | ❌ None | ❌ None |
| `profiles` | ✅ `true` | ❌ None (via RPC) | `auth.uid() = fid` |

### ✅ Fitur Backend

- [x] User profile storage — Auto-register via RPC
- [x] Challenge history recording — SOLO + SOCIAL tersimpan
- [x] XP auto-calculation — Trigger pada status COMPLETED
- [x] Daily streak tracking — Logic di RPC `ensure_user_profile`
- [x] Leaderboard query — ORDER BY total_xp DESC, LIMIT 20
- [x] Content library seeding — 72 konten merata di 4 kategori × 3 difficulty
- [x] Challenge expiry system — `pg_cron` otomatis PENDING → EXPIRED sesuai `expired_at`
- [x] Notification system — Farcaster Webhook + Supabase Edge Function `notify-challenger`
- [x] Challenge history endpoint per user — `fetchUserChallengeHistory` via Supabase SDK

### ⚠️ Backend — Yang Masih Kurang

- [ ] `wallet_address` di `profiles` belum pernah diisi/digunakan aktif
- [ ] Tidak ada rate limiting / abuse protection di sisi DB
- [ ] Tidak ada analytics / metrics dashboard
- [ ] Content library bisa lebih banyak (72 konten, target: 200+)

---

## 🟡 Smart Contract — ~78% Complete

**Target Chain:** Base L2 (Mainnet — belum di-deploy)  
**Wallet:** Auto-connect via `farcasterMiniApp()` connector  
**Client Library:** `viem` v2.31.6 + `wagmi` v2.16.3  
**Dev Framework:** Hardhat 2.22 + Solidity 0.8.24 + TypeChain

### ✅ Contracts

- [x] `BareItChallenge.sol` — Event-only proof contract (submitTruth + submitDare)
  - [x] Custom errors: `InvalidFid`, `EmptyHash` (gas-efficient)
  - [x] Event: `ChallengeSubmitted(fid, challengeType, contentHash, timestamp)`
  - [x] Gas optimizer enabled (200 runs + viaIR + evmVersion cancun)
  - [x] Deployed → Base Sepolia: [`0xeAF9F1Ee321b6ea4dcdF4Ccd63A4F713702045AA`](https://sepolia.basescan.org/address/0xeAF9F1Ee321b6ea4dcdF4Ccd63A4F713702045AA)
- [x] `BareItCoward.sol` — ERC-721 NFT "Certified Coward" (fully onchain SVG metadata)
  - [x] Custom error: `AlreadyMinted` (satu wallet hanya bisa mint 1)
  - [x] `tokenURI` — 100% onchain SVG + Base64 JSON, tidak butuh IPFS
  - [x] Deployed → Base Sepolia: [`0x867571e4D047FA126EA5ac5e384f57F6D81D1fF6`](https://sepolia.basescan.org/address/0x867571e4D047FA126EA5ac5e384f57F6D81D1fF6)

### ✅ Development & Tooling

- [x] Hardhat config — Network Base Sepolia + Base Mainnet, Etherscan/BaseScan verification
- [x] Unit tests — 6 test cases (happy path + revert `InvalidFid` / `EmptyHash` untuk kedua fungsi)
- [x] Hardhat Ignition deployment module — `ignition/modules/BareItChallenge.ts`
- [x] Deploy script — `scripts/deploy.ts` (via `ethers.getContractFactory`)
- [x] TypeChain types — Auto-generated di `typechain-types/`
- [x] ABI compiled — Tersedia di `artifacts/contracts/`
- [x] ABI exported ke frontend — `app/lib/abi/BareItChallengeABI.ts` + `BareItCowardABI.ts`

### ✅ Frontend Integration

- [x] Wagmi config (Base chain) — `providers.tsx`, chain priority: mainnet first
- [x] Farcaster Wagmi connector — `farcasterMiniApp()` auto-connect
- [x] `useOnchainSubmit` hook — 4 fungsi onchain ter-integrasi penuh di `useGame.ts`
- [x] Contract addresses di `constants.ts` — `BAREIT_CONTRACT_ADDRESS`, `BAREIT_COWARD_ADDRESS`
- [x] Dynamic chain targeting — `NEXT_PUBLIC_CHAIN_ENV` (mainnet/testnet)
- [x] `proof_tx_hash` disimpan ke `challenges` setelah tx confirmed

### ❌ Yang Masih Kurang (Blocker)

- [ ] **Deploy `BareItChallenge` ke Base Mainnet** ← **PRIORITAS UTAMA**
- [ ] **Deploy `BareItCoward` ke Base Mainnet** ← **PRIORITAS UTAMA**
- [ ] Update `BAREIT_CONTRACT_ADDRESS` & `BAREIT_COWARD_ADDRESS` ke address mainnet
- [ ] Contract verification di BaseScan (Mainnet)
- [ ] Set `NEXT_PUBLIC_CHAIN_ENV=mainnet` di Vercel (setelah mainnet deploy)

---

## 📦 Deployment & Infrastructure

| Komponen | Platform | Status |
|---|---|---|
| Frontend hosting | Vercel | ✅ Live (`bareit-miniapp.vercel.app`) |
| Database | Supabase (Hosted) | ✅ Live |
| Domain | Vercel default | ✅ Active |
| Farcaster MiniApp registration | Farcaster | ✅ Registered |
| Smart contract `BareItChallenge` (Testnet) | Base Sepolia | ✅ Live (`0xeAF9...045AA`) |
| Smart contract `BareItCoward` NFT (Testnet) | Base Sepolia | ✅ Live (`0x8675...1fF6`) |
| Smart contract `BareItChallenge` (Mainnet) | Base Mainnet | ❌ Belum di-deploy |
| Smart contract `BareItCoward` NFT (Mainnet) | Base Mainnet | ❌ Belum di-deploy |

---

## 🗺️ Next Steps (Prioritas)

### 🔴 Prioritas 1 — Mainnet Smart Contract Deploy (BLOCKER)

- [ ] Deploy `BareItChallenge` ke Base Mainnet → `npm run deploy:base`
- [ ] Deploy `BareItCoward` ke Base Mainnet → update deploy script
- [ ] Update `BAREIT_CONTRACT_ADDRESS` di `app/lib/constants.ts` ke address mainnet baru
- [ ] Update `BAREIT_COWARD_ADDRESS` di `app/lib/constants.ts` ke address mainnet baru
- [ ] Verify contract di BaseScan Mainnet → `npx hardhat verify --network base`
- [ ] Set `NEXT_PUBLIC_CHAIN_ENV=mainnet` di Vercel env vars
- [ ] Redeploy Vercel setelah env update

### 🟡 Prioritas 2 — Frontend Polish

- [x] Ganti `alert()` dengan toast/modal yang lebih elegan
- [x] Error handling & retry logic yang lebih robust
- [x] Tambah error boundary untuk crash recovery

### 🟡 Prioritas 3 — Backend & Content

- [ ] Tambah lebih banyak konten ke `content_library` (target: 150–200 konten)
- [ ] Aktifkan `wallet_address` di `profiles` (simpan dari Wagmi `useAccount`)
- [ ] Tambah analytics / metrics sederhana (total games played, total onchain proofs)

---

## 📂 Struktur File Project (Terkini)

```
bareit-miniapp/
├── app/
│   ├── api/
│   │   ├── auth/              # Farcaster Quick Auth route
│   │   └── webhook/           # Farcaster notification webhook
│   ├── components/
│   │   ├── screens/
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── PlayScreen.tsx
│   │   │   ├── LoadingScreen.tsx
│   │   │   ├── IncomingChallengeScreen.tsx
│   │   │   └── ChallengeHistoryScreen.tsx  ← NEW
│   │   ├── ChallengeCard.tsx
│   │   ├── FloatingNavButton.tsx
│   │   ├── AnimatedIcon.tsx
│   │   ├── AnimatedNumber.tsx              ← NEW
│   │   ├── Lobby.tsx
│   │   └── SafeArea.tsx
│   ├── hooks/
│   │   ├── useGame.ts         # Game state machine (531 baris)
│   │   ├── useOnchainSubmit.ts  # Wagmi onchain hooks (171 baris) ← NEW
│   │   └── useProfile.ts      # Profile & leaderboard
│   ├── lib/
│   │   ├── abi/               # ← NEW DIRECTORY
│   │   │   ├── BareItChallengeABI.ts
│   │   │   └── BareItCowardABI.ts
│   │   ├── queries.ts         # Database layer (369 baris)
│   │   ├── types.ts           # TypeScript interfaces
│   │   ├── constants.ts       # App constants + contract addresses
│   │   └── supabase.ts        # Supabase client
│   ├── providers/
│   │   └── MiniAppProvider.tsx # Farcaster SDK
│   ├── rootProvider.tsx       # Wagmi + QueryClient
│   ├── providers.tsx          # Provider composition
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Main page
│   └── globals.css            # Design system (39KB)
├── smart-contracts/
│   ├── contracts/
│   │   ├── BareItChallenge.sol   # Truth + Dare onchain proof
│   │   └── BareItCoward.sol      # ERC-721 NFT Coward ← NEW
│   ├── scripts/
│   │   └── deploy.ts             # Deploy script
│   ├── test/
│   │   └── BareItChallenge.test.ts  # 6 unit tests
│   ├── ignition/modules/
│   │   └── BareItChallenge.ts    # Hardhat Ignition module
│   ├── artifacts/             # Compiled ABI & bytecode
│   ├── typechain-types/       # Auto-generated TypeScript types
│   ├── hardhat.config.ts      # Base Sepolia + Mainnet networks
│   ├── package.json
│   └── tsconfig.json
├── docs/
│   ├── game-workflow.md
│   ├── verification-report.md  # Bug tracker (16 laporan)
│   ├── social-e2e-test-checklist.md
│   └── project-status.md      # THIS FILE
├── public/                    # Static assets
├── farcaster.config.ts        # MiniApp manifest
├── package.json
└── next.config.ts
```

---

## 🐛 Bug History Summary

| # | Bug | Status | Fix Date |
|---|-----|--------|----------|
| 1 | XP tidak tersimpan ke profiles (SOLO & SOCIAL) | ✅ Fixed | Mar 2026 |
| 2 | Tidak ada history record untuk SOLO mode | ✅ Fixed | Mar 2026 |
| 3 | INSERT ke `challenges` gagal (Foreign Key Violation) | ✅ Fixed | Mar 2026 |
| 4 | XP tidak muncul di UI setelah challenge selesai | ✅ Fixed | Mar 2026 |
| 5 | Pesan "+100 XP" misleading saat submit SOCIAL challenge | ✅ Fixed | Mar 2026 |
| 6 | Streak selalu 0 | ✅ Fixed | Mar 2026 |
| 7 | Rank selalu "—" | ✅ Fixed | Mar 2026 |
| 8 | Dare Verify belum onchain | ✅ Fixed | Apr 2026 |
| 9 | XP_CHALLENGER & XP_TARGET di DB | ✅ Confirmed | Mar 2026 |
| 10 | Konten label 'BOTH' muncul di kedua mode | ✅ Confirmed | Mar 2026 |
| 11 | Tx hash not found di BaseScan (chain mismatch) | ✅ Fixed | Apr 2026 |
| 12 | Dare `cast` & `none` tidak ada onchain proof | ✅ Fixed | Apr 2026 |
| 13 | Dare XP tidak masuk setelah submit + cast | ✅ Fixed | Apr 2026 |
| 14 | Impact analysis Bug #13 untuk semua mode | ✅ Analyzed | Apr 2026 |
| 15 | Farcaster wallet tidak support Base Sepolia | ✅ Fixed | Apr 2026 |
| 16 | `pg_net` extension hilang → silent insert failure | ✅ Fixed | Apr 2026 |
