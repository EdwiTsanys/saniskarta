import { EVENTS, SCENES, WEATHER_TYPES } from '../config/constants.js';
import { eventBus } from './EventBus.js';
import { gameState } from './GameState.js';

/**
 * Skala & pola musik pentatonis Nusantara (Slendro / Pelog lembut) per tema.
 * Setiap langkah: [frekuensiMelodiHz | 0, frekuensiBassGongHz | 0, perkusi?]
 */
const BGM_THEMES = {
  title: {
    stepMs: 560,
    wave: 'sine',
    melodyGain: 0.085,
    bassGain: 0.065,
    // Pelog/Slendro lembut megah
    steps: [
      [293.66, 146.83],
      [0, 0],
      [329.63, 0],
      [392.0, 0],
      [440.0, 110.0],
      [0, 0],
      [392.0, 0],
      [329.63, 0],
      [293.66, 146.83],
      [261.63, 0],
      [293.66, 0],
      [0, 0],
      [392.0, 130.81],
      [440.0, 0],
      [523.25, 0],
      [440.0, 0],
    ],
  },
  desa_awal: {
    stepMs: 420,
    wave: 'triangle',
    melodyGain: 0.075,
    bassGain: 0.055,
    // Slendro ceria hangat (saron & suling desa)
    steps: [
      [329.63, 130.81],
      [392.0, 0],
      [440.0, 0],
      [523.25, 0],
      [440.0, 164.81],
      [392.0, 0],
      [329.63, 0],
      [0, 0],
      [293.66, 146.83],
      [329.63, 0],
      [392.0, 0],
      [440.0, 0],
      [392.0, 130.81],
      [329.63, 0],
      [293.66, 0],
      [261.63, 0],
    ],
  },
  home: {
    stepMs: 620,
    wave: 'sine',
    melodyGain: 0.07,
    bassGain: 0.045,
    // Lullaby rumah kayu yang hangat dan santai
    steps: [
      [261.63, 130.81],
      [0, 0],
      [329.63, 0],
      [392.0, 0],
      [329.63, 110.0],
      [0, 0],
      [293.66, 0],
      [0, 0],
      [261.63, 130.81],
      [293.66, 0],
      [329.63, 0],
      [0, 0],
      [392.0, 98.0],
      [0, 0],
      [329.63, 0],
      [261.63, 0],
    ],
  },
  hutan_purba: {
    stepMs: 500,
    wave: 'sine',
    melodyGain: 0.075,
    bassGain: 0.06,
    // Pelog mistis bernuansa rimba kuno
    steps: [
      [261.63, 130.81],
      [277.18, 0],
      [349.23, 0],
      [0, 0],
      [392.0, 116.54],
      [349.23, 0],
      [277.18, 0],
      [0, 0],
      [261.63, 130.81],
      [0, 0],
      [349.23, 0],
      [415.3, 0],
      [392.0, 103.83],
      [349.23, 0],
      [277.18, 0],
      [261.63, 0],
    ],
  },
  pesisir_selatan: {
    stepMs: 410,
    wave: 'triangle',
    melodyGain: 0.075,
    bassGain: 0.058,
    // Pesisir Selatan — irama bahari Slendro cerah berombak
    steps: [
      [392.0, 146.83],
      [440.0, 0],
      [523.25, 0],
      [587.33, 0],
      [523.25, 196.0],
      [440.0, 0],
      [392.0, 0],
      [0, 0],
      [329.63, 164.81],
      [392.0, 0],
      [440.0, 0],
      [523.25, 0],
      [440.0, 146.83],
      [392.0, 0],
      [329.63, 0],
      [293.66, 0],
    ],
  },
  dungeon: {
    stepMs: 520,
    wave: 'triangle',
    melodyGain: 0.068,
    bassGain: 0.075,
    // Gua Tirta Purba — gema rendah misterius
    steps: [
      [220.0, 110.0],
      [0, 0],
      [233.08, 0],
      [293.66, 0],
      [261.63, 98.0],
      [0, 0],
      [220.0, 0],
      [0, 0],
      [196.0, 110.0],
      [220.0, 0],
      [261.63, 0],
      [293.66, 0],
      [233.08, 87.31],
      [0, 0],
      [220.0, 0],
      [0, 0],
    ],
  },
  boss: {
    stepMs: 220,
    wave: 'sawtooth',
    melodyGain: 0.062,
    bassGain: 0.09,
    percussion: true,
    // Boss Maheswara Watu — ritmis tegang + pola kendang/gong
    steps: [
      [293.66, 110.0, 'gong'],
      [349.23, 0, 'ta'],
      [440.0, 0, ''],
      [349.23, 0, 'ta'],
      [466.16, 116.54, 'dung'],
      [440.0, 0, 'ta'],
      [349.23, 0, ''],
      [293.66, 0, 'ta'],
      [329.63, 110.0, 'dung'],
      [392.0, 0, 'ta'],
      [440.0, 0, ''],
      [523.25, 0, 'ta'],
      [466.16, 98.0, 'gong'],
      [440.0, 0, 'ta'],
      [349.23, 0, 'dung'],
      [329.63, 0, 'ta'],
    ],
  },
};

