# BareIt Mini App

BareIt adalah game Truth or Dare onchain berbasis Base, dibangun dengan Next.js, Wagmi/Viem, dan Supabase.

## Tech Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Wagmi + Viem untuk wallet + onchain submit
- Supabase untuk profile, challenge session, history, dan leaderboard
- Framer Motion + TailwindCSS + React Hot Toast untuk UI/UX

## Core Features

- SOLO mode (self-roast)
- SOCIAL mode (truth showdown + dare chain)
- Incoming challenge via deep link (`?challenge=<id>`)
- SIWE-based auth session (`/api/auth`, `/api/auth/siwe`)
- Onchain proof submit:
  - `submitTruth`
  - `submitDare`
  - `BareItCoward.mint`
- Challenge history + proof link
- Share drawer (native share, X, Warpcast, copy)

## Project Structure

```
bareit-miniapp/
  app/
    api/auth/...
    components/
    hooks/
    lib/
  docs/
  smart-contracts/
  supabase/
```

## Prerequisites

- Node.js 20+
- npm 10+
- Supabase project (URL + anon key)
- Wallet browser extension atau Base wallet connector

## Environment Variables

Buat file `.env.local` di root project:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_CHAIN_ENV=mainnet
NEXT_PUBLIC_URL=http://localhost:3000
NEXT_PUBLIC_BUILDER_CODES=

# Optional - SIWE auth rate limit tuning (defaults provided in code)
SIWE_RATE_LIMIT_WINDOW_MS=300000
SIWE_RATE_LIMIT_NONCE_PER_IP=30
SIWE_RATE_LIMIT_VERIFY_PER_IP=20
SIWE_RATE_LIMIT_VERIFY_PER_WALLET=10
```

Catatan:

- `NEXT_PUBLIC_CHAIN_ENV` mendukung `mainnet` atau `testnet`.
- Contract address frontend disimpan di `app/lib/constants.ts`.

## Run Locally

```bash
npm install
npm run dev
```

App berjalan di `http://localhost:3000`.

## Smart Contract Workspace

Folder `smart-contracts/` berisi Hardhat project untuk:

- `BareItChallenge.sol`
- `BareItCoward.sol`

Command umum:

```bash
cd smart-contracts
npm install
npm run compile
npm run test
```

Deploy command tersedia di `smart-contracts/package.json` untuk network `base_sepolia` dan `base`.

## Supabase Notes

Dokumentasi schema contract dan seed guidance ada di:

- `supabase/README.md`
- `supabase/migrations/*`
- `supabase/verify/*`

## Operational Notes

- BaseScan proof URL dikontrol oleh `BASESCAN_TX_URL` di `app/lib/constants.ts`.
- Untuk pergantian network/contract address, sinkronkan:
  - env `NEXT_PUBLIC_CHAIN_ENV`
  - constants address
  - deploy status kontrak di network target
