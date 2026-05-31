# Project Status — BareIT App

> **Last Updated:** 2026-05-31  
> **Source of truth:** Repository code (`app/`, `supabase/`, `smart-contracts/`, `docs/`)  
> **Status:** Beta — siap untuk production dengan catatan minor  
> **Catatan:** Semua SQL migration sudah di-run, kontrak sudah diverifikasi di BaseScan, RLS policies aktif.

---

## Phase Assessment

```
Pra-Produksi ──► Alpha ──► Beta ──► Production
                                   ▲
                              (Posisi Saat Ini)
```

**BareIT saat ini di fase Beta:**

| Kriteria | Status |
|---|---|
| Core gameplay (SOLO/SOCIAL) loop lengkap | ✅ |
| Auth flow (connect wallet → play → submit onchain → share) | ✅ |
| Onchain proof (Truth, Dare, Mint Coward) | ✅ |
| Challenge expiry cron (auto-expire stale sessions tiap 30 menit) | ✅ |
| Profile + Leaderboard + History | ✅ |
| Server-side rate limiting | ✅ |
| All DB migrations committed + run | ✅ (7 migrations) |
| RLS policies active | ✅ (3 tabel) |
| Frontend cleanup | ✅ (P2 done) |
| Unit test coverage | ✅ (104 tests — 10 files) |
| Contracts verified on BaseScan | ✅ |
| Content library seed (80 entries — 4 kategori × 3 difficulty × TRUTH/DARE) | ✅ |
| Farcaster metadata | ❌ Removed (tidak diperlukan) |
| Observability / Monitoring | ❌ Belum |
| Anti-abuse hardening | ⚠️ Partial |
| CI/CD pipeline | ✅ GitHub Actions (lint + tsc + test + build) |
| Staging environment | ✅ Vercel Preview Deployments (auto per PR) |

---

## Ringkasan Arsitektur

```
User (Browser / Mobile WebView)
  │
  ├── Next.js 15.3 (App Router)
  │     ├── Client: Privy + Wagmi + Viem → Wallet + Onchain Tx
  │     ├── Server: API Routes → Supabase Admin
  │     └── Static: app.config.ts + Public Assets
  │
  ├── Supabase (7 migrations applied)
  │     ├── profiles        → Identity + XP + Streak
  │     ├── challenges      → Game sessions + History
  │     ├── content_library → Truth/Dare content (80 entries)
  │     └── RLS policies    → anon SELECT + service_role ALL
  │
  └── Base Chain
        ├── BareItChallenge (0xf88E... → verified on BaseScan)
        └── BareItCoward (0x7Ed3... → verified on BaseScan)
```

---

## Frontend Status

### Stack

| Library | Versi | Fungsi |
|---|---|---|
| `next` | 15.3.6 | App Router, Server Components, Metadata API |
| `react` | 19.0.0 | UI |
| `@privy-io/react-auth` + `@privy-io/wagmi` + `@privy-io/node` | 3.x / 4.x / 0.x | Auth + Wallet connection |
| `wagmi` + `viem` | 2.19.5 / 2.48.11 | Onchain interactions |
| `@tanstack/react-query` | 5.81.5 | Server state |
| `@supabase/supabase-js` | 2.97.0 | DB queries |
| `framer-motion` | 12.38.0 | Animations |
| `react-hot-toast` | 2.4.1 | Notifications |
| `canvas-confetti` | 1.9.4 | Success celebration |
| `lucide-react` | 0.575.0 | Icon system |
| `ox` | 0.14.20 | ERC-8021 Builder Codes attribution |
| `tailwindcss` | 4.2.1 | Styling |

### Screens & Routes

