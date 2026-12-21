# ♟️ Rob Chess — Technical Architecture & How It Works

This document explains how **Rob Chess** is architected and how each subsystem works. Rob Chess is a Progressive Web App (PWA) built with **Angular 22** (Standalone Components + Signals), **Chess.js**, **Stockfish 19 WASM**, **MQTT over TLS WebSockets**, and an optimized local dataset of **2.12 million puzzles**.

---

## 1. High-Level System Architecture

Rob Chess follows a **100% client-side (Serverless / Static Hosting)** architecture designed for **GitHub Pages** and full **offline** operation via the Angular Service Worker. Reactivity is powered by **Angular Signals** (`signal`, `computed`, `effect`) with `ChangeDetectionStrategy.OnPush`.

```mermaid
flowchart TD
    User["Player (Mobile / Desktop)"] --> App["AppComponent (5-Tab Native Navigation)"]

    subgraph UI["UI Layer (Standalone Components)"]
        App --> TabPlay["🧩 Puzzles (Board + Controls + PuzzleInfo)"]
        App --> TabMatch["⚔️ Match (MatchComponent)"]
        App --> TabAcademy["📚 Learn (AcademyComponent)"]
        App --> TabLevels["🗺️ Levels (PuzzleBrowserComponent)"]
        App --> TabStyles["🎨 Styles (Pieces, Boards, Language)"]
    end

    TabPlay --> Board["BoardComponent (Reusable 8x8 Board)"]
    TabMatch --> Board
    TabAcademy --> Board

    subgraph Services["Core Services Layer (Angular Signals)"]
        GameSvc["GameService (Puzzle Engine + chess.js)"]
        PuzzleSvc["PuzzleService (v2 Sharding + Cache + Prefetch)"]
        StockfishSvc["StockfishService (Web Worker + MultiPV)"]
        PeerSvc["PeerMultiplayerService (MQTT WSS Rooms)"]
        ThemeSvc["ThemeService (6 Comic Art Sets + 10 Boards)"]
        StorageSvc["StorageService (localStorage Persistence)"]
        SoundSvc["SoundService (Web Audio API Synth)"]
        I18nSvc["I18nService (EN / ES / FR / CA)"]
    end

    TabPlay --> GameSvc
    TabPlay --> PuzzleSvc
    TabLevels --> PuzzleSvc
    TabMatch --> StockfishSvc
    TabMatch --> PeerSvc
    Board --> ThemeSvc
    Board --> SoundSvc
    Board --> I18nSvc
    App --> StorageSvc

    subgraph Runtime["Engines, Data & Network"]
        Worker["Web Worker: stockfish-19-lite-single.wasm"]
        PuzzlesDB["public/puzzles_data/ (4,260 v2 batches ~51 KB)"]
        Broker["MQTT WSS Broker (broker.emqx.io:8084)"]
        SW["Angular Service Worker (Offline PWA Cache)"]
    end

    StockfishSvc --> Worker
    PuzzleSvc --> PuzzlesDB
    PeerSvc --> Broker
    SW -. "Caches assets, PNGs, WASM & batches" .-> PuzzlesDB
    SW -. "Caches engine binary offline" .-> Worker
```

### Key Components
- **[AppComponent](src/app/app.component.ts)**: Coordinates the compact top bar (logo, clickable difficulty pill, crowns, coins, help), the native **5-tab bottom navigation bar** (`🧩 Puzzles`, `⚔️ Match`, `📚 Learn`, `🗺️ Levels`, `🎨 Styles`), hash-based deep links (`#/?id=...` and `#/?room=...`), and global rewards.
- **[BoardComponent](src/app/components/board/board.component.ts)**: Reusable 8×8 chessboard operating in two modes:
  - **Puzzle Mode (default)**: bound directly to `GameService`.
  - **External Mode (`externalBoardState`)**: used by `MatchComponent` and `AcademyComponent`, emitting square clicks (`squareClicked`) and rendering multi-color suggestion arrows (`coachArrows`).

