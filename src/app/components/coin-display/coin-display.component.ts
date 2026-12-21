import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StorageService } from '../../core/services/storage.service';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-coin-display',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="coin-display" [title]="i18n.t('coins')">
      <div class="coin-icon-wrapper">
        <span class="coin-icon">🪙</span>
        <div class="coin-shine"></div>
      </div>
      <span class="coin-count">{{ storage.totalCoins() }}</span>
    </div>
  `,
  styles: [`
    .coin-display {
      display: flex;
      align-items: center;
      gap: 6px;
      background: linear-gradient(135deg, #ffd700, #f59e0b);
      padding: 5px 12px;
      height: 36px;
      border-radius: 12px;
      box-shadow: 0 3px 10px rgba(245, 158, 11, 0.35), inset 0 1px 2px rgba(255,255,255,0.45);
      border: 1.5px solid rgba(255, 255, 255, 0.7);
      color: #452700;
      font-weight: 800;
      font-size: 15px;
      cursor: default;
      user-select: none;
      transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      overflow: hidden;
      position: relative;
    }

    .coin-display:hover {
      transform: translateY(-1px);
    }

    .coin-icon-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .coin-icon {
      font-size: 16px;
      filter: drop-shadow(0 1px 2px rgba(0,0,0,0.2));
      animation: spin 4s linear infinite;
    }

    .coin-shine {
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: linear-gradient(
        45deg,
        transparent 0%,
        transparent 40%,
        rgba(255, 255, 255, 0.55) 50%,
        transparent 60%,
        transparent 100%
      );
      animation: shine 2.8s infinite;
      pointer-events: none;
    }

    .coin-count {
      text-shadow: 0 1px 1px rgba(255,255,255,0.45);
      font-family: 'Outfit', 'Inter', sans-serif;
    }

    @keyframes spin {
      0% { transform: rotateY(0); }
      18% { transform: rotateY(360deg); }
      100% { transform: rotateY(360deg); }
    }

    @keyframes shine {
      0% { transform: translate(-100%, -100%); }
      100% { transform: translate(100%, 100%); }
    }

    @media (max-width: 480px) {
      .coin-display {
        padding: 4px 8px;
        height: 32px;
        gap: 4px;
        font-size: 13px;
        border-radius: 10px;
      }
      .coin-icon {
        font-size: 14px;
      }
    }
  `]
})
export class CoinDisplayComponent {
  readonly storage = inject(StorageService);
  readonly i18n = inject(I18nService);
}
