# Game Workflow — BareIT

> **Last Updated:** 2026-05-31  
> **Source of truth:** `app/hooks/useGame.ts`, `app/lib/queries.ts`, `app/lib/game-helpers.ts`, API routes, smart contracts  
> **Status:** ✅ Sinkron dengan codebase terkini

---

## Arsitektur Aplikasi

```
page.tsx (entry point)
 └── ?challenge=<id> (deep link)
      └── PlayScreen ──┬── IncomingChallengeScreen (SOCIAL deep link)
                       ├── ChallengeCard (gameplay)
                       └── Lobby (mode/category/difficulty selector)
```

### File Utama

| File | Fungsi |
|---|---|
| `app/page.tsx` | Entry point, baca `?challenge=` param, render 3 tab: Play / Profile / History |
| `app/hooks/useGame.ts` | Core state machine — SOLO & SOCIAL flow, truth/dare, onchain submit, share |
| `app/hooks/useOnchainSubmit.ts` | Onchain tx via Wagmi/Viem — submitTruth, submitDare, mint Coward, dry-run |
| `app/hooks/useAuth.ts` | Privy auth — login/logout, access token, wallet sync |
| `app/hooks/useProfile.ts` | Profile & leaderboard fetch |
| `app/hooks/useSocialShare.ts` | Native share + X + Warpcast + clipboard |
| `app/lib/queries.ts` | Supabase queries — CRUD challenges & profiles, fetch content library |
| `app/lib/game-helpers.ts` | 12 pure functions — share text generators, session status checkers, username |
| `app/lib/types.ts` | TypeScript interfaces — ChallengeSession, UserProfile, AuthResponse |
| `app/lib/constants.ts` | UI labels, XP values, contract addresses, deep link base URL |

### API Routes

| Route | Method | Fungsi | Auth |
|---|---|---|---|
| `/api/auth` | GET | Verify Privy access token → return wallet address | Bearer token |
| `/api/challenges/create` | POST | Create SOLO/SOCIAL/truth_showdown/dare_chain session | Privy JWT + rate limit |
| `/api/challenges/complete` | POST | Complete truth showdown (target answers) | Privy JWT + rate limit |
| `/api/cron/expire-challenges` | POST | Expire stale PENDING sessions (cron tiap 30 menit) | — |

---

## Auth Flow

```
User opens app
  │
  ├── [Belum login] ──► FloatingNavButton ──► connect wallet
  │     │                                         │
  │     │                                    Privy login modal
  │     │                                         │
  │     │                                    Wallet connected
  │     │                                         │
  │     └────────────────────────────────────► useAuth() sync
  │                                               │
  │                                          GET /api/auth
  │                                          (verify access token)
  │                                               │
  │                                          authData ready
  │
  └── [Sudah login] ──► useAuth() check session
                          │
                     GET /api/auth (verify token masih valid)
                          │
                     authData ?? null
```

Auth identity: **wallet-first** (wallet_address sebagai primary key, fid sebagai fallback backward-compat).

---

## Lobby Flow — Pillar Selection

```
User di tab Play
  │
  ├── [Sudah pernah main] ──► FORK SCREEN
  │     │                        │
  │     │                   "Last Vibes" → skip ke step terakhir
  │     │                   "New Vibes" → mulai dari step 1
  │
  └── [Pertama kali] ──► STEP 1: Choose Your Vibe
                              │
                         SOLO (🪞 Self-Roast)
                         SOCIAL (⚔️ Chaos Dealer)
                              │
                         STEP 2: Pick Your Poison
                              │
                         Category:
                         DEGEN (🎰) / BUILDER (💻)
                         SOCIAL (📢) / CHAOS (🌪️)
                              │
                         STEP 3: How Brave Are You?
                              │
                         Difficulty:
                         EASY (😇) / MEDIUM (🔥) / HARD (💀)
                              │
                         "Let's Go!" → handleStartGame()
```

**handleStartGame():**
1. `ensureProfileExists()` — upsert profile ke Supabase via RPC `ensure_user_profile`
2. `fetchRandomChallenge(mode, difficulty, category)` — query `content_library` filter `mode.eq.{mode} OR mode.eq.BOTH`
3. Set `currentChallenge` → render `ChallengeCard`

---

## SOLO Mode — Self-Roast

### Flow

