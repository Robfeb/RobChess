import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chess } from 'chess.js';
import { BoardComponent, CoachArrow } from '../board/board.component';
import { BoardState } from '../../core/services/game.service';
import { StorageService } from '../../core/services/storage.service';
import { SoundService } from '../../core/services/sound.service';
import { I18nService } from '../../core/services/i18n.service';
import {
  ACADEMY_LESSONS,
  AcademyLesson,
  LessonCategory,
  LocalizedText,
} from '../../core/data/academy-lessons';

@Component({
  selector: 'app-academy',
  standalone: true,
  imports: [CommonModule, BoardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!activeLesson()) {
      <!-- Academy Catalog View -->
      <div class="academy-shell">
        <div class="academy-header">
          <div>
            <h2>📚 {{ i18n.t('academyTitle') }}</h2>
            <p class="academy-sub">{{ i18n.t('academySubtitle') }}</p>
          </div>
          <div class="progress-pill">
            ✅ {{ completedCount() }} / {{ allLessons.length }}
          </div>
        </div>

        <!-- Category Tabs -->
        <div class="cat-tabs">
          <button class="cat-tab" [class.active]="selectedCategory() === 'all'" (click)="selectedCategory.set('all')">
            ✨ {{ i18n.t('statusAll') }}
          </button>
          <button class="cat-tab" [class.active]="selectedCategory() === 'openings'" (click)="selectedCategory.set('openings')">
            🚀 {{ i18n.t('catOpenings') }}
          </button>
          <button class="cat-tab" [class.active]="selectedCategory() === 'tactics'" (click)="selectedCategory.set('tactics')">
            ⚔️ {{ i18n.t('catTactics') }}
          </button>
          <button class="cat-tab" [class.active]="selectedCategory() === 'mates'" (click)="selectedCategory.set('mates')">
            👑 {{ i18n.t('catMates') }}
          </button>
          <button class="cat-tab" [class.active]="selectedCategory() === 'endgames'" (click)="selectedCategory.set('endgames')">
            🏁 {{ i18n.t('catEndgames') }}
          </button>
        </div>

        <!-- Lessons Grid -->
        <div class="lessons-grid">
          @for (lesson of filteredLessons(); track lesson.id) {
            <button
              class="lesson-card"
              [class.completed]="storage.isLessonCompleted(lesson.id)"
              (click)="openLesson(lesson)"
            >
              <div class="lc-top">
                <span class="lc-emoji">{{ lesson.emoji }}</span>
                @if (storage.isLessonCompleted(lesson.id)) {
                  <span class="lc-badge done">✓ {{ i18n.t('solved') }}</span>
                } @else {
                  <span class="lc-badge reward">+5 👑 · +25 🪙</span>
                }
              </div>
              <div class="lc-title">{{ pickText(lesson.title) }}</div>
              <p class="lc-summary">{{ pickText(lesson.summary) }}</p>
              <div class="lc-footer">
                <span class="lc-diff" [attr.data-diff]="lesson.difficulty">
                  {{ getDifficultyLabel(lesson.difficulty) }}
                </span>
                <span class="lc-cta">▶ {{ i18n.t('startLesson') }}</span>
              </div>
            </button>
          }
        </div>
      </div>
    } @else {
      <!-- Interactive Lesson View (Theory + Guided Board Practice) -->
      @let lesson = activeLesson()!;
      <div class="lesson-runner">
        <div class="runner-top">
          <button class="back-list-btn" (click)="closeLesson()">← {{ i18n.t('allLessons') }}</button>
          <span class="runner-lesson-name">{{ lesson.emoji }} {{ pickText(lesson.title) }}</span>
          <span class="step-badge">
            {{ Math.min(stepIndex() + 1, lesson.steps.length) }} / {{ lesson.steps.length }}
          </span>
        </div>

        <!-- Coach Guidance Box (placed ABOVE board on mobile so instructions are always visible!) -->
        <div class="coach-area">
          @if (lessonCompleted()) {
            <div class="coach-card success">
              <div class="coach-card-title">🎉 {{ i18n.t('lessonCompleteTitle') }}</div>
              @if (lastExplanation()) {
                <p class="coach-exp-text">{{ lastExplanation() }}</p>
              }
              @if (justEarnedReward()) {
                <div class="reward-earned">+5 👑 &nbsp; +25 🪙</div>
              }
              <div class="runner-actions">
                <button class="runner-btn primary" (click)="nextLesson()">
                  {{ i18n.t('nextLesson') }} ⏭️
                </button>
                <button class="runner-btn" (click)="restartLesson()">
                  🔄 {{ i18n.t('retry') }}
                </button>
              </div>
            </div>
          } @else {
            <div class="coach-card" [class.wrong]="wrongMoveFlash()">
              @if (lastExplanation()) {
                <div class="prev-explanation">✅ {{ lastExplanation() }}</div>
              }
              <div class="coach-prompt">
                🎯 {{ pickText(lesson.steps[stepIndex()].prompt) }}
              </div>
              @if (wrongMoveFlash()) {
                <div class="wrong-msg">❌ {{ i18n.t('lessonTryAgain') }}</div>
              }
              <div class="runner-actions">
                <button class="runner-btn" [class.active]="showStepHint()" (click)="showStepHint.set(!showStepHint())">
                  💡 {{ i18n.t('hint') }}
                </button>
                <button class="runner-btn" (click)="restartLesson()">
                  🔄 {{ i18n.t('retry') }}
                </button>
              </div>
            </div>
          }
        </div>

        <section class="lesson-board-col">
          <app-board
            [externalBoardState]="boardState()"
            [coachArrows]="hintArrow()"
            (squareClicked)="onSquareClick($event)"
          ></app-board>
        </section>

        <div class="theory-card">
          <div class="theory-title">{{ lesson.emoji }} {{ pickText(lesson.title) }}</div>
          <p class="theory-body">{{ pickText(lesson.theory) }}</p>
        </div>
      </div>
    }
  `,
  styleUrl: './academy.component.css',
})
export class AcademyComponent {
  readonly storage = inject(StorageService);
  readonly i18n = inject(I18nService);
  private sound = inject(SoundService);

  readonly Math = Math;
  readonly allLessons = ACADEMY_LESSONS;
  readonly selectedCategory = signal<'all' | LessonCategory>('all');
  readonly activeLesson = signal<AcademyLesson | null>(null);
  readonly stepIndex = signal(0);
  readonly lessonCompleted = signal(false);
  readonly justEarnedReward = signal(false);
  readonly showStepHint = signal(false);
  readonly wrongMoveFlash = signal(false);
  readonly lastExplanation = signal<string | null>(null);

  private chess = new Chess();
  private selectedSquare: string | null = null;
  private lastMoveFrom: string | null = null;
  private lastMoveTo: string | null = null;
  private replyTimer: ReturnType<typeof setTimeout> | null = null;
  private isReplying = false;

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

  readonly completedCount = computed(() =>
    this.allLessons.filter(l => this.storage.completedLessons().has(l.id)).length
  );

  readonly filteredLessons = computed(() => {
    const cat = this.selectedCategory();
    return cat === 'all' ? this.allLessons : this.allLessons.filter(l => l.category === cat);
  });

  readonly hintArrow = computed<CoachArrow[]>(() => {
    const lesson = this.activeLesson();
    if (!lesson || !this.showStepHint() || this.lessonCompleted()) return [];
    const step = lesson.steps[this.stepIndex()];
    if (!step) return [];
    return [{
      from: step.playerMove.substring(0, 2),
      to: step.playerMove.substring(2, 4),
      color: '#22c55e',
      rank: 1,
    }];
  });

  pickText(txt: LocalizedText): string {
    const lang = this.i18n.lang();
    return lang === 'es' || lang === 'ca' ? txt.es : txt.en;
  }

  getDifficultyLabel(diff: AcademyLesson['difficulty']): string {
    switch (diff) {
      case 'basic': return `🌱 ${this.i18n.t('beginner')}`;
      case 'intermediate': return `📈 ${this.i18n.t('intermediate')}`;
      case 'advanced': return `🔥 ${this.i18n.t('advanced')}`;
    }
  }

  openLesson(lesson: AcademyLesson): void {
    this.clearTimer();
    this.activeLesson.set(lesson);
    this.loadLessonState(lesson);
  }

  closeLesson(): void {
    this.clearTimer();
    this.activeLesson.set(null);
  }

  restartLesson(): void {
    const lesson = this.activeLesson();
    if (lesson) {
      this.clearTimer();
      this.loadLessonState(lesson);
    }
  }

  nextLesson(): void {
    const current = this.activeLesson();
    if (!current) return;
    const idx = this.allLessons.findIndex(l => l.id === current.id);
    const next = this.allLessons[(idx + 1) % this.allLessons.length];
    this.openLesson(next);
  }

  private loadLessonState(lesson: AcademyLesson): void {
    this.chess = new Chess(lesson.fen);
    this.selectedSquare = null;
    this.lastMoveFrom = null;
    this.lastMoveTo = null;
    this.isReplying = false;
    this.stepIndex.set(0);
    this.lessonCompleted.set(false);
    this.justEarnedReward.set(false);
    this.showStepHint.set(false);
    this.wrongMoveFlash.set(false);
    this.lastExplanation.set(null);
    this.emitBoardState(lesson.orientation);
  }

  onSquareClick(algebraic: string): void {
    const lesson = this.activeLesson();
    if (!lesson || this.lessonCompleted() || this.isReplying) return;

    const myColor = lesson.orientation === 'white' ? 'w' : 'b';

    if (this.selectedSquare) {
      const legal = this.chess.moves({ square: this.selectedSquare as any, verbose: true });
      const target = legal.find(m => m.to === algebraic);
      if (target) {
        this.attemptStepMove(this.selectedSquare, algebraic, lesson);
        return;
      }

      const piece = this.chess.get(algebraic as any);
      if (piece && piece.color === myColor) {
        this.selectedSquare = algebraic;
        this.emitBoardState(lesson.orientation);
        return;
      }

      this.selectedSquare = null;
      this.emitBoardState(lesson.orientation);
      return;
    }

    const piece = this.chess.get(algebraic as any);
    if (piece && piece.color === myColor) {
      this.selectedSquare = algebraic;
      this.emitBoardState(lesson.orientation);
    }
  }

  private attemptStepMove(from: string, to: string, lesson: AcademyLesson): void {
    const step = lesson.steps[this.stepIndex()];
    if (!step) return;

    const expectedFrom = step.playerMove.substring(0, 2);
    const expectedTo = step.playerMove.substring(2, 4);
    const expectedPromo = step.playerMove.length === 5 ? step.playerMove[4] : undefined;

    if (from === expectedFrom && to === expectedTo) {
      this.chess.move({ from, to, promotion: expectedPromo });
      this.lastMoveFrom = from;
      this.lastMoveTo = to;
      this.selectedSquare = null;
      this.showStepHint.set(false);
      this.wrongMoveFlash.set(false);
      this.lastExplanation.set(this.pickText(step.explanation));
      this.emitBoardState(lesson.orientation);

      const isLast = this.stepIndex() >= lesson.steps.length - 1;
      if (isLast) {
        this.lessonCompleted.set(true);
        const earned = this.storage.markLessonComplete(lesson.id);
        this.justEarnedReward.set(earned);
        this.sound.playWin();
      } else if (step.replyMove) {
        this.isReplying = true;
        this.replyTimer = setTimeout(() => {
          const rf = step.replyMove!.substring(0, 2);
          const rt = step.replyMove!.substring(2, 4);
          const rp = step.replyMove!.length === 5 ? step.replyMove![4] : undefined;
          try {
            this.chess.move({ from: rf, to: rt, promotion: rp });
            this.lastMoveFrom = rf;
            this.lastMoveTo = rt;
          } catch {}
          this.stepIndex.update(v => v + 1);
          this.isReplying = false;
          this.emitBoardState(lesson.orientation);
        }, 450);
      } else {
        this.stepIndex.update(v => v + 1);
      }
    } else {
      this.selectedSquare = null;
      this.wrongMoveFlash.set(true);
      this.sound.playFail();
      this.emitBoardState(lesson.orientation);
    }
  }

  private clearTimer(): void {
    if (this.replyTimer) {
      clearTimeout(this.replyTimer);
      this.replyTimer = null;
    }
  }

  private emitBoardState(orientation: 'white' | 'black'): void {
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
      orientation,
    });
  }
}
