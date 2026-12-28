import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { getQuestDef, QUEST_DATABASE } from '../data/quests.js';

/**
 * QuestSystem (Fase 6):
 * Melacak Misi Utama & Sampingan secara event-driven lewat EventBus,
 * mengevaluasi progres retroaktif (item/prasasti/wilayah), memberi hadiah aman,
 * dan menyediakan lokasi penanda Main Quest untuk WorldMapUI [M].
 */
export class QuestSystem {
  constructor(initialData = null) {
    this.active = Array.isArray(initialData?.active)
      ? initialData.active.map((q) => ({
          questId: q.questId,
          progress: { ...(q.progress || {}) },
        }))
      : [];
    this.completed = Array.isArray(initialData?.completed) ? [...initialData.completed] : [];
    this._unsubs = [];
    this._runtime = null;
  }

  bindRuntime(runtime) {
    this.unbind();
    this._runtime = runtime;

    this._unsubs = [
      eventBus.on(EVENTS.PRASASTI_ACTIVATED, ({ prasastiId }) => {
        this._incrementByType('prasasti', (obj) => obj.targetId === prasastiId);
      }),
      eventBus.on(EVENTS.REGION_ENTERED, ({ regionId }) => {
        this._incrementByType('region', (obj) => obj.targetId === regionId);
      }),
      eventBus.on(EVENTS.ENEMY_DEFEATED, ({ enemyId }) => {
        this._incrementByType('kill', (obj) => Array.isArray(obj.targetIds) && obj.targetIds.includes(enemyId));
      }),
      eventBus.on(EVENTS.ITEM_FORGED, () => {
        this._incrementByType('forge', () => true);
      }),
      eventBus.on(EVENTS.DUNGEON_GATE_INSPECTED, ({ gateId }) => {
        this._incrementByType('dungeon_gate', (obj) => obj.targetId === gateId);
      }),
      eventBus.on(EVENTS.BOSS_CLEARED, ({ bossId }) => {
        this._incrementByType('boss', (obj) => obj.targetId === bossId);
      }),
      eventBus.on(EVENTS.INVENTORY_UPDATED, () => {
        this.syncLiveObjectives();
      }),
    ];

    this.syncLiveObjectives();
  }

