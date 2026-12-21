import {
  Component, inject, computed, signal, input, output, effect, ChangeDetectionStrategy, Output, EventEmitter
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { BoardState, GameService } from '../../core/services/game.service';
import { ThemeService } from '../../core/services/theme.service';
import { StorageService } from '../../core/services/storage.service';
import { SoundService } from '../../core/services/sound.service';
import { HintArrowComponent } from '../hint-arrow/hint-arrow.component';
import { I18nService, TranslationKey } from '../../core/services/i18n.service';

interface MoveAnimation {
  id: number;
  to: string;
  dx: number;
  dy: number;
  tilt: number;
  isKnight: boolean;
  isCapture: boolean;
}

interface CaptureEffect {
  id: number;
  square: string;
  piece: { type: string; color: 'w' | 'b' };
}

export interface CoachArrow {
  from: string;
  to: string;
  color: string;
  rank: number;
}

interface CellData {
  algebraic: string;
  file: string;
  rank: number;
  fileIndex: number;
  rankIndex: number;
  isLight: boolean;
  piece: { type: string; color: 'w' | 'b' } | null;
}

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [CommonModule, HintArrowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="board-container">
      <!-- Unified Status Bar above board -->
      <div class="board-status-bar">
        <div class="player-color-banner" [class.is-white]="boardState().orientation === 'white'" [class.is-black]="boardState().orientation === 'black'">
          <span class="player-dot" [class.is-white]="boardState().orientation === 'white'" [class.is-black]="boardState().orientation === 'black'"></span>
          <span>{{ i18n.t('youPlayAs') }} <strong>{{ boardState().orientation === 'white' ? i18n.t('white') : i18n.t('black') }}</strong></span>
        </div>
        @if (activePieceInfo(); as info) {
          <div class="active-piece-pill">
            <span class="piece-glyph">{{ info.glyph }}</span>
            <span>{{ info.label }}</span>
          </div>
        }
      </div>

      <div class="board-wrapper" [class.flipped]="flipped()">
        <!-- Rank labels -->
        <div class="rank-labels">
          @for (rank of rankLabels(); track rank) {
            <span class="rank-label">{{ rank }}</span>
          }
        </div>

        <!-- Themed Board Frame -->
        <div
          class="board-frame"
          [ngClass]="boardTheme().textureClass"
          [class.capture-shake]="boardShake()"
          [style]="boardGridStyle()"
        >
          <!-- Board grid -->
          <div class="board-grid">
            @for (cell of cells(); track cell.algebraic) {
              <div
                class="square"
                [id]="'sq-' + cell.algebraic"
                [class.sq-light]="cell.isLight"
                [class.sq-dark]="!cell.isLight"
                [class.selected]="boardState().selectedSquare === cell.algebraic"
                [class.last-move-from]="boardState().lastMoveFrom === cell.algebraic"
                [class.last-move-to]="boardState().lastMoveTo === cell.algebraic"
                [class.check]="boardState().checkSquare === cell.algebraic"
                [class.error]="errorSquare() === cell.algebraic"
                (click)="onSquareClick(cell.algebraic)"
                (mouseenter)="onSquareEnter(cell.algebraic)"
                (mouseleave)="onSquareLeave(cell.algebraic)"
              >
                <!-- Legal move dot -->
                @if (showLegal() && boardState().legalMoves.includes(cell.algebraic)) {
                  <div class="legal-dot" [class.capture-ring]="!!cell.piece"></div>
                }

                <!-- Captured piece KO death animation & comic impact burst -->
                @if (captureFx(); as fx) {
                  @if (fx.square === cell.algebraic) {
                    <div
                      class="captured-ghost"
                      [style.background-image]="getPieceUrl(fx.piece.color, fx.piece.type)"
                    ></div>
                    <div class="capture-burst">
                      <div class="burst-ring"></div>
                      <svg class="burst-star" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <polygon
                          points="50,4 61,32 92,22 72,47 96,68 65,67 62,96 44,72 16,84 30,57 6,40 36,36"
                          fill="#facc15"
                          stroke="#ef4444"
                          stroke-width="4"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </div>
                  }
                }

                <!-- Piece element -->
                @if (cell.piece) {
                  <div
                    class="piece"
                    [class.anim-slide]="moveAnim()?.to === cell.algebraic && !moveAnim()?.isKnight && !moveAnim()?.isCapture"
                    [class.anim-knight]="moveAnim()?.to === cell.algebraic && moveAnim()?.isKnight && !moveAnim()?.isCapture"
                    [class.anim-attack]="moveAnim()?.to === cell.algebraic && moveAnim()?.isCapture"
                    [style.--dx.%]="moveAnim()?.to === cell.algebraic ? moveAnim()!.dx : 0"
                    [style.--dy.%]="moveAnim()?.to === cell.algebraic ? moveAnim()!.dy : 0"
                    [style.--attack-tilt.deg]="moveAnim()?.to === cell.algebraic ? moveAnim()!.tilt : 0"
                    [style.background-image]="getPieceUrl(cell.piece.color, cell.piece.type)"
                    [attr.aria-label]="getPieceLabel(cell.piece.type)"
                  ></div>

                  <!-- Floating Piece Type Tooltip on select or hover -->
                  @if (boardState().selectedSquare === cell.algebraic || hoveredSquare() === cell.algebraic) {
                    <div
                      class="piece-tooltip"
                      [class.below]="cell.rankIndex === 0"
                      [class.align-left]="cell.fileIndex === 0"
                      [class.align-right]="cell.fileIndex === 7"
                    >
                      <span class="piece-tooltip-glyph">{{ getPieceGlyph(cell.piece.color, cell.piece.type) }}</span>
                      <span>{{ getPieceLabel(cell.piece.type) }}</span>
                    </div>
                  }
                }

                <!-- Coordinates -->
                @if (cell.fileIndex === 0) {
                  <span class="coord coord-rank">{{ cell.rank }}</span>
                }
                @if (cell.rankIndex === 7) {
                  <span class="coord coord-file">{{ cell.file }}</span>
                }
              </div>
            }

            <!-- Coach multi-arrow overlay (Top 3 suggested moves) -->
            @if (computedCoachArrows().length > 0) {
              <svg class="coach-arrows-svg" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  @for (a of computedCoachArrows(); track a.rank) {
                    <marker [id]="'coach-head-' + a.rank" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5" orient="auto">
                      <polygon points="0 0, 5 2.5, 0 5" [attr.fill]="a.color" />
                    </marker>
                  }
                </defs>
                @for (a of computedCoachArrows(); track a.rank) {
                  <line
                    [attr.x1]="a.x1"
                    [attr.y1]="a.y1"
                    [attr.x2]="a.x2"
                    [attr.y2]="a.y2"
                    [attr.stroke]="a.color"
                    [attr.stroke-width]="a.rank === 1 ? 18 : 13"
                    stroke-linecap="round"
                    [attr.opacity]="a.rank === 1 ? 0.88 : 0.62"
                    [attr.marker-end]="'url(#coach-head-' + a.rank + ')'"
                  />
                }
              </svg>
            }

            <!-- Hint arrow overlay (aligned to exact 8x8 grid) -->
            @if (!externalBoardState() && showHint() && hintMove()) {
              <app-hint-arrow
                [from]="hintMove()!.from"
                [to]="hintMove()!.to"
                [orientation]="boardState().orientation"
              ></app-hint-arrow>
            }
          </div>

          <!-- Puzzle Complete Overlay -->
          @if (!externalBoardState() && puzzleComplete()) {
            <div class="board-overlay complete-overlay">
              <div class="overlay-content">
                <div class="overlay-crown">👑</div>
                <div class="overlay-title">{{ i18n.t('puzzleComplete') }}</div>
                <!-- Rewards earned -->
                <div class="overlay-rewards">
                  <div class="reward-chip crowns-chip">
                    <span class="reward-icon">👑</span>
                    <span class="reward-value">+{{ storage.lastCrownsEarned() }}</span>
                  </div>
                  <div class="reward-chip coins-chip">
                    <span class="reward-icon">🪙</span>
                    <span class="reward-value">+{{ storage.lastCoinsEarned() }}</span>
                  </div>
                </div>
                <div class="overlay-actions">
                  <button class="overlay-btn next-btn" (click)="onNext()">
                    {{ i18n.t('nextPuzzle') }} ⏭️
                  </button>
                  <button class="overlay-btn retry-btn" (click)="onRetry()">
                    🔄 {{ i18n.t('retry') }}
                  </button>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- File labels -->
        <div class="file-labels">
          @for (file of fileLabels(); track file) {
            <span class="file-label">{{ file }}</span>
          }
        </div>
      </div>
    </div>
  `,
  styleUrl: './board.component.css',
})
export class BoardComponent {
  readonly externalBoardState = input<BoardState | null>(null);
  readonly coachArrows = input<CoachArrow[]>([]);
  readonly squareClicked = output<string>();

  @Output() nextPuzzle = new EventEmitter<void>();
  @Output() retryPuzzle = new EventEmitter<void>();

  private game = inject(GameService);
  private theme = inject(ThemeService);
  private sound = inject(SoundService);
  readonly storage = inject(StorageService);
  readonly i18n = inject(I18nService);

  readonly boardState = computed<BoardState>(() => this.externalBoardState() ?? this.game.boardState());
  readonly showLegal = this.game.showLegalMoves;
  readonly showHint = this.game.showHint;
  readonly errorSquare = this.game.errorSquare;
  readonly puzzleComplete = this.game.puzzleComplete;
  readonly hoveredSquare = signal<string | null>(null);

  readonly moveAnim = signal<MoveAnimation | null>(null);
  readonly captureFx = signal<CaptureEffect | null>(null);
  readonly boardShake = signal<boolean>(false);

  private prevFen: string | null = null;
  private prevBoard: Record<string, { type: string; color: 'w' | 'b' }> = {};
  private animCounter = 0;
  private animTimer: ReturnType<typeof setTimeout> | null = null;
  private captureTimer: ReturnType<typeof setTimeout> | null = null;
  private shakeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const state = this.boardState();
      const newBoard = this.parseFen(state.fen);

      if (this.prevFen && this.prevFen !== state.fen && state.lastMoveFrom && state.lastMoveTo) {
        const movedFromPiece = this.prevBoard[state.lastMoveFrom];
        const landedPiece = newBoard[state.lastMoveTo];

        if (movedFromPiece && landedPiece && movedFromPiece.color === landedPiece.color) {
          const fromPos = this.squareToGrid(state.lastMoveFrom, state.orientation);
          const toPos = this.squareToGrid(state.lastMoveTo, state.orientation);
          const dx = (fromPos.col - toPos.col) * 100;
          const dy = (fromPos.row - toPos.row) * 100;
          const tilt = dx === 0 ? 8 : (dx > 0 ? -10 : 10);

          // Detect normal capture or en passant capture
          let capturedPiece: { type: string; color: 'w' | 'b' } | null = null;
          let captureSquare = state.lastMoveTo;
          const targetBefore = this.prevBoard[state.lastMoveTo];
          if (targetBefore && targetBefore.color !== landedPiece.color) {
            capturedPiece = targetBefore;
          } else if (movedFromPiece.type === 'p' && state.lastMoveFrom[0] !== state.lastMoveTo[0]) {
            const epSq = `${state.lastMoveTo[0]}${state.lastMoveFrom[1]}`;
            const epPiece = this.prevBoard[epSq];
            if (epPiece && epPiece.color !== landedPiece.color && !newBoard[epSq]) {
              capturedPiece = epPiece;
              captureSquare = epSq;
            }
          }

          const isCapture = !!capturedPiece;
          const id = ++this.animCounter;

          this.moveAnim.set({
            id,
            to: state.lastMoveTo,
            dx,
            dy,
            tilt,
            isKnight: movedFromPiece.type === 'n',
            isCapture,
          });

          if (this.animTimer) clearTimeout(this.animTimer);
          this.animTimer = setTimeout(() => {
            if (this.moveAnim()?.id === id) this.moveAnim.set(null);
          }, isCapture ? 430 : 320);

          if (capturedPiece) {
            this.captureFx.set({ id, square: captureSquare, piece: capturedPiece });
            this.boardShake.set(true);
            this.sound.playCapture();

            if (this.captureTimer) clearTimeout(this.captureTimer);
            this.captureTimer = setTimeout(() => {
              if (this.captureFx()?.id === id) this.captureFx.set(null);
            }, 520);

            if (this.shakeTimer) clearTimeout(this.shakeTimer);
            this.shakeTimer = setTimeout(() => this.boardShake.set(false), 210);
          } else {
            this.sound.playMove();
          }
        }
      }

      this.prevFen = state.fen;
      this.prevBoard = newBoard;
    });
  }

  private squareToGrid(sq: string, orientation: 'white' | 'black'): { col: number; row: number } {
    const fileIdx = 'abcdefgh'.indexOf(sq[0]);
    const rankIdx = parseInt(sq[1], 10) - 1;
    return orientation === 'white'
      ? { col: fileIdx, row: 7 - rankIdx }
      : { col: 7 - fileIdx, row: rankIdx };
  }

  readonly activePieceInfo = computed(() => {
    const sq = this.boardState().selectedSquare ?? this.hoveredSquare();
    if (!sq) return null;
    const cell = this.cells().find(c => c.algebraic === sq);
    if (!cell?.piece) return null;
    return {
      glyph: this.getPieceGlyph(cell.piece.color, cell.piece.type),
      label: this.getPieceLabel(cell.piece.type),
    };
  });

  readonly flipped = computed(() => this.boardState().orientation === 'black');

  readonly hintMove = this.game.hintMove;

  readonly cells = computed<CellData[]>(() => {
    const board = this.parseFen(this.boardState().fen);
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const cells: CellData[] = [];

    const ranks = this.flipped()
      ? [1, 2, 3, 4, 5, 6, 7, 8]
      : [8, 7, 6, 5, 4, 3, 2, 1];

    const orderedFiles = this.flipped()
      ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
      : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

    for (let rankIdx = 0; rankIdx < 8; rankIdx++) {
      const rank = ranks[rankIdx];
      for (let fileIdx = 0; fileIdx < 8; fileIdx++) {
        const file = orderedFiles[fileIdx];
        const algebraic = `${file}${rank}`;
        const isLight = (files.indexOf(file) + rank) % 2 === 1;
        const piece = board[algebraic] ?? null;

        cells.push({
          algebraic,
          file,
          rank,
          fileIndex: fileIdx,
          rankIndex: rankIdx,
          isLight,
          piece,
        });
      }
    }
    return cells;
  });

  readonly rankLabels = computed(() => {
    const orientation = this.boardState().orientation;
    return orientation === 'white'
      ? ['8', '7', '6', '5', '4', '3', '2', '1']
      : ['1', '2', '3', '4', '5', '6', '7', '8'];
  });

  readonly fileLabels = computed(() => {
    const orientation = this.boardState().orientation;
    return orientation === 'white'
      ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
      : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];
  });

  readonly boardTheme = this.theme.boardTheme;

  readonly computedCoachArrows = computed(() => {
    const arrows = this.coachArrows();
    if (!arrows.length) return [];
    const orientation = this.boardState().orientation;
    return arrows
      .map(a => {
        const s = this.squareToGrid(a.from, orientation);
        const e = this.squareToGrid(a.to, orientation);
        const sx = s.col * 100 + 50;
        const sy = s.row * 100 + 50;
        const ex = e.col * 100 + 50;
        const ey = e.row * 100 + 50;
        const dx = ex - sx;
        const dy = ey - sy;
        const len = Math.hypot(dx, dy);
        if (!len) return null;
        const shrink = 22;
        const scale = (len - shrink) / len;
        return {
          rank: a.rank,
          color: a.color,
          x1: sx + dx * 0.14,
          y1: sy + dy * 0.14,
          x2: sx + dx * scale,
          y2: sy + dy * scale,
        };
      })
      .filter((x): x is NonNullable<typeof x> => !!x);
  });

  readonly boardGridStyle = computed(() => {
    const t = this.theme.boardTheme();
    return `--sq-light: ${t.light}; --sq-dark: ${t.dark}; --sq-selected: ${t.selected}; --sq-legal: ${t.legal}; --sq-last-move: ${t.lastMove}; --sq-check: ${t.check}; --frame-bg: ${t.frameBg}; --frame-border: ${t.frameBorder}; --board-radius: ${t.radius ?? '8px'};`;
  });

  getSquareColor(cell: CellData): string {
    return cell.isLight
      ? this.theme.boardTheme().light
      : this.theme.boardTheme().dark;
  }

  getPieceUrl(color: 'w' | 'b', piece: string): string {
    const url = this.theme.getPieceUrl(color, piece);
    return url.startsWith('var(') ? url : `url("${url}")`;
  }

  onSquareClick(algebraic: string): void {
    if (this.externalBoardState()) {
      this.squareClicked.emit(algebraic);
    } else {
      this.game.selectSquare(algebraic);
    }
  }

  onSquareEnter(algebraic: string): void {
    this.hoveredSquare.set(algebraic);
  }

  onSquareLeave(algebraic: string): void {
    if (this.hoveredSquare() === algebraic) {
      this.hoveredSquare.set(null);
    }
  }

  getPieceLabel(type: string): string {
    const key = `piece${type.toUpperCase()}` as TranslationKey;
    return this.i18n.t(key);
  }

  getPieceGlyph(color: 'w' | 'b', type: string): string {
    const glyphs: Record<string, string> = {
      wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
      bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
    };
    return glyphs[`${color}${type}`] ?? '♟';
  }

  onNext(): void {
    this.nextPuzzle.emit();
  }

  onRetry(): void {
    this.retryPuzzle.emit();
  }

  private parseFen(fen: string): Record<string, { type: string; color: 'w' | 'b' }> {
    const result: Record<string, { type: string; color: 'w' | 'b' }> = {};
    const ranks = fen.split(' ')[0].split('/');
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

    for (let rankIdx = 0; rankIdx < 8; rankIdx++) {
      const rank = 8 - rankIdx;
      let fileIdx = 0;
      for (const char of ranks[rankIdx]) {
        if (/\d/.test(char)) {
          fileIdx += parseInt(char);
        } else {
          const algebraic = `${files[fileIdx]}${rank}`;
          result[algebraic] = {
            type: char.toLowerCase(),
            color: char === char.toUpperCase() ? 'w' : 'b',
          };
          fileIdx++;
        }
      }
    }
    return result;
  }
}