---

## 2. Puzzle System & Compact v2 Dataset

To serve **2,128,817 puzzles** with near-zero mobile latency, `public/puzzles_data/` is sharded and compacted via [scripts/optimize_puzzles.js](scripts/optimize_puzzles.js):

- **`structure.json` (v2)**: stores batch counts per difficulty, `shard_size: 100`, `batch_size: 500`, and a global `themes` dictionary of all 74 unique tactical themes.
- **`themes_{level}.json`**: inverted index mapping each tactical theme (e.g., `mateIn2`, `fork`, `smotheredMate`) to the batch indices containing it.
- **`{level}/{shard}/batch_{N}.json`**: each file is **~51 KB** (500 puzzles stored as compact tuples):
  ```json
  ["000rZ", "2kr1b1r/p1p2pp1/... w - - 2 13", "d4e6", "d6h2", 716, [0, 1, 2, 3, 4]]
  ```
  `[id, fen, setupMove, solutionMovesSpaceSeparated, rating, themeIndices]`

```mermaid
sequenceDiagram
    participant U as User
    participant App as AppComponent
    participant PS as PuzzleService
    participant GS as GameService
    participant HTTP as HTTP / Service Worker

    U->>App: Clicks "Next Puzzle"
    App->>PS: getCachedBatch(level, batchIdx)
    alt Batch already cached in memory
        PS-->>App: RAM hit (0 ms, zero-flash transition)
        App->>PS: getNextPuzzleInBatch(level, batchIdx, id, theme)
        PS-->>App: Next decoded Puzzle
    else Needs new batch fetch
        App->>App: isLoading = true
        App->>PS: getBatch(level, nextBatch)
        PS->>HTTP: GET ./puzzles_data/{level}/{shard}/batch_{n}.json (~51 KB)
        HTTP-->>PS: Array of v2 tuples
        PS->>PS: Decodes tuples using structure.themes & stores in batchCache
        PS-->>App: Puzzle ready
    end

    App->>GS: loadPuzzle(puzzle)
    GS->>GS: Resets error count/timers, loads FEN & plays setup move
    GS-->>U: Updates BoardState (signal)

    opt Within last 6 puzzles of batch
        PS-->>HTTP: prefetchNextBatch() in background
    end
```

### Move Validation & Economy (`GameService`)
1. `loadPuzzle()` clears any pending `setTimeout`, resets `_errorCount` to `0`, loads the starting `FEN` into `chess.js`, and executes the opponent's `setup` move (setting the player's board orientation).
2. Clicking a legal destination invokes `attemptMove()` and validates against `solution[solutionIndex]`:
   - **Correct**: increments `solutionIndex` and `streakCounter`, temporarily locks clicks (`_isOpponentMoving = true`), and plays the opponent's reply after 500 ms. Completing the sequence emits `puzzleComplete$`.
   - **Wrong**: flags `_errorSquare` (red shake animation), resets streak, increments error count, and plays error audio.
3. Upon puzzle completion:
   - **Coins**: base reward per difficulty (`10` to `50`), minus `5` per error made on that puzzle.
   - **Crowns**: `+1` per puzzle, `+1` bonus every 10 puzzles solved, and **`+50` batch bonus** only when every puzzle in the current batch is recorded in `storage.solvedIds()`.

---

## 3. Offline Full Chess vs. Stockfish 19 + Live Coach Mode

The **🤖 vs AI (Offline)** mode in [MatchComponent](src/app/components/match/match.component.ts) runs **Stockfish 19 WASM single-thread** (`public/stockfish/stockfish-19-lite-single.wasm`, 1.8 MB) inside a **Web Worker** managed by [StockfishService](src/app/core/services/stockfish.service.ts). Because it is single-threaded, it requires no `SharedArrayBuffer` or COOP/COEP headers — making it 100% compatible with GitHub Pages and offline PWA caching.

