# 📊 Project Status — BareIt Mini App

Status tahap pengembangan project **BareIt**, sebuah onchain Truth or Dare social game yang berjalan sebagai Farcaster MiniApp di Base chain.

> **Last Updated:** 2026-03-28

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
│  Hooks:     useGame, useProfile                         │
│  Screens:   Lobby, Play, Profile, IncomingChallenge     │
│  Components: ChallengeCard, FloatingNavButton,          │
│              AnimatedIcon, SafeArea                     │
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
└──────────────────────┬──────────────────────────────────┘
                       │ (Belum terintegrasi)
┌──────────────────────▼──────────────────────────────────┐
│              SMART CONTRACT (Base Chain)                  │
│                   ⏳ Belum dibuat                         │
│                                                         │
│  Planned: Onchain Truth & Dare submission + proof       │
│  Wallet:  Auto-connect via Farcaster SDK (Wagmi+Viem)   │
└─────────────────────────────────────────────────────────┘
```

---

## 🟢 Frontend — ~85% Complete

**Framework:** Next.js 15.3.6 + React 19 + TypeScript  
**Styling:** TailwindCSS 4 + Custom CSS (`globals.css` — 31KB design system)  
**Deployment:** Vercel → `bareit-miniapp.vercel.app`  
**Platform:** Farcaster MiniApp (via `@farcaster/miniapp-sdk`)

### Komponen & Screens

| File | Fungsi | Status |
|---|---|---|
| `page.tsx` | Root page — orchestrator game + profile | ✅ Done |
| `layout.tsx` | HTML head, meta tags, font loading | ✅ Done |
| `rootProvider.tsx` | Wagmi, QueryClient, MiniApp providers | ✅ Done |
| `providers/MiniAppProvider.tsx` | Farcaster SDK context & initialization | ✅ Done |
| `components/Lobby.tsx` | Mode selection (Self-Roast / Chaos Dealer), category & difficulty picker | ✅ Done |
| `components/ChallengeCard.tsx` | Game card UI — truth input, dare verification, success/fail states | ✅ Done |
| `components/FloatingNavButton.tsx` | Floating nav with Play/Profile tabs + XP badge | ✅ Done |
| `components/AnimatedIcon.tsx` | Lottie animation wrapper | ✅ Done |
| `components/SafeArea.tsx` | Safe area inset wrapper for mobile | ✅ Done |
| `screens/ProfileScreen.tsx` | Hero profile, stats bar (XP/Rank/Streak), leaderboard | ✅ Done |
| `screens/PlayScreen.tsx` | Wrapper screen untuk game | ✅ Done |
| `screens/LoadingScreen.tsx` | Loading skeleton | ✅ Done |
| `screens/IncomingChallengeScreen.tsx` | Render incoming SOCIAL challenge dari deep link | ✅ Done |
| `screens/ChallengeHistoryScreen.tsx` | Riwayat challenge user dengan filter, stats, dan proof link | ✅ Done |

### Hooks

| Hook | Fungsi | Status |
|---|---|---|
| `useGame.ts` | State machine untuk seluruh game flow (SOLO + SOCIAL, Truth + Dare) | ✅ Done |
| `useProfile.ts` | Fetch user profile + leaderboard, expose refetch | ✅ Done |

### Library / Utilities

| File | Fungsi | Status |
|---|---|---|
| `lib/queries.ts` | Semua fungsi database: fetch content, create sessions, leaderboard, RPC calls | ✅ Done |
| `lib/types.ts` | TypeScript interfaces (UserProfile, ChallengeSession, LeaderboardEntry, dll) | ✅ Done |
| `lib/constants.ts` | Category/Difficulty/Mode maps, XP values, deep link base URL | ✅ Done |
| `lib/supabase.ts` | Supabase client initialization | ✅ Done |

### Fitur Frontend

| Fitur | Status | Keterangan |
|---|---|---|
| Mode SOLO (Self-Roast) | ✅ Done | Truth submit + Dare verify flow lengkap |
| Mode SOCIAL (Chaos Dealer) | ✅ Done | Challenge a Friend + Pass the Chain flow |
| Incoming Challenge (deep link) | ✅ Done | Target bisa terima & jawab via deep link |
| Category picker (Degen/Builder/Social/Chaos) | ✅ Done | 4 kategori dengan animasi |
| Difficulty picker (Chill/Spicy/Unhinged) | ✅ Done | 3 level kesulitan |
| Content library integration | ✅ Done | Fetch random content dari DB berdasarkan filter |
| Profile screen + avatar | ✅ Done | Hero section with blurred avatar background |
| Leaderboard (Top 20) | ✅ Done | Fetch & display dengan rank emoji |
| XP badge (FloatingNavButton) | ✅ Done | Real-time XP sync setelah game |
| Rank calculation | ✅ Done | Dihitung dari posisi di leaderboard |
| Streak display | ✅ Done | Membaca dari DB (daily streak logic ada di backend) |
| XP success message (context-aware) | ✅ Done | Dinamis berdasarkan mode & peran user |
| Farcaster SDK cast/share | ✅ Done | Share hasil ke Farcaster feed via `sdk.actions.composerAction` |
| Onchain submission (Truth + Dare) | ✅ Done | Diintegrasikan di `handleTruthSubmit`, `handleDareAction`, dan `handleVerifyDare` via Wagmi hook |
| Wallet auto-connect | ✅ Ready | Auto-connect via Farcaster SDK + `farcasterMiniApp()` Wagmi connector — tidak perlu UI manual |

---

## 🟡 Backend (Supabase) — ~75% Complete

**Platform:** Supabase (Hosted)  
**Project ID:** `gzrggvbsyqizlynjkskc`  
**Auth:** Tidak menggunakan Supabase Auth (menggunakan Farcaster FID sebagai identifier)

### Database Schema

#### Table: `profiles` (1 row)

| Column | Type | Default | Keterangan |
|---|---|---|---|
| `fid` | bigint | — | **PK**, Farcaster ID |
| `username` | text | — | Username Farcaster |
| `display_name` | text | — | Display name |
| `pfp_url` | text | — | Profile picture URL |
| `wallet_address` | text | — | Wallet address (belum digunakan) |
| `total_xp` | integer | 0 | Akumulasi XP dari trigger |
| `streak_count` | integer | 0 | Daily streak, di-update oleh RPC |
| `last_active` | timestamptz | now() | Timestamp terakhir bermain |
| `created_at` | timestamptz | now() | — |

#### Table: `challenges` (4 rows)

| Column | Type | Default | Keterangan |
|---|---|---|---|
| `id` | uuid | random | **PK** |
| `mode` | text | — | SOLO / SOCIAL |
| `session_type` | text | — | truth_showdown / dare_chain / solo_play |
| `content_id` | integer | — | FK → content_library.id |
| `category` | text | — | DEGEN / BUILDER / SOCIAL / CHAOS |
| `difficulty` | text | — | EASY / MEDIUM / HARD |
| `challenger_fid` | bigint | — | FK → profiles.fid |
| `challenger_username` | text | — | — |
| `challenger_answer` | text | — | Jawaban/proof challenger |
| `target_fid` | bigint | — | FK → profiles.fid (nullable) |
| `target_username` | text | — | — |
| `target_answer` | text | — | Jawaban target |
| `chain_root_id` | uuid | — | FK → challenges.id (self-ref) |
| `parent_id` | uuid | — | FK → challenges.id (self-ref) |
| `chain_depth` | integer | 1 | Depth dalam dare chain |
| `status` | text | PENDING | PENDING / COMPLETED / FAILED / DECLINED / EXPIRED |
| `proof_tx_hash` | text | — | Onchain proof hash (belum digunakan) |
| `xp_challenger` | integer | 50 | XP untuk challenger |
| `xp_target` | integer | 100 | XP untuk target |
| `created_at` | timestamptz | now() | — |
| `completed_at` | timestamptz | — | — |
| `expired_at` | timestamptz | now() + 12hr | Session expiry |

#### Table: `content_library` (72 rows)

| Column | Type | Keterangan |
|---|---|---|
| `id` | integer | **PK**, auto-increment |
| `type` | text | truth / dare |
| `mode` | text | SOLO / SOCIAL / BOTH |
| `category` | text | DEGEN / BUILDER / SOCIAL / CHAOS |
| `difficulty` | text | EASY / MEDIUM / HARD |
| `content` | text | Teks challenge |
| `requirement` | text | Requirement untuk dare |
| `created_at` | timestamptz | — |

### Server-Side Functions

| Nama | Tipe | Fungsi | Status |
|---|---|---|---|
| `handle_challenge_xp` | Trigger (on challenges) | Auto-update `profiles.total_xp` saat challenge status → COMPLETED | ✅ Active |
| `ensure_user_profile` | RPC (SECURITY DEFINER) | Auto-register/upsert profile + daily streak calculation | ✅ Active |

### RLS Policies

| Tabel | SELECT | INSERT | UPDATE |
|---|---|---|---|
| `challenges` | ✅ `true` | ✅ `true` | ✅ `true` |
| `content_library` | ✅ `true` | ❌ None | ❌ None |
| `profiles` | ✅ `true` | ❌ None (via RPC) | `auth.uid() = fid` |

### Edge Functions

| Status | Keterangan |
|---|---|
| ❌ Tidak ada | Belum ada edge function yang di-deploy |

### Fitur Backend

| Fitur | Status | Keterangan |
|---|---|---|
| User profile storage | ✅ Done | Auto-register via RPC |
| Challenge history recording | ✅ Done | SOLO + SOCIAL tersimpan |
| XP auto-calculation | ✅ Done | Trigger pada status COMPLETED |
| Daily streak tracking | ✅ Done | Logic di RPC `ensure_user_profile` |
| Leaderboard query | ✅ Done | ORDER BY total_xp DESC, LIMIT 20 |
| Content library seeding | ✅ Done | 72 konten — merata di 4 kategori × 3 difficulty |
| Challenge expiry system | ✅ Done | `pg_cron` otomatis mengubah status PENDING jadi EXPIRED sesuai `expired_at` |
| Notification system | ✅ Done | Webhook `/api/webhook` menangkap token + DB Trigger untuk edge function `notify-challenger` push notification ke target |
| Challenge history endpoint for user | ✅ Done | Fungsi backend `fetchUserChallengeHistory` via SDK sudah dibuat di `queries.ts` |

---

## 🟡 Smart Contract — ~50% (Deployed to Base Sepolia Testnet)

**Target Chain:** Base L2 (sudah dikonfigurasi di Wagmi + Hardhat)  
**Wallet:** Auto-connect via Farcaster SDK — user yang membuka MiniApp di Warpcast/Supercast/Base App otomatis terhubung ke wallet mereka tanpa perlu connect manual  
**Client Library (Frontend):** `viem` v2.31.6 + `wagmi` v2.16.3 (sudah terpasang)  
**Connector:** `@farcaster/miniapp-wagmi-connector` → `farcasterMiniApp()`  
**Dev Framework:** Hardhat 2.22 + Solidity 0.8.24 + TypeChain

### Smart Contract Development

| Komponen | Status | Keterangan |
|---|---|---|
| Solidity contract | ✅ Done | `BareItChallenge.sol` — `submitTruth()` + `submitDare()` dengan custom errors dan event |
| Hardhat config | ✅ Done | Network Base Sepolia + Base Mainnet, Etherscan/BaseScan verification, optimizer + viaIR enabled |
| Unit tests | ✅ Done | 6 test cases — happy path + revert on `InvalidFid` / `EmptyHash` untuk kedua fungsi |
| Ignition deployment module | ✅ Done | `ignition/modules/BareItChallenge.ts` siap deploy |
| TypeChain types | ✅ Generated | Types auto-generated di `typechain-types/` |
| Artifacts (ABI) | ✅ Compiled | ABI tersedia di `artifacts/contracts/BareItChallenge.sol/` |
| Deploy ke Base Sepolia | ✅ Deployed | Contract: [`0xeAF9F1Ee321b6ea4dcdF4Ccd63A4F713702045AA`](https://sepolia.basescan.org/address/0xeAF9F1Ee321b6ea4dcdF4Ccd63A4F713702045AA) · Block `39641121` |
| Deploy ke Base Mainnet | ❌ Belum | Script siap: `npm run deploy:base` |
| Contract verification (BaseScan) | ⚠️ Pending | Etherscan config sudah di-setup, perlu run verify command |

### Frontend Integration

| Komponen | Status | Keterangan |
|---|---|---|
| Wagmi config (Base chain) | ✅ Ready | `rootProvider.tsx` — transport HTTP ke Base |
| Farcaster Wagmi connector | ✅ Ready | `farcasterMiniApp()` — auto-connect, no manual UI needed |
| Viem client | ✅ Ready | Library terinstall di `package.json` |
| Contract ABI import ke frontend | ❌ Belum | ABI perlu di-copy/import dari `smart-contracts/artifacts/` |
| `useWriteContract` hooks | ❌ Belum | Wagmi hooks untuk call `submitTruth()` dan `submitDare()` |
| Onchain Truth submission | ❌ Belum | `handleTruthSubmit()` masih langsung simpan ke DB tanpa onchain |
| Onchain Dare verification | ❌ Belum | `handleVerifyDare()` masih simulasi `setTimeout` |
| Transaction proof storage | ⚠️ Schema ready | Kolom `proof_tx_hash` sudah ada di `challenges`, tapi belum diisi |
| Tx confirmation UI | ❌ Belum | Perlu UI untuk pending → confirmed → cast to feed |

### Contract Detail — `BareItChallenge.sol`

Contract yang event-only dan gas-optimized untuk Base L2:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BareItChallenge {
    error InvalidFid();
    error EmptyHash();

    event ChallengeSubmitted(
        uint256 indexed fid,
        uint8 challengeType,    // 0 = Truth, 1 = Dare
        bytes32 contentHash,
        uint256 timestamp
    );

    function submitTruth(uint256 fid, bytes32 answerHash) external { ... }
    function submitDare(uint256 fid, bytes32 proofHash) external { ... }
}
```

