import { Component, inject, OnInit, signal, ChangeDetectionStrategy, PLATFORM_ID, ChangeDetectorRef, ViewChild, HostListener, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { GameService } from './core/services/game.service';
import { PuzzleService, Level, Puzzle } from './core/services/puzzle.service';
import { PuzzlePlay, StorageService } from './core/services/storage.service';
import { ThemeService, BOARD_THEMES, PIECE_SETS } from './core/services/theme.service';
import { I18nService } from './core/services/i18n.service';
import { SoundService } from './core/services/sound.service';

import { BoardComponent } from './components/board/board.component';
import { PuzzleInfoComponent } from './components/puzzle-info/puzzle-info.component';
import { ControlsComponent } from './components/controls/controls.component';
import { CrownTrackerComponent } from './components/crown-tracker/crown-tracker.component';
import { HelpComponent } from './components/help/help.component';
import { TutorialComponent } from './components/tutorial/tutorial.component';
import { CoinDisplayComponent } from './components/coin-display/coin-display.component';
import { PuzzleBrowserComponent, PuzzleSelectionEvent } from './components/puzzle-browser/puzzle-browser.component';
import { MatchComponent } from './components/match/match.component';
import { AcademyComponent } from './components/academy/academy.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    BoardComponent,
    PuzzleInfoComponent,
    ControlsComponent,
    CrownTrackerComponent,
    HelpComponent,
    TutorialComponent,
    CoinDisplayComponent,
    PuzzleBrowserComponent,
    MatchComponent,
    AcademyComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  private destroyRef = inject(DestroyRef);
  private lastNavigatedId: string | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  readonly puzzleService = inject(PuzzleService);
  readonly gameService = inject(GameService);
  readonly storageService = inject(StorageService);
  readonly i18n = inject(I18nService);
  readonly themeService = inject(ThemeService);
  readonly soundService = inject(SoundService);

  readonly currentPuzzle = signal<Puzzle | null>(null);
  readonly currentLevel = signal<Level>('beginner');
  readonly currentBatchIndex = signal<number>(0);
  readonly currentThemeFilter = signal<string | null>(null);

  readonly puzzleIndexInBatch = signal<number>(0);
  readonly totalInBatch = signal<number>(0);
  readonly isLoading = signal<boolean>(true);
  readonly previousPlay = signal<PuzzlePlay | null>(null);
  readonly activeTab = signal<'play' | 'match' | 'academy' | 'levels' | 'styles'>('play');
  readonly isMobileHeaderOpen = signal(false);
  readonly pendingRoomCode = signal<string | null>(null);
  readonly toastMessage = signal<string | null>(null);

  readonly boardThemes = BOARD_THEMES;
  readonly pieceSets = PIECE_SETS;

  @ViewChild('tutorialModal') tutorialModal!: TutorialComponent;

  toggleHelp(helpComp: HelpComponent) {
    helpComp.open();
  }

  toggleTutorial(tutorialComp: TutorialComponent) {
    tutorialComp.open();
  }

  constructor() {
    // Listen for puzzle complete
    this.gameService.puzzleComplete$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(async () => {
        const p = this.currentPuzzle();
        if (p) {
          const level = this.currentLevel();

          // Calculate Coins
          const levelBaseRewards: Record<Level, number> = {
            beginner: 10,
            intermediate: 20,
            advanced: 30,
            master: 40,
            grandmaster: 50
          };
          const base = levelBaseRewards[level] || 10;
          const deduction = this.gameService.errorCount() * 5;
          const coinReward = Math.max(0, base - deduction);
          this.storageService.addCoins(coinReward);

          // Award 1 crown per puzzle (crowns replace rings)
          let crownsEarned = 1;
          this.storageService.addCrowns(level, 1);

          // Save detailed history
          this.storageService.savePlay(p.id, this.gameService.errorCount());
          this.storageService.incrementSolvedCount(level);
          
          // Batch completion: award 50 extra crowns only when every puzzle in batch is solved
          const isBatchComplete = await this.checkBatchCompletion(level, this.currentBatchIndex());
          if (isBatchComplete) {
            const didComplete = this.storageService.markBatchComplete(level, this.currentBatchIndex());
            if (didComplete) {
              crownsEarned += 50;
              this.storageService.lastCrownsEarned.set(crownsEarned);
            }
          }
          
          // Refresh local history view
          this.previousPlay.set(this.storageService.getPlay(p.id));
          this.cdr.markForCheck();
        }
      });
  }

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      // Auto-show tutorial if first time
      if (this.storageService.isFirstTime() || !this.storageService.hasSeenTutorial()) {
        setTimeout(() => {
          if (this.tutorialModal) {
            this.tutorialModal.open();
          }
        }, 800);
      }

      this.route.queryParams
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(params => {
          const searchRoom = typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('room')
            : null;
          const room = params['room'] || searchRoom;
          if (room) {
            this.pendingRoomCode.set(room);
            this.activeTab.set('match');
            this.isLoading.set(false);
            return;
          }

          const id = params['id'];
          const theme = params['theme'];

          if (theme) {
            this.currentThemeFilter.set(theme);
          }

          if (id && id === this.lastNavigatedId) {
            return;
          }

          if (id) {
            this.loadPuzzleById(id);
          } else if (this.storageService.isFirstTime()) {
            // First time user: start with the very first puzzle of Beginner
            this.loadFirstPuzzle();
          } else {
            this.loadRandomPuzzle();
          }
        });
    }
  }

  private async loadFirstPuzzle() {
    this.isLoading.set(true);
    const puzzle = await this.puzzleService.getPuzzleByIndex('beginner', 0, 0);
    this.currentLevel.set('beginner');
    this.currentBatchIndex.set(0);
    this.setupPuzzle(puzzle);
    this.updateUrl('beginner', 0, puzzle.id);
    this.isLoading.set(false);
  }

  private async loadPuzzleById(encodedId: string) {
    this.isLoading.set(true);
    const result = await this.puzzleService.getPuzzleById(encodedId);
    if (result) {
      this.currentLevel.set(result.level);
      this.currentBatchIndex.set(result.batchIndex);
      // We keep existing theme filter if one exists, unless it conflicts?
      // Usually deep link for specific ID should prioritize that puzzle.
      this.setupPuzzle(result.puzzle);
    } else {
      this.loadRandomPuzzle();
    }
    this.isLoading.set(false);
  }

  private async loadRandomPuzzle() {
    this.isLoading.set(true);
    const result = await this.puzzleService.getRandomPuzzle(
      this.currentLevel(),
      this.currentThemeFilter() ?? undefined
    );
    this.currentBatchIndex.set(result.batchIndex);
    this.setupPuzzle(result.puzzle);
    this.updateUrl(this.currentLevel(), result.batchIndex, result.puzzle.id);
    this.isLoading.set(false);
  }

  private async setupPuzzle(puzzle: Puzzle) {
    this.currentPuzzle.set(puzzle);
    this.gameService.loadPuzzle(puzzle);
    this.previousPlay.set(this.storageService.getPlay(puzzle.id));

    const level = this.currentLevel();
    const batchIdx = this.currentBatchIndex();
    const cached = this.puzzleService.getCachedBatch(level, batchIdx);

    if (cached) {
      const idx = cached.findIndex(p => p.id === puzzle.id);
      this.puzzleIndexInBatch.set(idx);
      this.totalInBatch.set(cached.length);
      if (idx >= cached.length - 6) {
        this.puzzleService.prefetchNextBatch(level, batchIdx);
      }
    } else {
      const batch = await this.puzzleService.getBatch(level, batchIdx);
      this.puzzleIndexInBatch.set(batch.findIndex(p => p.id === puzzle.id));
      this.totalInBatch.set(batch.length);
    }
    if (typeof document !== 'undefined') {
      document.title = `Rob Chess — ${this.i18n.t(level)} #${puzzle.id} (⚡${puzzle.rating})`;
    }
    this.cdr.markForCheck();
  }

  async onNextPuzzle() {
    if (this.isLoading()) return;

    const p = this.currentPuzzle();
    const level = this.currentLevel();
    const batchIdx = this.currentBatchIndex();
    const theme = this.currentThemeFilter() ?? undefined;
    const useRandom = this.storageService.randomNext();

    // Instant zero-flash transition when next puzzle is already in memory
    const cachedBatch = this.puzzleService.getCachedBatch(level, batchIdx);
    const canTransitionInstantly =
      !!p && !useRandom && !!cachedBatch &&
      (() => {
        const idx = cachedBatch.findIndex(item => item.id === p.id);
        if (idx === -1 || idx >= cachedBatch.length - 1) return false;
        if (!theme) return true;
        return cachedBatch.slice(idx + 1).some(item => item.themes.includes(theme));
      })();

    if (!canTransitionInstantly) {
      this.isLoading.set(true);
    }

    try {
      let nextPuzzle: Puzzle;
      let nextBatch: number;

      if (p && !useRandom) {
        const result = await this.puzzleService.getNextPuzzleInBatch(level, batchIdx, p.id, theme);
        nextPuzzle = result.puzzle;
        nextBatch = result.batchIndex;
      } else {
        const result = await this.puzzleService.getRandomPuzzle(level, theme);
        nextPuzzle = result.puzzle;
        nextBatch = result.batchIndex;
      }

      this.currentBatchIndex.set(nextBatch);
      await this.setupPuzzle(nextPuzzle);
      this.updateUrl(level, nextBatch, nextPuzzle.id);
    } finally {
      this.isLoading.set(false);
    }
  }

  onRetryPuzzle() {
    this.gameService.reset();
  }

  @HostListener('window:keydown.enter', ['$event'])
  handleEnterKey(event: Event) {
    // Only trigger if not typing in an input
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }
    this.onNextPuzzle();
  }

  setTab(tab: 'play' | 'match' | 'academy' | 'levels' | 'styles') {
    this.activeTab.set(tab);
  }

  getLevelEmoji(level: Level): string {
    switch (level) {
      case 'beginner': return '🌱';
      case 'intermediate': return '📈';
      case 'advanced': return '🔥';
      case 'master': return '🎓';
      case 'grandmaster': return '🏆';
    }
  }

  async onBrowserPuzzleSelect(ev: PuzzleSelectionEvent) {
    this.currentLevel.set(ev.level);
    this.currentBatchIndex.set(ev.batchIndex);
    this.currentThemeFilter.set(ev.theme);
    this.activeTab.set('play');
    await this.setupPuzzle(ev.puzzle);
    this.updateUrl(ev.level, ev.batchIndex, ev.puzzle.id);
  }

  @HostListener('window:pointerdown')
  handleFirstInteraction() {
    this.soundService.syncMusicOnInteraction();
  }

  toggleMobileHeader() {
    this.isMobileHeaderOpen.update(v => !v);
  }

  toggleSound() {
    this.storageService.setSoundEnabled(!this.storageService.soundEnabled());
  }

  toggleMusic() {
    this.soundService.toggleMusic();
  }

  toggleRandomNext() {
    this.storageService.setRandomNext(!this.storageService.randomNext());
  }

  onLevelChange(level: Level) {
    this.currentLevel.set(level);
    this.currentThemeFilter.set(null);
    this.loadRandomPuzzle();
  }

  onThemeChange(theme: string | null) {
    this.currentThemeFilter.set(theme);
    this.loadRandomPuzzle();
  }

  private updateUrl(level: string, batchIndex: number, puzzleId: string) {
    const theme = this.currentThemeFilter();
    const encodedId = `${level}_${batchIndex}_${puzzleId}`;
    this.lastNavigatedId = encodedId;
    this.router.navigate([], {
      queryParams: {
        id: encodedId,
        theme: theme || null
      },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  async onShare() {
    const url = window.location.href;
    const title = 'Rob Chess Puzzle';
    const text = `Check out this chess puzzle on Rob Chess!`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        this.copyToClipboard(url);
      }
    } else {
      this.copyToClipboard(url);
    }
  }

  onCopyLink() {
    this.copyToClipboard(window.location.href);
  }

  private copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      this.showToast(this.i18n.t('puzzleShared'));
    });
  }

  private showToast(message: string) {
    this.toastMessage.set(message);
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastTimer = null;
      this.toastMessage.set(null);
    }, 2600);
  }

  private async checkBatchCompletion(level: Level, batchIndex: number): Promise<boolean> {
    const batch = await this.puzzleService.getBatch(level, batchIndex);
    if (!batch.length) return false;
    return batch.every(puzzle => this.storageService.isPuzzleSolved(puzzle.id));
  }
}
