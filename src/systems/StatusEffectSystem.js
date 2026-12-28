import { STATUS_TYPES } from '../config/constants.js';

/**
 * StatusEffectSystem: mengelola 4 efek status ringan SANISKARA (Keputusan #08)
 * untuk Pemain maupun Musuh: Poison, Burn, Stagger, dan Noda.
 */
export class StatusEffectSystem {
  constructor(onChange = null) {
    /** @type {Map<string, { type: string, remainingMs: number, durationMs: number, dps: number, tickAccumMs: number }>} */
    this._effects = new Map();
    this._onChange = onChange;
  }

  /**
   * Terapkan atau perbarui durasi efek status.
   * @param {{ type: string, durationMs: number, dps?: number }} effect
   */
  apply(effect) {
    if (!effect || !effect.type) return;
    const durationMs = Math.max(200, effect.durationMs ?? 3000);
    const existing = this._effects.get(effect.type);

    this._effects.set(effect.type, {
      type: effect.type,
      remainingMs: existing ? Math.max(existing.remainingMs, durationMs) : durationMs,
      durationMs,
      dps: effect.dps ?? 0,
      tickAccumMs: existing ? existing.tickAccumMs : 0,
    });

    this._notify();
  }

  /**
   * Perbarui durasi status dan pancarkan damage berkala (Poison/Burn) tiap 1 detik.
   * @param {number} deltaMs
   * @param {(amount: number, type: string) => void} [onDamageTick]
   */
  update(deltaMs, onDamageTick = null) {
    if (this._effects.size === 0) return;

    let changed = false;
    for (const [type, st] of [...this._effects.entries()]) {
      st.remainingMs -= deltaMs;

      if (st.dps > 0 && onDamageTick) {
        st.tickAccumMs += deltaMs;
        while (st.tickAccumMs >= 1000) {
          st.tickAccumMs -= 1000;
          onDamageTick(st.dps, type);
        }
      }

      if (st.remainingMs <= 0) {
        this._effects.delete(type);
        changed = true;
      }
    }

    if (changed) {
      this._notify();
    }
  }

  has(type) {
    return this._effects.has(type);
  }

  isStaggered() {
    return this._effects.has(STATUS_TYPES.STAGGER);
  }

  getDamageTakenMultiplier() {
    let mult = 1;
    if (this._effects.has(STATUS_TYPES.BURN)) mult += 0.15;
    if (this._effects.has(STATUS_TYPES.STAGGER)) mult += 0.35;
    return mult;
  }

  getDayaRegenMultiplier() {
    return this._effects.has(STATUS_TYPES.NODA) ? 0.35 : 1;
  }

  getActiveList() {
    return [...this._effects.values()].map((st) => ({
      type: st.type,
      remainingMs: st.remainingMs,
      durationMs: st.durationMs,
    }));
  }

  clearAll() {
    if (this._effects.size === 0) return;
    this._effects.clear();
    this._notify();
  }

  _notify() {
    if (typeof this._onChange === 'function') {
      this._onChange(this.getActiveList());
    }
  }
}
