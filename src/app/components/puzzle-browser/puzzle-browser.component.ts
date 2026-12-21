import { Component, inject, input, output, signal, computed, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PuzzleService, Level, LEVELS, Puzzle } from '../../core/services/puzzle.service';
import { StorageService } from '../../core/services/storage.service';
import { I18nService, TranslationKey } from '../../core/services/i18n.service';

export interface PuzzleSelectionEvent {
  puzzle: Puzzle;
  level: Level;
  batchIndex: number;
  theme: string | null;
}

@Component({
  selector: 'app-puzzle-browser',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="browser-shell">
      <div class="browser-top">
        <div class="browser-heading">
          <h2>🗺️ {{ i18n.t('explore') }}</h2>
          <p class="browser-desc">{{ getLevelDescription(selectedLevel()) }}</p>
        </div>
        <button class="back-btn" (click)="close.emit()">
          ♟️ {{ i18n.t('backToBoard') }}
        </button>
      </div>

      <!-- Difficulty Cards -->
      <div class="difficulty-grid">
        @for (lvl of levels; track lvl) {
          <button
            class="difficulty-card"
            [class.active]="selectedLevel() === lvl"
            [attr.data-level]="lvl"
            (click)="selectLevel(lvl)"
          >
            <div class="diff-top">
              <span class="diff-emoji">{{ getEmoji(lvl) }}</span>
              <span class="diff-elo">{{ getEloRange(lvl) }}</span>
            </div>
            <div class="diff-name">{{ i18n.t(lvl) }}</div>
            <div class="diff-meta">
              <span>👑 {{ storage.getCrowns(lvl) }}</span>
            </div>
          </button>
        }
      </div>

      <!-- Dedicated Filters Bar -->
      <div class="filters-bar">
        <!-- Theme Dropdown -->
        <div class="filter-group">
          <label>{{ i18n.t('filterByTheme') }}</label>
          <select
            class="filter-select"
            [value]="selectedTheme() ?? ''"
            (change)="onThemeChange($any($event.target).value)"
          >
            <option value="">-- {{ i18n.t('allThemes') }} --</option>
            @for (th of availableThemes(); track th) {
              <option [value]="th">{{ formatTheme(th) }}</option>
            }
          </select>
        </div>

        <!-- Batch Selector -->
        <div class="filter-group batch-group">
          <label>{{ i18n.t('batch') }} ({{ selectedBatch() + 1 }} / {{ totalBatches() }})</label>
          <div class="batch-nav">
            <button class="mini-nav-btn" [disabled]="selectedBatch() <= 0" (click)="changeBatch(selectedBatch() - 1)">◀</button>
            <select
              class="filter-select"
              [value]="selectedBatch()"
              (change)="changeBatch(+$any($event.target).value)"
            >
              @for (b of batchOptions(); track b) {
                <option [value]="b">{{ i18n.t('batch') }} #{{ b + 1 }}</option>
              }
            </select>
            <button class="mini-nav-btn" [disabled]="selectedBatch() >= totalBatches() - 1" (click)="changeBatch(selectedBatch() + 1)">▶</button>
          </div>
        </div>

        <!-- Status Filter -->
        <div class="filter-group">
          <label>{{ i18n.t('solved') }}</label>
          <div class="status-pills">
            <button class="status-pill" [class.active]="statusFilter() === 'all'" (click)="setStatusFilter('all')">
              {{ i18n.t('statusAll') }}
            </button>
            <button class="status-pill" [class.active]="statusFilter() === 'pending'" (click)="setStatusFilter('pending')">
              {{ i18n.t('statusPending') }}
            </button>
            <button class="status-pill" [class.active]="statusFilter() === 'solved'" (click)="setStatusFilter('solved')">
              {{ i18n.t('statusSolved') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Summary & Pagination Header -->
      <div class="results-bar">
        <span class="results-count">
          {{ i18n.t('puzzlesFound', { count: filteredPuzzles().length }) }}
        </span>
        @if (totalPages() > 1) {
          <div class="pager">
            <button class="mini-nav-btn" [disabled]="page() <= 0" (click)="page.set(page() - 1)">◀</button>
            <span class="page-label">{{ page() + 1 }} / {{ totalPages() }}</span>
            <button class="mini-nav-btn" [disabled]="page() >= totalPages() - 1" (click)="page.set(page() + 1)">▶</button>
          </div>
        }
      </div>

      <!-- Puzzles Grid -->
      @if (loadingBatch()) {
        <div class="browser-loading">
          <div class="mini-spinner"></div>
          <span>{{ i18n.t('loading') }}</span>
        </div>
      } @else if (pagedPuzzles().length === 0) {
        <div class="empty-state">{{ i18n.t('noPuzzlesFound') }}</div>
      } @else {
        <div class="puzzles-grid">
          @for (item of pagedPuzzles(); track item.puzzle.id) {
            <button
              class="puzzle-card"
              [class.is-solved]="storage.isPuzzleSolved(item.puzzle.id)"
              [class.is-current]="currentPuzzleId() === item.puzzle.id"
              (click)="pickPuzzle(item.puzzle)"
            >
              <div class="pc-top">
                <span class="pc-num">#{{ item.index + 1 }}</span>
                <span class="pc-rating">⚡ {{ item.puzzle.rating }}</span>
              </div>
              <div class="pc-themes">
                @for (th of item.puzzle.themes.slice(0, 3); track th) {
                  <span class="pc-tag">{{ formatTheme(th) }}</span>
                }
              </div>
              <div class="pc-footer">
                @if (storage.isPuzzleSolved(item.puzzle.id)) {
                  <span class="pc-status solved">✓ {{ i18n.t('solved') }}</span>
                } @else {
                  <span class="pc-status play">▶ {{ i18n.t('play') }}</span>
                }
                <span class="pc-moves">{{ item.puzzle.total_moves }}m</span>
              </div>
            </button>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './puzzle-browser.component.css',
})
export class PuzzleBrowserComponent {
  readonly initialLevel = input<Level>('beginner');
  readonly initialBatch = input<number>(0);
  readonly initialTheme = input<string | null>(null);
  readonly currentPuzzleId = input<string | null>(null);

  readonly puzzleSelect = output<PuzzleSelectionEvent>();
  readonly close = output<void>();

  private puzzleService = inject(PuzzleService);
  readonly storage = inject(StorageService);
  readonly i18n = inject(I18nService);

  readonly levels = LEVELS;
  readonly selectedLevel = signal<Level>('beginner');
  readonly selectedBatch = signal<number>(0);
  readonly selectedTheme = signal<string | null>(null);
  readonly statusFilter = signal<'all' | 'pending' | 'solved'>('all');
  readonly page = signal<number>(0);
  readonly pageSize = 24;

  readonly totalBatches = signal<number>(1);
  readonly availableThemes = signal<string[]>([]);
  readonly batchPuzzles = signal<Puzzle[]>([]);
  readonly loadingBatch = signal<boolean>(false);

  private initialized = false;

  constructor() {
    effect(() => {
      if (!this.initialized) {
        this.initialized = true;
        const lvl = this.initialLevel();
        const batch = this.initialBatch();
        const theme = this.initialTheme();
        this.selectedLevel.set(lvl);
        this.selectedBatch.set(batch);
        this.selectedTheme.set(theme);
        void this.loadLevelMetadata(lvl, batch);
      }
    });
  }

  readonly batchOptions = computed(() => {
    const count = Math.min(this.totalBatches(), 200);
    return Array.from({ length: count }, (_, i) => i);
  });

  readonly filteredPuzzles = computed(() => {
    const puzzles = this.batchPuzzles();
    const theme = this.selectedTheme();
    const status = this.statusFilter();
    const solvedSet = this.storage.solvedIds();

    const result: { puzzle: Puzzle; index: number }[] = [];
    for (let i = 0; i < puzzles.length; i++) {
      const p = puzzles[i];
      if (theme && !p.themes.includes(theme)) continue;
      const isSolved = solvedSet.has(p.id);
      if (status === 'solved' && !isSolved) continue;
      if (status === 'pending' && isSolved) continue;
      result.push({ puzzle: p, index: i });
    }
    return result;
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredPuzzles().length / this.pageSize)));

  readonly pagedPuzzles = computed(() => {
    const start = this.page() * this.pageSize;
    return this.filteredPuzzles().slice(start, start + this.pageSize);
  });

  async selectLevel(level: Level): Promise<void> {
    if (this.selectedLevel() === level) return;
    this.selectedLevel.set(level);
    this.selectedTheme.set(null);
    this.selectedBatch.set(0);
    this.page.set(0);
    await this.loadLevelMetadata(level, 0);
  }

  async onThemeChange(value: string): Promise<void> {
    const theme = value === '' ? null : value;
    this.selectedTheme.set(theme);
    this.page.set(0);

    // Jump to first batch containing this theme if current batch has none
    if (theme) {
      const themesMap = await this.puzzleService.getThemes(this.selectedLevel());
      const matchingBatches = themesMap[theme];
      if (matchingBatches && matchingBatches.length > 0 && !matchingBatches.includes(this.selectedBatch())) {
        await this.changeBatch(matchingBatches[0]);
      }
    }
  }

  async changeBatch(batchIdx: number): Promise<void> {
    const max = Math.max(0, this.totalBatches() - 1);
    const clamped = Math.max(0, Math.min(batchIdx, max));
    this.selectedBatch.set(clamped);
    this.page.set(0);
    await this.loadBatch(this.selectedLevel(), clamped);
  }

  setStatusFilter(status: 'all' | 'pending' | 'solved'): void {
    this.statusFilter.set(status);
    this.page.set(0);
  }

  pickPuzzle(puzzle: Puzzle): void {
    this.puzzleSelect.emit({
      puzzle,
      level: this.selectedLevel(),
      batchIndex: this.selectedBatch(),
      theme: this.selectedTheme(),
    });
  }

  private async loadLevelMetadata(level: Level, batchIndex: number): Promise<void> {
    this.loadingBatch.set(true);
    try {
      const [structure, themesData] = await Promise.all([
        this.puzzleService.getStructure(),
        this.puzzleService.getThemes(level),
      ]);
      this.totalBatches.set(structure.levels[level] ?? 1);
      this.availableThemes.set(Object.keys(themesData).sort());
      await this.loadBatch(level, batchIndex);
    } finally {
      this.loadingBatch.set(false);
    }
  }

  private async loadBatch(level: Level, batchIndex: number): Promise<void> {
    this.loadingBatch.set(true);
    try {
      const data = await this.puzzleService.getBatch(level, batchIndex);
      this.batchPuzzles.set(data);
    } finally {
      this.loadingBatch.set(false);
    }
  }

  formatTheme(theme: string): string {
    return theme
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, s => s.toUpperCase())
      .trim();
  }

  getEmoji(level: Level): string {
    switch (level) {
      case 'beginner': return '🌱';
      case 'intermediate': return '📈';
      case 'advanced': return '🔥';
      case 'master': return '🎓';
      case 'grandmaster': return '🏆';
    }
  }

  getEloRange(level: Level): string {
    switch (level) {
      case 'beginner': return '400–1000';
      case 'intermediate': return '1000–1400';
      case 'advanced': return '1400–1800';
      case 'master': return '1800–2200';
      case 'grandmaster': return '2200+';
    }
  }

  getLevelDescription(level: Level): string {
    return this.i18n.t(`${level}Desc` as TranslationKey);
  }
}
