// Zustand des Host-Screens. Wie die Handys deckt auch der Host die Frage lokal auf,
// sobald der Countdown abgelaufen ist.

import { io, type Socket } from 'socket.io-client';
import type { HostState, PhoneSettings, SocketAuth } from '../../shared/protocol';
import type { ReadTime } from '../../shared/quiz';

export const hostKeyStore = (pin: string) => `qb:host:${pin}`;

export type HostView = 'connecting' | 'gone' | 'lobby' | 'countdown' | 'question' | 'reveal' | 'leaderboard' | 'final';

class HostGame {
  state = $state<HostState | null>(null);
  online = $state(false);
  gone = $state(false);
  shown = $state(false);
  /** Lesezeit: Die Frage steht da, die Antworten noch nicht. */
  reading = $state(false);
  /** Zeitpunkt (performance.now()), an dem die Lesezeit endet. */
  openAt = $state(0);
  deadline = $state(0);
  revealAt = $state(0);
  answered = $state(0);

  readonly pin = new URLSearchParams(location.search).get('pin')?.replace(/\D/g, '') ?? '';
  private socket: Socket;
  private armed = -1;
  private revealTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    const hostKey = localStorage.getItem(hostKeyStore(this.pin)) ?? '';
    this.socket = io({
      autoConnect: false,
      transports: ['websocket', 'polling'],
      auth: { role: 'host', pin: this.pin, hostKey } satisfies SocketAuth,
    });
    this.socket.on('connect', () => (this.online = true));
    this.socket.on('disconnect', () => (this.online = false));
    this.socket.on('gone', () => (this.gone = true));
    this.socket.on('state', (s: HostState) => this.onState(s));
    this.socket.on('answered', (m: { count: number }) => (this.answered = m.count));
    if (this.pin && hostKey) this.socket.connect();
    else this.gone = true;
  }

  get view(): HostView {
    const s = this.state;
    if (this.gone) return 'gone';
    if (!s) return 'connecting';
    if (s.phase === 'countdown' || s.phase === 'reading' || s.phase === 'question') return this.shown ? 'question' : 'countdown';
    if (s.phase === 'locked') return 'question';
    return s.phase;
  }

  next() {
    this.socket.emit('host:next', {});
  }

  setPhone(patch: Partial<PhoneSettings>) {
    this.socket.emit('host:phone', patch);
  }

  setReadTime(readTime: ReadTime) {
    this.socket.emit('host:read', { readTime });
  }

  kick(playerId: string) {
    this.socket.emit('host:kick', { playerId });
  }

  private onState(s: HostState) {
    this.state = s;
    this.answered = s.answered;
    const q = s.question;
    if (q && (s.phase === 'countdown' || s.phase === 'reading' || s.phase === 'question')) {
      const total = q.time * 1000;
      if (this.armed !== q.index) {
        this.armed = q.index;
        clearTimeout(this.revealTimer);
        this.shown = false;
        this.reading = false;
        if (q.image) new Image().src = q.image.src;
        if (s.phase === 'countdown') {
          const wait = s.countdownMs ?? 0;
          this.revealAt = performance.now() + wait;
          this.revealTimer = setTimeout(() => this.read(q.readMs, total), wait);
        } else if (s.phase === 'reading') {
          this.read(s.readLeftMs ?? 0, total);
        } else {
          this.show(s.remainingMs ?? 0);
        }
      } else if (s.phase === 'reading' && this.shown && this.reading) {
        const serverOpen = performance.now() + (s.readLeftMs ?? 0);
        if (Math.abs(serverOpen - this.openAt) > 1500) this.read(s.readLeftMs ?? 0, total);
      } else if (s.phase === 'question' && this.shown) {
        const serverDeadline = performance.now() + (s.remainingMs ?? 0);
        if (Math.abs(serverDeadline - this.deadline) > 1500) this.show(s.remainingMs ?? 0);
      }
      return;
    }
    clearTimeout(this.revealTimer);
    this.reading = false;
    this.shown = s.phase === 'locked';
  }

  /** Lesezeit: Frage zeigen, Antworten erst nach `remaining` ms. */
  private read(remaining: number, total: number) {
    clearTimeout(this.revealTimer);
    if (remaining <= 0) return this.show(total);
    this.openAt = performance.now() + remaining;
    this.deadline = this.openAt + total;
    this.shown = true;
    this.reading = true;
    this.revealTimer = setTimeout(() => this.show(total), remaining);
  }

  private show(remaining: number) {
    clearTimeout(this.revealTimer);
    this.reading = false;
    this.deadline = performance.now() + remaining;
    this.shown = true;
  }
}

export const game = new HostGame();
