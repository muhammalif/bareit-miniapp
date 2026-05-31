# Plan: Anti-Spam Rate Limiting untuk Challenge Creation

## 1. Problem

Saat ini semua write ke tabel `challenges` dilakukan langsung dari client via Supabase anon key:

```
Client → supabase.from('challenges').insert({...}) → Supabase DB
```

Tidak ada:
- Verifikasi bahwa wallet yang claim benar-benar authenticated (wallet bisa spoofed di client)
- Rate limiting (attacker bisa spam 1000 challenge dalam 5 detik)
- Server-side validation

## 2. Approach: API Route + Privy Token Verification + Supabase COUNT

### Kenapa API Route?

| Opsi | Verifikasi Wallet | Anti-Spoof | Complexity |
|---|---|---|---|
| Supabase RPC | ❌ Client bisa kirim wallet palsu | ❌ | Low |
| **API Route** ✅ (implemented) | ✅ Extract dari Privy token | ✅ | Medium |
| Middleware + API Route | ✅ Edge-level | ✅ | High (overkill) |

API Route dipilih karena:
- Wallet address di-extract dari **Privy token yang sudah diverifikasi** — authentic
- Rate limit logic di server, gak bisa di-bypass
- Separation of concern: auth di `/api/auth`, challenges di `/api/challenges`

## 3. Rate Limit Rules

Single rate limit per wallet untuk semua operasi create:

| Rule | Value | Reason |
|---|---|---|
| Max challenges per window | **10 per wallet** | Cegah spam, cukup untuk normal user |
| Window duration | **1 jam** sliding | Fair window, gak bisa reset dengan timing |
| Scope | All create ops (SOLO + SOCIAL) | Satu aturan simpel, gak perlu beda-beda |
| Di-reset | Sliding — dihitung dari first request di window | Gak bisa abuse reset timing |

Rules ini cukup karena:
- User normal main SOLO: 3-5x per jam (wajar)
- User SOCIAL: 3-5x create + 3-5x reply per jam (wajar)
- 10/jam sudah lebih dari cukup untuk gameplay normal
- Attacker butuh 10 wallet berbeda untuk bypass (increase attack cost)

## 4. Arsitektur

### Sebelum

```
Client (useGame.ts)
  → queries.ts
    → supabase.from('challenges').insert(...)   ❌ langsung, tanpa guard
    → supabase.rpc('ensure_user_profile', ...)  ✅ RPC aman (hanya upsert)
    → supabase.from('challenges').update(...)   ❌ langsung, tanpa guard
```

### Sesudah

```
Client (useGame.ts)
  → queries.ts (fetch-only, read operations tetap langsung)
    → GET: fetchRandomChallenge, fetchUserProfile, fetchLeaderboard, dll ✅

  → api/challenges/create (POST)
    → verify Privy token → extract wallet
    → rate limit check
    → insert challenges
    → return result

  → api/challenges/complete (POST) [untuk completeTruthChallenge]
    → verify Privy token → extract wallet
    → rate limit check
    → update challenges
    → return result

  → supabase.rpc('ensure_user_profile', ...)    ✅ tetap aman (hanya upsert)
```

### Write-Read Separation

| Operation | Route / Fungsi | Rate Limited? |
|---|---|---|
| `createSoloSession` | `POST /api/challenges/create` | ✅ Ya |
| `createTruthChallenge` | `POST /api/challenges/create` | ✅ Ya |
| `createDareChainEntry` | `POST /api/challenges/create` | ✅ Ya |
| `completeTruthChallenge` | `POST /api/challenges/complete` | ✅ Ya |
| `ensureProfileExists` | `supabase.rpc('ensure_user_profile')` | ❌ Tidak (hanya upsert, low risk) |
| `fetchRandomChallenge` | Langsung dari client | ❌ Read-only |
| `fetchUserProfile` | Langsung dari client | ❌ Read-only |
| `fetchLeaderboard` | Langsung dari client | ❌ Read-only |
| `fetchUserChallengeHistory` | Langsung dari client | ❌ Read-only |
| `fetchChallenge` | Langsung dari client | ❌ Read-only |

## 5. File Baru

### `app/api/challenges/create/route.ts`

```
POST /api/challenges/create

Headers:
  Authorization: Bearer <privy_access_token>

Body:
  {
    type: "solo" | "truth_social" | "dare_chain",
    // type-specific fields (contentId, category, difficulty, answer, etc.)
  }

Response 200:
  { success: true, session: ChallengeSession }

Response 401:
  { success: false, message: "Not authenticated" }

Response 429:
  { success: false, message: "Rate limit exceeded. Max 10 challenges per hour." }

Response 400:
  { success: false, message: "Invalid input" }
```

Verifikasi flow di route handler:

```typescript
export async function POST(request: NextRequest) {
  // 1. Extract + verify Privy token
  const accessToken = getAccessTokenFromRequest(request);
  if (!accessToken) return NextResponse.json({...}, {status: 401});

  const claims = await privyClient.utils().auth().verifyAccessToken(accessToken);
  const wallet = extractWalletFromUser(
    await privyClient.users()._get(claims.user_id)
  );
  if (!wallet) return NextResponse.json({...}, {status: 401});

  // 2. Rate limit check
  const { count } = await supabase
    .from('challenges')
    .select('*', { count: 'exact', head: true })
    .or(`challenger_wallet.eq.${wallet},target_wallet.eq.${wallet}`)
    .gte('created_at', oneHourAgo());

  if (count >= 10) {
    return NextResponse.json(
      { success: false, message: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  // 3. Parse body + validate
  const body = await request.json();

  // 4. Insert challenge
  const { data, error } = await supabase.from('challenges').insert({...}).select().single();

  // 5. Return result
  return NextResponse.json({ success: true, session: data });
}
```

