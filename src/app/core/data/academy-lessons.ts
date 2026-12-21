export type LessonCategory = 'openings' | 'tactics' | 'mates' | 'endgames';
export type LessonDifficulty = 'basic' | 'intermediate' | 'advanced';

export interface LocalizedText {
  es: string;
  en: string;
}

export interface LessonStep {
  /** Expected player move in UCI (e.g. 'e2e4') */
  playerMove: string;
  /** Optional automatic opponent reply in UCI */
  replyMove?: string;
  /** Coaching prompt before the move */
  prompt: LocalizedText;
  /** Explanation shown after making the move */
  explanation: LocalizedText;
}

export interface AcademyLesson {
  id: string;
  category: LessonCategory;
  difficulty: LessonDifficulty;
  emoji: string;
  title: LocalizedText;
  summary: LocalizedText;
  theory: LocalizedText;
  orientation: 'white' | 'black';
  fen: string;
  steps: LessonStep[];
}

export const ACADEMY_LESSONS: AcademyLesson[] = [
  // ==================== OPENINGS ====================
  {
    id: 'opening-italian',
    category: 'openings',
    difficulty: 'basic',
    emoji: '🇮🇹',
    title: { es: 'Apertura Italiana', en: 'Italian Game' },
    summary: { es: 'Control rápido del centro y ataque directo sobre f7.', en: 'Fast center control and direct pressure on f7.' },
    theory: {
      es: 'La Apertura Italiana desarrolla el caballo y el alfil hacia casillas activas desde las primeras jugadas, apuntando al punto más débil de las negras (f7) y preparando el enroque corto.',
      en: 'The Italian Game develops the knight and bishop to active squares right away, aiming at Black’s weakest square (f7) while preparing rapid castling.',
    },
    orientation: 'white',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    steps: [
      {
        playerMove: 'e2e4',
        replyMove: 'e7e5',
        prompt: { es: 'Paso 1: Ocupa el centro avanzando tu peón de rey dos casillas.', en: 'Step 1: Claim the center by pushing your king pawn two squares.' },
        explanation: { es: '1. e4 controla d5 y f5, y abre paso a tu dama y tu alfil de casillas claras.', en: '1. e4 controls d5 and f5 while opening lines for your queen and light-squared bishop.' },
      },
      {
        playerMove: 'g1f3',
        replyMove: 'b8c6',
        prompt: { es: 'Paso 2: Desarrolla el caballo de rey atacando el peón central e5.', en: 'Step 2: Develop your kingside knight while attacking the e5 pawn.' },
        explanation: { es: '2. Cf3 desarrolla una pieza con ganancia de tiempo obligando al rival a defender e5.', en: '2. Nf3 develops a piece with tempo, forcing Black to defend e5.' },
      },
      {
        playerMove: 'f1c4',
        prompt: { es: 'Paso 3: Lleva tu alfil a c4 para apuntar directamente al punto débil f7.', en: 'Step 3: Place your bishop on c4 to target the weak f7 square.' },
        explanation: { es: '¡Perfecto! 3. Ac4 completa la Apertura Italiana y deja listo tu enroque corto.', en: 'Great! 3. Bc4 completes the Italian Game setup and prepares castling.' },
      },
    ],
  },
  {
    id: 'opening-queens-gambit',
    category: 'openings',
    difficulty: 'basic',
    emoji: '👑',
    title: { es: 'Gambito de Dama', en: 'Queen’s Gambit' },
    summary: { es: 'Presiona el centro con c4 para ganar espacio y actividad.', en: 'Challenge the center with c4 to gain space and activity.' },
    theory: {
      es: 'En el Gambito de Dama ofreces momentáneamente el peón de c4 para desviar al peón negro de d5 y dominar el centro con e4.',
      en: 'In the Queen’s Gambit you temporarily offer the c4 pawn to deflect Black’s d5 pawn and seize full central control.',
    },
    orientation: 'white',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    steps: [
      {
        playerMove: 'd2d4',
        replyMove: 'd7d5',
        prompt: { es: 'Paso 1: Abre con el peón de dama a d4.', en: 'Step 1: Open with your queen pawn to d4.' },
        explanation: { es: '1. d4 establece un punto fuerte en el centro respaldado por la dama.', en: '1. d4 plants a solid central stake supported by the queen.' },
      },
      {
        playerMove: 'c2c4',
        replyMove: 'e7e6',
        prompt: { es: 'Paso 2: Lanza el gambito con c4 atacando d5.', en: 'Step 2: Play the gambit move c4 to challenge d5.' },
        explanation: { es: '2. c4 presiona el centro negro sin arriesgar material real.', en: '2. c4 challenges Black’s central pawn without truly sacrificing material.' },
      },
      {
        playerMove: 'b1c3',
        prompt: { es: 'Paso 3: Desarrolla el caballo de dama a c3 para aumentar la presión en d5.', en: 'Step 3: Develop your queenside knight to c3 to increase pressure on d5.' },
        explanation: { es: '3. Cc3 desarrolla activamente y prepara e4 o Af4.', en: '3. Nc3 develops actively and supports future central expansion.' },
      },
    ],
  },
  {
    id: 'opening-sicilian',
    category: 'openings',
    difficulty: 'intermediate',
    emoji: '🛡️',
    title: { es: 'Defensa Siciliana', en: 'Sicilian Defense' },
    summary: { es: 'Contraataque asimétrico con negras luchando por d4.', en: 'Asymmetrical counterattack as Black fighting for d4.' },
    theory: {
      es: 'La Siciliana (1... c5) es la defensa más combativa contra 1. e4: evita la simetría y busca cambiar un peón lateral (c) por un peón central blanco (d).',
      en: 'The Sicilian (1... c5) is the sharpest defense against 1. e4: it breaks symmetry and aims to trade a flank pawn for White’s central d-pawn.',
    },
    orientation: 'black',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    steps: [
      {
        playerMove: 'c7c5',
        replyMove: 'g1f3',
        prompt: { es: 'Paso 1: Responde a 1. e4 avanzando tu peón c a c5.', en: 'Step 1: Counter 1. e4 by pushing your c-pawn to c5.' },
        explanation: { es: '1... c5 controla d4 desde el flanco y desequilibra la lucha.', en: '1... c5 fights for d4 from the flank and creates an imbalanced battle.' },
      },
      {
        playerMove: 'd7d6',
        replyMove: 'd2d4',
        prompt: { es: 'Paso 2: Consolida con d6 controlando e5 y abriendo tu alfil de c8.', en: 'Step 2: Play d6 to control e5 and open your c8 bishop.' },
        explanation: { es: '2... d6 prepara Cf6 sin miedo a que las blancas avancen e5.', en: '2... d6 prepares Nf6 without fearing an immediate e5 push.' },
      },
      {
        playerMove: 'c5d4',
        prompt: { es: 'Paso 3: Captura el peón central d4 para ganar mayoría de peones en el centro.', en: 'Step 3: Capture on d4 to secure a central pawn majority.' },
        explanation: { es: '¡Excelente! Cambiaste tu peón lateral por el peón central blanco y abres la columna c.', en: 'Well played! You traded a wing pawn for a central pawn and opened the c-file.' },
      },
    ],
  },
  {
    id: 'opening-ruy-lopez',
    category: 'openings',
    difficulty: 'intermediate',
    emoji: '🇪🇸',
    title: { es: 'Apertura Española (Ruy López)', en: 'Ruy Lopez (Spanish)' },
    summary: { es: 'Presión estratégica clásica sobre el caballo defensor de e5.', en: 'Classic strategic pressure on the knight defending e5.' },
    theory: {
      es: 'En la Española, el alfil blanco va a b5 para presionar indirectamente el centro negro atacando al caballo de c6 que defiende e5.',
      en: 'In the Ruy Lopez, White’s bishop moves to b5 to indirectly pressure Black’s center by attacking the c6 knight that defends e5.',
    },
    orientation: 'white',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    steps: [
      {
        playerMove: 'f1b5',
        replyMove: 'a7a6',
        prompt: { es: 'Paso 1: Lleva tu alfil a b5 para presionar el caballo de c6.', en: 'Step 1: Move your bishop to b5 to pressure the c6 knight.' },
        explanation: { es: '3. Ab5 inicia la Apertura Española, la apertura favorita de los campeones mundiales.', en: '3. Bb5 initiates the Ruy Lopez, a favorite of World Champions.' },
      },
      {
        playerMove: 'b5a4',
        prompt: { es: 'Paso 2: Mantén la tensión retirando el alfil a a4.', en: 'Step 2: Maintain the pin tension by retreating your bishop to a4.' },
        explanation: { es: '4. Aa4 conserva tu valioso alfil de casillas claras manteniendo la presión sobre el flanco de dama.', en: '4. Ba4 preserves your strong bishop while keeping pressure on Black’s queenside.' },
      },
    ],
  },
  {
    id: 'opening-london',
    category: 'openings',
    difficulty: 'basic',
    emoji: '🇬🇧',
    title: { es: 'Sistema Londres', en: 'London System' },
    summary: { es: 'Esquema sólido y universal con d4, Af4 y e3.', en: 'Solid, universal setup with d4, Bf4, and e3.' },
    theory: {
      es: 'El Sistema Londres te permite sacar primero el alfil de casillas oscuras a f4 antes de cerrar la diagonal con e3, logrando una estructura de peones muy resistente.',
      en: 'The London System brings your dark-squared bishop out to f4 before locking the pawn chain with e3, creating a rock-solid structure.',
    },
    orientation: 'white',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    steps: [
      {
        playerMove: 'd2d4',
        replyMove: 'd7d5',
        prompt: { es: 'Paso 1: Ocupa el centro con el peón de dama en d4.', en: 'Step 1: Claim the center with your queen pawn on d4.' },
        explanation: { es: '1. d4 establece la base del Sistema Londres.', en: '1. d4 lays the foundation of the London System.' },
      },
      {
        playerMove: 'c1f4',
        replyMove: 'g8f6',
        prompt: { es: 'Paso 2: Saca tu alfil de casillas oscuras a f4 antes de jugar e3.', en: 'Step 2: Develop your dark-squared bishop to f4 before playing e3.' },
        explanation: { es: '2. Af4 activa el alfil fuera de la cadena de peones.', en: '2. Bf4 activates the bishop outside your pawn chain.' },
      },
      {
        playerMove: 'e2e3',
        prompt: { es: 'Paso 3: Refuerza d4 jugando e3 y abriendo el alfil de f1.', en: 'Step 3: Reinforce d4 with e3 and open the f1 bishop.' },
        explanation: { es: '¡Estructura Londres completada! Sólida, fácil de jugar y sin debilidades.', en: 'London structure complete! Solid, easy to play, and free of weaknesses.' },
      },
    ],
  },
  {
    id: 'opening-french',
    category: 'openings',
    difficulty: 'basic',
    emoji: '🇫🇷',
    title: { es: 'Defensa Francesa', en: 'French Defense' },
    summary: { es: 'Contragolpe clásico con negras preparando d5.', en: 'Classic Black counterattack preparing d5.' },
    theory: {
      es: 'La Defensa Francesa (1... e6) prepara el avance inmediato 2... d5 para desafiar el centro blanco con el apoyo del peón de e6.',
      en: 'The French Defense (1... e6) prepares an immediate 2... d5 strike to challenge White’s center with pawn support.',
    },
    orientation: 'black',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    steps: [
      {
        playerMove: 'e7e6',
        replyMove: 'd2d4',
        prompt: { es: 'Paso 1: Prepara el contragolpe central jugando e6.', en: 'Step 1: Prepare your central counterstrike by playing e6.' },
        explanation: { es: '1... e6 respalda el avance d5 en la siguiente jugada.', en: '1... e6 supports pushing d5 on the very next turn.' },
      },
      {
        playerMove: 'd7d5',
        prompt: { es: 'Paso 2: ¡Golpea el centro blanco avanzando d5!', en: 'Step 2: Strike White’s center by pushing d5!' },
        explanation: { es: '2... d5 ataca directamente el peón de e4 y da a las negras una posición muy sólida.', en: '2... d5 directly challenges e4 and gives Black a rock-solid position.' },
      },
    ],
  },
  {
    id: 'opening-caro-kann',
    category: 'openings',
    difficulty: 'basic',
    emoji: '🧱',
    title: { es: 'Defensa Caro-Kann', en: 'Caro-Kann Defense' },
    summary: { es: 'Defensa ultrasegura con c6 y d5 sin encerrar tu alfil.', en: 'Ultra-solid c6 + d5 defense without trapping your light bishop.' },
    theory: {
      es: 'A diferencia de la Francesa, la Caro-Kann apoya d5 con c6 para dejar libre la diagonal de tu alfil de casillas claras (c8-h3).',
      en: 'Unlike the French, the Caro-Kann supports d5 with c6 so your light-squared bishop on c8 remains completely free.',
    },
    orientation: 'black',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    steps: [
      {
        playerMove: 'c7c6',
        replyMove: 'd2d4',
        prompt: { es: 'Paso 1: Apoya la casilla d5 jugando c6.', en: 'Step 1: Support the d5 square by playing c6.' },
        explanation: { es: '1... c6 prepara d5 manteniendo abierta la diagonal del alfil de c8.', en: '1... c6 prepares d5 while keeping your c8 bishop’s diagonal open.' },
      },
      {
        playerMove: 'd7d5',
        prompt: { es: 'Paso 2: Desafía el centro blanco con d5.', en: 'Step 2: Challenge White’s center with d5.' },
        explanation: { es: '¡Excelente! Tienes una estructura sólida y excelente perspectiva de final.', en: 'Excellent! You have a solid structure with great endgame prospects.' },
      },
    ],
  },
  {
    id: 'opening-scotch',
    category: 'openings',
    difficulty: 'intermediate',
    emoji: '⚔️',
    title: { es: 'Apertura Escocesa', en: 'Scotch Game' },
    summary: { es: 'Abre el centro de inmediato con 3. d4 para un juego dinámico.', en: 'Crack open the center immediately with 3. d4 for active play.' },
    theory: {
      es: 'La Apertura Escocesa evita las líneas cerradas y rompe el centro ya en la jugada 3 con d4, dando espacio y diagonales abiertas a tus piezas.',
      en: 'The Scotch Game avoids slow maneuvering by breaking open the center on move 3 with d4, giving your pieces wide open lines.',
    },
    orientation: 'white',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    steps: [
      {
        playerMove: 'd2d4',
        replyMove: 'e5d4',
        prompt: { es: 'Paso 1: Rompe el centro inmediatamente avanzando d4.', en: 'Step 1: Break open the center right away with d4.' },
        explanation: { es: '3. d4 obliga a las negras a ceder el centro con exd4.', en: '3. d4 forces Black to surrender the center with exd4.' },
      },
      {
        playerMove: 'f3d4',
        prompt: { es: 'Paso 2: Recaptura en d4 con tu caballo centralizando la pieza.', en: 'Step 2: Recapture on d4 with your knight to centralize it.' },
        explanation: { es: '4. Cxd4 te da ventaja de espacio y líneas abiertas para tu dama y alfiles.', en: '4. Nxd4 gives you central space and open diagonals for your queen and bishops.' },
      },
    ],
  },

  // ==================== TACTICS ====================
  {
    id: 'tactic-fork',
    category: 'tactics',
    difficulty: 'basic',
    emoji: '🍴',
    title: { es: 'Horquilla de Caballo (Rey + Dama)', en: 'Knight Fork (King + Queen)' },
    summary: { es: 'Ataca al rey y a la dama a la vez para ganar la dama.', en: 'Attack the king and queen simultaneously to win the queen.' },
    theory: {
      es: 'La horquilla ocurre cuando una sola pieza ataca dos objetivos valiosos al mismo tiempo. Los caballos son letales porque su salto en L no se puede bloquear.',
      en: 'A fork occurs when a single piece attacks two valuable targets at once. Knights are especially deadly because their L-shaped jump cannot be blocked.',
    },
    orientation: 'white',
    fen: '4k3/8/q7/1N6/8/8/8/4K3 w - - 0 1',
    steps: [
      {
        playerMove: 'b5c7',
        replyMove: 'e8d7',
        prompt: { es: 'Paso 1: Salta con tu caballo a c7 para dar jaque al rey de e8 y atacar la dama de a6 a la vez.', en: 'Step 1: Jump your knight to c7 to check the e8 king and fork the a6 queen simultaneously.' },
        explanation: { es: '¡1. Cc7+! Jaque doble sobre rey y dama; el rey negro está obligado a moverse.', en: '1. Nc7+! Royal fork on king and queen — Black must move the king.' },
      },
      {
        playerMove: 'c7a6',
        prompt: { es: 'Paso 2: ¡Captura la dama negra en a6!', en: 'Step 2: Capture the black queen on a6!' },
        explanation: { es: '¡Ganaste la dama entera con una horquilla real impecable!', en: 'You won the entire queen with a textbook royal fork!' },
      },
    ],
  },
  {
    id: 'tactic-royal-fork',
    category: 'tactics',
    difficulty: 'basic',
    emoji: '🐴',
    title: { es: 'Horquilla Real (Rey + Torre)', en: 'Royal Fork (King + Rook)' },
    summary: { es: 'Jaque al rey y ataque simultáneo a la torre en una jugada.', en: 'Check the king and attack the rook in a single jump.' },
    theory: {
      es: 'Cuando el rey enemigo y una torre están a distancia de salto de caballo de una misma casilla (c7), un solo jaque te garantiza ganar la torre.',
      en: 'When the enemy king and rook both lie a knight’s jump away from the same square (c7), a single checking fork wins the rook.',
    },
    orientation: 'white',
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    steps: [
      {
        playerMove: 'd5c7',
        replyMove: 'e8d7',
        prompt: { es: 'Paso 1: Salta con tu caballo a c7 para dar jaque al rey y atacar la torre de a8.', en: 'Step 1: Jump your knight to c7 to check the king and attack the rook on a8.' },
        explanation: { es: '¡1. Cc7+! El rey tiene que moverse dejando la torre de a8 indefensa.', en: '1. Nc7+! The king must step away, leaving the a8 rook undefended.' },
      },
      {
        playerMove: 'c7a8',
        prompt: { es: 'Paso 2: ¡Captura la torre en a8!', en: 'Step 2: Capture the rook on a8!' },
        explanation: { es: '¡Perfecto! Has ganado una torre limpia gracias a la horquilla.', en: 'Perfect! You won a clean rook with the knight fork.' },
      },
    ],
  },
  {
    id: 'tactic-pin',
    category: 'tactics',
    difficulty: 'basic',
    emoji: '📌',
    title: { es: 'Clavada Absoluta', en: 'Absolute Pin' },
    summary: { es: 'Inmoviliza una pieza rival delante de su propio rey.', en: 'Immobilize an enemy piece in front of its own king.' },
    theory: {
      es: 'Una clavada absoluta ocurre cuando una pieza no puede moverse legalmente porque dejaría a su propio rey en jaque. Es una de las armas más poderosas de torres y alfiles.',
      en: 'An absolute pin happens when a piece cannot legally move because doing so would expose its king to check. Rooks and bishops excel at creating pins.',
    },
    orientation: 'white',
    fen: '4k3/4q3/8/8/8/8/4R3/4K3 w - - 0 1',
    steps: [
      {
        playerMove: 'e2e7',
        prompt: { es: 'Tu torre en e2 clava a la dama negra contra su rey. ¡Aprovecha la clavada y captura la dama!', en: 'Your rook on e2 pins the black queen to its king — capture the queen!' },
        explanation: { es: '¡Exacto! La dama no podía escapar de la columna e y la torre gana material decisivo.', en: 'Spot on! The queen was trapped on the e-file and your rook wins decisive material.' },
      },
    ],
  },
  {
    id: 'tactic-skewer',
    category: 'tactics',
    difficulty: 'intermediate',
    emoji: '⚡',
    title: { es: 'Enfilada (Rayos X)', en: 'Skewer Attack' },
    summary: { es: 'Da jaque al rey para ganar la pieza valiosa que está detrás.', en: 'Check the king to win the valuable piece standing behind it.' },
    theory: {
      es: 'La enfilada es lo opuesto a la clavada: atacas primero a la pieza más valiosa (el rey), obligándola a apartarse y dejando desprotegida la pieza que está detrás en la misma línea.',
      en: 'A skewer is the reverse of a pin: you attack the more valuable piece (the king) first, forcing it to move and exposing the piece behind it.',
    },
    orientation: 'white',
    fen: '8/8/8/2k2q2/8/8/8/R3K3 w - - 0 1',
    steps: [
      {
        playerMove: 'a1a5',
        replyMove: 'c5d6',
        prompt: { es: 'Paso 1: Lleva tu torre a la fila 5 para dar jaque al rey y enfilar a la dama de f5.', en: 'Step 1: Swing your rook to the 5th rank to check the king and skewer the queen on f5.' },
        explanation: { es: '1. Ta5+ obliga al rey negro a abandonar la defensa de la dama.', en: '1. Ra5+ forces the black king off the 5th rank, abandoning the queen.' },
      },
      {
        playerMove: 'a5f5',
        prompt: { es: 'Paso 2: ¡Captura la dama negra desprotegida!', en: 'Step 2: Capture the undefended black queen!' },
        explanation: { es: '¡Brillante enfilada! Has ganado la dama entera con una sola maniobra de torre.', en: 'Brilliant skewer! You won the entire queen with a clean rook maneuver.' },
      },
    ],
  },
  {
    id: 'tactic-discovered',
    category: 'tactics',
    difficulty: 'intermediate',
    emoji: '💥',
    title: { es: 'Ataque Descubierto', en: 'Discovered Attack' },
    summary: { es: 'Apártate con una pieza para destapar un jaque y ganar la dama.', en: 'Move one piece away to unleash a hidden check and win the queen.' },
    theory: {
      es: 'Al mover una pieza que estaba bloqueando a tu torre o alfil, creas dos amenazas simultáneas: el jaque descubierto y el ataque de la pieza que se movió.',
      en: 'Moving a piece that blocked your rook or bishop unleashes two threats at once: the uncovered check plus whatever the moving piece attacks.',
    },
    orientation: 'white',
    fen: '4k3/7q/8/8/4B3/8/8/4R1K1 w - - 0 1',
    steps: [
      {
        playerMove: 'e4h7',
        prompt: { es: 'Tu alfil en e4 bloquea a tu torre en e1. ¡Captura la dama en h7 destapando jaque al rey!', en: 'Your e4 bishop blocks your e1 rook — capture the h7 queen while unleashing discovered check!' },
        explanation: { es: '¡Axh7+! Ganas la dama con jaque descubierto de la torre en e1.', en: 'Bxh7+! You win the queen with a discovered check from the e1 rook.' },
      },
    ],
  },
  {
    id: 'tactic-double-check',
    category: 'tactics',
    difficulty: 'advanced',
    emoji: '⚡',
    title: { es: 'Jaque Doble Mortal', en: 'Deadly Double Check' },
    summary: { es: 'Dos piezas dan jaque a la vez: imposible cubrir ni capturar.', en: 'Two pieces give check at once — impossible to block or capture.' },
    theory: {
      es: 'El jaque doble es el arma más contundente del ajedrez porque el rival NO puede bloquear ni capturar a ambas piezas: solo puede mover el rey.',
      en: 'Double check is chess’s deadliest weapon because the opponent cannot block or capture both attackers — only the king can move.',
    },
    orientation: 'white',
    fen: '3bkr2/3p1p2/4N3/8/8/8/8/4R1K1 w - - 0 1',
    steps: [
      {
        playerMove: 'e6c7',
        prompt: { es: 'Salta con el caballo a c7 para dar jaque doble (caballo + torre) y jaque mate.', en: 'Jump your knight to c7 to deliver a double-check checkmate (knight + rook)!' },
        explanation: { es: '¡Cc7#! Jaque doble imparable: el rey negro no tiene ninguna casilla de escape.', en: 'Nc7#! Unstoppable double-check checkmate with zero escape squares.' },
      },
    ],
  },
  {
    id: 'tactic-deflection',
    category: 'tactics',
    difficulty: 'advanced',
    emoji: '🧲',
    title: { es: 'Desviación', en: 'Deflection' },
    summary: { es: 'Obliga a la dama defensora a abandonar la última fila.', en: 'Force the defending queen to abandon the back rank.' },
    theory: {
      es: 'La desviación consiste en atraer a una pieza rival sobrecargada fuera de la casilla vital que está defendiendo, generalmente con un sacrificio irresistible.',
      en: 'Deflection lures an overloaded enemy defender away from the critical square it guards, often using a forcing sacrifice.',
    },
    orientation: 'white',
    fen: '2q3k1/5ppp/8/8/8/Q7/5PPP/4R1K1 w - - 0 1',
    steps: [
      {
        playerMove: 'a3a6',
        replyMove: 'c8a6',
        prompt: { es: 'Paso 1: La dama negra en c8 defiende e8. ¡Desvíala sacrificando tu dama en a6!', en: 'Step 1: Black’s queen on c8 defends e8 — deflect her by sacrificing your queen on a6!' },
        explanation: { es: '1. Da6! Si captura tu dama en a6, abandona la octava fila y deja e8 indefensa.', en: '1. Qa6! Capturing your queen on a6 abandons the 8th rank and leaves e8 undefended.' },
      },
      {
        playerMove: 'e1e8',
        prompt: { es: 'Paso 2: ¡Ahora remata con tu torre en e8!', en: 'Step 2: Now finish with your rook on e8!' },
        explanation: { es: '¡Te8#! Sacrificio de desviación digno de un gran maestro.', en: 'Re8#! A grandmaster-level deflection sacrifice.' },
      },
    ],
  },
  {
    id: 'tactic-remove-defender',
    category: 'tactics',
    difficulty: 'intermediate',
    emoji: '🗡️',
    title: { es: 'Eliminación del Defensor', en: 'Removing the Defender' },
    summary: { es: 'Elimina al caballo que protege h7 para dar mate inmediato.', en: 'Eliminate the knight guarding h7 to deliver instant checkmate.' },
    theory: {
      es: 'Cuando una única pieza enemiga sostiene la defensa de un punto de mate, capturarla primero (aunque cueste calidad) derrumba toda la fortaleza rival.',
      en: 'When a single enemy piece holds together the defense of a mating square, capturing it first collapses the opponent’s fortress.',
    },
    orientation: 'white',
    fen: '5rk1/4pp1p/5n2/8/8/3Q4/2B3PP/5RK1 w - - 0 1',
    steps: [
      {
        playerMove: 'f1f6',
        replyMove: 'e7f6',
        prompt: { es: 'Paso 1: El caballo en f6 defiende h7. ¡Elimínalo capturando con tu torre!', en: 'Step 1: The knight on f6 defends h7 — remove it by capturing with your rook!' },
        explanation: { es: '1. Txf6! Sacrificas la torre para destruir al único defensor de h7.', en: '1. Rxf6! You sacrifice the rook to eliminate the sole defender of h7.' },
      },
      {
        playerMove: 'd3h7',
        prompt: { es: 'Paso 2: ¡Ahora entra con tu dama en h7 para dar jaque mate!', en: 'Step 2: Now swing your queen to h7 for checkmate!' },
        explanation: { es: '¡Dxh7#! Sin el caballo defensor, el mate apoyado por el alfil de c2 es imparable.', en: 'Qxh7#! Without the defending knight, mate supported by the c2 bishop is unstoppable.' },
      },
    ],
  },

  // ==================== MATES ====================
  {
    id: 'mate-back-rank',
    category: 'mates',
    difficulty: 'basic',
    emoji: '🏰',
    title: { es: 'Mate del Pasillo', en: 'Back-Rank Mate' },
    summary: { es: 'Aprovecha un rey encerrado tras sus propios peones.', en: 'Punish a king trapped behind its own pawns.' },
    theory: {
      es: 'Cuando un rey enrocado no tiene ninguna casilla de escape ("aire") porque sus tres peones bloquean la salida, una torre o dama en la última fila da jaque mate inmediato.',
      en: 'When a castled king has no escape square ("luft") because its own pawns block the second rank, a rook or queen on the back rank delivers instant checkmate.',
    },
    orientation: 'white',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    steps: [
      {
        playerMove: 'd1d8',
        prompt: { es: 'El rey negro está atrapado en la fila 8 por sus peones. ¡Da jaque mate con tu torre!', en: 'The black king is trapped on the 8th rank by its pawns — deliver checkmate with your rook!' },
        explanation: { es: '¡Jaque mate del pasillo! 1. Td8# decide la partida al instante.', en: 'Back-rank checkmate! 1. Rd8# ends the game on the spot.' },
      },
    ],
  },
  {
    id: 'mate-smothered',
    category: 'mates',
    difficulty: 'intermediate',
    emoji: '🐴',
    title: { es: 'Mate de la Coz', en: 'Smothered Mate' },
    summary: { es: 'El caballo da mate a un rey completamente rodeado por sus piezas.', en: 'A knight checkmates a king completely boxed in by its own pieces.' },
    theory: {
      es: 'El Mate de la Coz es uno de los más bonitos del ajedrez: el rey rival está completamente rodeado por sus propias piezas y solo un caballo puede saltar por encima para dar mate.',
      en: 'Smothered Mate is one of chess’s most famous patterns: the enemy king is surrounded by its own pieces and only a knight can leap over them to deliver mate.',
    },
    orientation: 'white',
    fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
    steps: [
      {
        playerMove: 'h6f7',
        prompt: { es: 'El rey negro en h8 no puede moverse. ¡Salta con tu caballo para dar el Mate de la Coz!', en: 'The black king on h8 has zero escape squares — leap with your knight for Smothered Mate!' },
        explanation: { es: '¡Cf7#! Un rey asfixiado por su propia torre y peones cae ante un único caballo.', en: 'Nf7#! The king is smothered by its own rook and pawns.' },
      },
    ],
  },
  {
    id: 'mate-kiss-of-death',
    category: 'mates',
    difficulty: 'basic',
    emoji: '💋',
    title: { es: 'El Beso de la Muerte', en: 'Kiss of Death Mate' },
    summary: { es: 'La dama apoyada por otra pieza remata justo frente al rey.', en: 'A supported queen delivers mate right in front of the king.' },
    theory: {
      es: 'Cuando la dama se coloca pegada al rey enemigo estando defendida por un alfil, caballo, peón o rey, controla todas las casillas de escape y el rey no puede capturarla.',
      en: 'When the queen lands directly adjacent to the enemy king while protected by a friendly piece, she covers every escape square and cannot be captured.',
    },
    orientation: 'white',
    fen: '6k1/5ppp/8/8/2B5/8/5Q2/6K1 w - - 0 1',
    steps: [
      {
        playerMove: 'f2f7',
        replyMove: 'g8h8',
        prompt: { es: 'Paso 1: Tu alfil en c4 apoya f7. ¡Da jaque con tu dama en f7!', en: 'Step 1: Your bishop on c4 supports f7 — check with your queen on f7!' },
        explanation: { es: '1. Dxf7+ obliga al rey negro a retirarse a la esquina h8.', en: '1. Qxf7+ forces the black king into the corner on h8.' },
      },
      {
        playerMove: 'f7f8',
        prompt: { es: 'Paso 2: ¡Remata llevando la dama a f8 para dar jaque mate!', en: 'Step 2: Finish by moving your queen to f8 for checkmate!' },
        explanation: { es: '¡Df8#! Jaque mate impecable combinando la batería dama + alfil.', en: 'Qf8#! Clean checkmate using the queen-and-bishop battery.' },
      },
    ],
  },
  {
    id: 'mate-ladder',
    category: 'mates',
    difficulty: 'basic',
    emoji: '🪜',
    title: { es: 'Mate de Escalera (Dos Torres)', en: 'Ladder Mate (Two Rooks)' },
    summary: { es: 'Empuja al rey al borde del tablero alternando tus dos torres.', en: 'Push the king to the edge by alternating your two rooks.' },
    theory: {
      es: 'Con dos torres el método más seguro es la escalera: una torre corta el paso del rey en una fila y la otra da jaque en la fila siguiente hasta llevarlo al borde.',
      en: 'With two rooks, the cleanest method is the ladder: one rook cuts off the king while the other delivers check on the next rank until mate at the edge.',
    },
    orientation: 'white',
    fen: '4k3/R7/8/8/8/8/1R6/4K3 w - - 0 1',
    steps: [
      {
        playerMove: 'b2b8',
        prompt: { es: 'La torre en a7 ya impide que el rey baje a la fila 7. ¡Remata con tu torre de b2 en la fila 8!', en: 'Your rook on a7 already cuts off the 7th rank — finish the ladder mate with your b2 rook on the 8th rank!' },
        explanation: { es: '¡Tb8#! Las dos torres trabajan en equipo cortando todas las casillas de escape.', en: 'Rb8#! Both rooks work together to seal off every escape square.' },
      },
    ],
  },
  {
    id: 'mate-scholars',
    category: 'mates',
    difficulty: 'basic',
    emoji: '🎓',
    title: { es: 'Mate del Pastor', en: 'Scholar’s Mate' },
    summary: { es: 'El mate rápido más famoso apuntando a f7 con dama y alfil.', en: 'The most famous quick checkmate targeting f7 with queen and bishop.' },
    theory: {
      es: 'La casilla f7 solo está defendida por el rey al inicio de la partida. Si el rival no defiende f7 cuando sacas dama y alfil, el mate llega en la jugada 4.',
      en: 'Square f7 is guarded only by the king at the start. If Black overlooks f7 against your queen and bishop, checkmate arrives on move 4.',
    },
    orientation: 'white',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    steps: [
      {
        playerMove: 'h5f7',
        prompt: { es: 'Tu alfil en c4 apoya f7. ¡Captura f7 con tu dama para dar el Mate del Pastor!', en: 'Your bishop on c4 backs up f7 — capture on f7 with your queen for Scholar’s Mate!' },
        explanation: { es: '¡Dxf7#! Ahora ya sabes tanto darlo como reconocer la amenaza para defenderte.', en: 'Qxf7#! Now you know both how to deliver it and how to spot and defend against it.' },
      },
    ],
  },
  {
    id: 'mate-arabian',
    category: 'mates',
    difficulty: 'intermediate',
    emoji: '🏜️',
    title: { es: 'Mate Árabe', en: 'Arabian Mate' },
    summary: { es: 'Torre y caballo se coordinan para rematar al rey en la esquina.', en: 'Rook and knight team up to checkmate a cornered king.' },
    theory: {
      es: 'En el Mate Árabe el caballo cubre la casilla de escape diagonal (g8) y a la vez protege a la torre que da mate pegada al rey en la esquina.',
      en: 'In the Arabian Mate, the knight covers the diagonal escape square (g8) while also protecting the rook delivering mate next to the cornered king.',
    },
    orientation: 'white',
    fen: '7k/2R5/5N2/8/8/8/8/6K1 w - - 0 1',
    steps: [
      {
        playerMove: 'c7h7',
        prompt: { es: 'Tu caballo en f6 controla g8 y protege h7. ¡Remata con tu torre en h7!', en: 'Your f6 knight covers g8 and guards h7 — finish with your rook on h7!' },
        explanation: { es: '¡Th7#! El Mate Árabe es uno de los patrones más antiguos del ajedrez.', en: 'Rh7#! The Arabian Mate is one of the oldest checkmate patterns in chess.' },
      },
    ],
  },
  {
    id: 'mate-anastasia',
    category: 'mates',
    difficulty: 'advanced',
    emoji: '✨',
    title: { es: 'Mate de Anastasia', en: 'Anastasia’s Mate' },
    summary: { es: 'El caballo cierra las casillas de escape mientras la torre entra por la columna h.', en: 'The knight seals off escape squares while the rook strikes down the h-file.' },
    theory: {
      es: 'Un caballo en e7 bloquea las dos salidas del rey en el borde (g8 y g6) mientras su propio peón en g7 le estorba, permitiendo que una torre dé mate por la columna h.',
      en: 'A knight on e7 blocks both edge escape squares (g8 and g6) while Black’s own g7 pawn gets in the way, letting a rook deliver mate on the h-file.',
    },
    orientation: 'white',
    fen: '5r2/4N1pk/8/R7/8/8/8/6K1 w - - 0 1',
    steps: [
      {
        playerMove: 'a5h5',
        prompt: { es: 'Tu caballo en e7 ya corta g8 y g6. ¡Lleva tu torre a la columna h para dar mate!', en: 'Your e7 knight seals g8 and g6 — swing your rook to the h-file for checkmate!' },
        explanation: { es: '¡Th5#! Mate de Anastasia perfecto.', en: 'Rh5#! Textbook Anastasia’s Mate.' },
      },
    ],
  },
  {
    id: 'mate-boden',
    category: 'mates',
    difficulty: 'advanced',
    emoji: '⚔️',
    title: { es: 'Mate de Boden', en: 'Boden’s Mate' },
    summary: { es: 'Dos alfiles cruzados en diagonales atrapan al rey enrocado largo.', en: 'Two crisscrossing bishops checkmate a queenside-castled king.' },
    theory: {
      es: 'El Mate de Boden usa la pareja de alfiles en diagonales cruzadas: un alfil corta la huida hacia el centro y el otro remata por la diagonal paralela.',
      en: 'Boden’s Mate uses the bishop pair on crisscrossing diagonals: one bishop cuts off central escape while the other delivers mate.',
    },
    orientation: 'white',
    fen: '2kr4/p2p4/8/8/5B2/8/8/2K2B2 w - - 0 1',
    steps: [
      {
        playerMove: 'f1a6',
        prompt: { es: 'Tu alfil en f4 ya controla b8 y c7. ¡Cruza tu otro alfil a a6 para dar mate!', en: 'Your f4 bishop already covers b8 and c7 — swing your other bishop to a6 for mate!' },
        explanation: { es: '¡Aa6#! Dos alfiles cruzados bastan para dar uno de los mates más elegantes.', en: 'Ba6#! Two crisscrossing bishops deliver one of chess’s most elegant mates.' },
      },
    ],
  },

  // ==================== ENDGAMES ====================
  {
    id: 'endgame-promotion',
    category: 'endgames',
    difficulty: 'basic',
    emoji: '🏁',
    title: { es: 'Coronación con Apoyo del Rey', en: 'Pawn Promotion with King Support' },
    summary: { es: 'Usa tu rey delante del peón para asegurar la coronación.', en: 'Keep your king ahead of the pawn to guarantee promotion.' },
    theory: {
      es: 'En los finales de peones, tu rey es una pieza de ataque: cuando controla la casilla de coronación (e8), el peón corona sin que el rey enemigo pueda detenerlo.',
      en: 'In pawn endgames your king becomes an attacking piece: once it controls the promotion square (e8), the pawn queens effortlessly.',
    },
    orientation: 'white',
    fen: '8/4P3/4K3/8/8/8/8/7k w - - 0 1',
    steps: [
      {
        playerMove: 'e7e8q',
        prompt: { es: 'Tu rey protege e8. ¡Avanza el peón y corónalo en Dama!', en: 'Your king protects e8 — push the pawn and promote to a Queen!' },
        explanation: { es: '¡e8=D! Ahora tienes una ventaja decisiva para dar mate fácilmente.', en: 'e8=Q! You now have an overwhelming material advantage to force checkmate.' },
      },
    ],
  },
  {
    id: 'endgame-queen-mate',
    category: 'endgames',
    difficulty: 'basic',
    emoji: '👑',
    title: { es: 'Mate Final con Dama y Rey', en: 'Queen & King Checkmate' },
    summary: { es: 'Coordina tu rey y tu dama para dar mate en el borde.', en: 'Coordinate your king and queen to deliver checkmate on the edge.' },
    theory: {
      es: 'La dama sola no puede dar mate: necesita a tu rey justo enfrente del rey enemigo (oposición) para apoyar el golpe final.',
      en: 'A queen alone cannot checkmate — she needs your king directly facing the enemy king (opposition) to support the final blow.',
    },
    orientation: 'white',
    fen: '4k3/Q7/4K3/8/8/8/8/8 w - - 0 1',
    steps: [
      {
        playerMove: 'a7e7',
        prompt: { es: 'Tu rey en e6 protege e7. ¡Coloca tu dama en e7 justo frente al rey para dar mate!', en: 'Your king on e6 protects e7 — move your queen to e7 right in front of the king for checkmate!' },
        explanation: { es: '¡De7#! Mate clásico de dama apoyada por el rey en oposición.', en: 'Qe7#! Classic queen checkmate supported by the king in opposition.' },
      },
    ],
  },
  {
    id: 'endgame-opposition',
    category: 'endgames',
    difficulty: 'intermediate',
    emoji: '👑',
    title: { es: 'Oposición de Reyes', en: 'King Opposition' },
    summary: { es: 'Desplaza al rey rival tomando las casillas clave para coronar.', en: 'Outflank the enemy king by seizing the key squares to promote.' },
    theory: {
      es: 'En finales de rey y peón, avanzar el rey hacia el flanco para flanquear al rey enemigo te permite controlar la casilla de coronación y asegurar la victoria.',
      en: 'In king-and-pawn endgames, stepping your king forward to outflank the enemy king secures the promotion square and wins the game.',
    },
    orientation: 'white',
    fen: '4k3/8/4P3/4K3/8/8/8/8 w - - 0 1',
    steps: [
      {
        playerMove: 'e5f6',
        replyMove: 'e8f8',
        prompt: { es: 'Paso 1: Flanquea al rey negro llevando tu rey a f6 para controlar e7.', en: 'Step 1: Outflank the black king by stepping your king to f6 to control e7.' },
        explanation: { es: '1. Rf6 controla las casillas clave e7 y g7.', en: '1. Kf6 controls the key squares e7 and g7.' },
      },
      {
        playerMove: 'e6e7',
        prompt: { es: 'Paso 2: ¡Avanza el peón a e7 con jaque asegurando la coronación!', en: 'Step 2: Push the pawn to e7 with check to guarantee promotion!' },
        explanation: { es: '¡e7+! El rey negro debe apartarse y coronarás en la siguiente jugada.', en: 'e7+! The black king must step aside and you promote next move.' },
      },
    ],
  },
  {
    id: 'endgame-rook-mate',
    category: 'endgames',
    difficulty: 'basic',
    emoji: '♜',
    title: { es: 'Mate con Torre y Rey', en: 'Rook & King Checkmate' },
    summary: { es: 'Usa la oposición de tu rey para dar mate con una sola torre.', en: 'Use king opposition to deliver checkmate with a single rook.' },
    theory: {
      es: 'Con una sola torre necesitas que tu rey esté justo enfrente del rey enemigo (oposición directa) para quitarle las 3 casillas de escape mientras la torre remata en la última fila.',
      en: 'With a single rook, place your king directly opposite the enemy king to take away all three escape squares while the rook strikes on the back rank.',
    },
    orientation: 'white',
    fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1',
    steps: [
      {
        playerMove: 'a1a8',
        prompt: { es: 'Tu rey en e6 ya está en oposición perfecta. ¡Remata con tu torre en a8!', en: 'Your king on e6 holds perfect opposition — finish with your rook on a8!' },
        explanation: { es: '¡Ta8#! El mate más importante de todos los finales básicos.', en: 'Ra8#! The most essential checkmate of all basic endgames.' },
      },
    ],
  },
  {
    id: 'endgame-passed-pawn',
    category: 'endgames',
    difficulty: 'intermediate',
    emoji: '🏃',
    title: { es: 'Peón Pasado Alejado', en: 'Outside Passed Pawn' },
    summary: { es: 'Corre con tu peón libre mientras el rey rival está demasiado lejos.', en: 'Race your free pawn while the enemy king is too far away.' },
    theory: {
      es: 'Un peón pasado lejos de la acción (en el flanco opuesto) es imparable si el rey enemigo no puede entrar en el "cuadrado del peón".',
      en: 'An outside passed pawn on the far wing is unstoppable whenever the enemy king cannot step inside the "square of the pawn".',
    },
    orientation: 'white',
    fen: '8/8/8/p7/P6P/4k3/8/5K2 w - - 0 1',
    steps: [
      {
        playerMove: 'h4h5',
        replyMove: 'e3f4',
        prompt: { es: 'Paso 1: ¡Lanza tu peón pasado de la columna h hacia la coronación!', en: 'Step 1: Launch your passed h-pawn toward promotion!' },
        explanation: { es: '1. h5! El rey negro intenta correr hacia el flanco de rey, pero ya llega tarde.', en: '1. h5! Black’s king tries to sprint across, but it is already too late.' },
      },
      {
        playerMove: 'h5h6',
        prompt: { es: 'Paso 2: ¡Sigue avanzando a h6! El rey negro queda fuera del cuadrado.', en: 'Step 2: Keep pushing to h6! The black king is outside the square.' },
        explanation: { es: '¡h6! Ninguna pieza negra puede detener la coronación en h8.', en: 'h6! Nothing can stop your pawn from queening on h8.' },
      },
    ],
  },
  {
    id: 'endgame-stalemate',
    category: 'endgames',
    difficulty: 'advanced',
    emoji: '🛟',
    title: { es: 'Recurso de Ahogado (Tablas)', en: 'Stalemate Save (Draw)' },
    summary: { es: 'Salva una partida perdida sacrificando tu última pieza para ahogarte.', en: 'Save a lost game by sacrificing your last piece to force stalemate.' },
    theory: {
      es: 'Si tu rey no está en jaque pero no tienes ninguna jugada legal, ¡la partida es tablas por ahogado! Un recurso milagroso cuando vas muy por debajo en material.',
      en: 'If your king is not in check yet you have zero legal moves, the game is a draw by stalemate — a miraculous defensive resource when down material.',
    },
    orientation: 'white',
    fen: '7k/8/8/8/8/8/5qR1/7K w - - 0 1',
    steps: [
      {
        playerMove: 'g2g8',
        replyMove: 'h8g8',
        prompt: { es: 'Vas perdiendo por una dama, pero tu rey en h1 no tiene casillas. ¡Sacrifica tu torre en g8 con jaque!', en: 'You are down a queen, but your h1 king has no squares — sacrifice your rook on g8 with check!' },
        explanation: { es: '¡1. Tg8+ Rxg8 y AHOGADO! Tu rey en h1 no tiene jugadas legales y salvas unas tablas épicas.', en: '1. Rg8+ Kxg8 and STALEMATE! Your h1 king has no legal moves, saving an epic draw.' },
      },
    ],
  },
];
