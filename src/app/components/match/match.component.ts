import { Component, inject, input, signal, computed, effect, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Chess } from 'chess.js';
import { BoardComponent, CoachArrow } from '../board/board.component';
import { BoardState } from '../../core/services/game.service';
import { StockfishService, AiDifficulty, CoachSuggestion } from '../../core/services/stockfish.service';
import { PeerMultiplayerService } from '../../core/services/peer-multiplayer.service';
import { SoundService } from '../../core/services/sound.service';
import { ThemeService } from '../../core/services/theme.service';
import { I18nService } from '../../core/services/i18n.service';

export type MatchMode = 'ai' | 'p2p';

@Component({
  selector: 'app-match',
  standalone: true,
  imports: [CommonModule, BoardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="match-layout">
      <!-- Board Column -->
      <section class="match-board-col">
        <app-board
          [externalBoardState]="boardState()"
          [coachArrows]="coachArrows()"
          (squareClicked)="onSquareClick($event)"
        ></app-board>

        <!-- Evaluation Bar when Coach Mode is active -->
        @if (coachMode() && (mode() === 'ai' || peer.status() === 'connected')) {
          <div class="eval-bar-wrap" [title]="evalScoreText()">
            <div class="eval-bar-track">
              <div class="eval-bar-white" [style.width.%]="evalWhitePercent()"></div>
            </div>
            <span class="eval-score">{{ evalScoreText() }}</span>
          </div>
        }

        <!-- Promotion Picker Modal -->
        @if (pendingPromotion(); as promo) {
          <div class="promo-backdrop" (click)="pendingPromotion.set(null)">
            <div class="promo-modal" (click)="$event.stopPropagation()">
              <div class="promo-title">{{ i18n.t('choosePromotion') }}</div>
              <div class="promo-choices">
                @for (pt of ['q', 'r', 'b', 'n']; track pt) {
                  <button class="promo-btn" (click)="confirmPromotion(pt)">
                    <img [src]="theme.getPieceUrl(promo.color, pt)" [alt]="pt" />
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </section>

      <!-- Side Controls & Lobby Column -->
      <section class="match-side-col">
        <!-- Mode Switcher -->
        <div class="mode-switch">
          <button class="mode-btn" [class.active]="mode() === 'ai'" (click)="setMode('ai')">
            🤖 {{ i18n.t('vsComputer') }}
          </button>
          <button class="mode-btn" [class.active]="mode() === 'p2p'" (click)="setMode('p2p')">
            🌐 {{ i18n.t('onlineP2P') }}
          </button>
        </div>

        <!-- Game Status Banner -->
        <div class="status-card" [class.game-over]="!!gameOverText()">
          @if (gameOverText()) {
            <div class="status-main">🏁 {{ gameOverText() }}</div>
          } @else if (mode() === 'ai' && stockfish.isThinking()) {
            <div class="status-main thinking">🤖 {{ i18n.t('aiThinking') }}</div>
          } @else if (mode() === 'p2p' && peer.status() !== 'connected') {
            <div class="status-main muted">🌐 {{ getPeerStatusLabel() }}</div>
          } @else {
            <div class="status-main">
              {{ isMyTurn() ? '✨ ' + i18n.t('yourTurn') : '⏳ ' + i18n.t('opponentTurn') }}
            </div>
          }
          <div class="status-sub">
            {{ i18n.t('movesCount', { count: moveHistory().length }) }}
          </div>
        </div>

        <!-- AI Controls -->
        @if (mode() === 'ai') {
          <div class="panel-card">
            <div class="panel-label">{{ i18n.t('aiDifficulty') }}</div>
            <div class="diff-pills">
              @for (d of difficulties; track d.id) {
                <button class="diff-pill" [class.active]="aiDifficulty() === d.id" (click)="aiDifficulty.set(d.id)">
                  {{ d.emoji }} {{ i18n.t(d.key) }}
                </button>
              }
            </div>

            <div class="panel-label">{{ i18n.t('playAs') }}</div>
            <div class="color-pills">
              <button class="color-pill" [class.active]="playerColor() === 'white'" (click)="startAiGame('white')">
                ⚪ {{ i18n.t('white') }}
              </button>
              <button class="color-pill" [class.active]="playerColor() === 'black'" (click)="startAiGame('black')">
                ⚫ {{ i18n.t('black') }}
              </button>
            </div>

            <div class="action-row">
              <button class="action-btn primary" (click)="startAiGame(playerColor())">
                🔄 {{ i18n.t('newGame') }}
              </button>
              <button class="action-btn" [disabled]="moveHistory().length < 2 || stockfish.isThinking()" (click)="undoAiMove()">
                ↩️ {{ i18n.t('undo') }}
              </button>
            </div>
          </div>
        }

        <!-- Online P2P Controls -->
        @if (mode() === 'p2p') {
          <div class="panel-card">
            @if (peer.status() === 'idle' || peer.status() === 'error' || peer.status() === 'disconnected') {
              <div class="panel-label">{{ i18n.t('createRoom') }}</div>
              <div class="color-pills">
                <button class="color-pill primary" (click)="createP2PRoom('white')">
                  ⚪ {{ i18n.t('hostWhite') }}
                </button>
                <button class="color-pill primary" (click)="createP2PRoom('black')">
                  ⚫ {{ i18n.t('hostBlack') }}
                </button>
              </div>

              <div class="divider-or">{{ i18n.t('orJoinRoom') }}</div>

              <div class="join-row">
                <input
                  class="room-input"
                  type="text"
                  maxlength="8"
                  [placeholder]="i18n.t('enterRoomCode')"
                  [value]="joinCodeInput()"
                  (input)="joinCodeInput.set($any($event.target).value)"
                  (keydown.enter)="joinP2PRoom()"
                />
                <button class="action-btn primary" (click)="joinP2PRoom()">
                  {{ i18n.t('join') }}
                </button>
              </div>

              @if (peer.errorMessage()) {
                <div class="peer-error">⚠️ {{ peer.errorMessage() }}</div>
              }
            } @else {
              <div class="room-active-box">
                <div class="room-code-row">
                  <span class="room-tag">{{ i18n.t('roomCode') }}</span>
                  <strong class="room-code">{{ peer.roomCode() }}</strong>
                  <span class="conn-dot" [class.online]="peer.status() === 'connected'"></span>
                </div>

                <div class="action-row">
                  <button class="action-btn primary" (click)="copyInviteLink()">
                    🔗 {{ inviteCopied() ? i18n.t('puzzleShared') : i18n.t('copyInvite') }}
                  </button>
                </div>

                <div class="action-row">
                  @if (peer.status() === 'connected') {
                    <button class="action-btn" (click)="requestRematch()">🔄 {{ i18n.t('rematch') }}</button>
                    <button class="action-btn danger" (click)="resignMatch()">🏳️ {{ i18n.t('resign') }}</button>
                  }
                  <button class="action-btn" (click)="leaveP2PRoom()">🚪 {{ i18n.t('leave') }}</button>
                </div>
              </div>
            }
          </div>
        }

        <!-- Shared Coach Mode Panel (AI & Online P2P) -->
        @if (mode() === 'ai' || peer.status() === 'connected') {
          <div class="panel-card">
            <button class="coach-toggle-btn" [class.active]="coachMode()" (click)="toggleCoachMode()">
              <span>🎓 {{ i18n.t('coachMode') }}</span>
              <span class="coach-pill">{{ coachMode() ? 'ON' : 'OFF' }}</span>
            </button>

            @if (coachMode()) {
              <div class="coach-box">
                @if (lastMoveFeedback(); as fb) {
                  <div class="coach-feedback" [class]="fb.kind">
                    {{ fb.text }}
                  </div>
                }

                <div class="panel-label">
                  {{ stockfish.isAnalyzing() ? '🔍 ' + i18n.t('coachAnalyzing') : '💡 ' + i18n.t('coachTopMoves') }}
                </div>

                @if (coachSuggestions().length > 0 && isMyTurn() && !gameOverText()) {
                  <div class="coach-list">
                    @for (s of coachSuggestions(); track s.rank) {
                      <button class="coach-move-btn" (click)="playCoachSuggestion(s)">
                        <span class="coach-rank" [attr.data-rank]="s.rank">#{{ s.rank }}</span>
                        <strong class="coach-san">{{ s.san }}</strong>
                        <span class="coach-reason">{{ getReasonLabel(s.reasonTag) }}</span>
                        <span class="coach-eval">{{ s.scoreText }}</span>
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }

        <!-- Compact Move History -->
        @if (moveHistory().length > 0) {
          <div class="panel-card history-card">
            <div class="panel-label">{{ i18n.t('moveHistory') }}</div>
            <div class="moves-list">
              @for (pair of movePairs(); track pair.num) {
                <span class="move-pair">
                  <span class="move-num">{{ pair.num }}.</span>
                  <span class="move-san">{{ pair.white }}</span>
                  @if (pair.black) {
                    <span class="move-san">{{ pair.black }}</span>
                  }
                </span>
              }
            </div>
          </div>
        }
      </section>
    </div>
  `,
  styleUrl: './match.component.css',
})
export class MatchComponent {
  readonly joinRoomCode = input<string | null>(null);

  readonly stockfish = inject(StockfishService);
  readonly peer = inject(PeerMultiplayerService);
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
  private sound = inject(SoundService);
  private destroyRef = inject(DestroyRef);

  private chess = new Chess();
  private selectedSquare: string | null = null;
  private lastMoveFrom: string | null = null;
  private lastMoveTo: string | null = null;
  private lastAutoJoinedCode: string | null = null;

  readonly mode = signal<MatchMode>('ai');
  readonly playerColor = signal<'white' | 'black'>('white');
  readonly aiDifficulty = signal<AiDifficulty>('normal');
  readonly coachMode = signal<boolean>(false);
  readonly coachSuggestions = signal<CoachSuggestion[]>([]);
  readonly evalCp = signal<number>(0);
  readonly evalScoreText = signal<string>('0.0');
  readonly lastMoveFeedback = signal<{ kind: 'great' | 'good' | 'warn'; text: string } | null>(null);
  readonly moveHistory = signal<string[]>([]);
  readonly gameOverText = signal<string | null>(null);
  readonly pendingPromotion = signal<{ from: string; to: string; color: 'w' | 'b' } | null>(null);
  readonly joinCodeInput = signal('');
  readonly inviteCopied = signal(false);

  readonly coachArrows = computed<CoachArrow[]>(() => {
    const canShow = this.mode() === 'ai' || this.peer.status() === 'connected';
    if (!canShow || !this.coachMode() || !this.isMyTurn() || this.gameOverText()) {
      return [];
    }
    const colors = ['#22c55e', '#38bdf8', '#a855f7'];
    return this.coachSuggestions().map((s, idx) => ({
      from: s.from,
      to: s.to,
      color: colors[idx] ?? '#a855f7',
      rank: s.rank,
    }));
  });

  readonly evalWhitePercent = computed(() => {
    const cp = Math.max(-600, Math.min(600, this.evalCp()));
    return Math.round(50 + (cp / 600) * 46);
  });

  readonly difficulties: { id: AiDifficulty; emoji: string; key: 'beginner' | 'intermediate' | 'advanced' | 'master' | 'grandmaster' }[] = [
    { id: 'easy', emoji: '🌱', key: 'beginner' },
    { id: 'normal', emoji: '📈', key: 'intermediate' },
    { id: 'hard', emoji: '🔥', key: 'advanced' },
    { id: 'master', emoji: '🎓', key: 'master' },
    { id: 'gm', emoji: '🏆', key: 'grandmaster' },
  ];

  readonly boardState = signal<BoardState>({
    fen: this.chess.fen(),
    selectedSquare: null,
    legalMoves: [],
    lastMoveFrom: null,
    lastMoveTo: null,
    inCheck: false,
    checkSquare: null,
    orientation: 'white',
  });

  readonly isMyTurn = computed(() => {
    const fenTurn = this.boardState().fen.split(' ')[1];
    return (this.playerColor() === 'white' && fenTurn === 'w') ||
           (this.playerColor() === 'black' && fenTurn === 'b');
  });

  readonly movePairs = computed(() => {
    const h = this.moveHistory();
    const pairs: { num: number; white: string; black?: string }[] = [];
    for (let i = 0; i < h.length; i += 2) {
      pairs.push({ num: i / 2 + 1, white: h[i], black: h[i + 1] });
    }
    return pairs;
  });

  constructor() {
    // Handle incoming P2P messages
    this.peer.messages$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => {
        if (msg.type === 'start') {
          this.playerColor.set(msg.hostColor === 'white' ? 'black' : 'white');
          this.resetBoard(msg.fen);
          if (this.coachMode() && this.isMyTurn()) {
            void this.refreshCoachAnalysis();
          }
        } else if (msg.type === 'move') {
          this.applyMove(msg.from, msg.to, msg.promotion, false);
        } else if (msg.type === 'resign') {
          this.gameOverText.set(this.i18n.t('opponentResigned'));
          this.sound.playWin();
        } else if (msg.type === 'rematch') {
          this.resetBoard();
          if (this.coachMode() && this.isMyTurn()) {
            void this.refreshCoachAnalysis();
          }
        }
      });

    // Auto-join room if opened via ?room=CODE invite link
    effect(() => {
      const code = this.joinRoomCode();
      if (code && code !== this.lastAutoJoinedCode) {
        this.lastAutoJoinedCode = code;
        this.mode.set('p2p');
        this.joinCodeInput.set(code);
        this.peer.joinRoom(code);
      }
    });
  }

  setMode(newMode: MatchMode): void {
    if (this.mode() === newMode) return;
    this.stockfish.stop();
    if (newMode === 'ai') {
      this.peer.disconnect();
      this.mode.set('ai');
      this.startAiGame('white');
    } else {
      this.mode.set('p2p');
      this.resetBoard();
    }
  }

  startAiGame(color: 'white' | 'black'): void {
    this.stockfish.newGame();
    this.playerColor.set(color);
    this.resetBoard();
    if (color === 'black') {
      void this.triggerAiMove();
    } else if (this.coachMode()) {
      void this.refreshCoachAnalysis();
    }
  }

  toggleCoachMode(): void {
    const next = !this.coachMode();
    this.coachMode.set(next);
    if (!next) {
      this.coachSuggestions.set([]);
      this.lastMoveFeedback.set(null);
    } else if ((this.mode() === 'ai' || this.peer.status() === 'connected') && this.isMyTurn() && !this.gameOverText()) {
      void this.refreshCoachAnalysis();
    }
  }

  playCoachSuggestion(s: CoachSuggestion): void {
    if (this.mode() === 'p2p' && this.peer.status() !== 'connected') return;
    if (!this.isMyTurn() || (this.mode() === 'ai' && this.stockfish.isThinking()) || this.gameOverText()) return;
    const promo = s.uci.length === 5 ? s.uci[4] : undefined;
    this.applyMove(s.from, s.to, promo, true);
  }

  getReasonLabel(tag: CoachSuggestion['reasonTag']): string {
    switch (tag) {
      case 'mate': return this.i18n.t('coachReasonMate');
      case 'check': return this.i18n.t('coachReasonCheck');
      case 'capture': return this.i18n.t('coachReasonCapture');
      case 'castle': return this.i18n.t('coachReasonCastle');
      case 'center': return this.i18n.t('coachReasonCenter');
      case 'develop': return this.i18n.t('coachReasonDevelop');
      default: return this.i18n.t('coachReasonSolid');
    }
  }

  private async refreshCoachAnalysis(): Promise<void> {
    const allowed = this.mode() === 'ai' || this.peer.status() === 'connected';
    if (!allowed || !this.coachMode() || !this.isMyTurn() || this.gameOverText()) return;
    const fen = this.chess.fen();
    const lines = await this.stockfish.analyzePosition(fen, 3, 11, 420);
    if (this.chess.fen() !== fen || !this.coachMode()) return;
    this.coachSuggestions.set(lines);
    if (lines[0]) {
      this.evalCp.set(lines[0].scoreCp);
      this.evalScoreText.set(lines[0].scoreText);
    }
  }

  createP2PRoom(hostColor: 'white' | 'black'): void {
    this.playerColor.set(hostColor);
    this.resetBoard();
    this.peer.createRoom(hostColor);
  }

  joinP2PRoom(): void {
    if (!this.joinCodeInput().trim()) return;
    this.resetBoard();
    this.peer.joinRoom(this.joinCodeInput());
  }

  leaveP2PRoom(): void {
    this.peer.disconnect();
    this.resetBoard();
  }

  copyInviteLink(): void {
    const url = this.peer.getInviteUrl();
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      this.inviteCopied.set(true);
      setTimeout(() => this.inviteCopied.set(false), 2200);
    });
  }

  requestRematch(): void {
    this.resetBoard();
    this.peer.send({ type: 'rematch' });
  }

  resignMatch(): void {
    this.gameOverText.set(this.i18n.t('youResigned'));
    this.sound.playFail();
    if (this.mode() === 'p2p') {
      this.peer.send({ type: 'resign' });
    }
  }

  undoAiMove(): void {
    if (this.mode() !== 'ai' || this.stockfish.isThinking()) return;
    this.chess.undo();
    this.chess.undo();
    this.selectedSquare = null;
    this.lastMoveFrom = null;
    this.lastMoveTo = null;
    this.gameOverText.set(null);
    this.lastMoveFeedback.set(null);
    this.moveHistory.set(this.chess.history());
    this.emitBoardState();
    if (this.coachMode()) {
      void this.refreshCoachAnalysis();
    }
  }

  onSquareClick(algebraic: string): void {
    if (this.gameOverText()) return;
    if (this.mode() === 'ai' && this.stockfish.isThinking()) return;
    if (this.mode() === 'p2p' && this.peer.status() !== 'connected') return;
    if (!this.isMyTurn()) return;

    const myColorChar = this.playerColor() === 'white' ? 'w' : 'b';

    if (this.selectedSquare) {
      const legal = this.chess.moves({ square: this.selectedSquare as any, verbose: true });
      const matching = legal.filter(m => m.to === algebraic);
      if (matching.length > 0) {
        if (matching.some(m => m.promotion)) {
          this.pendingPromotion.set({ from: this.selectedSquare, to: algebraic, color: myColorChar });
          return;
        }
        this.applyMove(this.selectedSquare, algebraic, undefined, true);
        return;
      }

      const piece = this.chess.get(algebraic as any);
      if (piece && piece.color === myColorChar) {
        this.selectedSquare = algebraic;
        this.emitBoardState();
        return;
      }

      this.selectedSquare = null;
      this.emitBoardState();
      return;
    }

    const piece = this.chess.get(algebraic as any);
    if (piece && piece.color === myColorChar) {
      this.selectedSquare = algebraic;
      this.emitBoardState();
    }
  }

  confirmPromotion(pieceType: string): void {
    const promo = this.pendingPromotion();
    if (!promo) return;
    this.pendingPromotion.set(null);
    this.applyMove(promo.from, promo.to, pieceType, true);
  }

  private applyMove(from: string, to: string, promotion: string | undefined, isLocalPlayer: boolean): void {
    try {
      const prevSuggestions = isLocalPlayer && this.coachMode() ? this.coachSuggestions() : [];
      const move = this.chess.move({ from, to, promotion });
      if (!move) return;

      if (isLocalPlayer && this.coachMode() && prevSuggestions.length > 0) {
        const playedUci = `${from}${to}${promotion ?? ''}`;
        const match = prevSuggestions.find(s => s.uci === playedUci);
        if (match?.rank === 1) {
          this.lastMoveFeedback.set({ kind: 'great', text: `✨ ${this.i18n.t('coachFeedbackBest')} (${move.san})` });
        } else if (match) {
          this.lastMoveFeedback.set({ kind: 'good', text: `👍 ${this.i18n.t('coachFeedbackGood')} (${move.san})` });
        } else {
          this.lastMoveFeedback.set({
            kind: 'warn',
            text: `⚠️ ${this.i18n.t('coachFeedbackBetter', { move: prevSuggestions[0].san })}`,
          });
        }
        this.coachSuggestions.set([]);
      }

      this.lastMoveFrom = from;
      this.lastMoveTo = to;
      this.selectedSquare = null;
      this.moveHistory.set(this.chess.history());
      this.emitBoardState();

      if (isLocalPlayer && this.mode() === 'p2p') {
        this.peer.send({ type: 'move', from, to, promotion });
      }

      if (this.checkGameOver()) return;

      if (isLocalPlayer && this.mode() === 'ai') {
        void this.triggerAiMove();
      } else if (!isLocalPlayer && this.coachMode()) {
        void this.refreshCoachAnalysis();
      }
    } catch {
      this.selectedSquare = null;
      this.emitBoardState();
    }
  }

  private async triggerAiMove(): Promise<void> {
    const best = await this.stockfish.getBestMove(this.chess.fen(), this.aiDifficulty());
    if (!best || this.mode() !== 'ai' || this.gameOverText()) return;
    const from = best.substring(0, 2);
    const to = best.substring(2, 4);
    const promotion = best.length === 5 ? best[4] : undefined;
    this.applyMove(from, to, promotion, false);
  }

  private checkGameOver(): boolean {
    if (this.chess.isCheckmate()) {
      const winnerIsWhite = this.chess.turn() === 'b';
      const iWon = (winnerIsWhite && this.playerColor() === 'white') || (!winnerIsWhite && this.playerColor() === 'black');
      this.gameOverText.set(iWon ? this.i18n.t('checkmateWin') : this.i18n.t('checkmateLoss'));
      if (iWon) this.sound.playWin(); else this.sound.playFail();
      return true;
    }
    if (this.chess.isDraw()) {
      this.gameOverText.set(this.i18n.t('drawGame'));
      return true;
    }
    return false;
  }

  private resetBoard(fen?: string): void {
    this.chess = fen ? new Chess(fen) : new Chess();
    this.selectedSquare = null;
    this.lastMoveFrom = null;
    this.lastMoveTo = null;
    this.pendingPromotion.set(null);
    this.gameOverText.set(null);
    this.coachSuggestions.set([]);
    this.lastMoveFeedback.set(null);
    this.evalCp.set(0);
    this.evalScoreText.set('0.0');
    this.moveHistory.set([]);
    this.emitBoardState();
  }

  private emitBoardState(): void {
    const legalMoves = this.selectedSquare
      ? this.chess.moves({ square: this.selectedSquare as any, verbose: true }).map(m => m.to)
      : [];

    let checkSquare: string | null = null;
    if (this.chess.inCheck()) {
      const board = this.chess.board();
      const turn = this.chess.turn();
      outer: for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
          const cell = board[r][f];
          if (cell && cell.type === 'k' && cell.color === turn) {
            checkSquare = `${'abcdefgh'[f]}${8 - r}`;
            break outer;
          }
        }
      }
    }

    this.boardState.set({
      fen: this.chess.fen(),
      selectedSquare: this.selectedSquare,
      legalMoves,
      lastMoveFrom: this.lastMoveFrom,
      lastMoveTo: this.lastMoveTo,
      inCheck: this.chess.inCheck(),
      checkSquare,
      orientation: this.playerColor(),
    });
  }

  getPeerStatusLabel(): string {
    switch (this.peer.status()) {
      case 'creating': return this.i18n.t('creatingRoom');
      case 'waiting': return this.i18n.t('waitingOpponent');
      case 'joining': return this.i18n.t('joiningRoom');
      case 'disconnected': return this.i18n.t('opponentDisconnected');
      case 'error': return this.i18n.t('connectionError');
      default: return this.i18n.t('createOrJoinPrompt');
    }
  }
}
