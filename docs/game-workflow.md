# 🎮 Game Workflow Analysis — SOLO Mode & SOCIAL Mode

Analisis lengkap workflow game BareIt Mini App berdasarkan codebase di direktori `app/`.

---

## Arsitektur Umum

```mermaid
graph TD
    A["page.tsx (Entry Point)"] --> B["useGame Hook"]
    A --> C["PlayScreen"]
    C --> D{"Routing Logic"}
    D -->|incomingChallenge & isIncomingMode| E["IncomingChallengeScreen"]
    D -->|currentChallenge exists| F["ChallengeCard"]
    D -->|else| G["Lobby"]
```

### File Utama

| File | Fungsi |
|---|---|
| [page.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/page.tsx) | Entry point, membaca `?challenge=` URL param |
| [useGame.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/hooks/useGame.ts) | Core game logic hook (367 lines) |
| [Lobby.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/components/Lobby.tsx) | Selection screen (mode → category → difficulty) |
| [ChallengeCard.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/components/ChallengeCard.tsx) | Challenge display + action buttons |
| [IncomingChallengeScreen.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/components/screens/IncomingChallengeScreen.tsx) | Screen khusus penerima challenge (via deep link) |
| [queries.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/lib/queries.ts) | Supabase queries (CRUD challenges & profiles) |
| [types.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/lib/types.ts) | TypeScript types (`ChallengeSession`, `AuthResponse`) |
| [constants.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/lib/constants.ts) | UI labels, XP values, deep link base URL |

---

## 🪞 SOLO Mode (Self-Roast)

### Deskripsi
Player bermain sendiri tanpa interaksi sosial. Tantangan (Truth/Dare) di-post langsung ke Farcaster feed tanpa membuat session di database.

### Workflow Diagram

```mermaid
flowchart TD
    Start["🪞 User pilih SOLO Mode"] --> Lobby["Lobby: Pilih Category & Difficulty"]
    Lobby --> Fetch["fetchRandomChallenge(SOLO, difficulty, category)"]
    Fetch --> Card["ChallengeCard ditampilkan"]
    Card --> Type{"Challenge Type?"}

    Type -->|TRUTH| TruthBtn["User klik 'Spill The Truth'"]
    TruthBtn --> TruthInput["Input jawaban di textarea"]
    TruthInput --> TruthSubmit["handleTruthSubmit()"]
    TruthSubmit --> CastTruth["composeCast: post Q&A ke feed"]
    CastTruth --> Success["✅ CHALLENGE CLEARED!"]

    Type -->|DARE| DareBtn["User klik 'Do The Dare'"]
    DareBtn --> DareReq{"requirement?"}
    DareReq -->|swap| OpenUniswap["Open Uniswap"]
    DareReq -->|cast| CastDare["composeCast: post dare ke feed → Success"]
    DareReq -->|follow| OpenWarpcast["Open Warpcast profile"]
    DareReq -->|none| DareSuccess["Langsung Success"]
    OpenUniswap --> Verify["User klik 'Verify My Action'"]
    OpenWarpcast --> Verify
    Verify --> VerifyWait["setTimeout 2s → composeCast → Success"]
    CastDare --> Success
    DareSuccess --> Success

    Success --> PlayAgain["🔄 Play Again → Reset ke Lobby"]
```

### Alur Detail

1. **Lobby** → User pilih mode `SOLO`, category (`DEGEN`/`BUILDER`/`SOCIAL`/`CHAOS`), difficulty (`EASY`/`MEDIUM`/`HARD`)
2. **Fetch** → `fetchRandomChallenge()` query Supabase `content_library` dengan filter `mode.eq.SOLO OR mode.eq.BOTH`
3. **ChallengeCard** → Tampilkan konten challenge
4. **TRUTH path:**
   - Klik "Spill The Truth" → textarea muncul
   - Submit → `sdk.actions.composeCast()` ke Farcaster feed
   - ⚠️ **Tidak ada session yang dibuat di database**
   - ⚠️ **Tidak ada XP yang diberikan secara eksplisit** (hanya tampil "+100 XP" di UI)
5. **DARE path:**
   - Klik "Do The Dare" → aksi berdasarkan `requirement` (swap/cast/follow/none)
   - Jika `swap`/`follow` → buka external URL, lalu user verify manual
   - Verify → `setTimeout(2000ms)` → `composeCast()` → success
   - ⚠️ **`finalizeDareSession()` hanya berjalan jika `mode === "SOCIAL"`**, jadi di SOLO mode **tidak ada dare session yang disimpan**
6. **Success** → Tampilkan "CHALLENGE CLEARED!" dengan tombol "Play Again"

### Key Observations — SOLO Mode

