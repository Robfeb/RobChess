import { Injectable, signal } from '@angular/core';
import { StorageService } from './storage.service';

export interface BoardTheme {
  id: string;
  name: string;
  badge?: string;
  light: string;
  dark: string;
  selected: string;
  legal: string;
  lastMove: string;
  check: string;
  frameBg: string;
  frameBorder: string;
  textureClass: string;
  radius?: string;
}

export interface PieceSet {
  id: string;
  name: string;
  badge?: string;
  category: 'modern' | 'classic';
  recommendedBoardTheme?: string;
  urlPattern: (color: 'w' | 'b', piece: string) => string;
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'comic',
    name: 'Comic Pop',
    badge: '💥',
    light: '#fbf4e2',
    dark: '#5783ad',
    selected: 'rgba(255, 204, 0, 0.55)',
    legal: 'rgba(20, 23, 31, 0.32)',
    lastMove: 'rgba(255, 214, 10, 0.45)',
    check: 'rgba(239, 35, 60, 0.8)',
    frameBg: 'linear-gradient(135deg, #1b2230 0%, #0f131c 100%)',
    frameBorder: '#facc15',
    textureClass: 'tex-comic',
    radius: '10px',
  },
  {
    id: 'pastel',
    name: 'Kawaii',
    badge: '🌸',
    light: '#fff6f9',
    dark: '#f0a6c2',
    selected: 'rgba(255, 105, 180, 0.45)',
    legal: 'rgba(190, 60, 120, 0.32)',
    lastMove: 'rgba(255, 214, 102, 0.52)',
    check: 'rgba(225, 29, 72, 0.72)',
    frameBg: 'linear-gradient(135deg, #ffd6e7 0%, #f5b4ce 100%)',
    frameBorder: '#f7c96e',
    textureClass: 'tex-kawaii',
    radius: '16px',
  },
  {
    id: 'cathedral',
    name: 'Gótico',
    badge: '🦇',
    light: '#d8d1c9',
    dark: '#4c4656',
    selected: 'rgba(185, 28, 28, 0.48)',
    legal: 'rgba(197, 155, 67, 0.45)',
    lastMove: 'rgba(197, 155, 67, 0.42)',
    check: 'rgba(225, 29, 72, 0.85)',
    frameBg: 'linear-gradient(135deg, #27222e 0%, #120f17 100%)',
    frameBorder: '#9c7c38',
    textureClass: 'tex-gothic',
    radius: '6px',
  },
  {
    id: 'parchment',
    name: 'Tierra Media',
    badge: '💍',
    light: '#f1e2c0',
    dark: '#96724c',
    selected: 'rgba(37, 99, 235, 0.4)',
    legal: 'rgba(92, 60, 24, 0.34)',
    lastMove: 'rgba(245, 158, 11, 0.42)',
    check: 'rgba(220, 38, 38, 0.75)',
    frameBg: 'linear-gradient(135deg, #5c3d22 0%, #332011 100%)',
    frameBorder: '#d4a64a',
    textureClass: 'tex-parchment',
    radius: '8px',
  },
  {
    id: 'magic',
    name: 'Mundo Mágico',
    badge: '⚡',
    light: '#ede4f5',
    dark: '#6c4f8a',
    selected: 'rgba(245, 197, 66, 0.5)',
    legal: 'rgba(42, 24, 68, 0.34)',
    lastMove: 'rgba(245, 197, 66, 0.38)',
    check: 'rgba(225, 29, 72, 0.78)',
    frameBg: 'linear-gradient(135deg, #2d1b46 0%, #170d26 100%)',
    frameBorder: '#eab308',
    textureClass: 'tex-magic',
    radius: '12px',
  },
  {
    id: 'arcade',
    name: 'Reino Retro',
    badge: '🍄',
    light: '#e4f5c4',
    dark: '#4ba356',
    selected: 'rgba(251, 208, 0, 0.55)',
    legal: 'rgba(20, 60, 28, 0.35)',
    lastMove: 'rgba(251, 208, 0, 0.45)',
    check: 'rgba(229, 37, 33, 0.8)',
    frameBg: 'linear-gradient(135deg, #1d4ed8 0%, #172554 100%)',
    frameBorder: '#facc15',
    textureClass: 'tex-arcade',
    radius: '10px',
  },
  {
    id: 'brown',
    name: 'Classic',
    light: '#f0d9b5',
    dark: '#b58863',
    selected: 'rgba(20,85,30,0.5)',
    legal: 'rgba(20,85,30,0.35)',
    lastMove: 'rgba(155,199,0,0.41)',
    check: 'rgba(220,20,60,0.75)',
    frameBg: 'linear-gradient(135deg, #6e4a2e 0%, #442b19 100%)',
    frameBorder: '#9c714d',
    textureClass: 'tex-wood',
    radius: '8px',
  },
  {
    id: 'blue',
    name: 'Ocean',
    light: '#dee3e6',
    dark: '#8ca2ad',
    selected: 'rgba(0,100,200,0.5)',
    legal: 'rgba(0,100,200,0.3)',
    lastMove: 'rgba(0,150,255,0.35)',
    check: 'rgba(220,20,60,0.75)',
    frameBg: 'linear-gradient(135deg, #334e61 0%, #1d2f3d 100%)',
    frameBorder: '#6e8fa3',
    textureClass: 'tex-smooth',
    radius: '8px',
  },
  {
    id: 'green',
    name: 'Emerald',
    light: '#ffffdd',
    dark: '#86a666',
    selected: 'rgba(50,150,50,0.5)',
    legal: 'rgba(50,150,50,0.35)',
    lastMove: 'rgba(100,200,50,0.4)',
    check: 'rgba(220,20,60,0.75)',
    frameBg: 'linear-gradient(135deg, #3d592b 0%, #243619 100%)',
    frameBorder: '#6f9152',
    textureClass: 'tex-smooth',
    radius: '8px',
  },
  {
    id: 'wood',
    name: 'Wood',
    light: '#dcb35c',
    dark: '#926f33',
    selected: 'rgba(139,69,19,0.45)',
    legal: 'rgba(139,69,19,0.3)',
    lastMove: 'rgba(205,133,63,0.45)',
    check: 'rgba(220,20,60,0.75)',
    frameBg: 'linear-gradient(135deg, #593f1a 0%, #33230d 100%)',
    frameBorder: '#b88d44',
    textureClass: 'tex-wood',
    radius: '8px',
  },
];

