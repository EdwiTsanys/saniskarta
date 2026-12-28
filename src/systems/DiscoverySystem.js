import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { i18n } from '../core/LocalizationManager.js';
import { DISCOVERY_DATABASE, DISCOVERY_LIST } from '../data/discoveries.js';

const DISCOVERY_EXP_BONUS = 15;

/**
 * DiscoverySystem (Fase 6):
 * Mencatat penemuan flora, makhluk, artefak, lokasi, dan arsip lore secara permanen.
 * Penemuan pertama memberi +15 EXP (Keputusan #18) dan notifikasi satu kali saja.
 */
export class DiscoverySystem {
  constructor(initialData = null) {
    this.unlockedIds = new Set(
      Array.isArray(initialData?.unlockedIds) ? initialData.unlockedIds : [],
    );
    this._unsubs = [];
    this._playerStats = null;
  }

  bindRuntime({ playerStats = null } = {}) {
    this.unbind();
    this._playerStats = playerStats;

    this._unsubs = [
      eventBus.on(EVENTS.ITEM_ACQUIRED, ({ itemId }) => {
        this._unlockByTrigger('item', (t) => t.itemId === itemId);
      }),
      eventBus.on(EVENTS.ENEMY_DEFEATED, ({ enemyId }) => {
        this._unlockByTrigger('enemy', (t) => t.enemyId === enemyId);
      }),
      eventBus.on(EVENTS.REGION_ENTERED, ({ regionId }) => {
        this._unlockByTrigger('region', (t) => t.regionId === regionId);
      }),
      eventBus.on(EVENTS.DUNGEON_GATE_INSPECTED, ({ gateId }) => {
        this._unlockByTrigger('dungeon_gate', (t) => t.gateId === gateId);
      }),
      eventBus.on(EVENTS.BOSS_CLEARED, ({ bossId }) => {
        this._unlockByTrigger('boss', (t) => t.bossId === bossId);
      }),
    ];
  }

  unbind() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    this._playerStats = null;
  }

  isUnlocked(discoveryId) {
    return this.unlockedIds.has(discoveryId);
  }

  unlock(discoveryId, { silent = false } = {}) {
    const def = DISCOVERY_DATABASE[discoveryId];
    if (!def || this.unlockedIds.has(discoveryId)) return false;

    this.unlockedIds.add(discoveryId);

    if (this._playerStats) {
      this._playerStats.gainExp(DISCOVERY_EXP_BONUS);
    }

    eventBus.emit(EVENTS.DISCOVERY_UNLOCKED, { discoveryId, def });
    if (!silent) {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('journal.newDiscoveryToast', { name: i18n.t(def.nameKey) }),
        duration: 2800,
      });
    }
    return true;
  }

  _unlockByTrigger(type, matcher) {
    for (const def of DISCOVERY_LIST) {
      if (def.trigger?.type === type && matcher(def.trigger)) {
        this.unlock(def.id);
      }
    }
  }

  getEntries(category = 'all') {
    const list =
      category === 'all'
        ? DISCOVERY_LIST
        : DISCOVERY_LIST.filter((d) => d.category === category);
    return list.map((def) => ({
      ...def,
      unlocked: this.unlockedIds.has(def.id),
    }));
  }

  getProgress(category = 'all') {
    const list =
      category === 'all'
        ? DISCOVERY_LIST
        : DISCOVERY_LIST.filter((d) => d.category === category);
    const found = list.filter((d) => this.unlockedIds.has(d.id)).length;
    return { found, total: list.length };
  }

  serialize() {
    return {
      unlockedIds: [...this.unlockedIds],
    };
  }
}