```
ChallengeCard tampil
  │
  ├── TRUTH ──► Klik "Spill The Truth"
  │                │
  │           Textarea muncul — input jawaban
  │                │
  │           Klik "Submit & Post to Feed"
  │                │
  │           ┌── onchain: submitTruthOnchain(answerText)
  │           │    1. keccak256(toHex(answerText)) → answerHash
  │           │    2. Dry-run simulation (publicClient.simulateContract)
  │           │    3. writeContract → submitTruth(answerHash)
  │           │    4. Set txHash
  │           │
  │           ├── offchain: POST /api/challenges/create { type: "solo" }
  │           │    INSERT challenges (mode: SOLO, session_type: solo_play, status: COMPLETED)
  │           │    Trigger handle_challenge_xp → UPSERT profiles.total_xp (+100 XP)
  │           │
  │           └── setPendingShareText → ShareDrawer muncul
  │                     generateTruthSoloShareText(content, answer, txHash)
  │
  └── DARE ──► Klik "1. Do The Dare"
                   │
              Requirement check:
                   │
              ├── "cast" ──► Klik "1. Do The Dare"
              │                │
              │           ┌── onchain: submitDareOnchain(content)
              │           │    1. keccak256(toHex(content)) → proofHash
              │           │    2. Dry-run simulation
              │           │    3. writeContract → submitDare(proofHash)
              │           │
              │           └── finalizeDareSession() → POST /api/challenges/create { type: "solo" }
              │                INSERT challenges (SOLO, solo_play, COMPLETED)
              │                Trigger → +100 XP
              │                setPendingShareText → generateDareShareText(content, txHash)
              │
              ├── "mint" ──► Klik "1. Do The Dare"
              │                │
              │           ┌── onchain: submitMintCowardOnchain()
              │           │    1. Check balanceOf(address) — jika > 0 → return "ALREADY_MINTED"
              │           │    2. writeContract → mint() (ERC-721 Coward NFT)
              │           │
              │           ├── finalizeDareSession()
              │           │    setPendingShareText → generateCowardShareText(txHash)
              │
              ├── "swap" ──► Buka Uniswap (window.open)
              │                │
              │           Klik "2. Verify My Action"
              │                │
              │           ┌── onchain: submitDareOnchain(content)
              │           │    finalizeDareSession()
              │           │    setPendingShareText → generateDareVerifyShareText(content, txHash)
              │
              ├── "follow" ──► Buka Warpcast profile (window.open)
              │                │
              │           Klik "2. Verify My Action"
              │                │
              │           ┌── onchain: submitDareOnchain(content)
              │           │    finalizeDareSession()
              │           │    setPendingShareText → generateDareVerifyShareText(content, txHash)
              │
              └── "none" ──► finalizeDareSession() langsung
                              INSERT challenges (SOLO, solo_play, COMPLETED)
                              Trigger → +100 XP
                              setPendingShareText → generateDareShareText(content, null)

Setelah success:
  ┌── Confetti 🎊
  ├── "CHALLENGE CLEARED! +100 XP"
  ├── Tx status badge (pending → confirming → confirmed)
  ├── Link "View Onchain Proof ↗" (BaseScan)
  ├── ShareDrawer (native share / X / Warpcast / copy)
  └── "Play Again" → resetChallenge()
```

### Run Away (Coward)

Setiap ChallengeCard punya tombol **"Run Away (Coward)"** yang langsung `resetChallenge()` tanpa menyimpan session. Tidak ada penalti XP.

---

## SOCIAL Mode — Chaos Dealer

SOCIAL mode punya 2 sub-mode: **Truth Showdown** (1v1 truth) dan **Dare Chain** (chain of dares).

### Truth Showdown