| Route | File | Status |
|---|---|---|
| `/` (orchestrator) | `app/page.tsx` | ✅ Play / Profile / History tabs + challenge param |
| `/api/auth` | `app/api/auth/route.ts` | ✅ GET — verify Privy access token (Privy node SDK) |
| `/api/challenges/create` | `app/api/challenges/create/route.ts` | ✅ POST — create SOLO/truth_showdown/dare_chain + rate limit |
| `/api/challenges/complete` | `app/api/challenges/complete/route.ts` | ✅ POST — complete truth showdown + rate limit |
| `/api/cron/expire-challenges` | `app/api/cron/expire-challenges/route.ts` | ✅ POST — expired challenge cleanup, cron tiap 30 menit |
| `/error` | `app/error.tsx` | ✅ Page-level error boundary |
| `/global-error` | `app/global-error.tsx` | ✅ Root-level error boundary |

### Hooks

| Hook | Lines | Fungsi |
|---|---|---|
| `useAuth` | ~100 | Privy connect/disconnect + session check + token |
| `useGame` | **469** | State machine SOLO/SOCIAL + truth/dare + incoming challenge + share text |
| `useOnchainSubmit` | ~160 | submitTruth/Dare/MintCoward/Transfer + dry-run simulation |
| `useProfile` | ~90 | Profile fetch + leaderboard + rank detection |
| `useSocialShare` | ~70 | Native share + X + Warpcast + clipboard |

### Komponen

| Komponen | File | Fungsi |
|---|---|---|
| Lobby | `app/components/Lobby.tsx` | Mode selection + content display |
| ChallengeCard | `app/components/ChallengeCard.tsx` | Truth/Dare card UI |
| ShareDrawer | `app/components/ShareDrawer.tsx` | Share result ke social |
| ProfileDropdown | `app/components/ProfileDropdown.tsx` | User menu |
| AnimatedIcon | `app/components/AnimatedIcon.tsx` | Icon animasi |
| AnimatedNumber | `app/components/AnimatedNumber.tsx` | XP number animation |
| SafeArea | `app/components/SafeArea.tsx` | Safe area insets for mobile |
| FloatingNavButton | `app/components/FloatingNavButton.tsx` | Floating navigation |

### Desain & UX

- **Font:** Plus Jakarta Sans (body) + Slackey (headings)
- **Palette:** Warm tones (`--ref-bg-warm`, `--ref-orange`), semantic game colors (`--truth-color`, `--dare-color`), joy accents
- **Light-mode only** — no dark mode
- **Animasi:** Framer Motion page transitions, button micro-interactions, confetti on success, animated numbers (XP)
- **Mobile:** `env(safe-area-inset-*)`, `max-scale=1`, SafeArea component
- **Accessibility:** `prefers-reduced-motion` respect, `focus-visible` outlines
- **PWA:** Web manifest via `app.config.ts`, splash screen, icons

### Frontend — Sudah Diimplementasikan

| Item | Detail |
|---|---|
| Unit test coverage | **104 tests, 10 files, 0 failed** — pure functions (34), hooks (25), komponen (35), API routes (10) |
| `useGame.ts` refactor | **469 lines** (turun dari 579) — share text + username logic dipisah ke `game-helpers.ts` |
| `game-helpers.ts` | 12 pure functions: 8 share text generators, 3 session status checkers, 1 username derivator |
| PWA support | Web manifest (`app.config.ts`), splash screen, icons |
| Error boundaries | `error.tsx` (page-level) + `global-error.tsx` (root-level) |
| Legacy cleanup | `success/page.tsx` dihapus, `lottie-react` dihapus, `rootProvider.tsx` redundant dihapus |
| Route files cleanup | Sisa `logger.warn`/`recordMetric` dari P3 rollback dibersihkan |
| `DEEP_LINK_BASE` | Dinamis dari env |
| Dark mode | Light-mode only (by design) |

### Frontend — Gap

None. All frontend capabilities sudah diimplementasikan.

---

## Backend (Supabase) Status

### Schema — 7 Migrations

| Migration | Fungsi |
|---|---|
| `20260429_profiles_wallet_upsert_fix.sql` | Fix upsert logic di tabel `profiles` |
| `20260429_wallet_based_challenge_xp.sql` | Challenge sessions + XP system |
| `20260529_ensure_challenge_xp_trigger.sql` | Trigger auto-update XP setelah challenge complete |
| `20260529_ensure_user_profile_rpc.sql` | RPC untuk user profile query |
| `20260529_seed_content_library.sql` | Seed 80 entries — TRUTH/DARE × 4 kategori × 3 difficulty |
| `20260530_rls_policies.sql` | RLS: anon SELECT + service_role ALL (3 tabel) |
| `20260531_expire_stale_challenges.sql` | RPC `expire_stale_challenges()` untuk cron cleanup |

