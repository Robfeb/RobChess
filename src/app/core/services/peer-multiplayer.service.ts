import { Injectable, NgZone, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import mqtt, { MqttClient } from 'mqtt';

export type PeerStatus = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'disconnected' | 'error';

export type PeerMessage =
  | { type: 'hello' }
  | { type: 'start'; hostColor: 'white' | 'black'; fen: string }
  | { type: 'move'; from: string; to: string; promotion?: string }
  | { type: 'resign' }
  | { type: 'rematch' }
  | { type: 'leave' };

interface WireEnvelope {
  sender: string;
  payload: PeerMessage;
}

const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';
const TOPIC_PREFIX = 'robchess/v1/room/';

@Injectable({ providedIn: 'root' })
export class PeerMultiplayerService {
  private zone = inject(NgZone);
  private client: MqttClient | null = null;
  private clientId = `robchess-${Math.random().toString(36).slice(2, 10)}`;
  private topic = '';
  private hostColor: 'white' | 'black' = 'white';
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private joinTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly status = signal<PeerStatus>('idle');
  readonly roomCode = signal<string>('');
  readonly isHost = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly messages$ = new Subject<PeerMessage>();

  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  createRoom(hostColor: 'white' | 'black'): void {
    this.disconnect();
    const code = this.generateCode();
    this.hostColor = hostColor;
    this.roomCode.set(code);
    this.isHost.set(true);
    this.status.set('creating');
    this.errorMessage.set(null);
    this.connectToRoom(code, true);
  }

  joinRoom(rawCode: string): void {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return;

    this.disconnect();
    this.roomCode.set(code);
    this.isHost.set(false);
    this.status.set('joining');
    this.errorMessage.set(null);
    this.connectToRoom(code, false);
  }

  private connectToRoom(code: string, asHost: boolean): void {
    this.topic = `${TOPIC_PREFIX}${code}`;

    try {
      const client = mqtt.connect(BROKER_URL, {
        clientId: `${this.clientId}-${Date.now().toString(36)}`,
        clean: true,
        connectTimeout: 8000,
        reconnectPeriod: 2000,
      });
      this.client = client;

      if (!asHost) {
        this.joinTimeout = setTimeout(() => {
          this.zone.run(() => {
            if (this.status() === 'joining') {
              this.status.set('error');
              this.errorMessage.set('Room not found or host is offline. Verify the code.');
            }
          });
        }, 10000);
      }

      client.on('connect', () => {
        client.subscribe(this.topic, { qos: 1 }, (err) => {
          this.zone.run(() => {
            if (err) {
              this.status.set('error');
              this.errorMessage.set('Unable to subscribe to room.');
              return;
            }
            if (asHost) {
              if (this.status() === 'creating') {
                this.status.set('waiting');
              }
            } else {
              this.send({ type: 'hello' });
              // Retry hello once in case host subscribed a moment later
              this.retryTimer = setTimeout(() => {
                if (this.status() === 'joining') {
                  this.send({ type: 'hello' });
                }
              }, 1500);
            }
          });
        });
      });

      client.on('message', (_topic, buffer) => {
        this.zone.run(() => {
          try {
            const env = JSON.parse(buffer.toString()) as WireEnvelope;
            if (!env || env.sender === this.clientId || !env.payload) return;
            const msg = env.payload;

            if (msg.type === 'hello' && asHost) {
              this.status.set('connected');
              this.errorMessage.set(null);
              this.send({
                type: 'start',
                hostColor: this.hostColor,
                fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
              });
              return;
            }

            if (msg.type === 'start' && !asHost) {
              this.clearTimers();
              this.status.set('connected');
              this.errorMessage.set(null);
              this.messages$.next(msg);
              return;
            }

            if (msg.type === 'leave') {
              if (this.status() === 'connected') {
                this.status.set('disconnected');
              }
              return;
            }

            this.messages$.next(msg);
          } catch {
            // ignore malformed messages
          }
        });
      });

      client.on('error', (err) => {
        this.zone.run(() => {
          this.clearTimers();
          this.status.set('error');
          this.errorMessage.set(err?.message || 'Connection error');
        });
      });
    } catch (e: any) {
      this.status.set('error');
      this.errorMessage.set(e?.message || 'Unable to connect');
    }
  }

  send(msg: PeerMessage): void {
    if (!this.client || !this.client.connected || !this.topic) return;
    const envelope: WireEnvelope = { sender: this.clientId, payload: msg };
    this.client.publish(this.topic, JSON.stringify(envelope), { qos: 1 });
  }

  getInviteUrl(): string {
    if (typeof window === 'undefined' || !this.roomCode()) return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#/?room=${this.roomCode()}`;
  }

  private clearTimers(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.joinTimeout) {
      clearTimeout(this.joinTimeout);
      this.joinTimeout = null;
    }
  }

  disconnect(): void {
    this.clearTimers();
    if (this.client) {
      try {
        if (this.client.connected && this.topic) {
          this.send({ type: 'leave' });
        }
        this.client.end(true);
      } catch {}
      this.client = null;
    }
    this.topic = '';
    this.status.set('idle');
    this.errorMessage.set(null);
  }
}
