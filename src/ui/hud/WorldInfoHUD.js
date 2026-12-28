import { EVENTS, PALETTE, SCENES, VIEWPORT, WEATHER_TYPES } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getRegionDef } from '../../data/regions.js';

const WEATHER_ICONS = {
  [WEATHER_TYPES.CLEAR]: '☀',
  [WEATHER_TYPES.CLOUDY]: '☁',
  [WEATHER_TYPES.LIGHT_RAIN]: '☂',
  [WEATHER_TYPES.HEAVY_RAIN]: '⛈',
};

/**
 * WorldInfoHUD (Tahap 11.2 GDD):
 * - Kanan Atas: Nama wilayah + rentang level + Jam, Periode Hari, & Cuaca + pintas Peta [M]
 * - Bawah: Petunjuk kontrol singkat
 */
export class WorldInfoHUD {
  constructor(scene) {
    this.scene = scene;
    this.lastTimeWeather = null;
    this.root = scene.add.container(0, 0).setDepth(100).setVisible(false);

    this.regionBg = scene.add.graphics();
    this.regionText = scene.add
      .text(VIEWPORT.WIDTH - 22, 17, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(1, 0);

    this.envText = scene.add
      .text(VIEWPORT.WIDTH - 22, 34, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#f3ead3',
      })
      .setOrigin(1, 0);

    this.hintBg = scene.add.graphics();
    this.hintText = scene.add
      .text(VIEWPORT.WIDTH / 2, VIEWPORT.HEIGHT - 12, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#c9be9f',
      })
      .setOrigin(0.5);

    this.root.add([this.regionBg, this.regionText, this.envText, this.hintBg, this.hintText]);

    this._unsubs = [
      eventBus.on(EVENTS.SCENE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.REGION_ENTERED, () => this.refresh()),
      eventBus.on(EVENTS.TIME_WEATHER_UPDATED, (snap) => {
        this.lastTimeWeather = snap;
        this.refresh();
      }),
    ];

    this.refresh();
  }

  refresh() {
    const inWorld = gameState.activeSceneKey === SCENES.WORLD;
    const inDungeon = gameState.activeSceneKey === SCENES.DUNGEON;
    const inHome = gameState.activeSceneKey === SCENES.HOME;
    const visible = (inWorld || inDungeon || inHome) && Boolean(gameState.saveData);
    this.root.setVisible(visible);
    if (!visible) return;

    const save = gameState.saveData;
    if (inDungeon) {
      this.regionText.setText(i18n.t('dungeon.gua_tirta_purba.name'));
      this.envText.setText(i18n.t('dungeon.gua_tirta_purba.subtitle'));
    } else if (inHome) {
      this.regionText.setText(i18n.t('home.title'));
      if (this.lastTimeWeather) {
        const icon = WEATHER_ICONS[this.lastTimeWeather.weather] || '☀';
        const periodLabel = i18n.t(`time.${this.lastTimeWeather.period}`);
        const weatherLabel = i18n.t(`weather.${this.lastTimeWeather.weather}`);
        this.envText.setText(`${this.lastTimeWeather.clock} • ${periodLabel} • ${icon} ${weatherLabel}`);
      } else {
        this.envText.setText(i18n.t('home.subtitle'));
      }
    } else {
      const regionId = save.world?.currentRegionId || 'desa_awal';
      const regionDef = getRegionDef(regionId);

      this.regionText.setText(`${i18n.t(regionDef.nameKey)} (${regionDef.levelRange})  [M]`);

      if (this.lastTimeWeather) {
        const icon = WEATHER_ICONS[this.lastTimeWeather.weather] || '☀';
        const periodLabel = i18n.t(`time.${this.lastTimeWeather.period}`);
        const weatherLabel = i18n.t(`weather.${this.lastTimeWeather.weather}`);
        this.envText.setText(`${this.lastTimeWeather.clock} • ${periodLabel} • ${icon} ${weatherLabel}`);
      } else {
        this.envText.setText('08:00');
      }
    }

    this.hintText.setText(i18n.t('world.controlsHint'));

    const rW = Math.max(Math.ceil(this.regionText.width), Math.ceil(this.envText.width)) + 24;
    this.regionBg.clear();
    this.regionBg.fillStyle(PALETTE.WOOD_DARK, 0.9);
    this.regionBg.fillRect(VIEWPORT.WIDTH - rW - 12, 12, rW, 42);
    this.regionBg.lineStyle(2, PALETTE.DAYA_CYAN, 0.85);
    this.regionBg.strokeRect(VIEWPORT.WIDTH - rW - 12, 12, rW, 42);

    const hW = Math.ceil(this.hintText.width) + 20;
    this.hintBg.clear();
    this.hintBg.fillStyle(PALETTE.WOOD_DARK, 0.78);
    this.hintBg.fillRect(VIEWPORT.WIDTH / 2 - hW / 2, VIEWPORT.HEIGHT - 22, hW, 19);
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
