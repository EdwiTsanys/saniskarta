import { EVENTS } from '../config/constants.js';
import { eventBus } from './EventBus.js';
import { gameState } from './GameState.js';

/**
 * AudioManager (Fase 8 Polish):
 * Synthesizer SFX Web Audio API ringan tanpa aset biner eksternal.
 * Menghormati pengaturan volume di SettingsUI dan aman dijalankan di lingkungan Node/headless.
 */
class AudioManager {
  constructor() {
    this._ctx = null;
    this._bound = false;
    this._unsubs = [];
  }

  init() {
    if (this._bound) return;
    this._bound = true;

    this._unsubs = [
      eventBus.on(EVENTS.SFX_PLAY, ({ type }) => this.play(type)),
      eventBus.on(EVENTS.ENEMY_DAMAGED, () => this.play('hit')),
      eventBus.on(EVENTS.PLAYER_PERFECT_DODGE, () => this.play('dodge')),
      eventBus.on(EVENTS.PLAYER_SKILL_USED, () => this.play('skill')),
      eventBus.on(EVENTS.PLAYER_LEVELED_UP, () => this.play('fanfare')),
      eventBus.on(EVENTS.ITEM_ACQUIRED, () => this.play('pickup')),
      eventBus.on(EVENTS.ITEM_CRAFTED, () => this.play('craft')),
      eventBus.on(EVENTS.ITEM_FORGED, () => this.play('forge')),
      eventBus.on(EVENTS.DISCOVERY_UNLOCKED, () => this.play('chime')),
      eventBus.on(EVENTS.QUEST_COMPLETED, () => this.play('fanfare')),
      eventBus.on(EVENTS.BOSS_CLEARED, () => this.play('fanfare')),
      eventBus.on(EVENTS.FISH_CAUGHT, () => this.play('splash')),
      eventBus.on(EVENTS.COOKING_COMPLETED, () => this.play('craft')),
    ];
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this._ctx) {
      try {
        this._ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  _tone(freq, durationSec, type = 'triangle', gainScale = 0.14, delaySec = 0) {
    const vol = gameState.settings?.sfxVolume ?? 0.85;
    if (vol <= 0.01) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    try {
      const start = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainScale * vol, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec + 0.02);
    } catch {
      // Abaikan jika browser belum menerima gesture pengguna
    }
  }

  play(type) {
    switch (type) {
      case 'hit':
        this._tone(190, 0.07, 'square', 0.1);
        this._tone(120, 0.08, 'triangle', 0.08, 0.03);
        break;
      case 'dodge':
        this._tone(520, 0.08, 'sine', 0.12);
        this._tone(780, 0.11, 'triangle', 0.12, 0.04);
        break;
      case 'skill':
        this._tone(340, 0.1, 'sawtooth', 0.08);
        this._tone(510, 0.14, 'triangle', 0.11, 0.05);
        break;
      case 'pickup':
        this._tone(587, 0.07, 'triangle', 0.1);
        this._tone(880, 0.09, 'sine', 0.1, 0.05);
        break;
      case 'craft':
        this._tone(440, 0.08, 'triangle', 0.11);
        this._tone(554, 0.08, 'triangle', 0.11, 0.07);
        this._tone(659, 0.14, 'sine', 0.12, 0.14);
        break;
      case 'forge':
        this._tone(660, 0.06, 'square', 0.09);
        this._tone(990, 0.16, 'triangle', 0.12, 0.06);
        break;
      case 'chime':
        this._tone(523, 0.1, 'sine', 0.11);
        this._tone(659, 0.1, 'sine', 0.11, 0.08);
        this._tone(784, 0.18, 'sine', 0.12, 0.16);
        break;
      case 'splash':
        this._tone(380, 0.08, 'sine', 0.1);
        this._tone(620, 0.1, 'triangle', 0.11, 0.05);
        this._tone(840, 0.14, 'sine', 0.11, 0.11);
        break;
      case 'fanfare':
        this._tone(523, 0.1, 'triangle', 0.12, 0);
        this._tone(659, 0.1, 'triangle', 0.12, 0.09);
        this._tone(784, 0.12, 'triangle', 0.12, 0.18);
        this._tone(1046, 0.24, 'sine', 0.14, 0.28);
        break;
      case 'ui_click':
      default:
        this._tone(480, 0.045, 'triangle', 0.07);
        break;
    }
  }
}

export const audioManager = new AudioManager();
export { AudioManager };
