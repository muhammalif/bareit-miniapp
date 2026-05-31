# BareIt — Truth or Dare, Verified

> **The ultimate onchain social game.** Spill your deepest degen secrets or prove your courage with onchain dares. Your reputation, verified on Base.

![Version](https://img.shields.io/badge/version-1.0.0--beta-orange)
![License](https://img.shields.io/badge/license-MIT-green)
![Network](https://img.shields.io/badge/network-Base-blue)
![Status](https://img.shields.io/badge/status-Beta-yellow)

---

## Overview

BareIt is a **Truth or Dare game built on Base** combining social gameplay with onchain proof. Players challenge themselves (SOLO) or their friends (SOCIAL) to answer truths or perform dares, with results immutably stored onchain via smart contracts.

Every truth answer and dare proof is hashed and emitted as an onchain event. Cowards who run from challenges can mint a "BareIt Coward" NFT — a 100% onchain SVG badge of dishonor.

### Key Concepts

- **SOLO Mode (Self-Roast)** — Face challenges alone, submit answers onchain, share to your socials
- **SOCIAL Mode (Chaos Dealer)** — Challenge friends to Truth Showdowns or pass dares through an endless Dare Chain
- **Onchain Proof** — Every submission emits an event on Base via `BareItChallenge` contract
- **Coward NFT** — Run away from a challenge? Mint a "Certified Coward" ERC-721 token (1 per wallet, forever)
- **ERC-8021 Attribution** — Builder Codes appended to every onchain transaction via `ox` library

---

## Tech Stack

| Category | Library | Version | Purpose |
|---|---|---|---|
| **Framework** | `next` | 15.3.6 | App Router, Server Components, Metadata API |
| **UI** | `react` | 19.0.0 | Component rendering |
| **Auth** | `@privy-io/react-auth` + `@privy-io/wagmi` + `@privy-io/node` | 3.x / 4.x / 0.x | Wallet auth, access tokens, JWT verification |
| **Onchain** | `wagmi` + `viem` | 2.19.5 / 2.48.11 | Contract interaction, tx signing, chain management |
| **Database** | `@supabase/supabase-js` | 2.97.0 | Client & admin queries |
| **Server state** | `@tanstack/react-query` | 5.81.5 | Caching, refetching |
| **Styling** | `tailwindcss` | 4.2.1 | Utility-first CSS |
| **Animation** | `framer-motion` | 12.38.0 | Page transitions, micro-interactions, confetti |
| **Notifications** | `react-hot-toast` | 2.4.1 | Toast alerts |
| **Sharing** | Native Web Share API + intent URLs | — | X (Twitter), Warpcast, clipboard |
| **Attribution** | `ox` | 0.14.20 | ERC-8021 Builder Codes data suffix |
| **Icons** | `lucide-react` | 0.575.0 | UI icon system |
| **Celebration** | `canvas-confetti` | 1.9.4 | Success confetti burst |
| **Testing** | `vitest` + `@testing-library/react` | 4.1.7 | 104 unit tests across 10 files |

### Smart Contracts

| Contract | Language | Framework | Network |
|---|---|---|---|
| `BareItChallenge` | Solidity 0.8.24 | Hardhat + Ignition | Base / Base Sepolia |
| `BareItCoward` | Solidity 0.8.24 | Hardhat + Ignition | Base / Base Sepolia |

### Infrastructure

| Service | Purpose |
|---|---|
| **Supabase** | PostgreSQL database — profiles, challenges, content library (7 migrations) |
| **Vercel** | Hosting + Preview Deployments (auto per PR) |
| **GitHub Actions** | CI/CD — lint, typecheck, 104 tests, build |
| **Base** | L2 blockchain — onchain proof storage |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  User (Browser)                   │
│          Mobile WebView / Desktop Chrome          │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│              Next.js 15 (App Router)              │
│                                                   │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────┐ │
│  │  Client      │  │  Server      │  │ Static   │ │
│  │  Components  │  │  API Routes  │  │ Assets   │ │
│  │              │  │              │  │          │ │
│  │  useGame     │  │  /api/auth   │  │ app.    │ │
│  │  useAuth     │  │  /api/       │  │ config.ts│ │
│  │  useOnchain  │  │  challenges/ │  │ fonts    │ │
│  │  useProfile  │  │  create      │  │ icons    │ │
│  │  useSocial   │  │  /api/       │  │          │ │
│  │  Share       │  │  challenges/ │  │          │ │
│  │              │  │  complete    │  │          │ │
│  │  Lobby       │  │  /api/cron/  │  │          │ │
│  │  Challenge   │  │  expire-     │  │          │ │
│  │  Card        │  │  challenges  │  │          │ │
│  │  ShareDrawer │  │              │  │          │ │
│  └──────┬───────┘  └──────┬───────┘  └─────────┘ │
└─────────┼─────────────────┼──────────────────────┘
          │                 │
          ▼                 ▼
┌─────────────────┐  ┌──────────────────────────────┐
│    Supabase      │  │         Base Chain            │
│  (PostgreSQL)    │  │                              │
│                  │  │  BareItChallenge (0xf88E...) │
│  profiles        │  │    submitTruth()             │
│  challenges      │  │    submitDare()              │
│  content_library │  │                              │
│                  │  │  BareItCoward (0x7Ed3...)    │
│  7 migrations    │  │    mint() → ERC-721          │
│  RLS policies    │  │                              │
└─────────────────┘  └──────────────────────────────┘
```

### Key Files

| File | Purpose |
|---|---|
| `app/page.tsx` | Entry point — 3-tab layout (Play / Profile / History), deep link handler |
| `app/hooks/useGame.ts` | Core state machine — SOLO & SOCIAL flows, truth/dare, onchain, share |
| `app/hooks/useOnchainSubmit.ts` | Onchain tx — dry-run simulation, submitTruth/Dare/MintCoward |
| `app/hooks/useAuth.ts` | Privy auth — login/logout, access token, wallet sync |
| `app/hooks/useProfile.ts` | Profile fetch, leaderboard, rank detection |
| `app/hooks/useSocialShare.ts` | Native share / X / Warpcast / clipboard |
| `app/lib/queries.ts` | Supabase CRUD — challenges, profiles, content library |
| `app/lib/game-helpers.ts` | 12 pure functions — share text generators, session checks, username |
| `app/lib/constants.ts` | XP values, contract addresses, deep link URL, chain config |
| `app/lib/types.ts` | TypeScript interfaces — ChallengeSession, UserProfile, AuthResponse |
| `app/providers.tsx` | Wagmi + Privy providers, ERC-8021 data suffix, multi-wallet config |

---

## Game Workflow

### Auth Flow

```
1. User connects wallet via Privy modal
2. Privy returns access token (JWT)
3. Client calls GET /api/auth with Bearer token
4. Server verifies JWT via Privy Node SDK → returns wallet address
5. Auth state synced — app unlocked
```

Identity is **wallet-first** (`wallet_address` as primary key). Backward-compatible `fid` column kept for migration.

### Lobby — Mode Selection

A 3-step wizard:

1. **Choose Your Vibe** — SOLO (Self-Roast) or SOCIAL (Chaos Dealer)
2. **Pick Your Poison** — Category: DEGEN / BUILDER / SOCIAL / CHAOS
3. **How Brave Are You?** — Difficulty: EASY (Chill) / MEDIUM (Spicy) / HARD (Unhinged)

Returning players see a **Fork screen** ("Last Vibes" vs "New Vibes") for quick replay.

### SOLO Mode (Self-Roast)

```
1. Challenge fetched from content_library (mode=SOLO or BOTH)
2. TRUTH: Input answer → onchain submitTruth() → save to DB → share
3. DARE: Execute action based on requirement:
     - "cast" → onchain submitDare() → save → share
     - "mint" → onchain mintCoward() → save → share
     - "swap" → open Uniswap → verify → onchain submitDare() → save → share
     - "follow" → open Warpcast → verify → onchain submitDare() → save → share
     - "none" → save directly → share
4. +100 XP awarded via DB trigger
5. ShareDrawer opens — native share / X / Warpcast / copy
```

### SOCIAL Mode (Chaos Dealer)

**Truth Showdown** (1v1):
```
1. Challenger answers truth → onchain proof → creates PENDING session
2. Shares deep link (?challenge=<id>) to target
3. Target opens link → answers truth → onchain proof → completes session
4. XP: +50 challenger, +100 target
```

**Dare Chain** (∞ chain):
```
1. Initiator completes dare → creates COMPLETED session (depth=1)
2. Passes chain via deep link to next player
3. Next player completes new dare → creates entry (depth+1, linked to root)
4. Each member: +50 XP
5. Chain can grow indefinitely
```

### Run Away (Coward)

Every ChallengeCard has a **"Run Away (Coward)"** button. Clicking it:
- Resets the challenge with no penalty
- No session saved
- No XP lost

Optionally, players can mint the **BareIt Coward NFT** as a badge of dishonor.

---

## Onchain Details

### Smart Contracts

#### BareItChallenge

| Function | Params | Effect |
|---|---|---|
| `submitTruth(bytes32 answerHash)` | `keccak256(answer)` | Emits `ChallengeSubmitted(player, 0, hash, timestamp)` |
| `submitDare(bytes32 proofHash)` | `keccak256(proof)` | Emits `ChallengeSubmitted(player, 1, hash, timestamp)` |

Gas-optimized for Base L2 — minimal storage (events only), no state writes beyond event emission.

#### BareItCoward (ERC-721)

| Function | Params | Effect |
|---|---|---|
| `mint()` | none | Mints 1 NFT per wallet (reverts if already minted) |
| `tokenURI(tokenId)` | tokenId | Returns onchain SVG + JSON metadata (Base64) |

SVG is generated entirely onchain — no IPFS, no external dependencies.

### Onchain Submission Flow

```
1. Client hashes content with keccak256
2. Dry-run simulation (publicClient.simulateContract) — prevents failed wallet popups
3. If simulation fails → skip onchain, proceed offchain only
4. writeContractAsync() → wallet popup (MetaMask / Rabby / WalletConnect / Coinbase Wallet)
5. Transaction confirmed → proof_tx_hash saved to DB
6. BaseScan link displayed in UI + shared text
```

### Chain Targeting

| Env Value | Chain | Explorer |
|---|---|---|
| `testnet` (default) | Base Sepolia | `sepolia.basescan.org` |
| `mainnet` | Base Mainnet | `basescan.org` |

Configured via `NEXT_PUBLIC_CHAIN_ENV`.

### ERC-8021 Builder Codes

When `NEXT_PUBLIC_BUILDER_CODES` is set, every onchain transaction includes an ERC-8021 attribution data suffix via the `ox` library. This attributes gameplay activity to specific Builder Codes on Base.

---

## Database (Supabase)

### Schema — 7 Migrations

| Migration | Purpose |
|---|---|
| `20260429_profiles_wallet_upsert_fix.sql` | Fix upsert logic in `profiles` table |
| `20260429_wallet_based_challenge_xp.sql` | Challenge sessions + XP system |
| `20260529_ensure_challenge_xp_trigger.sql` | Auto-update XP on challenge completion |
| `20260529_ensure_user_profile_rpc.sql` | RPC for user profile creation/upsert |
| `20260529_seed_content_library.sql` | 80 content entries — TRUTH/DARE × 4 categories × 3 difficulties |
| `20260530_rls_policies.sql` | RLS: anon SELECT + service_role ALL (3 tables) |
| `20260531_expire_stale_challenges.sql` | RPC for cron-based challenge expiry |

### Key Tables

- **`profiles`** — Wallet identity, XP, streak, display name
- **`challenges`** — Game sessions (SOLO/SOCIAL), answers, status, proof hashes, chain links
- **`content_library`** — 80 seed entries: type (TRUTH/DARE), category, difficulty, mode, requirement

### XP Triggers

`handle_challenge_xp()` trigger fires on `AFTER INSERT OR UPDATE` on `challenges`. When status = `COMPLETED`, it UPSERTs `profiles.total_xp` with the appropriate XP values.

### Rate Limiting

Server-side rate limit: **10 requests per hour per wallet**, enforced on `/api/challenges/create` and `/api/challenges/complete`. Returns `429 Too Many Requests` when exceeded.

### Challenge Expiry

- Pending SOCIAL challenges expire after 12 hours (`SESSION_EXPIRY_HOURS`)
- Cron job runs every 30 minutes: `POST /api/cron/expire-challenges`
- Updates stale `PENDING` sessions to `EXPIRED` status
- Compatible with Vercel CRON, cron-job.org, or pg_cron

---

## Testing

**104 unit tests** across 10 files, 0 failures.

| Phase | File | Tests |
|---|---|---|
| Pure Functions | `app/lib/__tests__/game-helpers.test.ts` | 34 |
| Hooks | `app/hooks/__tests__/useSocialShare.test.ts` | 9 |
| Hooks | `app/hooks/__tests__/useOnchainSubmit.test.ts` | 11 |
| Hooks | `app/hooks/__tests__/useProfile.test.ts` | 5 |
| Components | `app/components/__tests__/Lobby.test.tsx` | 6 |
| Components | `app/components/__tests__/ChallengeCard.test.tsx` | 14 |
| Components | `app/components/__tests__/ShareDrawer.test.tsx` | 9 |
| Components | `app/components/__tests__/ProfileDropdown.test.tsx` | 6 |
| API Routes | `app/api/__tests__/auth.test.ts` | 4 |
| API Routes | `app/api/__tests__/challenges.test.ts` | 6 |

Run with: `npm test` / `npm run test:watch` / `npm run test:coverage`

---

## Project Structure

```
bareit-miniapp/
├── app/
│   ├── api/
│   │   ├── auth/route.ts              # GET — verify Privy access token
│   │   ├── challenges/
│   │   │   ├── create/route.ts        # POST — create SOLO/SOCIAL session
│   │   │   └── complete/route.ts      # POST — complete truth showdown
│   │   └── cron/
│   │       └── expire-challenges/route.ts  # POST — expire stale sessions
│   ├── components/
│   │   ├── screens/
│   │   │   ├── PlayScreen.tsx          # Game router (Lobby / ChallengeCard / Incoming)
│   │   │   ├── ProfileScreen.tsx       # Profile + leaderboard display
│   │   │   ├── ChallengeHistoryScreen.tsx  # Challenge history with filters
│   │   │   ├── IncomingChallengeScreen.tsx # SOCIAL challenge via deep link
│   │   │   └── LoadingScreen.tsx       # Loading state
│   │   ├── Lobby.tsx                   # Mode/category/difficulty selector
│   │   ├── ChallengeCard.tsx           # Truth/Dare card with actions
│   │   ├── ShareDrawer.tsx             # Post-completion sharing UI
│   │   ├── FloatingNavButton.tsx       # Tab navigation + wallet connect
│   │   ├── ProfileDropdown.tsx         # User menu dropdown
│   │   ├── AnimatedIcon.tsx            # Animated emoji icons
│   │   ├── AnimatedNumber.tsx          # Animated XP counter
│   │   └── SafeArea.tsx                # Safe area insets for mobile
│   ├── hooks/
│   │   ├── useGame.ts                  # Core game state machine (469 lines)
│   │   ├── useAuth.ts                  # Privy auth hook
│   │   ├── useOnchainSubmit.ts         # Onchain tx submission
│   │   ├── useProfile.ts              # Profile & leaderboard
│   │   └── useSocialShare.ts          # Social sharing
│   ├── lib/
│   │   ├── abi/                        # Contract ABIs
│   │   ├── game-helpers.ts            # 12 pure functions for game logic
│   │   ├── queries.ts                 # Supabase CRUD operations
│   │   ├── constants.ts               # App constants, XP, addresses
│   │   ├── types.ts                   # TypeScript interfaces
│   │   ├── supabase.ts                # Anon Supabase client
│   │   └── supabase-admin.ts          # Service-role Supabase client
│   ├── providers.tsx                   # Wagmi + Privy + React Query providers
│   ├── app.config.ts                  # PWA manifest config
│   ├── page.tsx                       # Entry point
│   ├── layout.tsx                     # Root layout + fonts
│   ├── error.tsx                      # Page error boundary
│   ├── global-error.tsx               # Root error boundary
│   └── globals.css                    # Tailwind + custom styles
├── docs/
│   ├── project-status.md              # Production readiness assessment
│   └── game-workflow.md              # Detailed game flow documentation
├── smart-contracts/
│   ├── contracts/
│   │   ├── BareItChallenge.sol        # Onchain proof contract
│   │   └── BareItCoward.sol           # ERC-721 coward NFT
│   ├── ignition/modules/              # Hardhat Ignition deployment modules
│   ├── test/                          # Contract tests
│   └── hardhat.config.ts             # Hardhat config
├── supabase/
│   ├── migrations/                    # 7 SQL migrations
│   └── verify/                        # Migration verification scripts
└── .github/workflows/
    └── ci.yml                         # CI/CD pipeline
```

---

## Design & UX

- **Fonts**: Plus Jakarta Sans (body) + Slackey (headings)
- **Palette**: Warm tones (`--ref-bg-warm`, `--ref-orange`), semantic game colors (`--truth-color`, `--dare-color`)
- **Light-mode only** — dark mode not supported (by design)
- **Animations**: Framer Motion page transitions, button micro-interactions, confetti on success, animated XP counter
- **Mobile-first**: `env(safe-area-inset-*)`, `max-scale=1`, SafeArea component
- **Accessibility**: `prefers-reduced-motion` respected, `focus-visible` outlines
- **PWA**: Web manifest via `app.config.ts`, splash screen, icons

---

## Share Flow

After challenge completion, the **ShareDrawer** opens:

### Mobile (native share available)
- Primary: **"Share Your Proof"** — uses `navigator.share()` (OS share sheet)
- Secondary: X / Warpcast / Copy

### Desktop (no native share)
- Primary: X / Warpcast intent URLs
- Copy to clipboard as fallback

Eight share text generators in `game-helpers.ts` cover all game scenarios (truth solo, truth showdown, dare, dare verify, coward mint, challenge invite, chain pass, generic completed).

---

## License

MIT

---

*Built on Base. Dares onchain. Reputation verified.*