> [!IMPORTANT]
> - **Tidak ada database write** — SOLO mode tidak membuat record di tabel `challenges`
> - **Tidak ada XP tracking** — "+100 XP" hanya tampil di UI, tidak di-update ke `profiles`
> - **Tidak ada history** — game result tidak disimpan sama sekali
> - **`finalizeDareSession()` di-skip** — ada guard `if (mode !== "SOCIAL") return` di line 171

---

## ⚔️ SOCIAL Mode (Chaos Dealer)

### Deskripsi
Player membuat challenge dan mengirim ke teman via deep link. Ada 2 sub-mode: **Truth Showdown** (1v1 truth) dan **Dare Chain** (chain of dares).

### Sub-Mode: Truth Showdown

```mermaid
flowchart TD
    Start["⚔️ User pilih SOCIAL Mode"] --> Lobby["Lobby: Pilih Category & Difficulty"]
    Lobby --> Fetch["fetchRandomChallenge(SOCIAL, difficulty, category)"]
    Fetch --> Card["ChallengeCard: TRUTH type"]
    Card --> TruthBtn["User klik 'Spill The Truth'"]
    TruthBtn --> TruthInput["Input jawaban"]
    TruthInput --> Submit["handleTruthSubmit()"]
    Submit --> CreateSession["createTruthChallenge() → INSERT ke DB"]
    CreateSession --> PendingState["setPendingTruthChallenge(session)"]
    PendingState --> Success["✅ CHALLENGE CLEARED!"]
    Success --> ShareBtn["🎯 Challenge a Friend"]
    ShareBtn --> ComposeCast["composeCast: link deeplink ?challenge=ID"]
    ComposeCast --> FriendOpens["👤 Friend buka link"]

    FriendOpens --> LoadIncoming["loadIncomingChallenge(ID)"]
    LoadIncoming --> FetchSession["fetchChallenge(ID) dari DB"]
    FetchSession --> ValidCheck{"Status valid?"}
    ValidCheck -->|EXPIRED| AlertExpired["❌ Alert: Expired"]
    ValidCheck -->|COMPLETED| AlertDone["❌ Alert: Already done"]
    ValidCheck -->|PENDING| LoadContent["fetchChallengeContentById(content_id)"]
    LoadContent --> IncomingScreen["IncomingChallengeScreen"]
    IncomingScreen --> FriendAnswer["Friend input jawaban"]
    FriendAnswer --> CompleteTruth["completeTruthChallenge(ID, answer)"]
    CompleteTruth --> ComparePost["composeCast: kedua jawaban ditampilkan"]
    ComparePost --> FriendSuccess["✅ Success"]
```

#### DB Flow — Truth Showdown

| Step | Actor | Query Function | Tabel | Operasi |
|---|---|---|---|---|
| 1 | Challenger | `createTruthChallenge()` | `challenges` | INSERT (status: PENDING) |
| 2 | Target | `fetchChallenge()` | `challenges` | SELECT |
| 3 | Target | `fetchChallengeContentById()` | `content_library` | SELECT |
| 4 | Target | `completeTruthChallenge()` | `challenges` | UPDATE (status: COMPLETED, + target answer) |

---

### Sub-Mode: Dare Chain

```mermaid
flowchart TD
    Start["⚔️ User pilih SOCIAL Mode"] --> Lobby["Lobby: Pilih Category & Difficulty"]
    Lobby --> Fetch["fetchRandomChallenge(SOCIAL, difficulty, category)"]
    Fetch --> Card["ChallengeCard: DARE type"]
    Card --> DareBtn["User klik 'Do The Dare'"]
    DareBtn --> DareAction["handleDareAction() → aksi sesuai requirement"]
    DareAction --> Finalize["finalizeDareSession()"]
    Finalize --> CreateRoot["createDareChainEntry() → INSERT (chain_depth: 1)"]
    CreateRoot --> SelfUpdate["UPDATE chain_root_id = own ID"]
    SelfUpdate --> PendingState["setPendingDareChain(session)"]
    PendingState --> Success["✅ CHALLENGE CLEARED!"]
    Success --> ChainBtn["🔗 Pass the Chain"]
    ChainBtn --> ComposeCast["composeCast: deeplink ?challenge=ID"]
    
    ComposeCast --> FriendOpens["👤 Friend buka link"]
    FriendOpens --> LoadIncoming["loadIncomingChallenge(ID)"]
    LoadIncoming --> FetchSession["fetchChallenge(ID)"]
    FetchSession --> NewDare["fetchRandomChallenge(SOCIAL, same_diff, same_cat, DARE)"]
    NewDare --> IncomingScreen["IncomingChallengeScreen: DARE baru"]
    IncomingScreen --> FriendDare["Friend klik 'Do The Dare'"]
    FriendDare --> FriendFinalize["finalizeDareSession() as child"]
    FriendFinalize --> CreateChild["createDareChainEntry(chain_depth+1, parentId, chainRootId)"]
    CreateChild --> FriendSuccess["✅ Success"]
    FriendSuccess --> ContinueChain["🔗 Continue the Chain"]
```

