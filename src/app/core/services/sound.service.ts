import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class SoundService {
  private storage = inject(StorageService);
  private audioContext: AudioContext | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicStep = 0;

  // Relaxing 8-bit lo-fi chiptune progression (Cmaj7 -> Am7 -> Fmaj7 -> G6)
  // Frequencies in Hz (warm pentatonic / maj7 arpeggios + soft bass)
  private readonly melodyNotes: (number | null)[] = [
    // Bar 1: Cmaj7 (C5, E5, G5, B4, E5, G5, B5, G5)
    523.25, 659.25, 783.99, 493.88, 659.25, 783.99, 987.77, 783.99,
    // Bar 2: Am7 (A4, C5, E5, G5, E5, C5, D5, C5)
    440.00, 523.25, 659.25, 783.99, 659.25, 523.25, 587.33, 523.25,
    // Bar 3: Fmaj7 (F4, A4, C5, E5, C5, A4, G4, A4)
    349.23, 440.00, 523.25, 659.25, 523.25, 440.00, 392.00, 440.00,
    // Bar 4: G6 (G4, B4, D5, E5, D5, B4, G4, null)
    392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 392.00, null,
  ];

  private readonly bassNotes: (number | null)[] = [
    130.81, null, null, null, 196.00, null, null, null, // C3 -> G3
    110.00, null, null, null, 164.81, null, null, null, // A2 -> E3
    87.31,  null, null, null, 130.81, null, null, null, // F2 -> C3
    98.00,  null, null, null, 146.83, null, null, null, // G2 -> D3
  ];

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopMusicLoop();
        } else if (this.storage.musicEnabled()) {
          this.startMusicLoop();
        }
      });
    }
  }

  private initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  toggleMusic(): void {
    const next = !this.storage.musicEnabled();
    this.storage.setMusicEnabled(next);
    if (next) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  syncMusicOnInteraction(): void {
    if (this.storage.musicEnabled() && !this.musicTimer) {
      this.startMusicLoop();
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer || typeof window === 'undefined') return;
    this.initAudio();
    const ctx = this.audioContext!;
    if (!this.musicFilter) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.7;
      filter.connect(ctx.destination);
      this.musicFilter = filter;
    }

    // ~76 BPM eighth notes (~395 ms per step)
    const playStep = () => {
      if (!this.storage.musicEnabled() || !this.audioContext || !this.musicFilter) return;
      if (this.audioContext.state === 'suspended') {
        void this.audioContext.resume();
      }
      const now = this.audioContext.currentTime;
      const idx = this.musicStep % this.melodyNotes.length;

      const mFreq = this.melodyNotes[idx];
      if (mFreq) {
        this.playChipNote(mFreq, now, 0.34, 'square', 0.022);
      }

      const bFreq = this.bassNotes[idx];
      if (bFreq) {
        this.playChipNote(bFreq, now, 0.72, 'triangle', 0.055);
      }

      this.musicStep++;
    };

    playStep();
    this.musicTimer = setInterval(playStep, 395);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playChipNote(freq: number, start: number, duration: number, type: OscillatorType, peakGain: number) {
    const ctx = this.audioContext!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    // Gentle attack & cozy release (zero clicks)
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(gain);
    gain.connect(this.musicFilter ?? ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playWin() {
    if (!this.storage.soundEnabled()) return;
    this.initAudio();
    const ctx = this.audioContext!;
    const now = ctx.currentTime;

    // A two-tone ascending sound (success)
    this.playTone(523.25, now, 0.1); // C5
    this.playTone(659.25, now + 0.1, 0.2); // E5
  }

  playFail() {
    if (!this.storage.soundEnabled()) return;
    this.initAudio();
    const ctx = this.audioContext!;
    const now = ctx.currentTime;

    // A low descending buzz (fail)
    this.playTone(220.00, now, 0.15, 'sawtooth'); // A3
    this.playTone(110.00, now + 0.05, 0.2, 'sawtooth'); // A2
  }

  playMove() {
    if (!this.storage.soundEnabled()) return;
    this.initAudio();
    const ctx = this.audioContext!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.065);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playCapture() {
    if (!this.storage.soundEnabled()) return;
    this.initAudio();
    const ctx = this.audioContext!;
    const now = ctx.currentTime;

    // Punchy low impact thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sawtooth';
    thump.frequency.setValueAtTime(175, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.13);
    thumpGain.gain.setValueAtTime(0.14, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.005, now + 0.13);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.14);

    // Crisp comic impact snap
    this.playTone(540, now, 0.055, 'triangle');
  }

  private playTone(freq: number, start: number, duration: number, type: OscillatorType = 'sine') {
    const ctx = this.audioContext!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    
    gain.gain.setValueAtTime(0.1, start);
    gain.gain.exponentialRampToValueAtTime(0.01, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration);
  }
}
