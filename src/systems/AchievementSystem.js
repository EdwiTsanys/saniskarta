import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { i18n } from '../core/LocalizationManager.js';
import { ACHIEVEMENT_DATABASE, ACHIEVEMENT_LIST } from '../data/achievements.js';

/**
 * AchievementSystem (Event-Driven):
 * Melacak 12 Pencapaian Nusantara + klaim hadiah 1× + pemasangan Gelar Pengembara.
 */
export class AchievementSystem {
  constructor(initialData = null) {
    this.progress = { ...(initialData?.progress || {}) };
    this.unlockedIds = new Set(Array.isArray(initialData?.unlockedIds) ? initialData.unlockedIds : []);
    this.claimedIds = new Set(Array.isArray(initialData?.claimedIds) ? initialData.claimedIds : []);
    this.equippedTitleId = initialData?.equippedTitleId || null;
    this._unsubs = [];
    this._runtime = null;
  }

  bindRuntime(runtime = {}) {
    this.unbind();
    this._runtime = runtime;

    // Sinkronisasi retroaktif dari data simpanan saat ini
    this._syncRetroactive(runtime);

    this._unsubs = [
      eventBus.on(EVENTS.PRASASTI_ACTIVATED, () => this.increment('ach_langkah_pertama', 1)),
      eventBus.on(EVENTS.REGION_ENTERED, ({ regionId }) => {
        if (regionId === 'hutan_purba') this.increment('ach_menembus_rimba', 1);
      }),
      eventBus.on(EVENTS.ENEMY_DEFEATED, () => this.increment('ach_pembasmi_noda', 1)),
      eventBus.on(EVENTS.PLAYER_PERFECT_DODGE, () => this.increment('ach_dodge_lincah', 1)),
      eventBus.on(EVENTS.BOSS_CLEARED, ({ bossId }) => {
        if (bossId === 'boss_maheswara_watu') {
          this.increment('ach_penakluk_maheswara', 1);
          this.increment('ach_tantangan_ulang', 1);
        }
      }),
      eventBus.on(EVENTS.ITEM_CRAFTED, () => this.increment('ach_empu_muda', 1)),
      eventBus.on(EVENTS.ITEM_FORGED, () => this.increment('ach_empu_muda', 1)),
      eventBus.on(EVENTS.FISH_CAUGHT, () => this.increment('ach_pemancing_sungai', 1)),
      eventBus.on(EVENTS.COOKING_COMPLETED, () => this.increment('ach_juru_jamu', 1)),
      eventBus.on(EVENTS.HOME_UPDATED, (homeData) => {
        const count = Array.isArray(homeData?.furniture) ? homeData.furniture.length : 0;
        this.setMax('ach_penghuni_nyaman', count);
      }),
      eventBus.on(EVENTS.DISCOVERY_UNLOCKED, () => {
        const total = this._runtime?.discoverySystem?.unlockedIds?.size ?? 0;
        this.setMax('ach_pencatat_alam', total);
      }),
      eventBus.on(EVENTS.QUEST_COMPLETED, () => {
        const total = this._runtime?.questSystem?.completed?.length ?? 0;
        this.setMax('ach_sahabat_desa', total);
      }),
    ];
  }

  _syncRetroactive(runtime) {
    const save = runtime?.saveData;
    if (save?.world?.unlockedPrasasti?.length > 0) {
      this.setMax('ach_langkah_pertama', 1, { silent: true });
    }
    if (save?.world?.visitedRegions?.includes('hutan_purba')) {
      this.setMax('ach_menembus_rimba', 1, { silent: true });
    }
    if (save?.dungeons?.clearedIds?.includes('gua_tirta_purba')) {
      this.setMax('ach_penakluk_maheswara', 1, { silent: true });
      this.setMax('ach_tantangan_ulang', 1, { silent: true });
    }
    if (save?.home?.furniture?.length > 0) {
      this.setMax('ach_penghuni_nyaman', save.home.furniture.length, { silent: true });
    }
    if (runtime?.discoverySystem) {
      this.setMax('ach_pencatat_alam', runtime.discoverySystem.unlockedIds.size, { silent: true });
    }
    if (runtime?.questSystem) {
      this.setMax('ach_sahabat_desa', runtime.questSystem.completed.length, { silent: true });
    }
  }

