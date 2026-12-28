import { BALANCE_CONFIG } from '../config/balanceConfig.js';
import {
  DEFAULT_LANGUAGE,
  EVENTS,
  LANGUAGES,
  SAVE_SCHEMA_VERSION,
  STORAGE_KEYS,
} from '../config/constants.js';
import { eventBus } from './EventBus.js';
import { timeManager } from './TimeManager.js';

function getDefaultStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function createDefaultSettings() {
  return {
    language: DEFAULT_LANGUAGE,
    bgmVolume: 0.7,
    sfxVolume: 0.85,
  };
}

/**
 * Membuat struktur data simpanan baru yang sesuai seluruh keputusan Master GDD (Fase 1-4).
 */
export function createInitialSaveData(profileOverrides = {}) {
  const now = timeManager.now();
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    player: {
      name: profileOverrides.name || 'Raka',
      appearance: {
        skinTone: profileOverrides.skinTone || 'warm_tan',
        hairStyle: profileOverrides.hairStyle || 'short_wave',
        hairColor: profileOverrides.hairColor || 'obsidian',
        outfit: profileOverrides.outfit || 'desa_tunic',
      },
      level: BALANCE_CONFIG.LEVELING.MIN_LEVEL,
      exp: 0,
      unspentStatPoints: 0,
      stats: {
        vit: 5,
        str: 5,
        agi: 5,
        spr: 5,
        end: 5,
      },
      weaponMastery: {
        sword: { level: 1, exp: 0 },
        keris: { level: 1, exp: 0 },
        spear: { level: 1, exp: 0 },
        bow: { level: 1, exp: 0 },
      },
      resources: {
        hp: 100,
        maxHp: 100,
        stamina: 100,
        maxStamina: 100,
        daya: 60,
        maxDaya: 60,
      },
      activeWeaponSlot: 0,
      equippedSkills: {
        active: ['daya_slash', 'ember_pulse', 'venom_dart'],
        passive: [],
      },
    },
    equipment: {
      weaponPrimary: { uid: 'eq_starter_sword', itemId: 'pedang_kayu_besi', forgeLevel: 0 },
      weaponSecondary: { uid: 'eq_starter_bow', itemId: 'busur_bambu', forgeLevel: 0 },
      head: null,
      body: null,
      feet: null,
      accessory: null,
      relic: null,
    },
    inventory: {
      capacity: BALANCE_CONFIG.INVENTORY.INITIAL_SLOTS,
      items: [
        { uid: 'eq_starter_keris', itemId: 'keris_bambu', qty: 1, forgeLevel: 0 },
        { uid: 'eq_starter_spear', itemId: 'tombak_rotan', qty: 1, forgeLevel: 0 },
        { itemId: 'jamu_kunyit', qty: 3 },
        { itemId: 'teh_jahe', qty: 2 },
        { itemId: 'bijih_besi', qty: 2 },
        { itemId: 'kayu_jati', qty: 2 },
      ],
      keyItems: [{ itemId: 'peta_desa_awal', qty: 1 }],
      quickUse: ['jamu_kunyit', 'teh_jahe', null, null],
      pendingRewards: [],
      storageChest: [],
    },
    economy: {
      keping: 25,
      serpihanDaya: 0,
    },
    world: {
      currentRegionId: 'desa_awal',
      lastCheckpointId: 'prasasti_desa_awal',
      unlockedRegions: ['desa_awal'],
      visitedRegions: ['desa_awal'],
      unlockedPrasasti: [],
      openedChests: [],
      gameMinutesOfDay: 8 * 60,
      weather: 'clear',
      weatherRemainingMs: 270000,
      lastTimeSyncAt: now,
    },
    quests: { active: [], completed: [] },
    discoveries: { unlockedIds: [] },
    dungeons: { clearedIds: [], shortcutsUnlocked: [] },
    home: { level: 1, furniture: [], trophies: [], gardenPlots: [], processingJobs: [] },
    achievements: { progress: {}, unlockedIds: [], claimedIds: [], equippedTitleId: null },
  };
}

function clampVolume(value, fallback) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
}

class SaveManager {
  constructor(storage = null) {
    this._storage = storage;
  }

  _getStorage() {
    return this._storage || getDefaultStorage();
  }