/**
 * AudioManager (Fase 8 + Upgrade BGM Nusantara & Ambient Hujan):
 * - SFX prosedural Web Audio API (combat, craft, forge, fishing, discovery, fanfare)
 * - 6 Tema BGM Pentatonis Nusantara kontekstual per scene/wilayah/boss
 * - Suara rintik hujan real-time (filtered soft noise) mengikuti cuaca dunia
 * - Menghormati bgmVolume & sfxVolume dari SettingsUI secara real-time
 * - 100% aman di lingkungan Node/headless.
 */
class AudioManager {
  constructor() {
    this._ctx = null;
    this._bgmMaster = null;
    this._rainGain = null;
    this._rainSource = null;
    this._bound = false;
    this._unsubs = [];

    this._currentTheme = null;
    this._stepIndex = 0;
    this._bgmTimer = null;
    this._inBossFight = false;
    this._currentWeather = WEATHER_TYPES.CLEAR;
    this._unlockBound = false;
  }

  init() {
    if (this._bound) return;
    this._bound = true;

    this._bindUnlockGesture();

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
      eventBus.on(EVENTS.BOSS_CLEARED, () => {
        this._inBossFight = false;
        this.play('fanfare');
        this.syncThemeFromState();
      }),
      eventBus.on(EVENTS.BOSS_HUD_UPDATE, () => {
        if (!this._inBossFight) {
          this._inBossFight = true;
          this.setTheme('boss');
        }
      }),
      eventBus.on(EVENTS.BOSS_HUD_HIDE, () => {
        if (this._inBossFight) {
          this._inBossFight = false;
          this.syncThemeFromState();
        }
      }),
      eventBus.on(EVENTS.FISH_CAUGHT, () => this.play('splash')),
      eventBus.on(EVENTS.COOKING_COMPLETED, () => this.play('craft')),
      eventBus.on(EVENTS.SCENE_CHANGED, () => {
        this._inBossFight = false;
        this.syncThemeFromState();
        this._syncRainGain();
      }),
      eventBus.on(EVENTS.REGION_ENTERED, () => {
        this.syncThemeFromState();
        this._syncRainGain();
      }),
      eventBus.on(EVENTS.TIME_WEATHER_UPDATED, (snap) => {
        this._currentWeather = snap?.weather || WEATHER_TYPES.CLEAR;
        this._syncRainGain();
      }),
      eventBus.on(EVENTS.SETTINGS_CHANGED, () => {
        this._syncMasterVolumes();
      }),
    ];