### `app/api/challenges/complete/route.ts`

Sama seperti create, tapi untuk `completeTruthChallenge` — update row by ID.

Perbedaan: rate limit dihitung dari `target_wallet` (yang menyelesaikan), bukan `challenger_wallet`.

## 6. File Diubah

### `app/lib/queries.ts`

Write functions tetap ada (supaya `useGame.ts` gak perlu refactor total), tapi diubah jadi panggil API route:

```typescript
export async function createSoloSession(input: CreateSoloSessionInput): Promise<ChallengeSession | null> {
  const res = await fetch('/api/challenges/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${await getAccessToken()}`,
    },
    body: JSON.stringify({
      type: 'solo',
      ...input,
    }),
  });

  if (!res.ok) {
    if (res.status === 429) {
      throw new RateLimitError('Rate limit exceeded');
    }
    return null;
  }

  const data = await res.json();
  return data.session;
}
```

Atau alternatif: buat wrapper function baru di `useGame.ts` yang panggil API route langsung, biarkan `queries.ts` sebagai Supabase-only layer.

### `app/lib/supabase.ts`

Buat server-side Supabase client (service role key) untuk dipakai di API routes:

```typescript
// Server-side only — imported by API routes
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
```

### `.env.example`

Tambah:
```
SUPABASE_SERVICE_ROLE_KEY=
```

### `app/hooks/useGame.ts`

- Panggil `createSoloSession`, `createTruthChallenge`, etc. setelah diubah di `queries.ts`
- Handle `RateLimitError` — tampilkan toast "Too many challenges, wait a bit!"
- Tidak perlu refactor besar, karena interface fungsi di `queries.ts` tetap sama

## 7. Rate Limit Implementation Detail

### Teknis: Supabase COUNT query

```typescript
async function checkRateLimit(wallet: string): Promise<boolean> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  
  const { count, error } = await supabaseAdmin
    .from('challenges')
    .select('*', { count: 'exact', head: true })
    .or(`challenger_wallet.eq.${wallet},target_wallet.eq.${wallet}`)
    .gte('created_at', oneHourAgo);

  if (error) {
    console.error('Rate limit check failed:', error);
    return true; // fail open — allow if check fails (better UX)
  }

  return (count ?? 0) >= 10;
}
```

Ini mem-pukul database, tapi untuk 10 request per jam per wallet, total beban masih sangat rendah. Tidak perlu Redis atau in-memory cache.

### Edge Cases

| Case | Handling |
|---|---|
| User main 11x dalam 1 jam | Ke-11 return 429, toast "Slow down!" |
| User main 5x jam 10:00, 5x jam 10:30 | 10 total di window 10:00-11:00 → blocked sampai 11:00 |
| User main 5x jam 10:00, 5x jam 11:05 | Aman — window sliding lewat dari 10:00 |
| Rate limit check gagal (DB error) | Fail open — request allowed, log error |
| Wallet belum pernah main | Count 0 → allowed |

## 8. Daftar Lengkap Perubahan

### New Files

| File | Purpose |
|---|---|
| `app/api/challenges/create/route.ts` | Create challenge + rate limit |
| `app/api/challenges/complete/route.ts` | Complete truth showdown + rate limit |
| `app/lib/supabase-admin.ts` | Supabase admin client (service role key) |

### Modified Files

| File | Changes |
|---|---|
| `app/lib/queries.ts` | `createSoloSession`, `createTruthChallenge`, `createDareChainEntry`, `completeTruthChallenge` → fetch API route instead of direct Supabase |
| `app/lib/types.ts` | Add `RateLimitError` class export |
| `app/hooks/useGame.ts` | Handle rate limit error → show toast |
| `.env.example` | Add `SUPABASE_SERVICE_ROLE_KEY` |

## 9. Status Implementasi ✅ (2026-05-28)

Semua langkah sudah diimplementasi dan `tsc` + `next lint` lulus.

## 10. Urutan Implementasi

1. Buat `supabaseAdmin` client di `app/lib/supabase-admin.ts`
2. Tambah `SUPABASE_SERVICE_ROLE_KEY` di `.env.example`
3. Buat `app/api/challenges/create/route.ts` (create + rate limit + verify)
4. Buat `app/api/challenges/complete/route.ts` (complete + rate limit + verify)
5. Update `queries.ts`: 4 write functions panggil API route
6. Add `RateLimitError` export di `types.ts`
7. Update `useGame.ts`: handle error → toast
8. Test: lint, build, manual QA

## 11. Test Scenarios

### Manual QA

| Scenario | Expected |
|---|---|
| Create 10 SOLO dalam 1 jam | All success |
| Create ke-11 dalam jam yang sama | 429, toast muncul |
| Create setelah lewat 1 jam dari first request | Reset, success lagi |
| Token invalid | 401, bukan 429 |
| Body tidak valid | 400 |
| SOCIAL truth create | Rate limit dihitung dari `challenger_wallet` |
| Complete truth challenge | Rate limit dihitung dari `target_wallet` |
| Dare chain reply | Rate limit dihitung dari `challenger_wallet` |