### Backend — Sudah Diimplementasikan

| Item | Detail |
|---|---|
| Auth | Privy access-token verification via `/api/auth` |
| Rate limiting | Server-side, 10 request/jam/wallet |
| Dry-run simulation | Simulasi tx sebelum submit onchain |
| Dynamic chain targeting | Mainnet/testnet via `NEXT_PUBLIC_CHAIN_ENV` |
| Wallet-based identity | Wallet-first, fid fallback |
| Multi-wallet config | `base_app_only` / `multi_wallet` / `base_plus_ethereum` |
| Builder Codes | ERC-8021 data suffix attribution via `ox` |
| Challenge expiry cron | API route + Supabase RPC + vercel.json cron `*/30 * * * *` |

### Backend — Gap

| Item | Severity | Notes |
|---|---|---|
| Error tracking | **MEDIUM** | Debugging butuh akses Vercel raw logs |
| Monitoring/alerting | **MEDIUM** | Error spike cuma ketahuan dari user complaint |
| Rate limit fail-open | **LOW** | Bisa di-bypass kalo DB sengaja di-flood |
| IP-based rate limit | **LOW** | Rate limit per wallet saja |
| Supabase staging project | **LOW** | Perlu bikin project baru + jalanin 7 migration |

---

## Smart Contract Status

| Kontrak | Address | Status |
|---|---|---|
| `BareItChallenge` | `0xf88E...` | ✅ Deployed + verified on BaseScan |
| `BareItCoward` | `0x7Ed3...` | ✅ Deployed + verified on BaseScan |

### Fitur Onchain

- **`submitTruth(bytes32 answerHash)`** — emit `ChallengeSubmitted(player, 0, contentHash, timestamp)`
- **`submitDare(bytes32 proofHash)`** — emit `ChallengeSubmitted(player, 1, proofHash, timestamp)`
- **`mint()`** — ERC-721 Coward NFT (1 per wallet, SVG onchain, Base64 encoded)

### Smart Contract — Sudah Diimplementasikan

| Item | Detail |
|---|---|
| Contracts verified on BaseScan | ✅ Kedua kontrak |
| Hardhat Ignition deployment | ✅ `BareItChallengeModule` + `BareItCowardModule` |
| Onchain proof flow | ✅ submitTruth → submitDare → MintCoward |
| Gas optimization | ✅ Optimized for Base L2, minimal storage (events only) |
| Builder Codes attribution | ✅ ERC-8021 data suffix via `ox` |

### Smart Contract — Gap

| Item | Severity | Notes |
|---|---|---|
| Contract non-upgradeable | **INFO** | Bug fix = deploy baru + update address (by design) |
| Coward NFT metadata | **INFO** | 100% onchain SVG — no IPFS/external dependency |

---

## CI/CD & Infrastructure Status

| Item | Status | Detail |
|---|---|---|
| GitHub Actions | ✅ | `ci.yml` — lint + tsc + test (104) + build, auto per push/PR |
| Vercel Preview Deployments | ✅ | Auto per PR (staging) |
| vercel.json crons | ✅ | `*/30 * * * *` → `/api/cron/expire-challenges` |
| .env.example | ✅ | Updated with GitHub Secrets/Variables guide + Vercel staging config |

### Infrastructure — Gap

| Item | Severity | Notes |
|---|---|---|
| Error tracking (Sentry/Logtail) | **MEDIUM** | Belum ada |
| IP-based rate limiting (Upstash/Vercel Edge) | **LOW** | Edge middleware belum dipasang |

---

## Summary — Production Readiness

### ✅ Siap Production