#### DB Flow — Dare Chain

| Step | Actor | Query Function | Tabel | Operasi |
|---|---|---|---|---|
| 1 | Initiator | `createDareChainEntry()` | `challenges` | INSERT (depth: 1, status: COMPLETED) |
| 1b | Initiator | auto-update | `challenges` | UPDATE `chain_root_id` = own ID |
| 2 | Chain member | `fetchChallenge()` | `challenges` | SELECT parent session |
| 3 | Chain member | `fetchRandomChallenge()` | `content_library` | SELECT dare baru |
| 4 | Chain member | `createDareChainEntry()` | `challenges` | INSERT (depth+1, parentId, rootId) |

---

## Perbandingan SOLO vs SOCIAL

| Aspek | 🪞 SOLO | ⚔️ SOCIAL |
|---|---|---|
| **Label UI** | Self-Roast | Chaos Dealer |
| **Database write** | ❌ Tidak ada | ✅ INSERT/UPDATE ke `challenges` |
| **XP tracking** | ❌ Hanya UI | ✅ XP disimpan ke session (50 challenger, 100 target) |
| **Session types** | N/A | `truth_showdown` / `dare_chain` |
| **Deep link sharing** | ❌ | ✅ via `?challenge=ID` |
| **Multi-player** | ❌ | ✅ (challenger → target) |
| **Truth flow** | Jawab → Post ke feed | Jawab → Simpan di DB → Kirim ke teman → Teman jawab → Bandingkan |
| **Dare flow** | Do dare → Post ke feed | Do dare → Simpan chain → Pass ke teman → Teman dapat dare baru |
| **Content source** | `mode.eq.SOLO OR mode.eq.BOTH` | `mode.eq.SOCIAL OR mode.eq.BOTH` |
| **Post-success actions** | "Play Again" saja | "Challenge a Friend" / "Pass the Chain" + "Play Again" |

---

## Data Model — `ChallengeSession`

```mermaid
erDiagram
    CHALLENGES {
        uuid id PK
        string mode "SOLO | SOCIAL"
        string session_type "truth_showdown | dare_chain | null"
        int content_id FK
        string category
        string difficulty
        int challenger_fid
        string challenger_username
        string challenger_answer
        int target_fid
        string target_username
        string target_answer
        uuid chain_root_id FK
        uuid parent_id FK
        int chain_depth
        string status "PENDING | COMPLETED | FAILED | DECLINED | EXPIRED"
        string proof_tx_hash
        int xp_challenger "50"
        int xp_target "100"
        timestamp created_at
        timestamp completed_at
        timestamp expired_at
    }

    CONTENT_LIBRARY {
        int id PK
        string type "TRUTH | DARE"
        string category
        string mode "SOLO | SOCIAL | BOTH"
        string difficulty
        string content
        string requirement "swap | cast | follow | none"
    }

    CHALLENGES }o--|| CONTENT_LIBRARY : "content_id"
    CHALLENGES }o--o| CHALLENGES : "chain_root_id / parent_id"
```

---

## ⚠️ Temuan & Catatan

> [!WARNING]
> ### 1. SOLO Mode Tidak Menyimpan XP
> UI menampilkan "+100 XP added to your profile" di success state, tetapi **tidak ada query yang mengupdate `profiles.total_xp`**. Ini terjadi di kedua mode (SOLO & SOCIAL).

> [!WARNING]
> ### 2. SOLO Mode Tidak Punya History
> Semua aktivitas SOLO hanya di-post ke Farcaster feed. Tidak ada record di database, sehingga player tidak bisa melihat history game sebelumnya.

> [!NOTE]
> ### 3. Dare Verify Menggunakan setTimeout
> `handleVerifyDare()` menggunakan `setTimeout(2000ms)` sebagai simulasi verifikasi. Belum ada verifikasi onchain yang sebenarnya (meskipun UI menampilkan "Verifying Onchain 🔍").

> [!NOTE]
> ### 4. XP Values Hardcoded
> `XP_CHALLENGER = 50`, `XP_TARGET = 100` di constants.ts. Nilai ini disimpan di session record tetapi **tidak secara otomatis ditambahkan ke `profiles.total_xp`** — kemungkinan dihandle oleh Supabase trigger/function yang belum terlihat di codebase `app/`.

> [!NOTE]
> ### 5. Content Filtering
> Challenge di-fetch dengan `mode.eq.{selected_mode} OR mode.eq.BOTH`, artinya konten berlabel `BOTH` bisa muncul di kedua mode.