**Fitur:**
- **Custom errors** (`InvalidFid`, `EmptyHash`) — gas-efficient dibanding `require()` strings
- **Event-only** — tidak menyimpan state, hanya emit events → biaya gas minimal
- **Optimizer enabled** (200 runs + viaIR) — further gas optimization

### Alur Onchain Submission (Planned)

```
User jawab Truth / verify Dare
        ↓
Frontend call contract.submitTruth() / submitDare() via Wagmi
        ↓ (gas fee auto-popup dari Farcaster wallet — no manual connect needed)
        ↓
Transaction dikirim ke Base L2
        ↓
Tx confirmed → dapat tx_hash
        ↓
┌───────┴────────┐
↓                ↓
Simpan tx_hash   Cast ke Farcaster feed
ke challenges    (dengan link BaseScan)
.proof_tx_hash   sebagai proof onchain
```

### Data yang Disimpan Onchain

| Tipe | Data ke Contract | Keterangan |
|---|---|---|
| **Truth** | `fid`, `answerHash` (keccak256 dari teks jawaban) | Jawaban di-hash agar privasi terjaga, proof tetap verifiable |
| **Dare** | `fid`, `proofHash` (keccak256 dari bukti) | Hash dari bukti dare completion |

### Kenapa Both Onchain?