- Core gameplay loop (SOLO/SOCIAL) — ✅
- Auth flow (Privy → Supabase → Onchain) — ✅
- Onchain proof submission — ✅
- Profile / Leaderboard / History — ✅
- Challenge expiry auto-cleanup (cron 30 menit) — ✅
- Rate limiting (server-side per wallet) — ✅
- Unit tests (104) + CI/CD — ✅
- PWA + error boundaries — ✅
- Contracts verified on BaseScan — ✅
- ERC-8021 Builder Codes attribution — ✅

### ❌ Belum Siap (Non-Bloker)

| Item | Severity | Effort |
|---|---|---|
| Error tracking / monitoring | MEDIUM | ~1-2 jam (Sentry free tier) |
| IP-based rate limiting | LOW | ~2-3 jam (Upstash / Vercel Edge) |
| Rate limit fail-open hardening | LOW | ~1 jam |
| Supabase staging project | LOW | ~30 menit (bikin project + run 7 migration) |

---

## Action Plan — Remaining

```
□ Setup error tracking (Sentry / Logtail free tier)
□ Tambah IP-based rate limiting (Upstash / Vercel Edge Middleware)
□ Hardening rate limit fail-open
□ Setup Supabase staging project (opsional)
```

---

## Done History — Semua Item (Lengkap)

1. [x] Samakan link proof di history ke base URL dinamis (`BASESCAN_TX_URL`).
2. [x] Rapikan TODO/comment lama di `useGame.ts`.
3. [x] Dokumentasi schema + seed Supabase di `supabase/README.md`.
4. [x] Sinkronkan README utama sesuai produk BareIt sekarang.
5. [x] Hapus `app/rootProvider.tsx` redundant.
6. [x] Migrasi auth ke Privy — provider + hook + backend token verification.
7. [x] Hapus flow SIWE custom lama dari runtime.
8. [x] Server-side rate limiting (10/jam/wallet).
9. [x] Dry-run simulation sebelum submit onchain tx.
10. [x] Dynamic chain targeting (mainnet/testnet via `NEXT_PUBLIC_CHAIN_ENV`).
11. [x] Wallet-based identity migration (wallet-first, fid fallback).
12. [x] Multi-wallet configuration (`base_app_only` / `multi_wallet` / `base_plus_ethereum`).
13. [x] Builder Codes attribution via ERC-8021 data suffix (`ox`).
14. [x] **P1 — DB completeness:** RPC, trigger, full DDL docs, seed 80 entries, verify SQL.
15. [x] **P2 — Frontend cleanup:** Hapus legacy `success/page.tsx`, hapus `lottie-react`, `DEEP_LINK_BASE` dinamis.
16. [x] **Pre-launch:** RLS policies migration, kontrak verified di BaseScan, Farcaster metadata cleanup.
17. [x] **Refactor useGame.ts** (469 lines, -110): extract pure functions ke `app/lib/game-helpers.ts`.
18. [x] **Phase 1 (Setup):** vitest.config.ts + jsdom + mocks (wagmi, privy) + test scripts.
19. [x] **Phase 2 (Pure Functions):** 34 tests — `deriveUsername`, share text generators, session checkers.
20. [x] **Phase 3 (Hooks):** 25 tests — `useSocialShare` (9), `useOnchainSubmit` (11), `useProfile` (5).
21. [x] **Phase 4 (Components):** 35 tests — Lobby (6), ChallengeCard (14), ShareDrawer (9), ProfileDropdown (6).
22. [x] **Phase 5 (API Routes):** 10 tests — auth (4), challenges create/complete (6).
23. [x] **Route files cleanup:** Sisa `logger.warn`/`recordMetric` dari P3 rollback dibersihkan.
24. [x] **CI/CD Pipeline:** `.github/workflows/ci.yml` — lint, tsc, 104 tests, build — auto per push/PR.
25. [x] **Staging Environment:** `vercel.json` — Preview Deployments auto per PR.
26. [x] **CI/CD docs:** `.env.example` updated — GitHub Secrets/Variables guide + Vercel staging config.
27. [x] **Challenge expiry cleanup:** API route `/api/cron/expire-challenges`, Supabase RPC `expire_stale_challenges()`, migration + vercel.json cron `*/30 * * * *`, cron-job.org compatible.
