import { BALANCE_CONFIG } from '../config/balanceConfig.js';
import { EVENTS, WEATHER_TYPES } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { timeManager } from '../core/TimeManager.js';

const WEATHER_WEIGHTS = {
  tropical_warm: [
    { type: WEATHER_TYPES.CLEAR, weight: 52 },
    { type: WEATHER_TYPES.CLOUDY, weight: 24 },
    { type: WEATHER_TYPES.LIGHT_RAIN, weight: 16 },
    { type: WEATHER_TYPES.HEAVY_RAIN, weight: 8 },
  ],
  emerald_mystic: [
    { type: WEATHER_TYPES.CLEAR, weight: 32 },
    { type: WEATHER_TYPES.CLOUDY, weight: 32 },
    { type: WEATHER_TYPES.LIGHT_RAIN, weight: 24 },
    { type: WEATHER_TYPES.HEAVY_RAIN, weight: 12 },
  ],
};

// Durasi cuaca natural: 3.5 – 6.5 menit waktu nyata
const MIN_WEATHER_MS = 210_000;
const MAX_WEATHER_MS = 390_000;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRGB(c1, c2, t) {
  const r = Math.round(lerp((c1 >> 16) & 0xff, (c2 >> 16) & 0xff, t));
  const g = Math.round(lerp((c1 >> 8) & 0xff, (c2 >> 8) & 0xff, t));
  const b = Math.round(lerp(c1 & 0xff, c2 & 0xff, t));
  return (r << 16) | (g << 8) | b;
}

/**
 * DayNightWeatherSystem (Fase 5):
 * - 4 Periode Hari (Pagi 06-10, Siang 10-16, Sore 16-18, Malam 18-06)
 * - 4 Cuaca (Cerah, Berawan, Hujan Ringan, Hujan Deras) berbasis peluang & durasi natural
 * - Perhitungan waktu offline via TimeManager (timestamp-based, aman terhadap clock-skew)
 * - Transisi pencahayaan bertahap tanpa flickering & tidak pernah menggelapkan UI
 */
export class DayNightWeatherSystem {
  constructor(initialWorldData = null) {
    this.minutesOfDay =
      typeof initialWorldData?.gameMinutesOfDay === 'number' &&
      Number.isFinite(initialWorldData.gameMinutesOfDay)
        ? ((initialWorldData.gameMinutesOfDay % 1440) + 1440) % 1440
        : 8 * 60;

    this.weather = Object.values(WEATHER_TYPES).includes(initialWorldData?.weather)
      ? initialWorldData.weather
      : WEATHER_TYPES.CLEAR;

    this.weatherRemainingMs =
      typeof initialWorldData?.weatherRemainingMs === 'number' &&
      initialWorldData.weatherRemainingMs > 0
        ? initialWorldData.weatherRemainingMs
        : MIN_WEATHER_MS + 60_000;

    this.atmosphereTheme = 'tropical_warm';
    this._emitAccumMs = 0;

    // Hitung progres offline sejak simpanan terakhir
    if (initialWorldData?.lastTimeSyncAt) {
      const elapsedMs = timeManager.calculateElapsedMs(initialWorldData.lastTimeSyncAt);
      if (elapsedMs > 0) {
        this._advanceByRealMs(elapsedMs, false);
      }
    }
  }

  setAtmosphereTheme(theme) {
    this.atmosphereTheme = theme || 'tropical_warm';
  }

  setMinutesOfDay(minutesOfDay) {
    if (typeof minutesOfDay !== 'number' || !Number.isFinite(minutesOfDay)) return;
    this.minutesOfDay = ((minutesOfDay % 1440) + 1440) % 1440;
    this.emitSnapshot();
  }

  update(deltaMs) {
    if (deltaMs <= 0) return;
    this._advanceByRealMs(deltaMs, true);

    this._emitAccumMs += deltaMs;
    if (this._emitAccumMs >= 500) {
      this._emitAccumMs = 0;
      this.emitSnapshot();
    }
  }

  _advanceByRealMs(realMs, emitImmediate) {
    const msPerDay = BALANCE_CONFIG.TIME.REAL_MS_PER_GAME_DAY;
    const gameMinutesDelta = (realMs / msPerDay) * 1440;
    this.minutesOfDay = (this.minutesOfDay + gameMinutesDelta) % 1440;

    this.weatherRemainingMs -= realMs;
    if (this.weatherRemainingMs <= 0) {
      this.weather = this._rollNextWeather(this.atmosphereTheme);
      this.weatherRemainingMs =
        MIN_WEATHER_MS + Math.random() * (MAX_WEATHER_MS - MIN_WEATHER_MS);
      if (emitImmediate) this.emitSnapshot();
    }
  }

