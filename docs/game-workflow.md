# 🎮 Game Workflow Analysis — SOLO Mode & SOCIAL Mode

Analisis lengkap workflow game BareIt Mini App berdasarkan codebase di direktori `app/`.

> **Last Updated:** 2026-03-26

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
| [useGame.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/hooks/useGame.ts) | Core game logic hook |
| [Lobby.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/components/Lobby.tsx) | Selection screen (mode → category → difficulty) |
| [ChallengeCard.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/components/ChallengeCard.tsx) | Challenge display + action buttons + mode badge |
| [IncomingChallengeScreen.tsx](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/components/screens/IncomingChallengeScreen.tsx) | Screen khusus penerima challenge (via deep link) |
| [queries.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/lib/queries.ts) | Supabase queries (CRUD challenges & profiles) |
| [types.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/lib/types.ts) | TypeScript types (`ChallengeSession`, `AuthResponse`) |
| [constants.ts](file:///Users/macbookpro/Project/Web3/mini-app/bareit-miniapp/app/lib/constants.ts) | UI labels, XP values, deep link base URL |

---

## 🪞 SOLO Mode (Self-Roast)

### Deskripsi
Player bermain sendiri. Tantangan (Truth/Dare) di-post ke Farcaster feed, dan session disimpan ke database sebagai `solo_play`. XP otomatis di-update ke profil via database trigger.

### Workflow Diagram

```mermaid
flowchart TD
    Start["🪞 User pilih SOLO Mode"] --> Lobby["Lobby: Pilih Category & Difficulty"]
    Lobby --> Fetch["fetchRandomChallenge(SOLO, difficulty, category)"]
    Fetch --> Card["ChallengeCard ditampilkan (badge: Self-Roast)"]
    Card --> Type{"Challenge Type?"}

    Type -->|TRUTH| TruthBtn["User klik 'Spill The Truth'"]
    TruthBtn --> TruthInput["Input jawaban di textarea"]
    TruthInput --> TruthSubmit["handleTruthSubmit()"]
    TruthSubmit --> SoloSessionT["createSoloSession() → INSERT ke DB"]
    SoloSessionT --> CastTruth["composeCast: post Q&A ke feed"]
    CastTruth --> Success["✅ CHALLENGE CLEARED! (+100 XP)"]

    Type -->|DARE| DareBtn["User klik 'Do The Dare'"]
    DareBtn --> DareReq{"requirement?"}
    DareReq -->|swap| OpenUniswap["Open Uniswap"]
    DareReq -->|cast| CastDare["composeCast: post dare → finalizeDareSession()"]
    DareReq -->|follow| OpenWarpcast["Open Warpcast profile"]
    DareReq -->|none| DareFinalize["finalizeDareSession()"]
    OpenUniswap --> Verify["User klik 'Verify My Action'"]
    OpenWarpcast --> Verify
    Verify --> VerifyWait["setTimeout 2s → finalizeDareSession() → composeCast"]
    CastDare --> Success
    DareFinalize --> Success
    VerifyWait --> Success
 ch
    Success --> PlayAgain["🔄 Play Again → Reset ke Lobby"]
```

### Alur Detail

1. **Lobby** → User pilih mode `SOLO`, category (`DEGEN`/`BUILDER`/`SOCIAL`/`CHAOS`), difficulty (`EASY`/`MEDIUM`/`HARD`)
2. **Fetch** → `fetchRandomChallenge()` query Supabase `content_library` dengan filter `mode.eq.SOLO OR mode.eq.BOTH`
3. **ChallengeCard** → Tampilkan konten challenge dengan badge "🪞 Self-Roast"
4. **TRUTH path:**
   - Klik "Spill The Truth" → textarea muncul
   - Submit → `createSoloSession()` INSERT ke DB (mode: 'SOLO', session_type: 'solo_play', status: 'COMPLETED')
   - → `sdk.actions.composeCast()` post ke feed
   - → Trigger `handle_challenge_xp` auto-update `profiles.total_xp` (+100 XP)
   - Button text: "Submit & Post to Feed"
5. **DARE path:**
   - Klik "Do The Dare" → aksi berdasarkan `requirement` (swap/cast/follow/none)
   - `finalizeDareSession()` → jika `mode === "SOLO"`: panggil `createSoloSession()` INSERT ke DB
   - → Trigger `handle_challenge_xp` auto-update `profiles.total_xp` (+100 XP)
   - Jika `swap`/`follow` → buka external URL, verify → `setTimeout(2000ms)` (simulasi, belum onchain)
6. **Success** → Tampilkan "CHALLENGE CLEARED!" dengan tombol "Play Again"

---

## ⚔️ SOCIAL Mode (Chaos Dealer)

### Deskripsi
Player membuat challenge dan mengirim ke teman via deep link. Ada 2 sub-mode: **Truth Showdown** (1v1 truth) dan **Dare Chain** (chain of dares). XP juga otomatis di-update ke profil via database trigger.

### Sub-Mode: Truth Showdown

```mermaid
flowchart TD
    Start["⚔️ User pilih SOCIAL Mode"] --> Lobby["Lobby: Pilih Category & Difficulty"]
    Lobby --> Fetch["fetchRandomChallenge(SOCIAL, difficulty, category)"]
    Fetch --> Card["ChallengeCard: TRUTH type (badge: Chaos Dealer)"]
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
    CompleteTruth --> TriggerXP["Trigger: +50 XP challenger, +100 XP target"]
    TriggerXP --> ComparePost["composeCast: kedua jawaban ditampilkan"]
    ComparePost --> FriendSuccess["✅ Success"]
```

#### DB Flow — Truth Showdown

| Step | Actor | Query Function | Tabel | Operasi |
|---|---|---|---|---|
| 1 | Challenger | `createTruthChallenge()` | `challenges` | INSERT (status: PENDING) |
| 2 | Target | `fetchChallenge()` | `challenges` | SELECT |
| 3 | Target | `fetchChallengeContentById()` | `content_library` | SELECT |
| 4 | Target | `completeTruthChallenge()` | `challenges` | UPDATE (status: COMPLETED, + target answer) |
| 5 | Auto | `handle_challenge_xp` trigger | `profiles` | UPSERT (+50 XP challenger, +100 XP target) |

---

### Sub-Mode: Dare Chain

```mermaid
flowchart TD
    Start["⚔️ User pilih SOCIAL Mode"] --> Lobby["Lobby: Pilih Category & Difficulty"]
    Lobby --> Fetch["fetchRandomChallenge(SOCIAL, difficulty, category)"]
    Fetch --> Card["ChallengeCard: DARE type (badge: Chaos Dealer)"]
    Card --> DareBtn["User klik 'Do The Dare'"]
    DareBtn --> DareAction["handleDareAction() → aksi sesuai requirement"]
    DareAction --> Finalize["finalizeDareSession()"]
    Finalize --> CreateRoot["createDareChainEntry() → INSERT (chain_depth: 1)"]
    CreateRoot --> TriggerXP["Trigger: +50 XP challenger"]
    TriggerXP --> SelfUpdate["UPDATE chain_root_id = own ID"]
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
    CreateChild --> ChildTriggerXP["Trigger: +50 XP chain member"]
    ChildTriggerXP --> FriendSuccess["✅ Success"]
    FriendSuccess --> ContinueChain["🔗 Continue the Chain"]
```

#### DB Flow — Dare Chain

| Step | Actor | Query Function | Tabel | Operasi |
|---|---|---|---|---|
| 1 | Initiator | `createDareChainEntry()` | `challenges` | INSERT (depth: 1, status: COMPLETED) |
| 1b | Auto | `handle_challenge_xp` trigger | `profiles` | UPSERT (+50 XP) |
| 1c | Initiator | auto-update | `challenges` | UPDATE `chain_root_id` = own ID |
| 2 | Chain member | `fetchChallenge()` | `challenges` | SELECT parent session |
| 3 | Chain member | `fetchRandomChallenge()` | `content_library` | SELECT dare baru |
| 4 | Chain member | `createDareChainEntry()` | `challenges` | INSERT (depth+1, parentId, rootId) |
| 4b | Auto | `handle_challenge_xp` trigger | `profiles` | UPSERT (+50 XP) |

---

## Perbandingan SOLO vs SOCIAL

| Aspek | 🪞 SOLO | ⚔️ SOCIAL |
|---|---|---|
| **Label UI** | Self-Roast | Chaos Dealer |
| **Mode Badge** | Abu-abu (🪞 Self-Roast) | Ungu (⚔️ Chaos Dealer) |
| **Database write** | ✅ `createSoloSession()` → `challenges` | ✅ `createTruthChallenge()` / `createDareChainEntry()` → `challenges` |
| **XP tracking** | ✅ 100 XP per completion (via trigger) | ✅ 50 XP challenger + 100 XP target (via trigger) |
| **Session types** | `solo_play` | `truth_showdown` / `dare_chain` |
| **Deep link sharing** | ❌ | ✅ via `?challenge=ID` |
| **Multi-player** | ❌ | ✅ (challenger → target) |
| **Truth flow** | Jawab → Simpan ke DB → Post ke feed | Jawab → Simpan di DB → Kirim ke teman → Teman jawab → Bandingkan |
| **Dare flow** | Do dare → Simpan ke DB → Post ke feed | Do dare → Simpan chain → Pass ke teman → Teman dapat dare baru |
| **Content source** | `mode.eq.SOLO OR mode.eq.BOTH` | `mode.eq.SOCIAL OR mode.eq.BOTH` |
| **Button text** | "Submit & Post to Feed" | "Submit & Challenge Friend" |
| **Social hint** | — | "⚔️ Your answer will be sent to a friend..." / "🔗 Complete this dare to start a chain" |
| **Post-success actions** | "Play Again" saja | "Challenge a Friend" / "Pass the Chain" + "Play Again" |

---

## Data Model — `ChallengeSession`

```mermaid
erDiagram
    PROFILES {
        bigint fid PK
        string username
        string display_name
        string pfp_url
        string wallet_address
        int total_xp "auto-updated by trigger"
        int streak_count
        timestamp last_active
        timestamp created_at
    }

    CHALLENGES {
        uuid id PK
        string mode "SOLO | SOCIAL"
        string session_type "solo_play | truth_showdown | dare_chain"
        int content_id FK
        string category
        string difficulty
        int challenger_fid FK
        string challenger_username
        string challenger_answer
        int target_fid FK
        string target_username
        string target_answer
        uuid chain_root_id FK
        uuid parent_id FK
        int chain_depth
        string status "PENDING | COMPLETED | FAILED | DECLINED | EXPIRED"
        string proof_tx_hash
        int xp_challenger "default: 50"
        int xp_target "default: 100"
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
    CHALLENGES }o--o| PROFILES : "challenger_fid"
    CHALLENGES }o--o| PROFILES : "target_fid"
```

---

## Database Triggers & Functions

| Name | Type | Target | Deskripsi |
|---|---|---|---|
| `get_random_content()` | Function | `content_library` | Fetch challenge acak berdasarkan mode & difficulty |
| `handle_challenge_xp()` | Function | `challenges` → `profiles` | Auto-UPSERT `profiles.total_xp` saat challenge COMPLETED |
| `trigger_award_challenge_xp` | Trigger | `AFTER INSERT OR UPDATE ON challenges` | Menjalankan `handle_challenge_xp()` per row |

---

## ⚠️ Catatan yang Masih Pending

> [!NOTE]
> ### 1. Dare Verify Masih Simulasi
> `handleVerifyDare()` menggunakan `setTimeout(2000ms)`. Belum ada verifikasi onchain (menunggu smart contract). Kolom `proof_tx_hash` sudah tersedia di DB.

> [!NOTE]
> ### 2. XP Values Hardcoded
> `XP_CHALLENGER = 50`, `XP_TARGET = 100` di `constants.ts`. Untuk SOLO mode, player mendapat `XP_TARGET (100)` sebagai reward karena menyelesaikan sendiri.

> [!NOTE]
> ### 3. Content Filtering
> Challenge di-fetch dengan `mode.eq.{selected_mode} OR mode.eq.BOTH`, artinya konten berlabel `BOTH` (7 dari 15 entries) bisa muncul di kedua mode.
