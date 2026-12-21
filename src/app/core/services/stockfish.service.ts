import { Injectable, signal } from '@angular/core';
import { Chess } from 'chess.js';

export type AiDifficulty = 'easy' | 'normal' | 'hard' | 'master' | 'gm';

export interface CoachSuggestion {
  rank: number;
  uci: string;
  from: string;
  to: string;
  san: string;
  scoreCp: number;
  mateIn: number | null;
  scoreText: string;
  reasonTag: 'mate' | 'check' | 'capture' | 'castle' | 'center' | 'develop' | 'solid';
}

interface DifficultyConfig {
  skillLevel: number;
  depth: number;
  movetime: number;
}

const DIFFICULTY_CONFIG: Record<AiDifficulty, DifficultyConfig> = {
  easy:   { skillLevel: 0,  depth: 2,  movetime: 150 },
  normal: { skillLevel: 5,  depth: 6,  movetime: 300 },
  hard:   { skillLevel: 10, depth: 10, movetime: 550 },
  master: { skillLevel: 15, depth: 13, movetime: 850 },
  gm:     { skillLevel: 20, depth: 16, movetime: 1200 },
};

@Injectable({ providedIn: 'root' })
export class StockfishService {
  private worker: Worker | null = null;
  private readyPromise: Promise<boolean> | null = null;
  private pendingResolve: ((bestMove: string | null) => void) | null = null;
  private analysisResolve: ((lines: CoachSuggestion[]) => void) | null = null;
  private analysisFen = '';
  private analysisMap = new Map<number, { uci: string; scoreCp: number; mateIn: number | null }>();

  readonly isThinking = signal(false);
  readonly isAnalyzing = signal(false);
  readonly engineReady = signal(false);

  private initWorker(): Promise<boolean> {
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = new Promise<boolean>((resolve) => {
      if (typeof Worker === 'undefined') {
        resolve(false);
        return;
      }

      try {
        const w = new Worker('./stockfish/stockfish-19-lite-single.js');
        this.worker = w;

        const timeout = setTimeout(() => {
          if (!this.engineReady()) {
            resolve(false);
          }
        }, 8000);

        w.onmessage = (ev: MessageEvent) => {
          const line = typeof ev.data === 'string' ? ev.data : String(ev.data ?? '');
          if (line.includes('uciok')) {
            w.postMessage('isready');
          } else if (line.includes('readyok')) {
            clearTimeout(timeout);
            this.engineReady.set(true);
            resolve(true);
          } else if (line.startsWith('info ') && line.includes(' pv ') && this.analysisResolve) {
            this.parseInfoLine(line);
          } else if (line.startsWith('bestmove')) {
            const parts = line.trim().split(/\s+/);
            const move = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
            this.isThinking.set(false);
            if (this.analysisResolve) {
              const fn = this.analysisResolve;
              this.analysisResolve = null;
              this.isAnalyzing.set(false);
              fn(this.finalizeAnalysis());
            } else if (this.pendingResolve) {
              const fn = this.pendingResolve;
              this.pendingResolve = null;
              fn(move);
            }
          }
        };

        w.onerror = () => {
          clearTimeout(timeout);
          this.worker = null;
          this.engineReady.set(false);
          resolve(false);
        };

        w.postMessage('uci');
      } catch {
        resolve(false);
      }
    });

    return this.readyPromise;
  }

  async getBestMove(fen: string, difficulty: AiDifficulty): Promise<string | null> {
    this.isThinking.set(true);
    const ready = await this.initWorker();

    if (!ready || !this.worker) {
      // Lightweight offline fallback if Worker/WASM is unavailable
      const fallback = this.computeFallbackMove(fen);
      this.isThinking.set(false);
      return fallback;
    }

    const cfg = DIFFICULTY_CONFIG[difficulty];
    return new Promise<string | null>((resolve) => {
      this.pendingResolve = resolve;
      this.worker!.postMessage('stop');
      this.worker!.postMessage('setoption name MultiPV value 1');
      this.worker!.postMessage(`setoption name Skill Level value ${cfg.skillLevel}`);
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage(`go depth ${cfg.depth} movetime ${cfg.movetime}`);
    });
  }

  async analyzePosition(fen: string, multiPv = 3, depth = 11, movetime = 450): Promise<CoachSuggestion[]> {
    this.isAnalyzing.set(true);
    const ready = await this.initWorker();

    if (!ready || !this.worker) {
      const fb = this.computeFallbackSuggestions(fen, multiPv);
      this.isAnalyzing.set(false);
      return fb;
    }

    this.analysisFen = fen;
    this.analysisMap.clear();

    return new Promise<CoachSuggestion[]>((resolve) => {
      this.analysisResolve = resolve;
      this.worker!.postMessage('stop');
      this.worker!.postMessage('setoption name Skill Level value 20');
      this.worker!.postMessage(`setoption name MultiPV value ${multiPv}`);
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage(`go depth ${depth} movetime ${movetime}`);
    });
  }

