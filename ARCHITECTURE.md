# ♟️ Rob Chess — Arquitectura y Funcionamiento Técnico

Este documento explica en detalle cómo está diseñada y cómo funciona **Rob Chess**, una Progressive Web App (PWA) de ajedrez construida con **Angular 22** (Standalone Components + Signals), **Chess.js**, **Stockfish 19 WASM**, **MQTT sobre WebSockets TLS** y un dataset local optimizado de **2.12 millones de puzzles**.

---

## 1. Arquitectura General del Sistema

Rob Chess sigue una arquitectura **100% cliente (Serverless / Static Hosting)** pensada para desplegarse en **GitHub Pages** y funcionar **offline** gracias al Angular Service Worker. Toda la reactividad se gestiona mediante **Angular Signals** (`signal`, `computed`, `effect`) con estrategia `ChangeDetectionStrategy.OnPush`.

```mermaid
flowchart TD
    User["Jugador (Móvil / Escritorio)"] --> App["AppComponent (Navegación 5 Pestañas)"]

    subgraph UI["Capa de Interfaz (Standalone Components)"]
        App --> TabPlay["🧩 Puzzles (Board + Controls + PuzzleInfo)"]
        App --> TabMatch["⚔️ Partida (MatchComponent)"]
        App --> TabAcademy["📚 Aprender (AcademyComponent)"]
        App --> TabLevels["🗺️ Niveles (PuzzleBrowserComponent)"]
        App --> TabStyles["🎨 Estilos (Piezas, Tableros, Idioma)"]
    end

    TabPlay --> Board["BoardComponent (Tablero Reutilizable 8x8)"]
    TabMatch --> Board
    TabAcademy --> Board

    subgraph Services["Capa de Servicios Core (Angular Signals)"]
        GameSvc["GameService (Lógica Puzzles + chess.js)"]
        PuzzleSvc["PuzzleService (Sharding v2 + Caché + Prefetch)"]
        StockfishSvc["StockfishService (Web Worker + MultiPV)"]
        PeerSvc["PeerMultiplayerService (Salas MQTT WSS)"]
        ThemeSvc["ThemeService (6 Sets Comic Art + 10 Tableros)"]
        StorageSvc["StorageService (Progreso en localStorage)"]
        SoundSvc["SoundService (Sintetizador Web Audio API)"]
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

    subgraph Runtime["Motores, Datos y Red"]
        Worker["Web Worker: stockfish-19-lite-single.wasm"]
        PuzzlesDB["public/puzzles_data/ (4,260 lotes v2 ~51 KB)"]
        Broker["Broker MQTT WSS (broker.emqx.io:8084)"]
        SW["Angular Service Worker (Caché Offline PWA)"]
    end

    StockfishSvc --> Worker
    PuzzleSvc --> PuzzlesDB
    PeerSvc --> Broker
    SW -. "Cachea assets, PNG, WASM y lotes" .-> PuzzlesDB
    SW -. "Cachea binario offline" .-> Worker
```