  loadSettings() {
    const defaults = createDefaultSettings();
    const storage = this._getStorage();
    if (!storage) return defaults;

    try {
      const raw = storage.getItem(STORAGE_KEYS.SETTINGS);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        language:
          parsed.language === LANGUAGES.ID || parsed.language === LANGUAGES.EN
            ? parsed.language
            : defaults.language,
        bgmVolume: clampVolume(parsed.bgmVolume, defaults.bgmVolume),
        sfxVolume: clampVolume(parsed.sfxVolume, defaults.sfxVolume),
      };
    } catch {
      return defaults;
    }
  }

  saveSettings(settings) {
    const defaults = createDefaultSettings();
    const clean = {
      language:
        settings?.language === LANGUAGES.ID || settings?.language === LANGUAGES.EN
          ? settings.language
          : defaults.language,
      bgmVolume: clampVolume(settings?.bgmVolume, defaults.bgmVolume),
      sfxVolume: clampVolume(settings?.sfxVolume, defaults.sfxVolume),
    };

    const storage = this._getStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(clean));
      } catch {
        // Abaikan error storage
      }
    }

    eventBus.emit(EVENTS.SETTINGS_CHANGED, clean);
    return clean;
  }

  hasSave() {
    const storage = this._getStorage();
    if (!storage) return false;
    return this.loadSave() !== null;
  }

  loadSave() {
    const storage = this._getStorage();
    if (!storage) return null;

    try {
      const raw = storage.getItem(STORAGE_KEYS.SAVE_DATA);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return this._normalizeSave(parsed);
    } catch {
      return null;
    }
  }

  saveGame(saveData) {
    const normalized = this._normalizeSave(saveData);
    if (!normalized) return null;

    normalized.updatedAt = timeManager.now();
    normalized.world.lastTimeSyncAt = normalized.updatedAt;

    const storage = this._getStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEYS.SAVE_DATA, JSON.stringify(normalized));
      } catch {
        return null;
      }
    }

    eventBus.emit(EVENTS.SAVE_UPDATED, normalized);
    return normalized;
  }

  createAndSaveNewGame(profileOverrides = {}) {
    const fresh = createInitialSaveData(profileOverrides);
    return this.saveGame(fresh);
  }

  resetSave() {
    const storage = this._getStorage();
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEYS.SAVE_DATA);
      } catch {
        // Abaikan error storage
      }
    }
    eventBus.emit(EVENTS.SAVE_RESET, {});
  }

  exportJSON() {
    const data = this.loadSave();
    if (!data) return null;
    return JSON.stringify(data, null, 2);
  }

  importJSON(jsonText) {
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      return { ok: false, error: 'empty_input' };
    }
    try {
      const parsed = JSON.parse(jsonText);
      const normalized = this._normalizeSave(parsed);
      if (!normalized) {
        return { ok: false, error: 'invalid_schema' };
      }
      const saved = this.saveGame(normalized);
      return { ok: Boolean(saved), data: saved };
    } catch {
      return { ok: false, error: 'parse_error' };
    }
  }

  _normalizeSave(candidate) {
    if (!candidate || typeof candidate !== 'object') return null;
    if (typeof candidate.schemaVersion !== 'number' || !candidate.player || !candidate.world) {
      return null;
    }

    const base = createInitialSaveData();
    return {
      ...base,
      ...candidate,
      schemaVersion: SAVE_SCHEMA_VERSION,
      player: {
        ...base.player,
        ...candidate.player,
        appearance: {
          ...base.player.appearance,
          ...(candidate.player.appearance || {}),
        },
        stats: {
          ...base.player.stats,
          ...(candidate.player.stats || {}),
        },
        weaponMastery: {
          ...base.player.weaponMastery,
          ...(candidate.player.weaponMastery || {}),
        },
        resources: {
          ...base.player.resources,
          ...(candidate.player.resources || {}),
        },
        equippedSkills: {
          ...base.player.equippedSkills,
          ...(candidate.player.equippedSkills || {}),
        },
      },
      equipment: {
        ...base.equipment,
        ...(candidate.equipment || {}),
      },
      inventory: {
        ...base.inventory,
        ...(candidate.inventory || {}),
      },
      economy: {
        ...base.economy,
        ...(candidate.economy || {}),
      },
      world: {
        ...base.world,
        ...(candidate.world || {}),
        openedChests: Array.isArray(candidate.world.openedChests) ? candidate.world.openedChests : [],
      },
      quests: { ...base.quests, ...(candidate.quests || {}) },
      discoveries: { ...base.discoveries, ...(candidate.discoveries || {}) },
      dungeons: { ...base.dungeons, ...(candidate.dungeons || {}) },
      home: {
        ...base.home,
        ...(candidate.home || {}),
        level: Math.max(1, Math.min(3, Math.floor(candidate.home?.level || 1))),
      },
      achievements: { ...base.achievements, ...(candidate.achievements || {}) },
    };
  }
}

export const saveManager = new SaveManager();
export { SaveManager };