    this.syncThemeFromState();
  }

  _bindUnlockGesture() {
    if (this._unlockBound || typeof window === 'undefined') return;
    this._unlockBound = true;
    const unlock = () => {
      const ctx = this._ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this._syncMasterVolumes();
      this._ensureBgmLoop();
      this._syncRainGain();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this._ctx) {
      try {
        this._ctx = new AudioCtx();
        this._bgmMaster = this._ctx.createGain();
        this._bgmMaster.gain.value = gameState.settings?.bgmVolume ?? 0.7;
        this._bgmMaster.connect(this._ctx.destination);
      } catch {
        return null;
      }
    }
    if (this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  getActiveTheme() {
    return this._currentTheme;
  }

  resolveThemeForCurrentState() {
    if (this._inBossFight) return 'boss';
    const sk = gameState.activeSceneKey;
    if (sk === SCENES.HOME) return 'home';
    if (sk === SCENES.DUNGEON) return 'dungeon';
    if (sk === SCENES.WORLD) {
      const regionId = gameState.saveData?.world?.currentRegionId || 'desa_awal';
      if (regionId === 'hutan_purba') return 'hutan_purba';
      if (regionId === 'pesisir_selatan') return 'pesisir_selatan';
      return 'desa_awal';
    }
    return 'title';
  }

  syncThemeFromState() {
    this.setTheme(this.resolveThemeForCurrentState());
  }

  setTheme(themeKey) {
    if (!BGM_THEMES[themeKey]) return;
    if (this._currentTheme === themeKey) return;
    this._currentTheme = themeKey;
    this._stepIndex = 0;

    if (typeof window === 'undefined') return;
    this._restartBgmTimer();
  }

  _restartBgmTimer() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
    this._ensureBgmLoop();
  }

  _ensureBgmLoop() {
    if (typeof window === 'undefined' || !this._currentTheme) return;
    if (this._bgmTimer) return;
    const theme = BGM_THEMES[this._currentTheme];
    if (!theme) return;

    this._bgmTimer = window.setInterval(() => {
      this._playBgmStep();
    }, theme.stepMs);
  }

  _playBgmStep() {
    const bgmVol = gameState.settings?.bgmVolume ?? 0.7;
    if (bgmVol <= 0.01) return;
    if (!this._ctx || this._ctx.state !== 'running' || !this._bgmMaster) return;

    const theme = BGM_THEMES[this._currentTheme];
    if (!theme) return;

    const step = theme.steps[this._stepIndex % theme.steps.length];
    this._stepIndex = (this._stepIndex + 1) % theme.steps.length;

    const [melFreq, bassFreq, perc] = step;
    const now = this._ctx.currentTime;
    const dur = (theme.stepMs / 1000) * 1.35;

    if (melFreq > 0) {
      this._bgmVoice(melFreq, dur, theme.wave, theme.melodyGain, now);
      // Harmoni lembut menyerupai gaung bilah gamelan
      this._bgmVoice(melFreq * 2, dur * 0.55, 'sine', theme.melodyGain * 0.22, now);
    }
    if (bassFreq > 0) {
      this._bgmVoice(bassFreq, dur * 2.1, 'sine', theme.bassGain, now);
    }
    if (perc) {
      this._bgmPercussion(perc, now);
    }
  }

  _bgmVoice(freq, durationSec, type, gainLevel, startTime) {
    try {
      const osc = this._ctx.createOscillator();
      const filter = this._ctx.createBiquadFilter();
      const gain = this._ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(type === 'sawtooth' ? 1100 : 1850, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(gainLevel, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._bgmMaster);

      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.03);
    } catch {
      // Abaikan jika audio context sedang transisi
    }
  }

  _bgmPercussion(kind, startTime) {
    try {
      const osc = this._ctx.createOscillator();
      const gain = this._ctx.createGain();
      osc.type = 'sine';

      if (kind === 'gong') {
        osc.frequency.setValueAtTime(92, startTime);
        osc.frequency.exponentialRampToValueAtTime(55, startTime + 0.45);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(0.11, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.5);
        osc.connect(gain);
        gain.connect(this._bgmMaster);
        osc.start(startTime);
        osc.stop(startTime + 0.52);
      } else if (kind === 'dung') {
        osc.frequency.setValueAtTime(140, startTime);
        osc.frequency.exponentialRampToValueAtTime(68, startTime + 0.14);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(0.09, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);
        osc.connect(gain);
        gain.connect(this._bgmMaster);
        osc.start(startTime);
        osc.stop(startTime + 0.18);
      } else {
        // 'ta' kendang ringan
        osc.frequency.setValueAtTime(320, startTime);
        osc.frequency.exponentialRampToValueAtTime(180, startTime + 0.06);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(0.045, startTime + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);
        osc.connect(gain);
        gain.connect(this._bgmMaster);
        osc.start(startTime);
        osc.stop(startTime + 0.08);
      }
    } catch {
      // Abaikan
    }
  }

  _ensureRainNode() {
    if (!this._ctx || !this._bgmMaster || this._rainSource) return;
    try {
      const sampleRate = this._ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this._ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      // Brown/pinkish soft rain texture
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.2;
      }

      const src = this._ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const bandpass = this._ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 950;
      bandpass.Q.value = 0.65;

      const gain = this._ctx.createGain();
      gain.gain.value = 0;

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this._bgmMaster);
      src.start();

      this._rainSource = src;
      this._rainGain = gain;
    } catch {
      // Abaikan
    }
  }

  _syncRainGain() {
    if (!this._ctx || this._ctx.state !== 'running') return;
    const sk = gameState.activeSceneKey;
    const outdoors = sk === SCENES.WORLD || sk === SCENES.HOME;
    let target = 0;

    if (outdoors) {
      if (this._currentWeather === WEATHER_TYPES.LIGHT_RAIN) target = 0.055;
      else if (this._currentWeather === WEATHER_TYPES.HEAVY_RAIN) target = 0.11;
    }

    if (target > 0) this._ensureRainNode();
    if (this._rainGain) {
      try {
        this._rainGain.gain.setTargetAtTime(target, this._ctx.currentTime, 0.4);
      } catch {
        // Abaikan
      }
    }
  }

  _syncMasterVolumes() {
    const bgmVol = gameState.settings?.bgmVolume ?? 0.7;
    if (this._bgmMaster && this._ctx) {
      try {
        const now = this._ctx.currentTime;
        this._bgmMaster.gain.cancelScheduledValues(now);
        if (bgmVol <= 0.001) {
          this._bgmMaster.gain.setValueAtTime(0, now);
        } else {
          this._bgmMaster.gain.setTargetAtTime(bgmVol, now, 0.05);
        }
      } catch {
        // Abaikan
      }
    }
    this._syncRainGain();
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
export { AudioManager, BGM_THEMES };