```
Step 1: Initiator (Chaos Dealer)
  ┌── ChallengeCard tampil (TRUTH)
  │    Klik "Spill The Truth"
  │    Input jawaban
  │    Klik "Submit & Challenge Friend"
  │       │
  │    ┌── onchain: submitTruthOnchain(answerText)
  │    │    (sama seperti SOLO)
  │    │
  │    └── POST /api/challenges/create { type: "truth_social" }
  │         INSERT challenges (mode: SOCIAL, session_type: truth_showdown, status: PENDING)
  │         status PENDING — menunggu target
  │         setPendingTruthChallenge(session)
  │    │
  │    └── ShareDrawer
  │         "Challenge a Friend" → generateChallengeInviteText(session)
  │         Copy deep link: {DEEP_LINK_BASE}?challenge={session.id}
  │
Step 2: Target (via deep link ?challenge=<id>)
  ┌── page.tsx detects ?challenge=<id>
  │    useGame(incomingChallengeId) → loadIncomingChallenge(id)
  │    fetchChallenge(id) → fetchChallengeContentById(content_id)
  │    Render IncomingChallengeScreen atau ChallengeCard
  │       │
  │    Klik "Answer This Truth"
  │    Input jawaban
  │    Klik "Submit Showdown"
  │       │
  │    ┌── onchain: submitTruthOnchain(targetAnswer)
  │    │
  │    └── POST /api/challenges/complete { challengeId, targetAnswer }
  │         UPDATE challenges SET status=COMPLETED, target_answer, target_wallet
  │         Trigger handle_challenge_xp → +100 XP untuk target, +50 XP untuk challenger
  │    │
  │    └── ShareDrawer
  │         generateTruthShowdownShareText(content, challenger, challengerAnswer, target, targetAnswer, txHash)
```

### Dare Chain

```
Step 1: Initiator
  ┌── ChallengeCard tampil (DARE)
  │    Klik "1. Do The Dare"
  │    Action based on requirement (cast/mint/swap/follow/none + onchain)
  │       │
  │    POST /api/challenges/create { type: "dare_chain" }
  │         INSERT challenges (mode: SOCIAL, session_type: dare_chain, status: COMPLETED, depth: 1)
  │         Auto-set chain_root_id = inserted.id
  │         Trigger → +50 XP
  │         setPendingDareChain(session)
  │    │
  │    └── "Pass the Chain" → generateChainPassText(session)
  │         Copy deep link: {DEEP_LINK_BASE}?challenge={session.id}
  │
Step 2: Chain member (via deep link)
  ┌── IncomingChallengeScreen
  │    "Chain #{incomingChallenge.chain_depth + 1}"
  │    │
  │    Klik "1. Do The Dare" → action based on requirement
  │    │
  │    POST /api/challenges/create { type: "dare_chain", chainRootId, parentId, chainDepth }
  │         INSERT challenges (depth+1, parentId, rootId, status: COMPLETED)
  │         Trigger → +50 XP
```

---

## Onchain Flow

### Smart Contracts

| Kontrak | Address (Base) | Fungsi |
|---|---|---|
| `BareItChallenge` | `0xf88E53A85a89Cf9551aE37E594B8D75b6cf37464` | `submitTruth()`, `submitDare()` — emit event proof |
| `BareItCoward` | `0x7Ed37F0E72609052cd40C7712e4fB98E8A708B47` | `mint()` — ERC-721, 1 per wallet, SVG onchain |

### Alur Onchain Submission

```
handleTruthSubmit() / handleDareAction()
  │
  1. keccak256(toHex(content or answer)) → bytes32 hash
  2. Dry-run simulation (publicClient.simulateContract)
     └── gagal → skip onchain, lanjut offchain doang
  3. writeContractAsync() → wallet popup (Metamask/Rabby/WalletConnect)
  4. Set txHash → tampilkan tx status badge
  5. finalize session → save ke DB (dengan proof_tx_hash)
  6. ShareDrawer → share text include link BaseScan proof
```

**Status badge:** `pending` → `confirming` → `confirmed` (atau `error`)

### Chain Targeting

- `NEXT_PUBLIC_CHAIN_ENV=testnet` → **Base Sepolia**
- `NEXT_PUBLIC_CHAIN_ENV=mainnet` → **Base Mainnet**
- Contract addresses sama untuk kedua chain (deploy terpisah)

---

## Share Flow

Setelah challenge selesai → `pendingShareText` di-set → `ShareDrawar` muncul.

```
ShareDrawer
  │
  ├── [Mobile: canNativeShare=true]
  │    ├── Primary: "Share Your Proof" → navigator.share()
  │    ├── Secondary: X / Warpcast / Copy
  │
  └── [Desktop: canNativeShare=false]
       ├── Primary: "Share to X" → twitter.com/intent/tweet
       ├── Primary: "Share to Farcaster" → warpcast.com/~/compose
       └── Copy Text → navigator.clipboard.writeText()
```

Share text generators (pure functions di `game-helpers.ts`):