### Componentes clave
- **[AppComponent](file:///Users/rob/git/RobChess/src/app/app.component.ts)**: Orquesta la barra superior compacta (logo, píldora de nivel, coronas, monedas y ayuda), la barra inferior nativa de **5 pestañas** (`🧩 Puzzles`, `⚔️ Partida`, `📚 Aprender`, `🗺️ Niveles`, `🎨 Estilos`), las rutas con hash (`#/?id=...` y `#/?room=...`) y las recompensas globales.
- **[BoardComponent](file:///Users/rob/git/RobChess/src/app/components/board/board.component.ts)**: Tablero 8×8 reutilizable que funciona en dos modos:
  - **Modo Puzzle (por defecto)**: conectado directamente a `GameService`.
  - **Modo Externo (`externalBoardState`)**: usado por `MatchComponent` y `AcademyComponent`, emitiendo clics (`squareClicked`) y renderizando flechas multi-color (`coachArrows`).

---

## 2. Sistema de Puzzles y Formato Compacto v2

Para manejar **2,128,817 puzzles** sin penalizar la carga inicial ni agotar la memoria del móvil, el dataset en `public/puzzles_data/` está fragmentado y compactado con [scripts/optimize_puzzles.js](file:///Users/rob/git/RobChess/scripts/optimize_puzzles.js):

- **`structure.json` (v2)**: guarda el número de lotes por nivel, `shard_size: 100`, `batch_size: 500` y un diccionario global `themes` con los 74 temas tácticos únicos.
- **`themes_{level}.json`**: índice invertido que mapea cada tema táctico (ej. `mateIn2`, `fork`, `smotheredMate`) a los índices de lotes que lo contienen.
- **`{level}/{shard}/batch_{N}.json`**: cada fichero pesa **~51 KB** (500 puzzles en tuplas compactas):
  ```json
  ["000rZ", "2kr1b1r/p1p2pp1/... w - - 2 13", "d4e6", "d6h2", 716, [0, 1, 2, 3, 4]]
  ```
  `[id, fen, setupMove, solutionMovesSpaceSeparated, rating, themeIndices]`

```mermaid
sequenceDiagram
    participant U as Usuario
    participant App as AppComponent
    participant PS as PuzzleService
    participant GS as GameService
    participant HTTP as HTTP / Service Worker

    U->>App: Pulsa "Siguiente Puzzle"
    App->>PS: getCachedBatch(level, batchIdx)
    alt Lote ya está en caché en memoria
        PS-->>App: Batch en RAM (0 ms, sin spinner)
        App->>PS: getNextPuzzleInBatch(level, batchIdx, id, theme)
        PS-->>App: Siguiente Puzzle (decodificado)
    else Nuevo lote requerido
        App->>App: isLoading = true
        App->>PS: getBatch(level, nextBatch)
        PS->>HTTP: GET ./puzzles_data/{level}/{shard}/batch_{n}.json (~51 KB)
        HTTP-->>PS: Array de tuplas v2
        PS->>PS: Decodifica tuplas con structure.themes y guarda en batchCache
        PS-->>App: Puzzle listo
    end

    App->>GS: loadPuzzle(puzzle)
    GS->>GS: Resetea errores/timers, carga FEN y ejecuta setup move
    GS-->>U: Actualiza BoardState (signal)

    opt Quedan <= 6 puzzles en el lote
        PS-->>HTTP: prefetchNextBatch() en segundo plano
    end
```

### Validación de jugadas y economía en `GameService`
1. `loadPuzzle()` cancela cualquier `setTimeout` activo, reinicia `_errorCount` a `0`, carga el `FEN` inicial en `chess.js` y ejecuta automáticamente la jugada `setup` del rival (estableciendo la orientación del tablero para el jugador).
2. Al pulsar una casilla destino válida, `attemptMove()` compara contra `solution[solutionIndex]`:
   - **Correcta**: avanza el índice, aumenta la racha (`streakCounter`), bloquea temporalmente clics (`_isOpponentMoving = true`) y ejecuta la respuesta del rival tras 500 ms. Al completar la secuencia dispara `puzzleComplete$`.
   - **Incorrecta**: marca `_errorSquare` (animación roja de vibración), reinicia la racha, suma un error y reproduce sonido de fallo.
3. Al completar un puzzle:
   - **Monedas**: recompensa base por dificultad (`10` a `50`), restando `5` por cada error cometido en ese puzzle.
   - **Coronas**: `+1` por puzzle, `+1` extra cada 10 puzzles resueltos y **`+50` bonus** solo cuando todos los puzzles del lote actual están en `storage.solvedIds()`.

---

## 3. Partida Real Offline contra Stockfish 19 + Modo Coach

El modo **🤖 vs IA (Offline)** en [MatchComponent](file:///Users/rob/git/RobChess/src/app/components/match/match.component.ts) utiliza **Stockfish 19 WASM single-thread** (`public/stockfish/stockfish-19-lite-single.wasm`, 1.8 MB) ejecutado dentro de un **Web Worker** en [StockfishService](file:///Users/rob/git/RobChess/src/app/core/services/stockfish.service.ts). Al ser *single-thread*, no requiere `SharedArrayBuffer` ni cabeceras COOP/COEP, funcionando de forma nativa en GitHub Pages y offline.

```mermaid
sequenceDiagram
    participant U as Jugador
    participant MC as MatchComponent
    participant SF as StockfishService
    participant W as Web Worker (Stockfish 19 WASM)

    U->>MC: Realiza jugada (ej. e2 -> e4)
    MC->>MC: Valida en chess.js y evalúa calidad frente a sugerencias previas
    MC->>SF: getBestMove(fen, difficulty)
    SF->>W: setoption name MultiPV value 1 + Skill Level + position fen + go
    W-->>SF: bestmove e7e5
    SF-->>MC: Jugada de la IA
    MC->>MC: Aplica e7e5 en chess.js y actualiza tablero

    opt Modo Coach Activado (ON)
        MC->>SF: analyzePosition(fen, multiPv=3, depth=11)
        SF->>W: setoption name Skill Level value 20 + MultiPV value 3 + go
        W-->>SF: info multipv 1..3 score cp/mate pv ...
        W-->>SF: bestmove ...
        SF-->>MC: Top 3 CoachSuggestion[] (SAN, eval, motivo)
        MC-->>U: Actualiza Barra de Ventaja + 3 Flechas de colores en el tablero
    end
```

### Niveles de dificultad de Stockfish
| Nivel | Skill Level | Profundidad máx. | Tiempo máx. |
| :--- | :---: | :---: | :---: |
| 🌱 Principiante | `0` | `2` | `150 ms` |
| 📈 Intermedio | `5` | `6` | `300 ms` |
| 🔥 Avanzado | `10` | `10` | `550 ms` |
| 🎓 Maestro | `15` | `13` | `850 ms` |
| 🏆 Gran Maestro | `20` | `16` | `1200 ms` |

---

## 4. Multijugador Online Serverless (MQTT sobre WebSockets TLS)

Como GitHub Pages solo aloja archivos estáticos, el multijugador en [PeerMultiplayerService](file:///Users/rob/git/RobChess/src/app/core/services/peer-multiplayer.service.ts) usa **MQTT.js sobre WSS** (`wss://broker.emqx.io:8084/mqtt`), evitando bloqueos de firewall/NAT/ICE habituales en WebRTC sin servidor TURN.

```mermaid
sequenceDiagram
    participant H as Anfitrión (Host)
    participant B as Broker MQTT WSS (topic robchess/v1/room/CODE)
    participant G as Invitado (Guest)

    H->>H: Crea sala (genera código ej. AGKDAU y enlace #/?room=AGKDAU)
    H->>B: CONNECT + SUBSCRIBE robchess/v1/room/AGKDAU
    H->>H: Estado = "Esperando al rival..."

    G->>G: Abre enlace #/?room=AGKDAU (AppComponent cambia a pestaña Partida)
    G->>B: CONNECT + SUBSCRIBE robchess/v1/room/AGKDAU
    G->>B: PUBLISH { sender: G, payload: { type: "hello" } }
    B-->>H: Entrega "hello"

    H->>H: Estado = "Conectado 🟢"
    H->>B: PUBLISH { sender: H, payload: { type: "start", hostColor, fen } }
    B-->>G: Entrega "start"
    G->>G: Asigna color opuesto y Estado = "Conectado 🟢"

    loop Durante la partida
        H->>B: PUBLISH { type: "move", from, to, promotion } (QoS 1)
        B-->>G: Entrega jugada -> G valida en chess.js y anima el tablero
        G->>B: PUBLISH { type: "move", from, to, promotion } (QoS 1)
        B-->>H: Entrega jugada -> H valida en chess.js y anima el tablero
    end
```

- Cada mensaje incluye `sender: clientId` para que cada cliente ignore el eco de sus propios mensajes.
- Todas las jugadas recibidas se validan localmente mediante `chess.js` antes de aplicarse.
- Soporta eventos `move`, `rematch`, `resign` y `leave` (aviso inmediato de desconexión).

---

## 5. Pipeline de Animaciones 60 FPS y Efectos de Combate

Toda la lógica visual de movimiento reside en [BoardComponent](file:///Users/rob/git/RobChess/src/app/components/board/board.component.ts) mediante un `effect()` que compara la posición anterior (`prevBoard`) con la nueva (`newBoard`), funcionando automáticamente en **Puzzles, vs Stockfish, Online y Academia**:

```mermaid
flowchart LR
    State["Cambio en boardState().fen"] --> Diff["Comparar prevBoard vs newBoard"]
    Diff --> Delta["Calcular vector (Δx%, Δy%) según orientación"]
    Delta --> CheckCap{"¿Hubo captura o al paso?"}

    CheckCap -- "No (Caballo)" --> Knight["anim-knight: salto parabólico + playMove()"]
    CheckCap -- "No (Otra pieza)" --> Slide["anim-slide: deslizamiento fluido + playMove()"]
    CheckCap -- "Sí (Captura)" --> Attack["anim-attack: embestida + inclinación"]

    Attack --> Burst["capture-burst: estrella SVG + onda expansiva"]
    Attack --> Ghost["captured-ghost: pieza capturada hace animación KO"]
    Attack --> Shake["capture-shake: micro-vibración del tablero + playCapture()"]
```

---

## 6. Academia Interactiva (Teoría + Práctica)

[AcademyComponent](file:///Users/rob/git/RobChess/src/app/components/academy/academy.component.ts) carga las **30 lecciones** definidas en [academy-lessons.ts](file:///Users/rob/git/RobChess/src/app/core/data/academy-lessons.ts) (8 Aperturas, 8 Tácticas, 8 Patrones de Mate y 6 Finales), cada una con nivel (`basic`, `intermediate`, `advanced`), explicación teórica y pasos interactivos guiados:

```mermaid
stateDiagram-v2
    [*] --> Catalogo: Pestaña 📚 Aprender
    Catalogo --> LeccionActiva: Seleccionar lección (filtrable por categoría)
    LeccionActiva --> ValidarJugada: Jugador mueve pieza en BoardComponent
    ValidarJugada --> ErrorPaso: Jugada distinta a step.playerMove
    ErrorPaso --> LeccionActiva: Sonido fallo + opción Pista 💡 (flecha verde)
    ValidarJugada --> RespuestaRival: Jugada correcta (con replyMove)
    RespuestaRival --> LeccionActiva: Avanza stepIndex y muestra explicación
    ValidarJugada --> Completada: Último paso completado
    Completada --> Catalogo: Guarda en StorageService (+5 👑 y +25 🪙 la 1.ª vez)
```

---

## 7. Personalización, Persistencia y PWA Offline

### Piezas, Tableros y Tooltips
- **[ThemeService](file:///Users/rob/git/RobChess/src/app/core/services/theme.service.ts)** gestiona **6 sets ilustrados Comic Art** en PNG transparente 256×256 (`public/pieces/{comic,kawaii,gothic,middle-earth,magic-world,retro-kingdom}/`), los 4 clásicos (`cburnett`, `merida`, `leipzig`, `chess24` local) y **10 tableros** (6 temáticos con marco exterior y texturas CSS puras + 4 clásicos).
- Al seleccionar un set Comic Art se sincroniza automáticamente su tablero recomendado (`recommendedBoardTheme`), manteniendo la libertad de cambiarlo después.
- Al seleccionar o pasar el cursor sobre cualquier pieza, `BoardComponent` muestra un **tooltip flotante con el símbolo Unicode y el nombre traducido** en los 4 idiomas (`EN`, `ES`, `FR`, `CA`).

### Persistencia (`StorageService`)
Todos los datos se guardan en `localStorage` bajo claves `rob-chess-*`, cacheados en memoria mediante **Signals** (`totalCrowns`, `crownsByLevel`, `solvedIds`, `completedLessons`, `totalCoins`, `soundEnabled`, `randomNext`) para evitar llamadas repetidas a `JSON.parse()` en cada ciclo de detección de cambios.

### Caché Offline y Despliegue CI/CD
- **[ngsw-config.json](file:///Users/rob/git/RobChess/ngsw-config.json)**:
  - `app` (`prefetch`): HTML, JS, CSS y manifest.
  - `assets` (`lazy` / `prefetch` updates): PNGs de piezas, iconos, `og-image.png` y los binarios de Stockfish 19 (`/stockfish/*.js` y `*.wasm`).
  - `puzzle-data` (`performance`, hasta 1,000 lotes / 30 días): cachea cada lote de 51 KB consultado para poder resolver puzzles sin conexión.
- **[.github/workflows/deploy.yml](file:///Users/rob/git/RobChess/.github/workflows/deploy.yml)**: cada `push` a `main` ejecuta en GitHub Actions con **Node 22** `npm install` → `npm run deploy` (`ng build --configuration production`) y publica el artefacto `docs/` en **`https://robfeb.github.io/RobChess/`**.