1. **Gas fee model** — Setiap submit = gas fee di Base L2 (sangat murah ~$0.001-0.01)
2. **Immutable proof** — Jawaban truth & dare tercatat permanen onchain, tidak bisa dihapus
3. **Onchain reputation** — Bisa query contract untuk lihat history challenge user
4. **Composability** — Project lain bisa build di atas data onchain BareIt
5. **Wallet auto-connect** — User di Farcaster MiniApp (Warpcast/Base App) sudah otomatis terkoneksi wallet via `farcasterMiniApp()` connector — seamless, tidak perlu manual connect

---

## 📦 Deployment & Infrastructure

| Komponen | Platform | Status |
|---|---|---|
| Frontend hosting | Vercel | ✅ Live (`bareit-miniapp.vercel.app`) |
| Database | Supabase (Hosted) | ✅ Live |
| Domain | Vercel default | ✅ Active |
| Farcaster MiniApp registration | Farcaster | ✅ Registered (accountAssociation configured) |
| Smart contract (Testnet) | Base Sepolia | ✅ Live ([`0xeAF9...045AA`](https://sepolia.basescan.org/address/0xeAF9F1Ee321b6ea4dcdF4Ccd63A4F713702045AA)) |
| Smart contract (Mainnet) | Base | ❌ Belum di-deploy |

---

### 📈 Progress Summary

```
Frontend  ██████████████████░░  95%
Backend   ██████████████████░░  90%
Contract  ██████████████████░░  95%
─────────────────────────────────
Overall   ██████████████████░░  95%
```

### Next Steps (Prioritas)

1. **🟡 Smart Contract Integration & Mainnet Deploy**
   - ~~Design & implement Solidity contract~~ ✅ Done
   - ~~Unit tests~~ ✅ Done (6 test cases passing)
   - ~~Hardhat + Ignition deployment config~~ ✅ Done
   - ~~Deploy ke Base Sepolia Testnet~~ ✅ Done (`0xeAF9F1Ee321b6ea4dcdF4Ccd63A4F713702045AA`)
   - ~~Verify contract di BaseScan Sepolia~~ ✅ Pending (Bisa dipindah ke Mainnet langsung)
   - ~~End-to-end testing on testnet~~ ✅ Done (Lewat Warpcast client, Bug #11 dan #12 teratasi)
   - ~~Copy ABI ke frontend (`app/lib/abi/`) dan buat Wagmi `useWriteContract` hooks~~ ✅ Done
   - ~~Update `handleTruthSubmit()` → call `contract.submitTruth()` sebelum simpan ke DB~~ ✅ Done
   - ~~Update `handleVerifyDare()` → ganti simulasi `setTimeout` dengan `contract.submitDare()`~~ ✅ Done
   - ~~Update `handleDareAction()` → call `submitDareOnchain()` untuk tipe `cast` dan `none`~~ ✅ Done
   - ~~Simpan `tx_hash` ke `challenges.proof_tx_hash` setelah tx confirmed~~ ✅ Done
   - ~~Tambah tx confirmation UI (pending → confirmed → cast to feed)~~ ✅ Done
   - **Deploy ke Base Mainnet** ⬅️ AKTIF SEKARANG

2. **🟡 Backend Enhancements**
   - ~~Implementasi challenge expiry cron/worker~~ ✅ Done (via `pg_cron` setiap 5 menit)
   - ~~Tambah notification system (Farcaster notifications / push)~~ ✅ Done (via Farcaster Webhook & Supabase Edge Function)
   - ~~Tambah endpoint riwayat challenge per user~~ ✅ Done (Backend implemented via `fetchUserChallengeHistory`)
   - ~~Tambah lebih banyak konten ke `content_library`~~ ✅ Done (15 → 72 konten)

3. **🟢 Frontend Polish**
   - ~~Challenge history screen~~ ✅ Done (ChallengeHistoryScreen + FloatingNavButton history tab)
   - ~~Animasi dan micro-interactions tambahan~~ ✅ Done (Framer Motion, Confetti Burst, Animated XP Counter, Shimmer Loading)
   - Error handling dan retry logic yang lebih robust

---

## 📂 Struktur File Project

```
bareit-miniapp/
├── app/
│   ├── api/auth/              # Auth API route
│   ├── components/
│   │   ├── screens/
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── PlayScreen.tsx
│   │   │   ├── LoadingScreen.tsx
│   │   │   └── IncomingChallengeScreen.tsx
│   │   ├── ChallengeCard.tsx
│   │   ├── FloatingNavButton.tsx
│   │   ├── AnimatedIcon.tsx
│   │   ├── Lobby.tsx
│   │   └── SafeArea.tsx
│   ├── hooks/
│   │   ├── useGame.ts         # Game state machine
│   │   └── useProfile.ts      # Profile & leaderboard
│   ├── lib/
│   │   ├── queries.ts         # Database layer
│   │   ├── types.ts           # TypeScript interfaces
│   │   ├── constants.ts       # App constants
│   │   └── supabase.ts        # Supabase client
│   ├── providers/
│   │   └── MiniAppProvider.tsx # Farcaster SDK
│   ├── rootProvider.tsx       # Wagmi + QueryClient
│   ├── providers.tsx          # Provider composition
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Main page
│   └── globals.css            # Design system (31KB)
├── smart-contracts/           # ← NEW
│   ├── contracts/
│   │   └── BareItChallenge.sol   # Solidity contract (Truth + Dare onchain)
│   ├── test/
│   │   └── BareItChallenge.test.ts  # 6 unit tests (Chai + Hardhat)
│   ├── ignition/modules/
│   │   └── BareItChallenge.ts    # Hardhat Ignition deployment module
│   ├── artifacts/             # Compiled ABI & bytecode
│   ├── typechain-types/       # Auto-generated TypeScript types
│   ├── hardhat.config.ts      # Base Sepolia + Mainnet networks
│   ├── package.json           # bareit-contracts
│   └── tsconfig.json
├── docs/
│   ├── game-workflow.md       # Game flow documentation
│   ├── verification-report.md # Bug tracking & fixes
│   └── project-status.md      # THIS FILE
├── public/                    # Static assets (icons, hero, screenshots)
├── farcaster.config.ts        # MiniApp manifest
├── package.json
└── next.config.ts
```
