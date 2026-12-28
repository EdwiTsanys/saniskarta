import { EVENTS } from '../config/constants.js';
import { eventBus } from './EventBus.js';
import { i18n } from './LocalizationManager.js';
import { saveManager } from './SaveManager.js';

/**
 * State runtime terpusat untuk settings, localization, scene aktif, modal aktif,
 * referensi runtime sistem Fase 4 (inventory, equipment, economy, playerStats), dan save data.
 */
class GameState {
  constructor() {
    this.settings = saveManager.loadSettings();
    this.saveData = saveManager.loadSave();
    this.activeModal = null; // null | 'settings' | 'character' | 'inventory' | 'craft'
    this.activeSceneKey = null;

    // Runtime handles yang terpasang saat WorldScene aktif
    this.runtime = {
      player: null,
      inventory: null,
      equipment: null,
      economy: null,
      dayNightWeather: null,
      questSystem: null,
      discoverySystem: null,
      homeLifeSystem: null,
      achievementSystem: null,
      worldEntities: null,
    };
  }

  get isSettingsOpen() {
    return this.activeModal === 'settings';
  }

  set isSettingsOpen(val) {
    if (val) {
      this.setActiveModal('settings');
    } else if (this.activeModal === 'settings') {
      this.setActiveModal(null);
    }
  }

  isAnyModalOpen() {
    return this.activeModal !== null;
  }

  setActiveModal(modalName) {
    if (this.activeModal === modalName) return;
    this.activeModal = modalName;
    eventBus.emit(EVENTS.MODAL_CHANGED, { modal: this.activeModal });
  }

  setRuntimeSystems(systems) {
    this.runtime = {
      player: systems?.player || null,
      inventory: systems?.inventory || null,
      equipment: systems?.equipment || null,
      economy: systems?.economy || null,
      dayNightWeather: systems?.dayNightWeather || null,
      questSystem: systems?.questSystem || null,
      discoverySystem: systems?.discoverySystem || null,
      homeLifeSystem: systems?.homeLifeSystem || null,
      achievementSystem: systems?.achievementSystem || null,
      worldEntities: systems?.worldEntities || null,
    };
  }

  init() {
    this.settings = saveManager.loadSettings();
    this.saveData = saveManager.loadSave();
    i18n.setLanguage(this.settings.language, { silent: true });

    eventBus.on(EVENTS.SAVE_UPDATED, (data) => {
      this.saveData = data;
    });
    eventBus.on(EVENTS.SAVE_RESET, () => {
      this.saveData = null;
    });
  }

  setActiveScene(sceneKey) {
    this.activeSceneKey = sceneKey;
    this.setActiveModal(null);
    eventBus.emit(EVENTS.SCENE_CHANGED, { sceneKey });
  }

  setLanguage(lang) {
    const applied = i18n.setLanguage(lang);
    this.settings = saveManager.saveSettings({
      ...this.settings,
      language: applied,
    });
    return applied;
  }

  updateAudio(partial) {
    this.settings = saveManager.saveSettings({
      ...this.settings,
      ...partial,
    });
    return this.settings;
  }

  hasSave() {
    return Boolean(this.saveData);
  }

  createNewProfile(profileOverrides = {}) {
    this.saveData = saveManager.createAndSaveNewGame({
      name: profileOverrides.name || i18n.t('defaults.playerName'),
      skinTone: profileOverrides.skinTone,
      hairStyle: profileOverrides.hairStyle,
      hairColor: profileOverrides.hairColor,
      outfit: profileOverrides.outfit,
    });
    return this.saveData;
  }

  /**
   * Menyimpan seluruh progres runtime aktif (atribut, level, equipment, inventory, ekonomi) ke LocalStorage.
   */
  persistRuntime() {
    if (!this.saveData) return null;
    const next = { ...this.saveData };

    if (this.runtime.player?.stats) {
      next.player = {
        ...next.player,
        ...this.runtime.player.stats.serialize(),
      };
    }
    if (this.runtime.equipment) {
      next.equipment = this.runtime.equipment.serialize();
    }
    if (this.runtime.inventory) {
      next.inventory = this.runtime.inventory.serialize();
    }
    if (this.runtime.economy) {
      next.economy = this.runtime.economy.serialize();
    }
    if (this.runtime.dayNightWeather) {
      next.world = {
        ...next.world,
        ...this.runtime.dayNightWeather.serialize(),
      };
    }
    if (this.runtime.questSystem) {
      next.quests = this.runtime.questSystem.serialize();
    }
    if (this.runtime.discoverySystem) {
      next.discoveries = this.runtime.discoverySystem.serialize();
    }
    if (this.runtime.homeLifeSystem) {
      next.home = {
        ...next.home,
        ...this.runtime.homeLifeSystem.serialize(),
      };
    }
    if (this.runtime.achievementSystem) {
      next.achievements = this.runtime.achievementSystem.serialize();
    }

    this.saveData = saveManager.saveGame(next);
    return this.saveData;
  }

  refreshSave() {
    this.saveData = saveManager.loadSave();
    return this.saveData;
  }
}

export const gameState = new GameState();
export { GameState };
