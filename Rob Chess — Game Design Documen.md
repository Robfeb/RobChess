# ♟️ Rob Chess — Game Design Document (GDD)

> **Document status:** Current product definition (live production build at [https://robfeb.github.io/RobChess/](https://robfeb.github.io/RobChess/))  
> **Spanish version:** [GDD.md](GDD.md)  
> **Related technical docs:** [README.md](README.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [Architecture_en.md](Architecture_en.md)

---

## 1. Overview & Product Vision

| Field | Definition |
| :--- | :--- |
| **Title** | Rob Chess |
| **Genre** | Tactical chess puzzles, interactive training, AI matches, and casual multiplayer |
| **Platform** | Installable Progressive Web App (PWA) — mobile web (iOS / Android), tablet, and desktop |
| **Hosting / Distribution** | GitHub Pages (static, serverless) — `https://robfeb.github.io/RobChess/` |
| **Access model** | 100% free, no account required, no ads, no in-app purchases |
| **Languages** | English (`EN`), Spanish (`ES`), French (`FR`), Catalan (`CA`) |
| **Connectivity** | **Offline-First** (cached puzzles, Academy, and Stockfish 19 work without internet); network only needed for Online rooms and first-time fetches of new puzzle batches or remote classic piece sets |
| **Core stack** | Angular 22 (Signals, Standalone), `chess.js`, Stockfish 19 WASM, MQTT.js (WSS), Web Audio API |

### Value Proposition
**Rob Chess** turns classic chess practice into a **modern, visually expressive, fast-loading game on every screen size**. It combines a massive dataset of over **2.12 million tactical puzzles** with **full offline games against Stockfish 19**, a **live Coach Mode**, an **interactive 30-lesson Academy**, **instant invite-link multiplayer rooms**, and **6 custom Comic Art piece sets** featuring crisp 60 FPS combat animations.

### Target Audience
- **Beginners:** learn openings, checkmate patterns, and tactical motifs via the guided Academy, piece-type tooltips, legal-move indicators, and Coach Mode.
- **Club / intermediate players:** train daily calculation with theme-filtered puzzles and AI games with immediate move-quality feedback.
- **Advanced players:** grind *Master* and *Grandmaster* puzzle batches, challenge Stockfish 19 (Skill Level 20), or play friends online.

---

## 2. Design Pillars

1. **Board-First:** the 8×8 board is always the visual anchor. On mobile portrait and landscape, secondary menus collapse or live in dedicated tabs so the full board fits cleanly without scrolling.
2. **Comic Art Identity:** rather than flat traditional chess visuals, Rob Chess delivers 6 vibrant illustrated universes, textured CSS boards with frames, and comic-book impact effects on captures.
3. **Offline-First & Instant Load:** 51 KB puzzle batches, local Comic Art PNGs, and the Stockfish 19 WASM engine are cached locally via Service Worker.
4. **Learn by Playing:** players are never stuck — visual hints, real-time Coach Mode, step-by-step lesson explanations, and piece-type tooltips keep the flow accessible.
5. **Zero Friction:** no sign-ups or passwords; opening the app or a `#/?room=CODE` invite link puts you right into play.

---

## 3. Core Game Loop

```mermaid
flowchart LR
    A["Choose activity\n(Puzzles / Match / Learn / Levels)"] --> B["Play on 8x8 board\n(60 FPS animations + audio + tooltips)"]
    B --> C["Instant feedback\n(hit, error, check, Coach eval or explanation)"]
    C --> D["Rewards & progress\n(Crowns 👑, Coins 🪙, Streak 🔥, History)"]
    D --> E["Customize experience\n(Comic Art sets, Boards, 8-bit Music)"]
    E --> A
```

---

## 4. Game Modes & Main Screens

The app uses a **native-app-style bottom navigation bar** with **5 tabs** (rendered as a centered floating dock on desktop):

| Tab | Component | Purpose |
| :--- | :--- | :--- |
| **🧩 Puzzles** | `AppComponent` + `BoardComponent` + `ControlsComponent` + `PuzzleInfoComponent` | Fast tactical puzzle solving with the board front and center. |
| **⚔️ Match** | `MatchComponent` | Full chess matches **vs. Stockfish 19 (Offline)** and **Online via invite link (MQTT WSS)**, with optional **Coach Mode**. |
| **📚 Learn** | `AcademyComponent` | Interactive Chess Academy with **30 lessons** (theory + guided practice). |
| **🗺️ Levels** | `PuzzleBrowserComponent` | Dedicated browser filtered by difficulty, tactical theme, batch, and solved status. |
| **🎨 Styles** | Built-in view inside `AppComponent` | Visual piece-set picker, 2×2 board-theme picker, language selector, and gameplay/audio toggles. |

---

### 4.1 🧩 Tactical Puzzles Mode

- **Dataset:** **2,128,817 puzzles** (sourced from the Lichess Open Puzzle Database, CC0), split across **5 difficulties** and compacted into **4,260 batches of 500 puzzles** (~51 KB/batch, v2 format in `public/puzzles_data/`):

| Difficulty | Approximate Elo | Batches (500 puzzles/batch) | Indicator Color | Base Reward (Coins) |
| :--- | :---: | :---: | :---: | :---: |
| 🌱 **Beginner** | ~400–1000 | 1,569 | Green (`#4caf50`) | `10 🪙` |
| 📈 **Intermediate** | ~1000–1400 | 1,211 | Blue (`#2196f3`) | `20 🪙` |
| 🔥 **Advanced** | ~1400–1800 | 997 | Purple (`#9c27b0`) | `30 🪙` |
| 🎓 **Master** | ~1800–2200 | 384 | Orange (`#ff9800`) | `40 🪙` |
| 🏆 **Grandmaster** | 2200+ | 99 | Red (`#f44336`) | `50 🪙` |

- **74 indexed tactical themes:** includes `mateIn1`–`mateIn5`, `fork`, `pin`, `skewer`, `discoveredAttack`, `doubleCheck`, `deflection`, `attraction`, `sacrifice`, `smotheredMate`, `backRankMate`, `arabianMate`, `anastasiaMate`, `bodenMate`, `zugzwang`, `enPassant`, `underPromotion`, specific endgames, and more.
- **Turn flow:** loading a puzzle automatically executes the opponent's `setup` move and orients the board for the player. After each correct move, clicks are briefly locked while the opponent replies after 500 ms.
- **Navigation:**
  - **Sequential (default):** advances in order inside the current batch (jumping to the next matching batch when a theme filter is active).
  - **Random (toggleable):** pulls a random puzzle from the active level and theme filter.
  - **Keyboard shortcut:** press `Enter` to jump to the next puzzle.
  - **Smart prefetching:** when ≤6 puzzles remain in the batch, the next batch is fetched in the background for **0 ms** transitions.
- **Controls:** `💡 Hint` (animated dashed yellow arrow), `🔄 Retry`, `📤 Share` (native share sheet or clipboard toast), and `Next Puzzle ⏭️`.
- **Completion overlay:** displays earned crowns and coins along with quick *Next Puzzle* and *Retry* actions.
- **Info panel:** `⚡` rating, external `Lichess` link, batch progress bar, up to 5 clickable theme chips (apply filter), error/streak counters, and prior-attempt history for replayed puzzles.
- **Deep links:** `#/?id={level}_{batchIndex}_{puzzleId}` (plus optional `&theme=...`).

---

### 4.2 ⚔️ Match Mode (Offline AI + Serverless Online)

Reuses `BoardComponent` with full rules enforcement via `chess.js`, a **pawn promotion picker modal** (styled with the active piece set), SAN move history, and detection for **checkmate**, **draws** (stalemate, repetition, insufficient material, 50-move rule), **resignation**, and **rematches**.

#### A. Play vs. AI — Stockfish 19 WASM (100% Offline)
- Runs `stockfish-19-lite-single.wasm` (`1.8 MB`) inside a **Web Worker** (no `SharedArrayBuffer` required, fully compatible with GitHub Pages).
- If Web Workers/WASM are unavailable, falls back to a **lightweight TypeScript heuristic engine** (captures, material balance, center control, checks, and mate-in-1).
- Side selection (`White` / `Black`), **Undo** (reverts both player and AI moves), and **5 difficulty presets**:

| Level | `Skill Level` | Max Depth | Max Time |
| :--- | :---: | :---: | :---: |
| 🌱 Beginner | `0` | `2` | `150 ms` |
| 📈 Intermediate | `5` | `6` | `300 ms` |
| 🔥 Advanced | `10` | `10` | `550 ms` |
| 🎓 Master | `15` | `13` | `850 ms` |
| 🏆 Grandmaster | `20` | `16` | `1200 ms` |

#### B. Serverless Online Multiplayer (MQTT over TLS WebSockets)
- Runs without a custom backend over `wss://broker.emqx.io:8084/mqtt` (topic `robchess/v1/room/{CODE}`, QoS 1), avoiding WebRTC ICE/NAT/Brave issues.
- **Room creation:** the host picks `White` or `Black`, receives a 6-character code (e.g., `AGKDAU`), and shares **`#/?room=AGKDAU`**.
- **Auto-join:** opening the invite link routes directly to **⚔️ Match → Online P2P** and completes the `hello` → `start` handshake automatically.
- **Basic integrity:** each client ignores its own `sender` ID to avoid echoes and validates every incoming move locally via `chess.js`.
- **Room actions:** live connection status dot (amber/green), copy invite link, `Rematch`, `Resign`, and `Leave` (notifies the opponent of disconnection).

#### C. 🎓 Live Coach Mode (AI & Local Online P2P)
Available in both **vs. Stockfish 19** and **Online P2P** matches (runs locally via `MultiPV = 3`, `Skill Level = 20`, depth 11 / 420 ms):
- **Evaluation bar** below the board (`-6.0` to `+6.0` or `+M#`).
- **Top 3 suggested moves** drawn as color-coded arrows on the board:
  - 🥇 **Green (`#22c55e`)**: best move.
  - 🥈 **Blue (`#38bdf8`)**: strong alternative.
  - 🥉 **Purple (`#a855f7`)**: third candidate.
- **Clickable move list** showing SAN notation, evaluation score, and a short tactical/positional tag (*Forces mate!*, *Gives check*, *Wins material*, *King safety*, *Controls center*, *Develops piece*, *Strong positional move*).
- **Post-move feedback:** *Best move!*, *Strong move*, or *Inaccuracy — better was {SAN}*.

---

### 4.3 📚 Interactive Chess Academy (Theory + Practice)

A catalog of **30 offline guided lessons** in `src/app/core/data/academy-lessons.ts` (100% validated with `chess.js`), featuring category filters, an overall completion badge (`X / 30`), and difficulty tags (`🌱 Beginner`, `📈 Intermediate`, `🔥 Advanced`):

| Category | Lessons | Included Topics |
| :--- | :---: | :--- |
| **🚀 Openings** | **8** | Italian Game, Queen’s Gambit, Sicilian Defense, Ruy Lopez (Spanish), London System, French Defense, Caro-Kann Defense, and Scotch Game |
| **⚔️ Tactics** | **8** | Knight Fork (King+Queen), Royal Fork (King+Rook), Absolute Pin, Skewer Attack, Discovered Attack, Deadly Double Check, Deflection, and Removing the Defender |
| **👑 Checkmates** | **8** | Back-Rank Mate, Smothered Mate, Kiss of Death Mate, Ladder Mate, Scholar’s Mate, Arabian Mate, Anastasia’s Mate, and Boden’s Mate |
| **🏁 Endgames** | **6** | Pawn Promotion with King Support, Queen & King Checkmate, King Opposition, Rook & King Checkmate, Outside Passed Pawn, and Stalemate Save (Draw) |

- **Lesson flow:** concise theory card + step-by-step interactive moves with automatic opponent replies, post-move explanations, `💡 Hint` (green arrow), and `🔄 Retry`.
- **Reward:** **`+5 👑`** and **`+25 🪙`** on first completion of each lesson.
- **Mobile-first layout:** on compact screens, active coaching instructions (`🎯 Step...`) appear **above the board** so the task and full position stay visible without scrolling.

---

### 4.4 🗺️ Dedicated Levels & Puzzle Explorer

A full screen for picking exactly what to play:
- **5 difficulty cards** displaying Elo ranges, earned crowns, and localized descriptions across all 4 languages.
- **Combinable filters:**
  - Tactical theme (automatically jumps to the first batch containing that theme if the current batch has none).
  - Batch selector (`◀` / `▶` buttons + dropdown, showing up to 200 batches in the dropdown).
  - Status: **All** / **Unsolved** / **Solved**.
- **Paginated puzzle grid** (24 puzzles/page) showing batch number, rating, up to 3 theme tags, move count, and status (`✓ Solved` / `▶ Play`). Clicking any card opens it directly in **🧩 Puzzles**.

---

## 5. Controls, Visual Feedback & Rules

- **Current input method:** **click / tap** origin and destination squares (with quick re-selection of your own pieces).
- **On-board indicators:**
  - Selected-square highlight + **tactile piece lift** (`scale(1.07)` + deeper shadow).
  - **Legal-move dots** (toggleable in Styles) and **capture rings** on enemy-occupied squares.
  - **Last-move highlight** (from & to squares).
  - **Radial red check glow** behind the checked king.
  - **Red shake animation** on wrong moves (puzzles).
  - **Contrast-aware coordinates** (dark text on light squares, light text on dark squares).
  - **Floating piece-type tooltip** on select/hover (plus a top-bar active-piece pill) showing the classic Unicode glyph and localized piece name (`♔ King`, `♗ Bishop`, `♘ Knight`, etc.) so stylized artwork stays unmistakably clear.
- **Onboarding & help:**
  - Automatic **6-step welcome tutorial** (`TutorialComponent`) on first launch.
  - **Help & Legend modal** (`HelpComponent`) available from the `❓` header button.

---

## 6. Economy, Progression & Persistence

All progress is stored locally (`localStorage`) and mirrored reactively in memory with **Angular Signals**.

| Event | Reward / Effect |
| :--- | :--- |
| Solve a puzzle with no errors | `+1 👑` (for that level) + full base `🪙` reward (`10`–`50` by difficulty) |
| Solve a puzzle with errors | `+1 👑` + `max(0, base − errors × 5)` coins |
| Every 10 puzzles solved (global) | `+1 👑` bonus crown |
| Complete **every** puzzle in a batch (500) | **`+50 👑`** bonus (once per batch) |
| Complete an Academy lesson (first time) | **`+5 👑`** + **`+25 🪙`** |
| Correct puzzle move | Streak (`🔥`) +1 |
| Wrong puzzle move | Streak (`🔥`) resets to `0`; session error count +1 |

- **Play history:** records each puzzle's latest attempt (`id`, `errors`, `date`) to show *"Previous errors"* on replays.
- **Storage keys:** `rob-chess-solved`, `rob-chess-plays`, `rob-chess-crowns`, `rob-chess-batches-{level}`, `rob-chess-solved-count`, `rob-chess-coins`, `rob-chess-lessons`, `rob-chess-lang`, `rob-chess-board-theme`, `rob-chess-piece-set`, `rob-chess-dark-mode`, `rob-chess-sound-enabled`, `rob-chess-music-enabled`, `rob-chess-random-next`, `rob-chess-tutorial-seen`.
- **Note:** all piece sets and board themes are currently **free**. Coins serve as a reward score ready for a future cosmetics/unlocks shop.

---

## 7. Art Direction, UI/UX & Customization

### 7.1 Branding & Visual Identity
- **Logo / Crest:** **Comic Art** emblem featuring a crowned rook and ivory-and-gold knight over an indigo shield (`public/logo.png`).
- **PWA & Social Unfurling:** 8 icon sizes (`72×72`–`512×512`), multi-size `favicon.ico` (`32`/`64`), standalone `manifest.webmanifest`, and a `1200×630` social preview card (`public/og-image.png`) with absolute Open Graph and Twitter Card tags.
- **UI Themes:** Dark Mode (default, `#0f1015` background with subtle ambient radial lighting) and Light Mode (`light-mode`).

### 7.2 Piece Sets (10 total — all free)
| Set | Category | Format / Path | Visual Style | Matching Board |
| :--- | :--- | :--- | :--- | :--- |
| 💥 **Comic Art** | Modern | 256×256 PNG (`public/pieces/comic/`) | Bold ink & cel-shading; ivory/gold/blue vs. obsidian/silver/crimson | Comic Pop |
| 🌸 **Kawaii** | Modern | 256×256 PNG (`public/pieces/kawaii/`) | Pastel chibi style with unicorns, tiny crowns, and rosy cheeks | Kawaii |
| 🦇 **Gothic** | Modern | 256×256 PNG (`public/pieces/gothic/`) | Cathedral arches, ruby gems, and gargoyle knights | Gothic |
| 💍 **Middle-Earth** | Modern | 256×256 PNG (`public/pieces/middle-earth/`) | Epic fantasy: winged crown & white tree vs. flaming eye & spiked helms | Middle-Earth |
| ⚡ **Magic World** | Modern | 256×256 PNG (`public/pieces/magic-world/`) | Wizarding academy (owl, hippogriff, potion) vs. dark arts (serpent, cauldron) | Magic World |
| 🍄 **Retro Kingdom** | Modern | 256×256 PNG (`public/pieces/retro-kingdom/`) | Colorful arcade platformer: mushroom, dino & castle vs. lava fortress | Retro Kingdom |
| **Cburnett** | Classic | External SVG (Wikimedia) | Standard classic chess set | — |
| **Merida** | Classic | External SVG (Lichess) | Classic tournament style | — |
| **Leipzig** | Classic | External SVG (Lichess) | Traditional geometric style | — |
| **Chess24** | Classic | Local PNG (`public/pieces/chess24/`) | Clean classic set extracted from base64 for lighter CSS & offline play | — |

### 7.3 Board Themes (10 total — pure CSS + subtle patterns)
- **6 Textured Thematic Boards with frames** (auto-synced when selecting their matching Comic Art set):
  - **💥 Comic Pop:** cream & steel blue with subtle halftone dots and ink/gold frame.
  - **🌸 Kawaii:** glossy pastel candy finish, extra-rounded corners, and pink/gold frame.
  - **🦇 Gothic:** carved mineral stone bevels with wrought-iron/aged-gold frame.
  - **💍 Middle-Earth:** antique parchment/oak texture with noble wood/gold frame.
  - **⚡ Magic World:** enchanted stone with subtle starlight sparkles and gold frame.
  - **🍄 Retro Kingdom:** beveled arcade tile relief with classic blue/gold frame.
- **4 Classic Boards:** `Classic` (wood grain), `Ocean`, `Emerald`, and `Wood`.

### 7.4 Responsive Layout
- **Desktop (`≥768px`, height `>540px`):** full board on the left, controls/info on the right, full header visible, centered floating 5-tab bottom dock.
- **Mobile Portrait (`≤640px`, e.g., iPhone 12):** full top header **hidden by default** behind a sleek 1-line bar (mini-logo, active level, quick music toggle `🎵/🔇`, and `☰` menu toggle). Fixed 5-tab bottom bar respecting `env(safe-area-inset-bottom)`.
- **Mobile Landscape (`orientation: landscape`, height `≤540px`, e.g., iPhone SE `667×375`):** 2-column layout with full un-scrolled board on the left and independently scrollable controls/info on the right.

---

## 8. Animations, Combat FX & Audio

### 60 FPS Animations (`BoardComponent`)
Active automatically across all modes (Puzzles, AI, Online, and Academy):
- **Glide (`anim-slide`, 0.28s):** smooth origin → destination travel with lift and dynamic shadow.
- **Knight leap (`anim-knight`, 0.32s):** parabolic arc with mid-air tilt.
- **Attack / Capture (`anim-attack`, 0.40s):** lunging impact with flash, tilt, and elastic settle (supports *en passant*).
- **Death / KO (`captured-ghost`, 0.48s):** captured piece flashes on impact, tumbles back spinning, and fades out.
- **Comic burst (`capture-burst` + `capture-shake`):** SVG starburst, expanding golden/crimson shockwave ring, and subtle board micro-shake (0.20s).

### Procedural Audio (Web Audio API — 0 MP3s)
- **Sound FX (toggle in Styles):**
  - `playMove()`: crisp tactile piece tap (triangle wave 280 → 130 Hz).
  - `playCapture()`: low impact thump + sharp comic snap.
  - `playWin()`: ascending success chime (`C5 → E5`).
  - `playFail()`: descending error buzz (`A3 → A2`).
- **8-Bit Relax Music (toggle in top bar and Styles, off by default):**
  - Warm *lo-fi chiptune* arpeggio through a low-pass filter (`1150 Hz`), cycling `Cmaj7 → Am7 → Fmaj7 → G6` at ~76 BPM (soft square melody + triangle bass).
  - Automatically pauses when the tab/app is backgrounded (`visibilitychange`).

---

## 9. Security, Privacy & Licensing

- **Privacy:** zero third-party analytics, zero tracking cookies, and zero server-side storage — all user progress stays in the browser.
- **Data integrity:** remote multiplayer moves (MQTT) are validated locally via `chess.js`. The codebase avoids `innerHTML`, `eval()`, and `bypassSecurityTrust*`.
- **Dependency hygiene:** `npm audit` reports `0` vulnerabilities after migrating to Angular 22 and Vitest.
- **Licenses:** app source under **Apache 2.0** (`LICENSE`), Stockfish 19 under **GPLv3**, Lichess puzzle data under **CC0**, `chess.js` (**BSD-2-Clause**), `mqtt` (**MIT**), Angular (**MIT**).

---

## 10. Known Limitations & Suggested Roadmap

### Current Limitations
- Pieces move via **click/tap** only (no *drag & drop* yet, although the tutorial text still mentions dragging).
- The 3 remote classic piece sets (`Cburnett`, `Merida`, `Leipzig`) require connectivity on first load (all 6 Comic Art sets and `Chess24` are 100% local).
- Academy lesson text currently maps to **ES/CA** and **EN/FR** (dedicated native FR and CA lesson translations are pending).
- In Online P2P, **Coach Mode** runs locally without a visible *"Coach enabled"* indicator for the opponent, and there is no chess clock yet.

### Potential Future Enhancements (Backlog)
1. **True Drag & Drop** supporting both touch and pointer input inside `BoardComponent`.
2. **Coin utility:** cosmetics shop, alternative capture FX, or optional coin unlocks for challenges/themes.
3. **Enhanced Online rooms:** chess clocks with increment (bullet/blitz/rapid), spectator mode, and optional *"No-Coach / Training Room"* flag.
4. **Export & backup:** local progress backup/restore and **PGN** game export.
5. **Academy expansion:** native FR/CA translations, direct deep-links from each lesson to matching puzzle themes, and classic rook/pawn endgames (Lucena, Philidor).
6. **Test coverage:** expand **Vitest** unit tests (`ng test`) for `GameService`, `PuzzleService`, `StockfishService`, and `academy-lessons.ts`.
