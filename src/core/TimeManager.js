import { BALANCE_CONFIG } from '../config/balanceConfig.js';

/**
 * Manajer waktu terpusat berbasis timestamp untuk siklus hari, cuaca, dan progres offline.
 */
class TimeManager {
  constructor() {
    this._devTimeScale = 1;
  }

  now() {
    return Date.now();
  }

  setDevTimeScale(scale) {
    if (typeof scale === 'number' && Number.isFinite(scale) && scale > 0) {
      this._devTimeScale = scale;
    }
  }

  getDevTimeScale() {
    return this._devTimeScale;
  }

  /**
   * Hitung durasi berlalu secara aman terhadap clock-skew negatif dan batas offline maksimum.
   * @param {number} lastTimestamp
   * @param {number} [currentTimestamp]
   * @param {number} [maxCapMs]
   * @returns {number}
   */
  calculateElapsedMs(
    lastTimestamp,
    currentTimestamp = this.now(),
    maxCapMs = BALANCE_CONFIG.TIME.MAX_OFFLINE_MS,
  ) {
    if (typeof lastTimestamp !== 'number' || !Number.isFinite(lastTimestamp) || lastTimestamp <= 0) {
      return 0;
    }
    const rawDelta = Math.max(0, currentTimestamp - lastTimestamp) * this._devTimeScale;
    return Math.min(rawDelta, maxCapMs);
  }

  /**
   * Konversi menit dalam hari (0..1439) menjadi periode hari (morning/noon/evening/night).
   * @param {number} minutesOfDay
   * @returns {'morning'|'noon'|'evening'|'night'}
   */
  getDayPeriod(minutesOfDay) {
    const normalized = ((Math.floor(minutesOfDay) % 1440) + 1440) % 1440;
    const hour = normalized / 60;
    const { MORNING_START, NOON_START, EVENING_START, NIGHT_START } = BALANCE_CONFIG.TIME.PERIODS;

    if (hour >= MORNING_START && hour < NOON_START) return 'morning';
    if (hour >= NOON_START && hour < EVENING_START) return 'noon';
    if (hour >= EVENING_START && hour < NIGHT_START) return 'evening';
    return 'night';
  }

  /**
   * Format timestamp menjadi teks singkat yang mudah dibaca.
   * @param {number} timestamp
   * @param {string} [locale]
   * @returns {string}
   */
  formatTimestamp(timestamp, locale = 'id-ID') {
    if (typeof timestamp !== 'number' || !Number.isFinite(timestamp) || timestamp <= 0) {
      return '-';
    }
    try {
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(timestamp));
    } catch {
      return new Date(timestamp).toISOString().slice(0, 16).replace('T', ' ');
    }
  }
}

export const timeManager = new TimeManager();
export { TimeManager };
