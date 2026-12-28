import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { getRegionDef, REGION_ORDER } from '../data/regions.js';

/**
 * RegionTransitionSystem (Fase 5):
 * Mengelola status buka/kunci 6 wilayah Semi-Open World, aktivasi Batu Prasasti,
 * Fast Travel antar wilayah, dan titik spawn aman antar area.
 */
export class RegionTransitionSystem {
  /**
   * Memeriksa apakah syarat pembukaan sebuah wilayah terpenuhi.
   */
  isRegionUnlocked(regionId, saveData) {
    const def = getRegionDef(regionId);
    if (!def || !def.playable) return false;
    if (!def.unlockCondition) return true;

    const unlocked = saveData?.world?.unlockedRegions || ['desa_awal'];
    if (unlocked.includes(regionId)) return true;

    const cond = def.unlockCondition;
    if (cond.type === 'prasasti_or_level') {
      const prasastiList = saveData?.world?.unlockedPrasasti || [];
      const playerLevel = saveData?.player?.level ?? 1;
      return (
        prasastiList.includes(cond.requiredPrasastiId) ||
        playerLevel >= (cond.requiredLevel ?? 2)
      );
    }

    return false;
  }

  /**
   * Sinkronkan daftar `unlockedRegions` berdasarkan kondisi terbaru (misal naik level / aktivasi prasasti).
   * Mengembalikan daftar ID wilayah yang baru saja terbuka.
   */
  evaluateUnlocks(saveData) {
    if (!saveData?.world) return [];
    const unlocked = Array.isArray(saveData.world.unlockedRegions)
      ? saveData.world.unlockedRegions
      : ['desa_awal'];
    const newlyUnlocked = [];

    for (const regionId of REGION_ORDER) {
      if (unlocked.includes(regionId)) continue;
      if (this.isRegionUnlocked(regionId, saveData)) {
        unlocked.push(regionId);
        newlyUnlocked.push(regionId);
        eventBus.emit(EVENTS.REGION_UNLOCKED, { regionId });
      }
    }

    saveData.world.unlockedRegions = unlocked;
    return newlyUnlocked;
  }

  /**
   * Aktivasi Batu Prasasti pada wilayah tertentu untuk checkpoint & Fast Travel.
   */
  attunePrasasti(regionId, saveData) {
    const def = getRegionDef(regionId);
    if (!def?.prasastiId || !saveData?.world) {
      return { newlyAttuned: false, newlyUnlockedRegions: [] };
    }

    const list = Array.isArray(saveData.world.unlockedPrasasti)
      ? saveData.world.unlockedPrasasti
      : [];
    const newlyAttuned = !list.includes(def.prasastiId);

    if (newlyAttuned) {
      list.push(def.prasastiId);
      saveData.world.unlockedPrasasti = list;
      eventBus.emit(EVENTS.PRASASTI_ACTIVATED, {
        regionId,
        prasastiId: def.prasastiId,
      });
    }

    saveData.world.lastCheckpointId = def.prasastiId;
    const newlyUnlockedRegions = this.evaluateUnlocks(saveData);
    return { newlyAttuned, newlyUnlockedRegions };
  }

  isPrasastiUnlocked(regionId, saveData) {
    const def = getRegionDef(regionId);
    if (!def?.prasastiId) return false;
    return (saveData?.world?.unlockedPrasasti || []).includes(def.prasastiId);
  }

  canFastTravelTo(regionId, saveData) {
    const def = getRegionDef(regionId);
    if (!def?.playable) return { ok: false, reason: 'upcoming' };
    if (saveData?.world?.currentRegionId === regionId) return { ok: false, reason: 'already_here' };
    if (!this.isRegionUnlocked(regionId, saveData)) return { ok: false, reason: 'locked' };
    if (!this.isPrasastiUnlocked(regionId, saveData)) return { ok: false, reason: 'no_prasasti' };
    return { ok: true, regionDef: def };
  }

  canEnterRegion(regionId, saveData) {
    const def = getRegionDef(regionId);
    if (!def?.playable) return { ok: false, reason: 'upcoming', hintKey: def?.unlockCondition?.hintKey };
    if (!this.isRegionUnlocked(regionId, saveData)) {
      return { ok: false, reason: 'locked', hintKey: def.unlockCondition?.hintKey };
    }
    return { ok: true, regionDef: def };
  }

  recordRegionVisit(regionId, saveData) {
    if (!saveData?.world) return false;
    saveData.world.currentRegionId = regionId;
    const visited = Array.isArray(saveData.world.visitedRegions)
      ? saveData.world.visitedRegions
      : [];
    const firstVisit = !visited.includes(regionId);
    if (firstVisit) {
      visited.push(regionId);
      saveData.world.visitedRegions = visited;
    }
    eventBus.emit(EVENTS.REGION_ENTERED, { regionId, firstVisit });
    return firstVisit;
  }

  getSpawnCoords(regionId, spawnKey = null) {
    const def = getRegionDef(regionId);
    const key = spawnKey || def.defaultSpawn;
    return def.spawns?.[key] || def.spawns?.[def.defaultSpawn] || { x: 160, y: 184 };
  }
}

export const regionTransitionSystem = new RegionTransitionSystem();