```mermaid
sequenceDiagram
    participant U as Player
    participant MC as MatchComponent
    participant SF as StockfishService
    participant W as Web Worker (Stockfish 19 WASM)

    U->>MC: Plays move (e.g. e2 -> e4)
    MC->>MC: Validates via chess.js & rates move against previous suggestions
    MC->>SF: getBestMove(fen, difficulty)
    SF->>W: setoption name MultiPV value 1 + Skill Level + position fen + go
    W-->>SF: bestmove e7e5
    SF-->>MC: AI reply move
    MC->>MC: Applies e7e5 in chess.js & updates board

    opt Coach Mode Enabled (ON)
        MC->>SF: analyzePosition(fen, multiPv=3, depth=11)
        SF->>W: setoption name Skill Level value 20 + MultiPV value 3 + go
        W-->>SF: info multipv 1..3 score cp/mate pv ...
        W-->>SF: bestmove ...
        SF-->>MC: Top 3 CoachSuggestion[] (SAN, eval, tactical reason)
        MC-->>U: Updates Eval Bar + 3 Colored Arrows on the board
    end
```

### Stockfish Difficulty Presets
| Level | Skill Level | Max Depth | Max Time |
| :--- | :---: | :---: | :---: |
| 🌱 Beginner | `0` | `2` | `150 ms` |
| 📈 Intermediate | `5` | `6` | `300 ms` |
| 🔥 Advanced | `10` | `10` | `550 ms` |
| 🎓 Master | `15` | `13` | `850 ms` |
| 🏆 Grandmaster | `20` | `16` | `1200 ms` |

---

## 4. Serverless Online Multiplayer (MQTT over TLS WebSockets)

Because GitHub Pages serves static files only, online multiplayer in [PeerMultiplayerService](src/app/core/services/peer-multiplayer.service.ts) uses **MQTT.js over WSS** (`wss://broker.emqx.io:8084/mqtt`), avoiding WebRTC ICE/NAT/TURN firewall issues across desktop and mobile networks.

```mermaid
sequenceDiagram
    participant H as Host
    participant B as MQTT WSS Broker (topic robchess/v1/room/CODE)
    participant G as Guest

    H->>H: Creates room (generates code e.g. AGKDAU & link #/?room=AGKDAU)
    H->>B: CONNECT + SUBSCRIBE robchess/v1/room/AGKDAU
    H->>H: Status = "Waiting for opponent..."

    G->>G: Opens #/?room=AGKDAU (AppComponent switches to Match tab)
    G->>B: CONNECT + SUBSCRIBE robchess/v1/room/AGKDAU
    G->>B: PUBLISH { sender: G, payload: { type: "hello" } }
    B-->>H: Delivers "hello"

    H->>H: Status = "Connected 🟢"
    H->>B: PUBLISH { sender: H, payload: { type: "start", hostColor, fen } }
    B-->>G: Delivers "start"
    G->>G: Assigns opposite color & Status = "Connected 🟢"

    loop During the match
        H->>B: PUBLISH { type: "move", from, to, promotion } (QoS 1)
        B-->>G: Delivers move -> G validates via chess.js & animates board
        G->>B: PUBLISH { type: "move", from, to, promotion } (QoS 1)
        B-->>H: Delivers move -> H validates via chess.js & animates board
    end
```

- Every envelope carries `sender: clientId` so each browser ignores its own echoed messages.
- All incoming moves are validated locally via `chess.js` before updating board state.
- Supports `move`, `rematch`, `resign`, and `leave` (instant disconnect notification).

---

## 5. 60 FPS Animation & Combat FX Pipeline

All piece movement and capture effects live inside [BoardComponent](src/app/components/board/board.component.ts) via an `effect()` comparing `prevBoard` against `newBoard`, working identically across **Puzzles, vs. Stockfish, Online, and Academy**:

