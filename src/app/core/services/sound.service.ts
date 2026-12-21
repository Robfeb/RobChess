import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class SoundService {
  private storage = inject(StorageService);
  private audioContext: AudioContext | null = null;

  private initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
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