// Wikipedia SVG piece URLs
const WIKI_BASE = 'https://upload.wikimedia.org/wikipedia/commons';

const localPngPattern = (setId: string) => (color: 'w' | 'b', piece: string) =>
  `./pieces/${setId}/${color}${piece.toUpperCase()}.png`;

export const PIECE_SETS: PieceSet[] = [
  {
    id: 'comic',
    name: 'Comic Art',
    badge: '💥',
    category: 'modern',
    recommendedBoardTheme: 'comic',
    urlPattern: localPngPattern('comic'),
  },
  {
    id: 'kawaii',
    name: 'Kawaii',
    badge: '🌸',
    category: 'modern',
    recommendedBoardTheme: 'pastel',
    urlPattern: localPngPattern('kawaii'),
  },
  {
    id: 'gothic',
    name: 'Gótico',
    badge: '🦇',
    category: 'modern',
    recommendedBoardTheme: 'cathedral',
    urlPattern: localPngPattern('gothic'),
  },
  {
    id: 'middle-earth',
    name: 'Tierra Media',
    badge: '💍',
    category: 'modern',
    recommendedBoardTheme: 'parchment',
    urlPattern: localPngPattern('middle-earth'),
  },
  {
    id: 'magic-world',
    name: 'Mundo Mágico',
    badge: '⚡',
    category: 'modern',
    recommendedBoardTheme: 'magic',
    urlPattern: localPngPattern('magic-world'),
  },
  {
    id: 'retro-kingdom',
    name: 'Reino Retro',
    badge: '🍄',
    category: 'modern',
    recommendedBoardTheme: 'arcade',
    urlPattern: localPngPattern('retro-kingdom'),
  },
  {
    id: 'cburnett',
    name: 'Cburnett',
    category: 'classic',
    urlPattern: (color, piece) => {
      const map: Record<string, string> = {
        wk: `${WIKI_BASE}/4/42/Chess_klt45.svg`,
        wq: `${WIKI_BASE}/1/15/Chess_qlt45.svg`,
        wr: `${WIKI_BASE}/7/72/Chess_rlt45.svg`,
        wb: `${WIKI_BASE}/b/b1/Chess_blt45.svg`,
        wn: `${WIKI_BASE}/7/70/Chess_nlt45.svg`,
        wp: `${WIKI_BASE}/4/45/Chess_plt45.svg`,
        bk: `${WIKI_BASE}/f/f0/Chess_kdt45.svg`,
        bq: `${WIKI_BASE}/4/47/Chess_qdt45.svg`,
        br: `${WIKI_BASE}/f/ff/Chess_rdt45.svg`,
        bb: `${WIKI_BASE}/9/98/Chess_bdt45.svg`,
        bn: `${WIKI_BASE}/e/ef/Chess_ndt45.svg`,
        bp: `${WIKI_BASE}/c/c7/Chess_pdt45.svg`,
      };
      return map[`${color}${piece}`] ?? '';
    },
  },
  {
    id: 'merida',
    name: 'Merida',
    category: 'classic',
    urlPattern: (color, piece) => {
      const c = color === 'w' ? 'w' : 'b';
      const p = piece === 'p' ? 'P' : piece.toUpperCase();
      return `https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/merida/${c}${p}.svg`;
    },
  },
  {
    id: 'leipzig',
    name: 'Leipzig',
    category: 'classic',
    urlPattern: (color, piece) => {
      const c = color === 'w' ? 'w' : 'b';
      const p = piece === 'p' ? 'P' : piece.toUpperCase();
      return `https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/leipzig/${c}${p}.svg`;
    },
  },
  {
    id: 'chess24',
    name: 'Chess24',
    category: 'classic',
    urlPattern: (color, piece) => {
      return `./pieces/chess24/${color}${piece.toUpperCase()}.png`;
    },
  },
];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly boardTheme = signal<BoardTheme>(BOARD_THEMES[0]);
  readonly pieceSet = signal<PieceSet>(PIECE_SETS[0]);
  readonly darkMode = signal(true);

  constructor(private storage: StorageService) {
    const savedTheme = BOARD_THEMES.find(t => t.id === storage.getBoardTheme()) ?? BOARD_THEMES[0];
    const savedPieceSet = PIECE_SETS.find(p => p.id === storage.getPieceSet()) ?? PIECE_SETS[0];
    this.boardTheme.set(savedTheme);
    this.pieceSet.set(savedPieceSet);
    this.darkMode.set(storage.getDarkMode());
    this.applyDarkMode(this.darkMode());
  }

  setBoardTheme(themeId: string): void {
    const theme = BOARD_THEMES.find(t => t.id === themeId);
    if (theme) {
      this.boardTheme.set(theme);
      this.storage.setBoardTheme(themeId);
    }
  }

  setPieceSet(setId: string, syncRecommendedBoard = true): void {
    const set = PIECE_SETS.find(s => s.id === setId);
    if (set) {
      this.pieceSet.set(set);
      this.storage.setPieceSet(setId);
      if (syncRecommendedBoard && set.recommendedBoardTheme) {
        this.setBoardTheme(set.recommendedBoardTheme);
      }
    }
  }

  toggleDarkMode(): void {
    const next = !this.darkMode();
    this.darkMode.set(next);
    this.storage.setDarkMode(next);
    this.applyDarkMode(next);
  }

  private applyDarkMode(dark: boolean): void {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('light-mode', !dark);
    }
  }

  getPieceUrl(color: 'w' | 'b', piece: string): string {
    return this.pieceSet().urlPattern(color, piece);
  }
}
