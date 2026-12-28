import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';

/**
 * EconomySystem (Keputusan #17): Dua Mata Uang (Keping & Serpihan Daya).
 */
export class EconomySystem {
  constructor(initialData = null) {
    this.keping = Math.max(0, Math.floor(initialData?.keping ?? 0));
    this.serpihanDaya = Math.max(0, Math.floor(initialData?.serpihanDaya ?? 0));
  }

  addKeping(amount) {
    if (amount <= 0) return this.keping;
    this.keping += Math.floor(amount);
    this._emit();
    return this.keping;
  }

  hasKeping(cost) {
    return this.keping >= cost;
  }

  spendKeping(cost) {
    if (cost <= 0) return true;
    if (this.keping < cost) return false;
    this.keping -= Math.floor(cost);
    this._emit();
    return true;
  }

  addSerpihanDaya(amount) {
    if (amount <= 0) return this.serpihanDaya;
    this.serpihanDaya += Math.floor(amount);
    this._emit();
    return this.serpihanDaya;
  }

  hasSerpihanDaya(cost) {
    return this.serpihanDaya >= cost;
  }

  spendSerpihanDaya(cost) {
    if (cost <= 0) return true;
    if (this.serpihanDaya < cost) return false;
    this.serpihanDaya -= Math.floor(cost);
    this._emit();
    return true;
  }

  serialize() {
    return {
      keping: this.keping,
      serpihanDaya: this.serpihanDaya,
    };
  }

  _emit() {
    eventBus.emit(EVENTS.ECONOMY_UPDATED, this.serialize());
  }
}
