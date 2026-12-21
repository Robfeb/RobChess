# ♟️ Rob Chess PWA

Rob Chess is a high-performance, mobile-first Chess Puzzle Progressive Web App built with **Angular 22**. It features a production-ready architecture designed to handle large puzzle datasets (~1GB) seamlessly using sharded lazy-loading and offline-first caching strategies.

![Logo](public/logo.png)

## 🚀 Live Demo
The application is configured for deployment to **GitHub Pages**. Access the latest build in the `docs/` folder or via your specific GitHub Pages URL.

---

## ✨ Core Features

- **🧩 Interactive Puzzles**: Solve puzzles ranging from Beginner to Grandmaster level using an integrated `chess.js` engine.
- **📱 Mobile-First UI**: Optimised for iPhone 12 (390×844px) and modern touch devices with smooth animations and a board-first layout.
- **👑 Crown Economy**:
  - Earn **1 Crown** for every puzzle you solve.
  - Earn **+50 Crowns** bonus when you complete a full puzzle batch.
  - Every 10 puzzles solved also grants an additional Crown.
  - Crowns are tracked per difficulty level with a colour-coded breakdown in the header.
- **🪙 Coin Economy**: Earn gold coins based on difficulty (Beginner: 10 → Grandmaster: 50). Mistakes reduce the reward by 5 coins per error.
- **🔥 Performance Tracking**:
  - **Streak Counter**: Track consecutive correct moves with automatic reset on failure.
  - **Error Tracking**: Logs total mistakes per puzzle session.
- **🎨 Customisation**:
  - **Board Themes**: Visual 2×2 board picker with **6 textured thematic boards** with matching frames (**💥 Comic Pop**, **🌸 Kawaii**, **🦇 Gothic**, **💍 Middle-Earth**, **⚡ Magic World**, and **🍄 Retro Kingdom**) that auto-sync when choosing a themed piece set, plus polished Classic, Ocean, Emerald, and Wood boards.
  - **Piece Sets**: Visual thumbnail picker with **6 free high-res Comic Art illustrated sets** (💥 Comic Art, 🌸 Kawaii, 🦇 Gothic, 💍 Middle-Earth, ⚡ Magic World, 🍄 Retro Kingdom), plus classic sets (Cburnett, Merida, Leipzig, Chess24 — extracted locally for offline use).
  - **Dark Mode**: Native dark/light mode support.
  - **Show Legal Move Dots**: Toggled via the ⚙️ Settings menu (not shown by default on mobile to save space).
- **🌐 Multilingual**: Full support for **English**, **Spanish**, **French**, and **Catalan**, switchable on the fly.
- **📊 Play History**: Detailed performance tracking for every attempt, including previous error counts and completion dates.
- **📶 Offline Support (PWA)**: Installable as a standalone app with smart asset caching via Service Workers.
- **🔄 Navigation Modes**:
  - **Sequential (Default)**: Play puzzles in their original order within a batch.
  - **Random Mode**: Toggle random selection in Settings for a varied experience.
- **🗺️ Native 5-Tab App Navigation**: Sleek bottom tab bar (**🧩 Puzzles** · **⚔️ Match** · **📚 Learn** · **🗺️ Levels** · **🎨 Styles**) keeping the board 100% front-and-center.
- **🤖 Play vs. Stockfish 19 (100% Offline) + 🎓 Live Coach Mode**: Full chess games against `stockfish-19-lite-single` WASM inside a Web Worker with 5 difficulty levels, pawn promotion picker, undo, move history, and an optional **Coach Mode** powered by `MultiPV = 3` (live evaluation bar, Top 3 colored suggestion arrows on the board, and instant move-quality feedback).
- **📚 Interactive Chess Academy**: 30 guided offline lessons combining clear theory and hands-on board practice across **Openings**, **Tactics**, **Checkmate Patterns**, and **Endgames**, with difficulty badges, progress tracking, and Crown/Coin rewards.
- **🌐 Online Multiplayer (Serverless WSS)**: Play friends directly over MQTT WebSockets (TLS) on GitHub Pages with zero backend — create a room, share the `#/?room=CODE` invite link, and play in real time with rematch & resign support.
- **🔗 Sharing & Unfurling**: Share puzzle URLs with rich **Open Graph / Twitter Card** social previews (`public/og-image.png`, `1200×630`) plus native share sheet or clipboard toast fallback.
- **🔊 Audio & Combat Animations**: 60 FPS origin-to-destination piece slide & parabolic knight leaps, comic-book capture attack lunge with starburst shockwave & KO fade animation for captured pieces, plus Web Audio move/capture/win/error FX.
- **⚡ Reliability & Offline Performance**:
  - Local PNG piece assets in `public/pieces/` cached by the Angular Service Worker (removing heavy base64 CSS bloat).
  - Instant zero-flash `Next Puzzle` transitions for cached batches, automatic background prefetching of the next batch, and theme-aware sequential navigation.
  - Piece type tooltip (`♔ King`, `♗ Bishop`, `♘ Knight`, etc.) in all 4 languages on piece selection/hover plus an active-piece indicator above the board.
  - Signal-backed reactive hint arrows, per-puzzle error reset, opponent-move timer guards, and true full-batch completion checks.

