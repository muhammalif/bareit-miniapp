# Test Plan — BareIT Frontend

> **Target:** Unit test coverage untuk pure functions, hooks, komponen kritis, dan API routes.  
> **Framework:** Vitest + React Testing Library  
> **Alasan:** Lebih cepat dari Jest (esbuild-based), kompatibel dengan Next.js App Router, konfigurasi minimal.  
> **Status:** Draft — menunggu implementasi  

---

## Phase 1 — Setup (Estimasi: 30 menit)

### 1.1 Install Dependencies

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom happy-dom
```

| Package | Fungsi |
|---|---|
| `vitest` | Test runner + assertion library |
| `@testing-library/react` | Render React components di test |
| `@testing-library/jest-dom` | Custom matchers (`toBeInTheDocument`, `toHaveTextContent`) |
| `@testing-library/user-event` | Simulasi user interaksi (type, click) |
| `jsdom` | DOM environment untuk test |

### 1.2 Konfigurasi

**`vitest.config.ts`** — di root project:

```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./vitest.setup.ts",
    include: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
    exclude: ["node_modules", "smart-contracts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
```

**`vitest.setup.ts`** — di root project:

```typescript
import "@testing-library/jest-dom";
```

**`package.json`** — tambah script:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

---

## Phase 2 — Pure Functions (Estimasi: 1 jam)

Prioritas tertinggi karena pure functions = paling mudah di-test, paling sedikit mocking.

### 2.1 `app/lib/game-helpers.ts` — 12 functions

**Test file:** `app/lib/__tests__/game-helpers.test.ts`

#### `deriveUsername()`

| Input | Expected |
|---|---|
| `undefined` | `"degen"` |
| `"0x1234567890abcdef1234567890abcdef12345678"` | `"0x1234...5678"` |

```typescript
it("returns fallback for undefined address", () => {
  expect(deriveUsername(undefined)).toBe("degen");
});
it("derives short username from address", () => {
  expect(deriveUsername("0x1234567890abcdef1234567890abcdef12345678"))
    .toBe("0x1234...5678");
});
```

#### Share Text Generators (7 functions)

Test pattern untuk setiap generator:

| Test Case | What to Verify |
|---|---|
| With txHash | Output contains `BASESCAN_TX_URL` + tx hash + `DEEP_LINK_BASE` |
| Without txHash (null) | Output **does not** contain `Proof:` or `BASESCAN_TX_URL` |
| Content with special chars | Handle quotes, newlines properly |
| Empty content | Masih produce valid string |

**Contoh untuk `generateTruthSoloShareText()`:**

```typescript
it("includes proof link when txHash provided", () => {
  const result = generateTruthSoloShareText("Q", "A", "0xtx123");
  expect(result).toContain("Proof:");
  expect(result).toContain("basescan.org");
  expect(result).toContain("Spilling the TRUTH");
});
it("omits proof link when txHash is null", () => {
  const result = generateTruthSoloShareText("Q", "A", null);
  expect(result).not.toContain("Proof:");
});
```

#### Session Checkers (4 functions)

| Function | Test Case | Expected |
|---|---|---|
| `isTruthShowdown` | session_type = "truth_showdown" | `true` |
| `isTruthShowdown` | session_type = "dare_chain" | `false` |
| `isDareChain` | session_type = "dare_chain" | `true` |
| `isSessionExpired` | status = "EXPIRED" | `true` |
| `isSessionExpired` | status = "COMPLETED" | `false` |
| `isSessionCompleted` | status = "COMPLETED" | `true` |
| `isSessionCompleted` | status = "PENDING" | `false` |

**Total test cases Phase 2:** ~25 test cases

---

## Phase 3 — Hooks (Estimasi: 2 jam)

### 3.1 `useSocialShare` — easier to test (pure-ish)

**Test file:** `app/hooks/__tests__/useSocialShare.test.ts`

Membutuhkan mocking:
- `navigator.share` — mock untuk test native share
- `navigator.clipboard` — mock untuk test copy
- `window.open` — mock untuk test X/Warpcast intent

| Test Case | What to Verify |
|---|---|
| `shareToPlatform("native")` with `canNativeShare=true` | `navigator.share` dipanggil dengan title + text + url |
| `shareToPlatform("native")` with `canNativeShare=false` | Toast error muncul |
| `shareToPlatform("x", text)` | `window.open` dipanggil dengan URL `https://twitter.com/intent/tweet?text=...` |
| `shareToPlatform("warpcast", text)` | `window.open` dipanggil dengan URL `https://warpcast.com/~/compose?text=...` |
| `shareToPlatform("copy", text)` | `navigator.clipboard.writeText` dipanggil |

**Mocking pattern:**

```typescript
beforeEach(() => {
  Object.assign(navigator, {
    share: vi.fn(),
    clipboard: { writeText: vi.fn() },
  });
  vi.spyOn(window, "open").mockImplementation(() => null);
});
```

### 3.2 `useOnchainSubmit` — easy to test (wagmi mocking)

**Test file:** `app/hooks/__tests__/useOnchainSubmit.test.ts`

Membutuhkan mocking:
- `wagmi` — `useWriteContract`, `useSendTransaction`, `useWaitForTransactionReceipt`, `useAccount`
- `viem` — `keccak256`, `toHex`, `parseEther`

**Recommended:** Gunakan `vi.mock("wagmi")` untuk mock semua hook wagmi sekaligus.

| Test Case | What to Verify |
|---|---|
| `submitTruthOnchain("answer")` — simulation passes | Calls `writeContractAsync` with correct args |
| `submitTruthOnchain("answer")` — simulation fails | Returns `null`, doesn't call wallet |
| `submitTruthOnchain` — tx fails | Status = "error", txError di-set |
| `submitTruthOnchain` — tx confirmed | Status = "confirmed", txHash di-set |
| `submitMintCowardOnchain` — already minted | Returns `"ALREADY_MINTED"` |
| `submitTransferOnchain` — success | `sendTransactionAsync` called with 0.0001 ETH to 0xdead |
| `resetTx` | Semua state balik ke default |

### 3.3 `useProfile` — medium complexity

**Test file:** `app/hooks/__tests__/useProfile.test.ts`

Mocking:
- `wagmi/useAccount` — return mock address
- `@privy-io/react-auth` — return authenticated status
- `@/app/lib/queries` — `fetchUserProfile`, `fetchLeaderboard`

| Test Case | What to Verify |
|---|---|
| Not authenticated | Leaderboard loaded, userProfile = null |
| Authenticated with address | Profile + leaderboard loaded, userProfile populated |
| User in leaderboard | Rank correctly assigned |
| User not in leaderboard | Rank = undefined |

**Total test cases Phase 3:** ~20 test cases

---

## Phase 4 — Komponen Kritis (Estimasi: 3 jam)

### 4.1 `Lobby.tsx`

**Test file:** `app/components/__tests__/Lobby.test.tsx`

Mock: game state object (`GameState`)

Render setiap step (fork → mode → category → difficulty → confirm).

| Test Case | What to Verify |
|---|---|
| Render fork screen after first play | "Last Vibes" and "New Vibes" buttons |
| Click "Last Vibes" | `handleStartGame` called |
| Click "New Vibes" | Step 1 (mode selection) ditampilkan |
| Step 1: Click SOLO mode | mode = "SOLO", proceed to step 2 |
| Step 3: Click "Let's Go!" | `handleStartGame` called with current settings |
| Loading state | Loading messages displayed |

### 4.2 `ChallengeCard.tsx`

**Test file:** `app/components/__tests__/ChallengeCard.test.tsx`

| Test Case | What to Verify |
|---|---|
| Render TRUTH card | Blue theme, "Spill The Truth" button |
| Render DARE card | Orange theme, "Do The Dare" button |
| Click "Spill The Truth" | Textarea + Submit button muncul |
| Submit truth with empty answer | Toast error "Bro, don't leave it blank!" |
| Success state | "CHALLENGE CLEARED!" + confetti fired |
| TxStatusBadge: pending | Loader icon + "Sending transaction" text |
| TxStatusBadge: confirmed | CheckCircle + tx hash link |
| "Run Away (Coward)" button | `resetChallenge` dipanggil |

### 4.3 `ShareDrawer.tsx`

**Test file:** `app/components/__tests__/ShareDrawer.test.tsx`

| Test Case | What to Verify |
|---|---|
| `isOpen=false` | Not rendered |
| `isOpen=true` | Drawer visible with share text |
| Click native share button | `navigator.share` called |
| Click X button | `window.open` with Twitter intent URL |
| Click Copy button | `clipboard.writeText` called |
| Click "Maybe Later" | `onClose` dipanggil |
| Backdrop click | `onClose` dipanggil |

### 4.4 `ProfileDropdown.tsx`

**Test file:** `app/components/__tests__/ProfileDropdown.test.tsx`

| Test Case | What to Verify |
|---|---|
| Click trigger | Dropdown opens |
| Click "Profile" option | `onProfile` dipanggil, dropdown closes |
| Click "Disconnect" option | `onDisconnect` dipanggil, dropdown closes |
| Click outside dropdown | Dropdown closes |

**Total test cases Phase 4:** ~25 test cases

---

## Phase 5 — API Routes (Estimasi: 1 jam)

Gunakan `vitest` dengan fetch mocking.

**Test file:** `app/api/__tests__/auth.test.ts`

```typescript
// Mock NextRequest
const mockRequest = (token: string | null) => {
  return {
    headers: new Map(
      token ? [["authorization", `Bearer ${token}`]] : []
    ),
    json: () => Promise.resolve({}),
  } as unknown as NextRequest;
};
```

### 5.1 `GET /api/auth`

| Test Case | What to Verify |
|---|---|
| No Authorization header | 401 + `"Not authenticated"` |
| Invalid token | 401 + `"Invalid token"` |
| Valid token, no linked wallet | 401 + `"No linked wallet found"` |
| Valid token + wallet | 200 + `{ success: true, user: { address } }` |

### 5.2 `POST /api/challenges/create`

| Test Case | What to Verify |
|---|---|
| Missing token | 401 |
| Rate limited wallet | 429 |
| Missing required fields | 400 |
| Invalid challenge type | 400 |
| Valid SOLO creation | 200 + session object |

### 5.3 `POST /api/challenges/complete`

| Test Case | What to Verify |
|---|---|
| Missing challengeId | 400 |
| Valid completion | 200 + updated session |

**Total test cases Phase 5:** ~12 test cases

---

## Test Coverage Summary

| Phase | File Target | Test Cases | Estimasi |Priority |
|---|---|---|---|---|
| 2 | `game-helpers.ts` | 25 | 1 jam | **P0** |
| 3 | `useSocialShare.ts` | 5 | 30 menit | P1 |
| 3 | `useOnchainSubmit.ts` | 7 | 1 jam | P1 |
| 3 | `useProfile.ts` | 4 | 30 menit | P2 |
| 4 | `Lobby.tsx` | 5 | 45 menit | P2 |
| 4 | `ChallengeCard.tsx` | 7 | 1 jam | P2 |
| 4 | `ShareDrawer.tsx` | 6 | 30 menit | P2 |
| 4 | `ProfileDropdown.tsx` | 4 | 20 menit | P2 |
| 5 | API Routes | 12 | 1 jam | P3 |
| **Total** | | **~75** | **~7 jam** | |

---

## Recommended Execution Order

```
Day 1 — Setup + Pure Functions (P0)
  □ npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
  □ vitest.config.ts + vitest.setup.ts + npm test script
  □ app/lib/__tests__/game-helpers.test.ts — 25 test cases

Day 2 — Hooks (P1)
  □ app/hooks/__tests__/useSocialShare.test.ts
  □ app/hooks/__tests__/useOnchainSubmit.test.ts
  □ app/hooks/__tests__/useProfile.test.ts

Day 3-4 — Components (P2)
  □ app/components/__tests__/Lobby.test.tsx
  □ app/components/__tests__/ChallengeCard.test.tsx
  □ app/components/__tests__/ShareDrawer.test.tsx
  □ app/components/__tests__/ProfileDropdown.test.tsx

Day 5 — API Routes (P3)
  □ app/api/__tests__/auth.test.ts
  □ app/api/__tests__/challenges.test.ts
```

---

## Mocking Strategy

### Wagmi Hooks

```typescript
// __mocks__/wagmi.ts
export const useAccount = vi.fn(() => ({ address: "0x1234...5678", isConnected: true }));
export const useWriteContract = vi.fn(() => ({
  writeContractAsync: vi.fn().mockResolvedValue("0xtxhash"),
}));
export const useSendTransaction = vi.fn(() => ({
  sendTransactionAsync: vi.fn().mockResolvedValue("0xtxhash"),
}));
export const useWaitForTransactionReceipt = vi.fn(() => ({
  isLoading: false,
  isSuccess: true,
}));
```

### Privy Hooks

```typescript
// __mocks__/@privy-io/react-auth.ts
export const usePrivy = vi.fn(() => ({
  ready: true,
  authenticated: true,
  user: { ... },
  getAccessToken: vi.fn().mockResolvedValue("mock_token"),
  login: vi.fn(),
  logout: vi.fn(),
}));
```

### Supabase Client

```typescript
// Mock responses for queries.ts functions
vi.mock("@/app/lib/queries", () => ({
  fetchRandomChallenge: vi.fn(),
  fetchUserChallengeHistory: vi.fn(),
  ensureProfileExists: vi.fn().mockResolvedValue(true),
  // ...
}));
```

---

## File Structure After Implementation

```
app/
  lib/
    __tests__/
      game-helpers.test.ts       ← Phase 2
  hooks/
    __tests__/
      useSocialShare.test.ts     ← Phase 3
      useOnchainSubmit.test.ts   ← Phase 3
      useProfile.test.ts         ← Phase 3
  components/
    __tests__/
      Lobby.test.tsx             ← Phase 4
      ChallengeCard.test.tsx     ← Phase 4
      ShareDrawer.test.tsx       ← Phase 4
      ProfileDropdown.test.tsx   ← Phase 4
  api/
    __tests__/
      auth.test.ts               ← Phase 5
      challenges.test.ts         ← Phase 5
__mocks__/
  wagmi.ts                       ← Shared mock
  @privy-io/
    react-auth.ts                ← Shared mock
vitest.config.ts                 ← Root config
vitest.setup.ts                  ← Root setup
```
