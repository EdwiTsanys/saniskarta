import Phaser from 'phaser';
import { EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { getEnemyDef, getEnemySpawnsForRegion } from '../data/enemies.js';
import { getRegionDef } from '../data/regions.js';
import { EnemyBase } from '../entities/enemies/EnemyBase.js';
import { NpcManager } from '../entities/npcs/NpcManager.js';
import { LootDropManager } from '../entities/objects/LootDrop.js';
import { WorldInteractableManager } from '../entities/objects/WorldInteractable.js';
import { Player } from '../entities/player/Player.js';
import { AchievementSystem } from '../systems/AchievementSystem.js';
import { CombatFeedback } from '../systems/CombatFeedback.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DayNightWeatherSystem } from '../systems/DayNightWeatherSystem.js';
import { DiscoverySystem } from '../systems/DiscoverySystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { regionTransitionSystem } from '../systems/RegionTransitionSystem.js';
import { AtmosphereManager } from '../world/AtmosphereManager.js';
import { CameraManager } from '../world/CameraManager.js';
import { CollisionManager } from '../world/CollisionManager.js';
import { DepthSortManager } from '../world/DepthSortManager.js';
import { EnvironmentObjects } from '../world/EnvironmentObjects.js';
import { TilemapManager } from '../world/TilemapManager.js';

/**
 * WorldScene Fase 6: Semi-Open World lengkap dengan NPC berjadwal, Dialog Bercabang,
 * Main/Side Quest, Discovery Journal, Combat Core, Equipment, & Day/Night Weather.
 */
export class WorldScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.WORLD });
    this._unsubs = [];
    this._isTransitioning = false;
    this.enemies = [];
    this._lockedNoticeCooldownMs = 0;
  }

  init(data) {
    this._entryRegionId = data?.regionId || null;
    this._entrySpawnKey = data?.spawnKey || null;
  }

  create() {
    this._isTransitioning = false;
    this._lockedNoticeCooldownMs = 0;
    this.enemies = [];
    gameState.setActiveScene(SCENES.WORLD);

    if (!gameState.hasSave()) {
      gameState.createNewProfile({});
    }

    const save = gameState.saveData;
    const targetRegionId = this._entryRegionId || save.world?.currentRegionId || 'desa_awal';
    this.regionDef = getRegionDef(targetRegionId);
    if (!this.regionDef.playable) {
      this.regionDef = getRegionDef('desa_awal');
    }

    // 1. Sistem Gameplay Terpadu
    this.economySystem = new EconomySystem(save.economy);
    this.inventorySystem = new InventorySystem(save.inventory);
    this.equipmentSystem = new EquipmentSystem(save.equipment);
    this.dayNightWeather = new DayNightWeatherSystem(save.world);
    this.dayNightWeather.setAtmosphereTheme(this.regionDef.atmosphereTheme);
    this.questSystem = new QuestSystem(save.quests);
    this.discoverySystem = new DiscoverySystem(save.discoveries);
    this.achievementSystem = new AchievementSystem(save.achievements);

    // 2. Tilemap Wilayah Aktif
    this.tilemapManager = new TilemapManager(this).build(
      this.regionDef.mapKey,
      this.regionDef.tilesetName,
      this.regionDef.tilesetKey,
    );
    this.physics.world.setBounds(
      0,
      0,
      this.tilemapManager.worldWidth,
      this.tilemapManager.worldHeight,
    );

    // 3. Collision & Depth Sorting
    this.collisionManager = new CollisionManager(this);
    this.depthSortManager = new DepthSortManager();

    // 4. Objek Lingkungan
    this.environmentObjects = new EnvironmentObjects(
      this,
      this.collisionManager,
      this.depthSortManager,
    );
    const mapObjects = this.tilemapManager.getObjectsByTypes(['structure', 'landmark', 'prop']);
    this.environmentObjects.populate(
      mapObjects,
      this.tilemapManager.layers.water,
      this.tilemapManager.layers.paths,
    );

    const prasastiObj = mapObjects.find((o) => o.name === this.regionDef.prasastiId);
    this.prasastiPoint = prasastiObj
      ? { x: prasastiObj.x, y: prasastiObj.y + 16 }
      : regionTransitionSystem.getSpawnCoords(this.regionDef.id, 'prasasti');

    // 5. Spawn Player
    const spawn = regionTransitionSystem.getSpawnCoords(this.regionDef.id, this._entrySpawnKey);
    this.player = new Player(this, spawn.x, spawn.y, save, this.equipmentSystem);
    this.collisionManager.bindEntity(this.player.physicsAnchor, this.tilemapManager.layers.collision);

    this.depthSortManager.register({
      getFootY: () => this.player.getFootY(),
      setDepth: (d) => this.player.visual.setDepth(d),
    });

    // Hubungkan sistem event-driven (QuestSystem, DiscoverySystem, AchievementSystem) ke runtime
    this.questSystem.bindRuntime({ inventory: this.inventorySystem });
    this.discoverySystem.bindRuntime({ playerStats: this.player.stats });
    this.achievementSystem.bindRuntime({
      saveData: save,
      discoverySystem: this.discoverySystem,
      questSystem: this.questSystem,
    });

    gameState.setRuntimeSystems({
      player: this.player,
      inventory: this.inventorySystem,
      equipment: this.equipmentSystem,
      economy: this.economySystem,
      dayNightWeather: this.dayNightWeather,
      questSystem: this.questSystem,
      discoverySystem: this.discoverySystem,
      achievementSystem: this.achievementSystem,
    });

    // Catat kunjungan wilayah setelah DiscoverySystem & QuestSystem aktif agar otomatis memicu penemuan/misi!
    regionTransitionSystem.recordRegionVisit(this.regionDef.id, save);

    // 6. Combat Feedback, Hybrid Loot Drops, NPCs, & Interactables
    this.combatFeedback = new CombatFeedback(this);
    this.lootDropManager = new LootDropManager(
      this,
      this.inventorySystem,
      this.economySystem,
      this.combatFeedback,
    );

    this.npcManager = new NpcManager(
      this,
      this.collisionManager,
      this.depthSortManager,
      this.questSystem,
    );
    this.npcManager.populateRegion(this.regionDef.id, this.dayNightWeather.getPeriod());

    this.interactableManager = new WorldInteractableManager(
      this,
      this.collisionManager,
      this.depthSortManager,
      {
        inventory: this.inventorySystem,
        economy: this.economySystem,
        feedback: this.combatFeedback,
      },
    );
    this.interactableManager.populateForRegion(this.regionDef.id, this.prasastiPoint);
    this.interactableManager.registerNpcs(this.npcManager);

    // 7. Musuh Wilayah
    for (const sp of getEnemySpawnsForRegion(this.regionDef.id)) {
      const enemy = new EnemyBase(this, getEnemyDef(sp.enemyId), sp.x, sp.y);
      this.collisionManager.bindEntity(enemy.physicsAnchor, this.tilemapManager.layers.collision);
      this.depthSortManager.register({
        getFootY: () => enemy.getFootY(),
        setDepth: (d) => enemy.setDepth(d),
      });
      this.enemies.push(enemy);
    }

    // 8. CombatSystem (+ Zona Suci Batu Prasasti radius 78px agar monster cuek & tak bisa menyerang di sekitar Prasasti)
    const prasastiSafeRadius = 78;
    this.combatSystem = new CombatSystem(this, this.player, this.enemies, {
      respawnPoint: this.prasastiPoint,
      safeZonePoint: this.prasastiPoint,
      safeZoneRadius: prasastiSafeRadius,
      collisionLayer: this.tilemapManager.layers.collision,
      waterLayer: this.tilemapManager.layers.water,
      inventory: this.inventorySystem,
      lootDrops: this.lootDropManager,
      feedback: this.combatFeedback,
    });

    // Aura lingkaran lembut penanda Zona Suci Batu Prasasti
    this.prasastiSafeAura = this.add
      .circle(
        this.prasastiPoint.x,
        this.prasastiPoint.y - 6,
        prasastiSafeRadius,
        PALETTE.DAYA_CYAN,
        0.06,
      )
      .setStrokeStyle(1, PALETTE.DAYA_CYAN, 0.28)
      .setDepth(4);
    this.tweens.add({
      targets: this.prasastiSafeAura,
      alpha: 0.11,
      duration: 2100,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    // Expose daftar entitas dunia untuk titik radar live pada Mini-Map
    gameState.runtime.worldEntities = {
      npcs: this.npcManager.entities,
      interactables: this.interactableManager.items,
      enemies: this.enemies,
    };

    // 9. Kamera & Atmosfer
    this.cameraManager = new CameraManager(this).setup(
      this.tilemapManager.worldWidth,
      this.tilemapManager.worldHeight,
      this.player.physicsAnchor,
      VIEWPORT.WORLD_ZOOM,
    );
    this.atmosphereManager = new AtmosphereManager(this, this.regionDef.atmosphereTheme);
    this.cameraManager.fadeIn(320);

    this.depthSortManager.update();
    this.player.stats.emitSnapshot();
    this.dayNightWeather.emitSnapshot();
    gameState.persistRuntime();

    this._unsubs = [
      eventBus.on(EVENTS.RETURN_TO_TITLE, () => this._returnToTitle()),
      eventBus.on(EVENTS.DUNGEON_ENTER_REQUEST, ({ dungeonId }) => {
        if (this._isTransitioning) return;
        this._isTransitioning = true;
        this.player?.input?.setLocked(true);
        gameState.persistRuntime();
        this.cameraManager.fadeOut(280, () => {
          this.scene.start(SCENES.DUNGEON, { dungeonId: dungeonId || 'gua_tirta_purba' });
        });
      }),
      eventBus.on(EVENTS.HOME_ENTER_REQUEST, () => {
        if (this._isTransitioning) return;
        this._isTransitioning = true;
        this.player?.input?.setLocked(true);
        gameState.persistRuntime();
        this.cameraManager.fadeOut(260, () => {
          this.scene.start(SCENES.HOME);
        });
      }),
      eventBus.on(EVENTS.FAST_TRAVEL_REQUEST, ({ regionId, spawnKey }) => {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('world.fastTravelToast', { region: i18n.t(`regions.${regionId}`) }),
          duration: 2000,
        });
        this._transitionToRegion(regionId, spawnKey || 'prasasti');
      }),
      eventBus.on(EVENTS.PLAYER_LEVELED_UP, () => {
        gameState.persistRuntime();
        const unlocked = regionTransitionSystem.evaluateUnlocks(gameState.saveData);
        if (unlocked.length > 0) {
          gameState.persistRuntime();
          this.time.delayedCall(1200, () => {
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t('world.regionUnlockedToast', {
                region: i18n.t(`regions.${unlocked[0]}`),
              }),
              duration: 3200,
            });
          });
        }
      }),
    ];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());

    eventBus.emit(EVENTS.UI_TOAST, {
      message: i18n.t('world.welcomeToast', {
        region: i18n.t(this.regionDef.nameKey),
        name: save.player.name,
      }),
      duration: 2600,
    });
  }

  update(time, delta) {
    if (this._isTransitioning) return;

    if (this._lockedNoticeCooldownMs > 0) {
      this._lockedNoticeCooldownMs = Math.max(0, this._lockedNoticeCooldownMs - delta);
    }

    if (this.dayNightWeather) {
      this.dayNightWeather.update(delta);
      const envSnap = this.dayNightWeather.getSnapshot();
      this.atmosphereManager?.update(delta, envSnap);
      this.npcManager?.update(delta, envSnap.period);
    }

    if (this.combatSystem?.consumeHitstop(delta)) {
      if (this.player?.physicsBody) this.player.physicsBody.setVelocity(0, 0);
      for (const e of this.enemies) {
        if (e.physicsBody) e.physicsBody.setVelocity(0, 0);
      }
      return;
    }

    if (this.player) {
      this.player.update(delta, (amount, statusType) => {
        this.combatSystem?.handlePlayerStatusTick(amount, statusType);
      });

      if (this.player.input.isInteractJustPressed()) {
        if (this.combatSystem?.isCombatInteractionLocked()) {
          this.interactableManager?.notifyCombatBlockedIfNearby();
        } else {
          this.interactableManager?.tryInteract(this.player);
        }
      }

      this._checkRegionExits();
    }

    if (this.combatSystem) {
      this.combatSystem.update(delta);
    }

    for (const enemy of this.enemies) {
      enemy.update(delta, this.player, this.combatSystem);
    }

    if (this.lootDropManager && this.player) {
      this.lootDropManager.update(delta, this.player);
    }
    if (this.interactableManager && this.player) {
      const combatLocked = Boolean(this.combatSystem?.isCombatInteractionLocked());
      this.interactableManager.update(delta, this.player, combatLocked);
    }
    if (this.depthSortManager) {
      this.depthSortManager.update();
    }
    if (this.environmentObjects) {
      this.environmentObjects.update(time, delta);
    }
  }

  _checkRegionExits() {
    if (this._isTransitioning || gameState.isAnyModalOpen()) return;
    const exits = this.regionDef?.exits || [];
    for (const ex of exits) {
      const inX = Math.abs(this.player.x - ex.x) <= ex.width / 2;
      const inY = Math.abs(this.player.y - ex.y) <= ex.height / 2;
      if (!inX || !inY) continue;

      const check = regionTransitionSystem.canEnterRegion(ex.targetRegionId, gameState.saveData);
      if (check.ok) {
        this._transitionToRegion(ex.targetRegionId, ex.targetSpawn);
        return;
      }

      if (this._lockedNoticeCooldownMs <= 0) {
        this._lockedNoticeCooldownMs = 2600;
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('world.regionLockedToast', {
            region: i18n.t(`regions.${ex.targetRegionId}`),
            hint: check.hintKey ? i18n.t(check.hintKey) : '',
          }),
          tone: 'danger',
          duration: 3200,
        });
      }
    }
  }

  _transitionToRegion(targetRegionId, spawnKey) {
    if (this._isTransitioning) return;
    this._isTransitioning = true;
    this.player?.input?.setLocked(true);
    gameState.persistRuntime();

    this.cameraManager.fadeOut(280, () => {
      this.scene.restart({ regionId: targetRegionId, spawnKey });
    });
  }

  _returnToTitle() {
    if (this._isTransitioning) return;
    this._isTransitioning = true;
    gameState.persistRuntime();
    this.player?.input?.setLocked(true);

    this.cameraManager.fadeOut(260, () => {
      this.scene.start(SCENES.TITLE);
    });
  }

  _cleanup() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];

    this.questSystem?.unbind();
    this.discoverySystem?.unbind();
    this.achievementSystem?.unbind();
    gameState.setRuntimeSystems(null);

    if (this.atmosphereManager) {
      this.atmosphereManager.destroy();
      this.atmosphereManager = null;
    }
    if (this.prasastiSafeAura && this.prasastiSafeAura.scene) {
      this.prasastiSafeAura.destroy();
    }
    this.prasastiSafeAura = null;
    if (this.npcManager) {
      this.npcManager.destroy();
      this.npcManager = null;
    }
    if (this.combatSystem) {
      this.combatSystem.destroy();
      this.combatSystem = null;
    }
    if (this.lootDropManager) {
      this.lootDropManager.destroy();
      this.lootDropManager = null;
    }
    if (this.interactableManager) {
      this.interactableManager.destroy();
      this.interactableManager = null;
    }
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    this.enemies = [];

    if (this.player) {
      this.player.destroy();
      this.player = null;
    }
    if (this.environmentObjects) {
      this.environmentObjects.destroy();
      this.environmentObjects = null;
    }
    if (this.collisionManager) {
      this.collisionManager.destroy();
      this.collisionManager = null;
    }
    if (this.tilemapManager) {
      this.tilemapManager.destroy();
      this.tilemapManager = null;
    }
    if (this.depthSortManager) {
      this.depthSortManager.clear();
      this.depthSortManager = null;
    }
    this.questSystem = null;
    this.discoverySystem = null;
    this.achievementSystem = null;
    this.dayNightWeather = null;
    this.cameraManager = null;
  }
}