---

## 🛠️ Technology Stack

- **Framework**: [Angular 22](https://angular.dev/) (Standalone Components, Signals)
- **Engine**: [Chess.js](https://github.com/jhlywa/chess.js) (Logic & Move Validation) + [Stockfish 19 WASM](https://stockfishchess.org/) (Offline AI in Web Worker)
- **Multiplayer**: [MQTT.js](https://github.com/mqttjs/MQTT.js) (Serverless WebSocket TLS rooms on GitHub Pages)
- **Styling**: Vanilla CSS (Custom Properties, Flexbox, CSS Grid)
- **Icons**: [Sharp](https://sharp.pixelplumbing.com/) & [png-to-ico](https://github.com/theinternand/png-to-ico) for automated asset generation.
- **PWA**: [Angular Service Worker](https://angular.dev/ecosystem/service-workers)

---

## 📂 Data Architecture

To maintain high performance without bundling massive JSON files, the app uses a **Sharded Data Retrieval** strategy:

1. **Structure Metadata**: On boot, the app loads `puzzles_data/structure.json` to understand level batch counts.
2. **Dynamic Sharding**: Individual batch files are fetched only when needed using the formula:
   `path = ./puzzles_data/${level}/${Math.floor(batchIndex / shard_size)}/batch_${batchIndex}.json`
3. **Theme Indexing**: Tactics-based filtering is powered by `themes_{level}.json` files which map themes to specific batch indices for rapid lookup.

---

## 💻 Development & Debugging

Since the puzzle data (~1GB) lives in the `docs/puzzles_data` folder for production, a proxy is configured to allow easy access during development.

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run start
```
The dev server uses `proxy.conf.js` to serve puzzle data directly from the `docs/` folder to `localhost:4200` without requiring duplicate data.

### 3. Build for Production
```bash
ng build --configuration=production
```
Build artifacts are exported to the `docs/` directory, making the repository ready for GitHub Pages hosting instantly.

---

## 🎨 UI / UX Overview

### Board Layout
- The **"You play as White / Black"** badge is displayed **above the board** so the active colour is always visible.
- When a puzzle is solved, a **Puzzle Complete overlay** appears directly on the board showing:
  - 👑 Crowns earned (including any batch bonus).
  - 🪙 Coins earned.
  - **Next Puzzle** and **Retry** buttons — no scrolling required.

### Level & Theme Selection
- Difficulty tabs run across the top: 🌱 Beginner · 📈 Intermediate · 🔥 Advanced · 🎓 Master · 🏆 Grandmaster.
- A **🔍 Filter tab** sits alongside the difficulty tabs. Selecting it reveals a theme picker (Mate in 2, Pin, Fork, etc.) inline below the tabs.
- On **mobile (≤600px)** the tabs collapse into a single `<select>` dropdown for a compact layout.

### Header & Controls
- ⚙️ Settings, ❓ Help, 👑 Crown tracker, and 🪙 Coin display are always in the header.
- The action strip above the board contains: 💡 Hint · 🔄 Retry · 📤 Share · Next Puzzle.
- **Legal move dots 🎯** and other display options live in the ⚙️ Settings dropdown.

### Reward System
| Event | Reward |
|---|---|
| Solve a puzzle (no errors) | +1 Crown + full Coin reward |
| Solve a puzzle (with errors) | +1 Crown + reduced Coins (−5 per error) |
| Complete a full batch | +50 Crowns bonus |

---

## 🎛️ UI Legend
- **🔴 Red Shake**: Indicates an incorrect move.
- **🟡 Yellow Glow**: King in check.
- **🟢 Green Dot**: Legal move indicator (toggle in Settings).
- **🟡 Capture Ring**: Highlight for capturable squares.
- **💡 Hint Arrow**: Animated dashed arrow showing the correct solution move.
- **🔊 Sound FX**: Chime for success, low buzz for errors (toggleable in Settings).
- **⌨️ Shortcut**: Press **Enter** to jump to the next puzzle.

---

## 📄 License & Third-Party Attribution
- **Application Source Code**: Licensed under the [Apache License 2.0](LICENSE).
- **Stockfish 19 WASM Engine** (`public/stockfish/`): Licensed under the **GNU General Public License v3.0 (GPLv3)** — [stockfishchess.org](https://stockfishchess.org/).
- **Puzzle Dataset** (`public/puzzles_data/`): Sourced from the [Lichess Open Puzzle Database](https://database.lichess.org/#puzzles) (**CC0 Public Domain**).
- **Libraries**: `chess.js` (BSD-2-Clause), `mqtt` (MIT), Angular (MIT).
- **Artwork**: Custom Comic Art piece sets & Rob Chess emblem are original designs; classic piece sets (`Cburnett`, `Merida`, `Leipzig`) are loaded from Wikimedia Commons / Lichess open assets.

Live site: [https://robfeb.github.io/RobChess/](https://robfeb.github.io/RobChess/)

Created with ❤️ by Antigravity AI.