  unbind() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    this._runtime = null;
  }

  increment(achId, amount = 1, opts = {}) {
    const def = ACHIEVEMENT_DATABASE[achId];
    if (!def || amount <= 0) return false;
    const next = Math.min(def.target, (this.progress[achId] || 0) + amount);
    return this.setMax(achId, next, opts);
  }

  setMax(achId, value, { silent = false } = {}) {
    const def = ACHIEVEMENT_DATABASE[achId];
    if (!def) return false;
    const prev = this.progress[achId] || 0;
    const next = Math.min(def.target, Math.max(prev, value));
    if (next === prev && this.unlockedIds.has(achId)) return false;

    this.progress[achId] = next;
    let newlyUnlocked = false;
    if (next >= def.target && !this.unlockedIds.has(achId)) {
      this.unlockedIds.add(achId);
      newlyUnlocked = true;
      eventBus.emit(EVENTS.ACHIEVEMENT_UNLOCKED, { achievementId: achId, def });
      if (!silent) {
        eventBus.emit(EVENTS.SFX_PLAY, { type: 'fanfare' });
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('achievements.unlockedToast', { name: i18n.t(def.nameKey) }),
          duration: 3200,
        });
      }
    }
    eventBus.emit(EVENTS.ACHIEVEMENT_UPDATED, this.serialize());
    return newlyUnlocked;
  }

  isUnlocked(achId) {
    return this.unlockedIds.has(achId);
  }

  isClaimed(achId) {
    return this.claimedIds.has(achId);
  }

  claimReward(achId, economy) {
    const def = ACHIEVEMENT_DATABASE[achId];
    if (!def || !economy) return { ok: false, reason: 'invalid' };
    if (!this.isUnlocked(achId)) return { ok: false, reason: 'locked' };
    if (this.isClaimed(achId)) return { ok: false, reason: 'already_claimed' };

    this.claimedIds.add(achId);
    if (def.reward?.keping) economy.addKeping(def.reward.keping);
    if (def.reward?.serpihanDaya) economy.addSerpihanDaya(def.reward.serpihanDaya);

    eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
    eventBus.emit(EVENTS.ACHIEVEMENT_UPDATED, this.serialize());
    return { ok: true, reward: def.reward };
  }

  equipTitle(achId) {
    if (achId === null) {
      this.equippedTitleId = null;
      eventBus.emit(EVENTS.ACHIEVEMENT_UPDATED, this.serialize());
      return true;
    }
    if (!this.isUnlocked(achId) || !ACHIEVEMENT_DATABASE[achId]) return false;
    this.equippedTitleId = this.equippedTitleId === achId ? null : achId;
    eventBus.emit(EVENTS.ACHIEVEMENT_UPDATED, this.serialize());
    return true;
  }

  getEquippedTitleLabel() {
    if (!this.equippedTitleId) return '';
    const def = ACHIEVEMENT_DATABASE[this.equippedTitleId];
    return def ? i18n.t(def.titleKey) : '';
  }

  getEntries() {
    return ACHIEVEMENT_LIST.map((def) => ({
      ...def,
      current: this.progress[def.id] || 0,
      unlocked: this.isUnlocked(def.id),
      claimed: this.isClaimed(def.id),
      equippedTitle: this.equippedTitleId === def.id,
    }));
  }

  getSummary() {
    return {
      unlocked: this.unlockedIds.size,
      total: ACHIEVEMENT_LIST.length,
    };
  }

  serialize() {
    return {
      progress: { ...this.progress },
      unlockedIds: Array.from(this.unlockedIds),
      claimedIds: Array.from(this.claimedIds),
      equippedTitleId: this.equippedTitleId,
    };
  }
}