```mermaid
flowchart LR
    State["Change in boardState().fen"] --> Diff["Diff prevBoard vs newBoard"]
    Diff --> Delta["Compute grid delta (Δx%, Δy%) for orientation"]
    Delta --> CheckCap{"Capture or en passant?"}

    CheckCap -- "No (Knight)" --> Knight["anim-knight: parabolic leap + playMove()"]
    CheckCap -- "No (Other piece)" --> Slide["anim-slide: smooth glide + playMove()"]
    CheckCap -- "Yes (Capture)" --> Attack["anim-attack: comic lunge & tilt"]

    Attack --> Burst["capture-burst: SVG starburst + shockwave ring"]
    Attack --> Ghost["captured-ghost: captured piece KO spin & fade"]
    Attack --> Shake["capture-shake: subtle board micro-shake + playCapture()"]
```

---

## 6. Interactive Chess Academy (Theory + Practice)

[AcademyComponent](src/app/components/academy/academy.component.ts) loads **30 curated lessons** from [academy-lessons.ts](src/app/core/data/academy-lessons.ts) (8 Openings, 8 Tactics, 8 Checkmate Patterns, and 6 Endgames), each tagged with a difficulty level (`basic`, `intermediate`, `advanced`), concise theory, and step-by-step guided board practice:

```mermaid
stateDiagram-v2
    [*] --> Catalog: Tab 📚 Learn
    Catalog --> ActiveLesson: Select lesson (filterable by category)
    ActiveLesson --> ValidateMove: Player moves piece on BoardComponent
    ValidateMove --> WrongMove: Move does not match step.playerMove
    WrongMove --> ActiveLesson: Error sound + optional 💡 Hint arrow
    ValidateMove --> OpponentReply: Correct move (with replyMove)
    OpponentReply --> ActiveLesson: Advances stepIndex & shows explanation
    ValidateMove --> Completed: Final step solved
    Completed --> Catalog: Saved in StorageService (+5 👑 & +25 🪙 first time)
```

---

## 7. Customization, Persistence & Offline PWA

### Pieces, Boards & Piece-Type Tooltips
- **[ThemeService](src/app/core/services/theme.service.ts)** manages **6 high-res Comic Art PNG sets** (`public/pieces/{comic,kawaii,gothic,middle-earth,magic-world,retro-kingdom}/`), 4 classic sets (`cburnett`, `merida`, `leipzig`, local `chess24`), and **10 boards** (6 textured thematic boards with frames in pure CSS + 4 classic boards).
- Selecting a Comic Art piece set automatically syncs its matching `recommendedBoardTheme` (which can still be overridden freely).
- Selecting or hovering any piece displays a **floating tooltip with the classic Unicode chess symbol and localized piece name** (`EN`, `ES`, `FR`, `CA`).

### Persistence (`StorageService`)
Progress is persisted in `localStorage` under `rob-chess-*` keys and mirrored in memory with **Angular Signals** (`totalCrowns`, `crownsByLevel`, `solvedIds`, `completedLessons`, `totalCoins`, `soundEnabled`, `randomNext`) to avoid repeated `JSON.parse()` calls during change detection.

### Offline Caching & CI/CD Deployment
- **[ngsw-config.json](ngsw-config.json)**:
  - `app` (`prefetch`): HTML, JS, CSS, and manifest.
  - `assets` (`lazy` with `prefetch` updates): piece PNGs, PWA icons, `og-image.png`, and Stockfish 19 binaries (`/stockfish/*.js` and `*.wasm`).
  - `puzzle-data` (`performance`, up to 1,000 batches / 30 days): caches visited 51 KB puzzle batches for offline solving.
- **[.github/workflows/deploy.yml](.github/workflows/deploy.yml)**: every push to `main` builds on **Node 22** (`npm install` → `npm run deploy`) and deploys the `docs/` artifact to **`https://robfeb.github.io/RobChess/`**.