  unbind() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    this._runtime = null;
  }

  isActive(questId) {
    return this.active.some((q) => q.questId === questId);
  }

  isCompleted(questId) {
    return this.completed.includes(questId);
  }

  canAccept(questId) {
    if (!getQuestDef(questId)) return false;
    if (this.isActive(questId) || this.isCompleted(questId)) return false;
    if (questId === 'mq_02_bayangan_gua' && !this.isCompleted('mq_01_gema_prasasti')) {
      return false;
    }
    return true;
  }

  acceptQuest(questId, saveData = null) {
    if (!this.canAccept(questId)) return false;
    const def = getQuestDef(questId);
    const progress = {};

    for (const obj of def.objectives) {
      progress[obj.id] = 0;
    }

    const record = { questId, progress };
    this.active.push(record);
    this._applyRetroactiveState(record, def, saveData);

    eventBus.emit(EVENTS.QUEST_ACCEPTED, { questId, def });
    eventBus.emit(EVENTS.QUEST_UPDATED, this.serialize());
    return true;
  }

  _applyRetroactiveState(record, def, saveData) {
    const world = saveData?.world;
    const dungeons = saveData?.dungeons;
    const inv = this._runtime?.inventory;

    for (const obj of def.objectives) {
      if (obj.type === 'prasasti' && world?.unlockedPrasasti?.includes(obj.targetId)) {
        record.progress[obj.id] = obj.required;
      } else if (obj.type === 'region' && world?.visitedRegions?.includes(obj.targetId)) {
        record.progress[obj.id] = obj.required;
      } else if (obj.type === 'have_item' && inv) {
        record.progress[obj.id] = Math.min(obj.required, inv.countItem(obj.itemId));
      } else if (
        obj.type === 'boss' &&
        (dungeons?.defeatedBosses?.includes(obj.targetId) ||
          (obj.targetId === 'boss_maheswara_watu' && dungeons?.clearedIds?.includes('gua_tirta_purba')))
      ) {
        record.progress[obj.id] = obj.required;
      } else if (
        obj.type === 'dungeon_gate' &&
        dungeons?.clearedIds?.includes('gua_tirta_purba')
      ) {
        record.progress[obj.id] = obj.required;
      }
    }
  }

  syncLiveObjectives() {
    const inv = this._runtime?.inventory;
    if (!inv || this.active.length === 0) return;

    let changed = false;
    for (const q of this.active) {
      const def = getQuestDef(q.questId);
      if (!def) continue;
      for (const obj of def.objectives) {
        if (obj.type === 'have_item') {
          const next = Math.min(obj.required, inv.countItem(obj.itemId));
          if (q.progress[obj.id] !== next) {
            q.progress[obj.id] = next;
            changed = true;
          }
        }
      }
    }
    if (changed) {
      eventBus.emit(EVENTS.QUEST_UPDATED, this.serialize());
    }
  }

  _incrementByType(type, matcher) {
    if (this.active.length === 0) return;
    let changed = false;

    for (const q of this.active) {
      const def = getQuestDef(q.questId);
      if (!def) continue;
      for (const obj of def.objectives) {
        if (obj.type !== type) continue;
        if (!matcher(obj)) continue;
        const current = q.progress[obj.id] || 0;
        if (current < obj.required) {
          q.progress[obj.id] = Math.min(obj.required, current + 1);
          changed = true;
        }
      }
    }

    if (changed) {
      eventBus.emit(EVENTS.QUEST_UPDATED, this.serialize());
    }
  }

  getObjectiveProgress(questId, objId) {
    const q = this.active.find((item) => item.questId === questId);
    if (!q) return 0;
    const def = getQuestDef(questId);
    const obj = def?.objectives?.find((o) => o.id === objId);
    if (obj?.type === 'have_item' && this._runtime?.inventory) {
      return Math.min(obj.required, this._runtime.inventory.countItem(obj.itemId));
    }
    return q.progress[objId] || 0;
  }

  isReadyToTurnIn(questId) {
    const q = this.active.find((item) => item.questId === questId);
    if (!q) return false;
    const def = getQuestDef(questId);
    if (!def) return false;

    return def.objectives.every((obj) => this.getObjectiveProgress(questId, obj.id) >= obj.required);
  }

  completeQuest(questId, { playerStats, inventory, economy, saveData } = {}, autoAcceptNext = false) {
    if (!this.isReadyToTurnIn(questId)) return { ok: false };
    const def = getQuestDef(questId);

    // Pindahkan dari active -> completed
    this.active = this.active.filter((q) => q.questId !== questId);
    if (!this.completed.includes(questId)) {
      this.completed.push(questId);
    }

    // Berikan hadiah secara aman
    const rw = def.rewards || {};
    if (rw.exp && playerStats) playerStats.gainExp(rw.exp);
    if (rw.keping && economy) economy.addKeping(rw.keping);
    if (rw.serpihanDaya && economy) economy.addSerpihanDaya(rw.serpihanDaya);
    if (Array.isArray(rw.items) && inventory) {
      for (const it of rw.items) {
        inventory.addItem(it.itemId, it.qty, { allowPending: true });
      }
    }

    eventBus.emit(EVENTS.QUEST_COMPLETED, { questId, def });

    if (autoAcceptNext && def.nextQuestId && this.canAccept(def.nextQuestId)) {
      this.acceptQuest(def.nextQuestId, saveData);
    } else {
      eventBus.emit(EVENTS.QUEST_UPDATED, this.serialize());
    }

    return { ok: true, def };
  }

  /**
   * Menentukan status ikon di atas kepala NPC: 'turn_in' ([?]), 'available' ([!]), atau null.
   */
  getNpcBadgeStatus(npcId) {
    for (const q of this.active) {
      const def = getQuestDef(q.questId);
      if (def?.turnInNpcId === npcId && this.isReadyToTurnIn(q.questId)) {
        return 'turn_in';
      }
    }
    for (const def of Object.values(QUEST_DATABASE)) {
      if (def.giverNpcId === npcId && this.canAccept(def.id)) {
        return 'available';
      }
    }
    return null;
  }

  /**
   * Menentukan wilayah target penanda Main Quest untuk WorldMapUI [M] (Keputusan #14).
   */
  getMainQuestMarkerRegionId() {
    const activeMain = this.active.find((q) => getQuestDef(q.questId)?.kind === 'main');
    if (activeMain) {
      const def = getQuestDef(activeMain.questId);
      if (this.isReadyToTurnIn(def.id)) return def.turnInRegionId || 'desa_awal';
      const pendingObj = def.objectives.find(
        (obj) => this.getObjectiveProgress(def.id, obj.id) < obj.required,
      );
      return pendingObj?.targetRegionId || 'desa_awal';
    }
    if (this.canAccept('mq_01_gema_prasasti')) return 'desa_awal';
    return null;
  }

  serialize() {
    return {
      active: this.active.map((q) => ({
        questId: q.questId,
        progress: { ...q.progress },
      })),
      completed: [...this.completed],
    };
  }
}