  private parseInfoLine(line: string): void {
    const pvMatch = line.match(/\bmultipv\s+(\d+)/);
    const rank = pvMatch ? parseInt(pvMatch[1], 10) : 1;
    const moveMatch = line.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
    if (!moveMatch) return;

    const uci = moveMatch[1];
    const sideToMove = this.analysisFen.split(' ')[1] === 'b' ? -1 : 1;

    let scoreCp = 0;
    let mateIn: number | null = null;
    const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
    const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
    if (mateMatch) {
      mateIn = parseInt(mateMatch[1], 10) * sideToMove;
      scoreCp = mateIn > 0 ? 10000 : -10000;
    } else if (cpMatch) {
      scoreCp = parseInt(cpMatch[1], 10) * sideToMove;
    }

    this.analysisMap.set(rank, { uci, scoreCp, mateIn });
  }

  private finalizeAnalysis(): CoachSuggestion[] {
    const entries = Array.from(this.analysisMap.entries()).sort((a, b) => a[0] - b[0]);
    const results: CoachSuggestion[] = [];
    for (const [rank, item] of entries) {
      const built = this.buildSuggestion(this.analysisFen, rank, item.uci, item.scoreCp, item.mateIn);
      if (built) results.push(built);
    }
    return results.length > 0 ? results : this.computeFallbackSuggestions(this.analysisFen, 3);
  }

  private buildSuggestion(
    fen: string,
    rank: number,
    uci: string,
    scoreCp: number,
    mateIn: number | null
  ): CoachSuggestion | null {
    try {
      const chess = new Chess(fen);
      const from = uci.substring(0, 2);
      const to = uci.substring(2, 4);
      const promotion = uci.length === 5 ? uci[4] : undefined;
      const move = chess.move({ from, to, promotion });
      if (!move) return null;

      let reasonTag: CoachSuggestion['reasonTag'] = 'solid';
      if (chess.isCheckmate() || (mateIn !== null && Math.abs(mateIn) <= 5)) reasonTag = 'mate';
      else if (chess.inCheck()) reasonTag = 'check';
      else if (move.captured) reasonTag = 'capture';
      else if (move.san === 'O-O' || move.san === 'O-O-O') reasonTag = 'castle';
      else if (['d4', 'd5', 'e4', 'e5'].includes(to)) reasonTag = 'center';
      else if (['n', 'b'].includes(move.piece)) reasonTag = 'develop';

      const scoreText = mateIn !== null
        ? `${mateIn > 0 ? '+' : '-'}M${Math.abs(mateIn)}`
        : `${scoreCp >= 0 ? '+' : ''}${(scoreCp / 100).toFixed(1)}`;

      return { rank, uci, from, to, san: move.san, scoreCp, mateIn, scoreText, reasonTag };
    } catch {
      return null;
    }
  }

  private computeFallbackSuggestions(fen: string, count: number): CoachSuggestion[] {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    const values: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    const scored = moves.map(m => {
      let score = 0;
      if (m.captured) score += (values[m.captured] ?? 100) - (values[m.piece] ?? 0) * 0.2;
      if (['d4', 'd5', 'e4', 'e5'].includes(m.to)) score += 35;
      chess.move(m);
      if (chess.isCheckmate()) score += 9000;
      else if (chess.inCheck()) score += 45;
      chess.undo();
      return { m, score };
    }).sort((a, b) => b.score - a.score).slice(0, count);

    return scored
      .map((item, idx) => this.buildSuggestion(fen, idx + 1, `${item.m.from}${item.m.to}${item.m.promotion ?? ''}`, item.score, null))
      .filter((x): x is CoachSuggestion => !!x);
  }

  stop(): void {
    if (this.worker) {
      this.worker.postMessage('stop');
    }
    this.isThinking.set(false);
    this.isAnalyzing.set(false);
    if (this.pendingResolve) {
      const fn = this.pendingResolve;
      this.pendingResolve = null;
      fn(null);
    }
    if (this.analysisResolve) {
      const fn = this.analysisResolve;
      this.analysisResolve = null;
      fn([]);
    }
  }

  newGame(): void {
    this.stop();
    if (this.worker && this.engineReady()) {
      this.worker.postMessage('ucinewgame');
    }
  }

  /** Fast 1-ply material/capture heuristic fallback */
  private computeFallbackMove(fen: string): string | null {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    if (!moves.length) return null;
    const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    let best = moves[0];
    let bestScore = -999;
    for (const m of moves) {
      let score = Math.random() * 0.4;
      if (m.captured) score += (values[m.captured] ?? 1) * 10 - (values[m.piece] ?? 1);
      if (m.promotion) score += 8;
      chess.move(m);
      if (chess.isCheckmate()) score += 1000;
      else if (chess.inCheck()) score += 1.5;
      chess.undo();
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return `${best.from}${best.to}${best.promotion ?? ''}`;
  }
}