| Function | Use case |
|---|---|
| `generateTruthSoloShareText` | SOLO truth + proof link + deep link |
| `generateTruthShowdownShareText` | SOCIAL truth + both answers + proof link |
| `generateDareShareText` | DARE cast/transfer result + proof link |
| `generateDareVerifyShareText` | DARE verify action + proof link |
| `generateCowardShareText` | Coward NFT mint + proof link |
| `generateChallengeInviteText` | Truth showdown invite (deep link) |
| `generateChainPassText` | Dare chain pass (deep link) |
| `generateCompletedShareText` | Generic completed (proof link) |

---

## XP System

| Aksi | XP | Mekanisme |
|---|---|---|
| SOLO truth/dare completion | +100 | Trigger `handle_challenge_xp` on INSERT |
| SOCIAL truth — challenger | +50 | Trigger on target COMPLETE |
| SOCIAL truth — target | +100 | Trigger on target COMPLETE |
| SOCIAL dare chain — each member | +50 | Trigger on INSERT |

Trigger `handle_challenge_xp()` di Supabase:
- `AFTER INSERT OR UPDATE ON challenges`
- Cek `status = 'COMPLETED'`
- UPSERT `profiles.total_xp` += `xp_challenger` (untuk challenger) dan/atau `xp_target` (untuk target)

---

## Rate Limiting

- **10 request/jam/wallet** — dihitung dari total `challenges` dengan `challenger_wallet` atau `target_wallet` dalam 1 jam terakhir
- Diterapkan di `POST /api/challenges/create` dan `POST /api/challenges/complete`
- Return `429 Rate Limit Exceeded`
- **Fail-open:** jika query rate limit gagal (error DB), request tetap dilanjutkan

---

## Challenge Expiry

- Cron tiap 30 menit: `POST /api/cron/expire-challenges`
- Update `challenges` SET `status = 'EXPIRED'` WHERE `status = 'PENDING'` AND `expired_at < now()`
- Dijalankan via `vercel.json` crons atau cron-job.org

---

## Data Model — ChallengeSession

```
challenges
  id                uuid           PK
  mode              "SOLO" | "SOCIAL"
  session_type      "solo_play" | "truth_showdown" | "dare_chain"
  content_id        int            FK → content_library.id
  category          string
  difficulty        string
  challenger_wallet string         (primary identity)
  challenger_answer text
  target_wallet     string         (nullable, diisi saat target complete)
  target_answer     text           (nullable)
  chain_root_id     uuid           (dare chain)
  parent_id         uuid           (dare chain)
  chain_depth       int            default 1
  status            "PENDING" | "COMPLETED" | "EXPIRED"
  proof_tx_hash     text           (nullable, dari onchain submission)
  xp_challenger     int            default 50
  xp_target         int            default 100
  created_at        timestamptz
  completed_at      timestamptz
  expired_at        timestamptz
```

---

## Perbandingan SOLO vs SOCIAL

| Aspek | SOLO (Self-Roast) | SOCIAL (Chaos Dealer) |
|---|---|---|
| Player count | 1 | 2+ (challenger → target chain) |
| Session type | `solo_play` | `truth_showdown` / `dare_chain` |
| DB status after create | COMPLETED | PENDING (truth) / COMPLETED (dare chain) |
| XP reward | +100 (trigger) | +50 challenger + 100/50 target |
| Deep link sharing | ❌ | ✅ `?challenge=<id>` |
| Button text | "Submit & Post to Feed" | "Submit & Challenge Friend" / "Pass the Chain" |
| Onchain submit | ✅ | ✅ |
| Content filter | `mode.eq.SOLO OR mode.eq.BOTH` | `mode.eq.SOCIAL OR mode.eq.BOTH` |

---

## Catatan Teknis

- **Coward NFT**: ERC-721, 1 per wallet, SVG onchain (Base64), no IPFS dependency
- **Dry-run simulation**: Semua onchain tx di-simulasi dulu — jika gagal, tx skip tanpa popup wallet
- **Builder Codes**: ERC-8021 data suffix via `ox` library untuk atribusi di Base
- **Multi-wallet**: Support `base_app_only` / `multi_wallet` / `base_plus_ethereum` config
- **Expired challenge cleanup**: Cron `*/30 * * * *` — via vercel.json atau cron-job.org