  _rollNextWeather(theme) {
    const table = WEATHER_WEIGHTS[theme] || WEATHER_WEIGHTS.tropical_warm;
    const total = table.reduce((s, item) => s + item.weight, 0);
    let r = Math.random() * total;
    for (const item of table) {
      r -= item.weight;
      if (r <= 0) return item.type;
    }
    return WEATHER_TYPES.CLEAR;
  }

  getPeriod() {
    return timeManager.getDayPeriod(this.minutesOfDay);
  }

  formatClock() {
    const totalMins = Math.floor(this.minutesOfDay) % 1440;
    const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  /**
   * Menghasilkan warna overlay dunia dan intensitas cahaya yang halus antar periode
   * serta tetap nyaman dibaca saat malam/hujan (maks alpha <= 0.40).
   */
  getLightingState() {
    const hour = this.minutesOfDay / 60;
    // Keyframe pencahayaan bertahap (jam -> warna overlay, alpha, nightFactor 0..1)
    let color = 0x000000;
    let alpha = 0;
    let nightFactor = 0;

    if (hour >= 5 && hour < 8) {
      // Fajar -> Pagi cerah hangat
      const t = (hour - 5) / 3;
      color = lerpRGB(0x162542, 0xffe4a8, t);
      alpha = lerp(0.32, 0.08, t);
      nightFactor = lerp(0.85, 0, t);
    } else if (hour >= 8 && hour < 10) {
      // Pagi hangat -> Siang jernih
      const t = (hour - 8) / 2;
      color = 0xffe4a8;
      alpha = lerp(0.08, 0.0, t);
      nightFactor = 0;
    } else if (hour >= 10 && hour < 15.5) {
      // Siang terang alami
      color = 0xfff5dc;
      alpha = 0.0;
      nightFactor = 0;
    } else if (hour >= 15.5 && hour < 18) {
      // Sore jingga keemasan
      const t = (hour - 15.5) / 2.5;
      color = lerpRGB(0xffc978, 0xe87b43, t);
      alpha = lerp(0.02, 0.22, t);
      nightFactor = lerp(0, 0.25, t);
    } else if (hour >= 18 && hour < 20) {
      // Senja -> Malam biru-teal atmosferis
      const t = (hour - 18) / 2;
      color = lerpRGB(0xe87b43, 0x13223d, t);
      alpha = lerp(0.22, 0.34, t);
      nightFactor = lerp(0.25, 1, t);
    } else {
      // Malam (20:00 - 05:00) tetap nyaman & terbaca
      color = 0x13223d;
      alpha = 0.34;
      nightFactor = 1;
    }

    // Penyesuaian wilayah mistis (Hutan Purba sedikit lebih sejuk/berkabut)
    if (this.atmosphereTheme === 'emerald_mystic') {
      color = lerpRGB(color, 0x14332d, 0.28);
      alpha = Math.min(0.4, alpha + 0.06);
    }

    // Penyesuaian cuaca (Berawan / Hujan meredupkan sedikit)
    if (this.weather === WEATHER_TYPES.CLOUDY) {
      color = lerpRGB(color, 0x3b4d59, 0.35);
      alpha = Math.min(0.4, alpha + 0.06);
    } else if (this.weather === WEATHER_TYPES.LIGHT_RAIN) {
      color = lerpRGB(color, 0x263f52, 0.45);
      alpha = Math.min(0.42, alpha + 0.09);
    } else if (this.weather === WEATHER_TYPES.HEAVY_RAIN) {
      color = lerpRGB(color, 0x192c3d, 0.55);
      alpha = Math.min(0.44, alpha + 0.13);
    }

    return { color, alpha, nightFactor };
  }

  getSnapshot() {
    return {
      minutesOfDay: this.minutesOfDay,
      clock: this.formatClock(),
      period: this.getPeriod(),
      weather: this.weather,
      lighting: this.getLightingState(),
    };
  }

  emitSnapshot() {
    eventBus.emit(EVENTS.TIME_WEATHER_UPDATED, this.getSnapshot());
  }

  serialize() {
    return {
      gameMinutesOfDay: Math.round(this.minutesOfDay * 100) / 100,
      weather: this.weather,
      weatherRemainingMs: Math.max(10_000, Math.round(this.weatherRemainingMs)),
      lastTimeSyncAt: timeManager.now(),
    };
  }
}
