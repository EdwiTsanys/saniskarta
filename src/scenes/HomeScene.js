import Phaser from 'phaser';
import { EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { HOME_FURNITURE_DB } from '../data/lifeActivities.js';
import { Player } from '../entities/player/Player.js';
import { AchievementSystem } from '../systems/AchievementSystem.js';
import { CombatFeedback } from '../systems/CombatFeedback.js';
import { DayNightWeatherSystem } from '../systems/DayNightWeatherSystem.js';
import { DiscoverySystem } from '../systems/DiscoverySystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { HomeLifeSystem } from '../systems/HomeLifeSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { AtmosphereManager } from '../world/AtmosphereManager.js';
import { CameraManager } from '../world/CameraManager.js';
import { CollisionManager } from '../world/CollisionManager.js';
import { DepthSortManager } from '../world/DepthSortManager.js';
import { TilemapManager } from '../world/TilemapManager.js';
import { ensureHomeTileset } from '../world/TilesetGenerator.js';

const GARDEN_TILE_COORDS = [
  { x: 5, y: 13 },
  { x: 7, y: 13 },
  { x: 9, y: 13 },
  { x: 5, y: 16 },
  { x: 7, y: 16 },
  { x: 9, y: 16 },
];

/**
 * HomeScene (Fase 8):
 * Interior & Halaman Rumah Pribadi pemain yang terhubung mulus ke Desa Awal:
 * - Tempat Tidur (Pulih penuh + atur waktu Pagi/Siang/Sore/Malam)
 * - Storage Chest (Peti Simpan terhubung ke inventory.storageChest)
 * - Tungku Masak & Dapur Jamu Nusantara
 * - Altar Pajangan Relik & Trofi Boss
 * - Papan Mode Dekorasi Furnitur Berbasis Grid (visual live + collision)
 * - 6 Petak Kebun Herbal & Meja Olah Material Berbasis Timestamp (offline-safe)
 */
export class HomeScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.HOME });
    this._unsubs = [];
    this._isTransitioning = false;
    this.furnitureSprites = [];
    this.furnitureColliders = [];
    this.gardenSprites = [];
    this.interactables = [];
    this.activeTarget = null;
  }

  create() {
    this._isTransitioning = false;
    this.furnitureSprites = [];
    this.furnitureColliders = [];
    this.gardenSprites = [];
    this.interactables = [];
    this.activeTarget = null;

    if (!gameState.hasSave()) {
      gameState.createNewProfile();
    }
    const save = gameState.saveData;

    gameState.setActiveScene(SCENES.HOME);
    this.cameras.main.setBackgroundColor(PALETTE.BG_NIGHT);

    // 1. Tileset & Tilemap Rumah
    ensureHomeTileset(this);
    this.tilemapManager = new TilemapManager(this).build(
      'map_rumah_pemain',
      'tileset_rumah_pemain',
      'tileset_rumah_pemain',
    );
    this.physics.world.setBounds(
      0,
      0,
      this.tilemapManager.worldWidth,
      this.tilemapManager.worldHeight,
    );
    this.collisionManager = new CollisionManager(this);
    this.depthSortManager = new DepthSortManager();
    this.combatFeedback = new CombatFeedback(this);

    // 2. Sistem Runtime (tetap menyinkronkan waktu, inventory, discovery, quest, & homeLifeSystem)
    this.economySystem = new EconomySystem(save.economy);
    this.inventorySystem = new InventorySystem(save.inventory);
    this.equipmentSystem = new EquipmentSystem(save.equipment);
    this.dayNightWeather = new DayNightWeatherSystem(save.world);
    this.questSystem = new QuestSystem(save.quests);
    this.discoverySystem = new DiscoverySystem(save.discoveries);
    this.homeLifeSystem = new HomeLifeSystem(save.home);
    this.achievementSystem = new AchievementSystem(save.achievements);

    // 3. Player di teras depan pintu rumah
    const spawn = { x: 12.5 * 16, y: 12.4 * 16 };
    this.player = new Player(this, spawn.x, spawn.y, save, this.equipmentSystem);
    this.collisionManager.bindEntity(this.player.physicsAnchor, this.tilemapManager.layers.collision);
    this.depthSortManager.register({
      getFootY: () => this.player.getFootY(),
      setDepth: (d) => this.player.visual.setDepth(d),
    });

    gameState.setRuntimeSystems({
      player: this.player,
      inventory: this.inventorySystem,
      equipment: this.equipmentSystem,
      economy: this.economySystem,
      dayNightWeather: this.dayNightWeather,
      questSystem: this.questSystem,
      discoverySystem: this.discoverySystem,
      homeLifeSystem: this.homeLifeSystem,
      achievementSystem: this.achievementSystem,
    });
    this.questSystem.bindRuntime({ inventory: this.inventorySystem });
    this.discoverySystem.bindRuntime({ playerStats: this.player.stats });
    this.achievementSystem.bindRuntime({
      saveData: save,
      discoverySystem: this.discoverySystem,
      questSystem: this.questSystem,
    });

    // Buka Discovery Rumah Pribadi pada kunjungan pertama
    this.discoverySystem.unlock('disc_rumah_raka');

    // 4. Bangun Stasiun Interior & Halaman
    this._buildStations();
    this._rebuildFurnitureVisuals();
    this._buildGardenVisuals();
    this._refreshHomeTierAura();

    // Prompt interaksi [E]
    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f4c96b',
        backgroundColor: 'rgba(16, 29, 28, 0.88)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(950)
      .setVisible(false);

    // 5. Kamera & Atmosfer lembut
    this.cameraManager = new CameraManager(this).setup(
      this.tilemapManager.worldWidth,
      this.tilemapManager.worldHeight,
      this.player.physicsAnchor,
      VIEWPORT.WORLD_ZOOM,
    );
    this.atmosphereManager = new AtmosphereManager(this, 'tropical_warm');
    this.cameraManager.fadeIn(280);

    this.depthSortManager.update();
    this.player.stats.emitSnapshot();
    this.dayNightWeather.emitSnapshot();
    gameState.persistRuntime();

    // Cek apakah ada panen kebun / processing yang sudah siap saat kembali ke rumah!
    const readyGarden = this.homeLifeSystem.countReadyGardenPlots();
    const readyProc = this.homeLifeSystem.countReadyProcessingJobs();
    if (readyGarden > 0 || readyProc > 0) {
      this.time.delayedCall(650, () => {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('home.offlineReadyToast', {
            garden: readyGarden,
            proc: readyProc,
          }),
          duration: 3200,
        });
      });
    } else {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('home.welcomeHome', { name: save.player.name }),
        duration: 2400,
      });
    }

    this._unsubs = [
      eventBus.on(EVENTS.RETURN_TO_TITLE, () => this._returnToTitle()),
      eventBus.on(EVENTS.EQUIPMENT_UPDATED, () => this.player?.syncEquipmentVisuals()),
      eventBus.on(EVENTS.HOME_UPDATED, () => {
        this._rebuildFurnitureVisuals();
        this._refreshGardenVisuals();
        this._refreshHomeTierAura();
      }),
      eventBus.on(EVENTS.HOME_EXIT_REQUEST, () => this._exitToDesa()),
      eventBus.on(EVENTS.FAST_TRAVEL_REQUEST, ({ regionId, spawnKey }) => {
        if (this._isTransitioning) return;
        this._isTransitioning = true;
        this.player?.input?.setLocked(true);
        gameState.persistRuntime();
        this.cameraManager.fadeOut(260, () => {
          this.scene.start(SCENES.WORLD, {
            regionId: regionId || 'desa_awal',
            spawnKey: spawnKey || 'prasasti',
          });
        });
      }),
    ];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());
  }

  _refreshHomeTierAura() {
    if (this._tierAura && this._tierAura.scene) {
      this._tierAura.destroy();
      this._tierAura = null;
    }
    const lv = this.homeLifeSystem?.level || 1;
    if (lv < 2) return;
    const color = lv >= 3 ? PALETTE.DAYA_CYAN : PALETTE.TROPICAL_SUN;
    this._tierAura = this.add
      .circle(12.5 * 16, 6.8 * 16, lv >= 3 ? 58 : 42, color, lv >= 3 ? 0.14 : 0.1)
      .setDepth(4);
    this.tweens.add({
      targets: this._tierAura,
      alpha: lv >= 3 ? 0.22 : 0.16,
      scale: 1.08,
      duration: 1800,
      yoyo: true,
      repeat: -1,
    });
  }

  _buildStations() {
    const addStation = (id, kind, x, y, texture, labelKey, solid = true, range = 30) => {
      const sprite = texture
        ? this.add.image(x, y, texture).setOrigin(0.5, 1)
        : null;
      if (sprite) {
        this.depthSortManager.register({
          getFootY: () => sprite.y,
          setDepth: (d) => sprite.setDepth(d),
        });
      }
      if (solid && sprite) {
        this.collisionManager.addStaticBox(x, y - 6, Math.min(26, sprite.width - 4), 10);
      }
      this.interactables.push({
        id,
        kind,
        x,
        y: y - 4,
        range,
        promptY: y - 24,
        sprite,
        getActionLabel: () => i18n.t(labelKey),
      });
    };

    // Interior
    addStation('home_bed', 'rest', 7.3 * 16, 5.1 * 16, 'px_home_bed', 'world.interactActions.homeBed', true, 32);
    addStation('home_showcase', 'showcase', 12.5 * 16, 4.9 * 16, 'px_home_showcase', 'world.interactActions.homeShowcase', true, 34);
    addStation('home_cooking', 'cooking', 18.1 * 16, 5.1 * 16, 'px_home_cooking', 'world.interactActions.homeCooking', true, 32);
    addStation('home_chest', 'chest', 6.5 * 16, 9.2 * 16, 'px_home_chest', 'world.interactActions.homeChest', true, 30);
    addStation('home_decor', 'decor', 18.7 * 16, 9.2 * 16, 'px_home_decor_board', 'world.interactActions.homeDecor', true, 30);

    // Halaman: Meja Olah Material & Area Kebun Herbal
    addStation('home_processing', 'processing', 18.2 * 16, 14.5 * 16, 'px_home_processing', 'world.interactActions.homeProcessing', true, 34);
    this.interactables.push({
      id: 'home_garden_area',
      kind: 'garden',
      x: 7 * 16,
      y: 14.5 * 16,
      range: 52,
      promptY: 12.2 * 16,
      getActionLabel: () => i18n.t('world.interactActions.homeGarden'),
    });

    // Gerbang Keluar Selatan menuju Desa Awal
    this.interactables.push({
      id: 'home_exit_gate',
      kind: 'exit',
      x: 12.5 * 16,
      y: 19.3 * 16,
      range: 28,
      promptY: 18.0 * 16,
      getActionLabel: () => i18n.t('world.interactActions.exitHome'),
    });
  }

  _rebuildFurnitureVisuals() {
    for (const sp of this.furnitureSprites) {
      if (sp && sp.scene) sp.destroy();
    }
    this.furnitureSprites = [];
    for (const col of this.furnitureColliders) {
      this.collisionManager.removeStaticBox(col);
    }
    this.furnitureColliders = [];

    for (const item of this.homeLifeSystem.furniture) {
      const def = HOME_FURNITURE_DB[item.furnitureId];
      if (!def) continue;
      const wx = item.gx * 16 + 8;
      const wy = item.gy * 16 + 14;
      const sp = this.add.image(wx, wy, def.textureKey).setOrigin(0.5, 1);
      sp.setDepth(def.solid ? wy : 28);
      this.furnitureSprites.push(sp);
      if (def.solid) {
        const box = this.collisionManager.addStaticBox(wx, wy - 6, 12, 10);
        if (box) this.furnitureColliders.push(box);
      }
    }
  }

  _buildGardenVisuals() {
    this.gardenSprites = GARDEN_TILE_COORDS.map((coord) => {
      const sp = this.add
        .image(coord.x * 16 + 8, coord.y * 16 + 12, 'px_garden_sprout')
        .setOrigin(0.5, 1)
        .setDepth(42)
        .setVisible(false);
      return sp;
    });
    this._refreshGardenVisuals();
  }

  _refreshGardenVisuals() {
    for (let i = 0; i < this.gardenSprites.length; i += 1) {
      const sp = this.gardenSprites[i];
      if (!sp || !sp.scene) continue;
      const st = this.homeLifeSystem.getPlotStatus(i);
      if (st.state === 'empty') {
        sp.setVisible(false);
      } else if (st.state === 'growing') {
        sp.setTexture('px_garden_sprout').clearTint().setVisible(true);
      } else {
        sp.setTexture('px_garden_ready').setTint(st.seed?.color || 0xf4c96b).setVisible(true);
      }
    }
  }

  _updateInteractionPrompt() {
    if (gameState.isAnyModalOpen()) {
      this.promptText.setVisible(false);
      this.activeTarget = null;
      return;
    }

    let nearest = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d <= item.range && d < bestDist) {
        bestDist = d;
        nearest = item;
      }
    }

    this.activeTarget = nearest;
    if (nearest) {
      this.promptText
        .setText(i18n.t('world.interactPrompt', { action: nearest.getActionLabel() }))
        .setPosition(Math.round(nearest.x), Math.round(nearest.promptY))
        .setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }
  }

  _tryInteract() {
    const t = this.activeTarget;
    if (!t) return;

    if (t.kind === 'exit') {
      this._exitToDesa();
      return;
    }

    eventBus.emit(EVENTS.HOME_ACTIVITY_OPEN, { tab: t.kind });
  }

  update(_time, delta) {
    if (this._isTransitioning) return;

    if (this.dayNightWeather) {
      this.dayNightWeather.update(delta);
      this.atmosphereManager?.update(delta, this.dayNightWeather.getSnapshot());
    }

    this.player.update(delta);
    this._updateInteractionPrompt();

    if (!gameState.isAnyModalOpen() && this.player.input.isInteractJustPressed()) {
      this._tryInteract();
    }

    // Perbarui visual kebun secara periodik
    this._gardenRefreshAccum = (this._gardenRefreshAccum || 0) + delta;
    if (this._gardenRefreshAccum >= 1000) {
      this._gardenRefreshAccum = 0;
      this._refreshGardenVisuals();
    }

    this.depthSortManager.update();
  }

  _exitToDesa() {
    if (this._isTransitioning) return;
    this._isTransitioning = true;
    this.player?.input?.setLocked(true);
    gameState.persistRuntime();
    this.cameraManager.fadeOut(280, () => {
      this.scene.start(SCENES.WORLD, {
        regionId: 'desa_awal',
        spawnKey: 'from_home',
      });
    });
  }

  _returnToTitle() {
    if (this._isTransitioning) return;
    this._isTransitioning = true;
    gameState.persistRuntime();
    this.cameraManager.fadeOut(220, () => {
      this.scene.start(SCENES.TITLE);
    });
  }

  _cleanup() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    this.questSystem?.unbind();
    this.discoverySystem?.unbind();
    this.achievementSystem?.unbind();
    if (gameState.runtime.player === this.player) {
      gameState.setRuntimeSystems({});
    }
    this.atmosphereManager?.destroy();
    this.player?.destroy();
    this.collisionManager?.destroy();
    this.tilemapManager?.destroy();
    this.depthSortManager?.clear();
    if (this._tierAura && this._tierAura.scene) this._tierAura.destroy();
    this._tierAura = null;
    if (this.promptText && this.promptText.scene) this.promptText.destroy();
  }
}
