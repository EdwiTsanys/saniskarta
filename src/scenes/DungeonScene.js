import Phaser from 'phaser';
import { EVENTS, PALETTE, SCENES, VIEWPORT } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { getBossDef, getDungeonDef } from '../data/dungeons.js';
import { getEnemyDef } from '../data/enemies.js';
import { BossController } from '../entities/enemies/BossController.js';
import { EnemyBase } from '../entities/enemies/EnemyBase.js';
import { LootDropManager } from '../entities/objects/LootDrop.js';
import { ensureInteractableTextures } from '../entities/objects/WorldInteractable.js';
import { Player } from '../entities/player/Player.js';
import { AchievementSystem } from '../systems/AchievementSystem.js';
import { CombatFeedback } from '../systems/CombatFeedback.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DiscoverySystem } from '../systems/DiscoverySystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { CameraManager } from '../world/CameraManager.js';
import { CollisionManager } from '../world/CollisionManager.js';
import { DepthSortManager } from '../world/DepthSortManager.js';
import { EnvironmentObjects } from '../world/EnvironmentObjects.js';
import { TilemapManager } from '../world/TilemapManager.js';

/**
 * DungeonScene (Fase 7 — Keputusan #13 Handcrafted Dungeon):
 * Gua Tirta Purba menampilkan:
 * - Puzzle lingkungan (Prasasti Saklar [E] + Kristal Resonansi seberang air untuk Busur/Skill)
 * - Cabang rahasia timur berisi Peti Rahasia Dungeon
 * - Tuas Jalan Pintas permanen (shortcut tersimpan di SaveManager)
 * - Sendang Suci pemulihan pra-Boss
 * - Boss Multi-Fase Pertama: MAHESWARA WATU (+ hadiah Relic Legendaris, Serpihan Daya, & Trofi Boss)
 */
export class DungeonScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.DUNGEON });
    this._unsubs = [];
    this._isTransitioning = false;
    this.enemies = [];
    this.boss = null;
    this.interactables = [];
    this.activeTarget = null;
  }

  init(data) {
    this._dungeonId = data?.dungeonId || 'gua_tirta_purba';
  }

  create() {
    this._isTransitioning = false;
    this.enemies = [];
    this.boss = null;
    this.interactables = [];
    this.activeTarget = null;

    this.dungeonDef = getDungeonDef(this._dungeonId);
    gameState.setActiveScene(SCENES.DUNGEON);

    if (!gameState.hasSave()) {
      gameState.createNewProfile({});
    }
    const save = gameState.saveData;

    // 1. Sistem Terpadu
    this.economySystem = new EconomySystem(save.economy);
    this.inventorySystem = new InventorySystem(save.inventory);
    this.equipmentSystem = new EquipmentSystem(save.equipment);
    this.questSystem = new QuestSystem(save.quests);
    this.discoverySystem = new DiscoverySystem(save.discoveries);
    this.achievementSystem = new AchievementSystem(save.achievements);

    // 2. Tilemap Gua Tirta Purba
    this.tilemapManager = new TilemapManager(this).build(
      this.dungeonDef.mapKey,
      this.dungeonDef.tilesetName,
      this.dungeonDef.tilesetKey,
    );
    this.physics.world.setBounds(
      0,
      0,
      this.tilemapManager.worldWidth,
      this.tilemapManager.worldHeight,
    );

    ensureInteractableTextures(this);

    // 3. Collision & Depth Sort
    this.collisionManager = new CollisionManager(this);
    this.depthSortManager = new DepthSortManager();

    this.environmentObjects = new EnvironmentObjects(
      this,
      this.collisionManager,
      this.depthSortManager,
    );
    this.environmentObjects.populate(
      this.tilemapManager.getObjectsByTypes(['prop']),
      this.tilemapManager.layers.water,
    );

    // 4. Player di Aula Masuk
    const entrance = this.dungeonDef.entranceSpawn;
    this.player = new Player(this, entrance.x, entrance.y, save, this.equipmentSystem);
    this.collisionManager.bindEntity(this.player.physicsAnchor, this.tilemapManager.layers.collision);

    this.depthSortManager.register({
      getFootY: () => this.player.getFootY(),
      setDepth: (d) => this.player.visual.setDepth(d),
    });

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
      questSystem: this.questSystem,
      discoverySystem: this.discoverySystem,
      achievementSystem: this.achievementSystem,
      worldEntities: {
        npcs: [],
        interactables: this.interactables,
        enemies: this.enemies,
      },
    });

    // 5. Combat Feedback & Loot
    this.combatFeedback = new CombatFeedback(this);
    this.lootDropManager = new LootDropManager(
      this,
      this.inventorySystem,
      this.economySystem,
      this.combatFeedback,
    );

    // 6. Mekanisme Dungeon (Puzzle, Crystal, Secret Chest, Shortcut Lever, Sendang, Exit)
    this._setupDungeonMechanisms(save);

    // 7. Penjaga Dungeon + Boss Multi-Fase Maheswara Watu
    this._spawnDungeonGuardsAndBoss(save);

    // 8. CombatSystem dengan dukungan tembakan Kristal Puzzle & reset Boss saat pemain tumbang
    this.combatSystem = new CombatSystem(this, this.player, this.enemies, {
      respawnPoint: { x: entrance.x, y: entrance.y },
      collisionLayer: this.tilemapManager.layers.collision,
      waterLayer: this.tilemapManager.layers.water,
      inventory: this.inventorySystem,
      lootDrops: this.lootDropManager,
      feedback: this.combatFeedback,
      respawnToastKey: 'dungeon.respawnDungeonToast',
      onPlayerProjectileCheck: (proj) => this._checkCrystalHit(proj),
      onPlayerRespawn: () => {
        if (this.boss && this.boss.isAlive()) {
          this.boss.resetForRetry();
        }
      },
    });

    // 9. Kamera & Atmosfer Gua Mistis (tint ungu-teal ringan hanya pada dunia)
    this.cameraManager = new CameraManager(this).setup(
      this.tilemapManager.worldWidth,
      this.tilemapManager.worldHeight,
      this.player.physicsAnchor,
      VIEWPORT.WORLD_ZOOM,
    );
    this.cavernOverlay = this.add
      .rectangle(VIEWPORT.WIDTH / 2, VIEWPORT.HEIGHT / 2, VIEWPORT.WIDTH * 2, VIEWPORT.HEIGHT * 2, 0x16142e, 0.24)
      .setScrollFactor(0)
      .setDepth(970);

    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f4c96b',
        backgroundColor: 'rgba(16, 29, 28, 0.9)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(950)
      .setVisible(false);

    this.cameraManager.fadeIn(320);
    this.depthSortManager.update();
    this.player.stats.emitSnapshot();

    this._unsubs = [
      eventBus.on(EVENTS.RETURN_TO_TITLE, () => this._returnToTitle()),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this._cleanup());

    eventBus.emit(EVENTS.UI_TOAST, {
      message: `${i18n.t(this.dungeonDef.nameKey)} — ${i18n.t('dungeon.puzzleHintCrystal')}`,
      duration: 3800,
    });
  }

  _setupDungeonMechanisms(save) {
    const shortcuts = save.dungeons?.shortcutsUnlocked || [];
    const cleared = save.dungeons?.clearedIds || [];
    const openedChests = new Set(save.world?.openedChests || []);

    this.puzzleState = {
      switchDone: cleared.includes(this.dungeonDef.id),
      crystalDone: cleared.includes(this.dungeonDef.id),
      gateOpen: cleared.includes(this.dungeonDef.id),
      shortcutOpen: shortcuts.includes('gua_tirta_shortcut_1'),
    };

    // A. Prasasti Saklar 1 (Sayap Puzzle Barat: 8, 20)
    const swX = 8 * 16;
    const swY = 20 * 16;
    this.switchSprite = this.add
      .image(swX, swY, this.puzzleState.switchDone ? 'px_rune_switch_on' : 'px_rune_switch_off')
      .setDepth(6);
    this.interactables.push({
      id: 'switch_1',
      kind: 'switch',
      x: swX,
      y: swY,
      range: 28,
      promptY: swY - 16,
      isAvailable: () => !this.puzzleState.switchDone,
      getActionLabel: () => i18n.t('world.interactActions.runeSwitch'),
    });

    // B. Kristal Resonansi Seberang Air (15.5, 20) — ditembak dengan Busur / Skill Q / F!
    const crX = 15.5 * 16;
    const crY = 20 * 16;
    this.crystalTarget = {
      x: crX,
      y: crY,
      sprite: this.add
        .image(crX, crY, this.puzzleState.crystalDone ? 'px_crystal_on' : 'px_crystal_off')
        .setOrigin(0.5, 0.85)
        .setDepth(200),
    };

    // C. Gerbang Puzzle Tengah (22.5, 23) — terbuka setelah Saklar + Kristal aktif
    this.puzzleGateSprite = this.add.image(22.5 * 16, 23 * 16, 'px_seal_gate').setDepth(240);
    this.puzzleGateCollider = this.collisionManager.addStaticBox(22.5 * 16, 23 * 16, 76, 18);
    if (this.puzzleState.gateOpen) {
      this._openPuzzleGate(true);
    }

    // D. Gerbang Jalan Pintas (28.5, 24) & Tuas Jalan Pintas di Ruang Pra-Boss (27, 17)
    this.shortcutGateSprite = this.add
      .image(28.5 * 16, 24 * 16, 'px_seal_gate')
      .setScale(0.55, 1)
      .setDepth(240);
    this.shortcutGateCollider = this.collisionManager.addStaticBox(28.5 * 16, 24 * 16, 36, 18);

    const lvX = 27 * 16;
    const lvY = 17.5 * 16;
    this.leverSprite = this.add
      .image(lvX, lvY, this.puzzleState.shortcutOpen ? 'px_lever_on' : 'px_lever_off')
      .setOrigin(0.5, 1)
      .setDepth(180);

    if (this.puzzleState.shortcutOpen) {
      this._openShortcutGate(true);
    }

    this.interactables.push({
      id: 'shortcut_lever',
      kind: 'lever',
      x: lvX,
      y: lvY - 4,
      range: 28,
      promptY: lvY - 22,
      isAvailable: () => !this.puzzleState.shortcutOpen,
      getActionLabel: () => i18n.t('world.interactActions.shortcutLever'),
    });

    // E. Sendang Suci Pemulihan di Ruang Pra-Boss (22.5, 16)
    const sdX = 22.5 * 16;
    const sdY = 16 * 16;
    this.add.image(sdX, sdY, 'px_sendang_spring').setDepth(6);
    this.interactables.push({
      id: 'sendang_preboss',
      kind: 'sendang',
      x: sdX,
      y: sdY,
      range: 32,
      promptY: sdY - 18,
      isAvailable: () => true,
      getActionLabel: () => i18n.t('world.interactActions.sendangHeal'),
    });

    // F. Peti Rahasia di Cabang Timur (36.5, 23)
    const chX = 36.5 * 16;
    const chY = 23 * 16;
    const chestOpened = openedChests.has('chest_gua_secret');
    const chestSprite = this.add
      .image(chX, chY, chestOpened ? 'px_chest_open' : 'px_chest_closed')
      .setOrigin(0.5, 1);
    this.collisionManager.addStaticBox(chX, chY - 5, 14, 8);
    this.depthSortManager.register({
      getFootY: () => chestSprite.y,
      setDepth: (d) => chestSprite.setDepth(d),
    });
    this.interactables.push({
      id: 'chest_gua_secret',
      kind: 'chest',
      x: chX,
      y: chY - 4,
      range: 28,
      promptY: chY - 20,
      sprite: chestSprite,
      opened: chestOpened,
      isAvailable: () => !chestOpened && !this._secretChestJustOpened,
      getActionLabel: () => i18n.t('world.interactActions.chest'),
    });

    // G. Pintu Keluar Selatan kembali ke Hutan Purba (22.5, 33)
    const exX = 22.5 * 16;
    const exY = 33.2 * 16;
    this.interactables.push({
      id: 'dungeon_exit',
      kind: 'exit',
      x: exX,
      y: exY,
      range: 34,
      promptY: exY - 16,
      isAvailable: () => true,
      getActionLabel: () => i18n.t('world.interactActions.dungeonExit'),
    });
  }

  _spawnDungeonGuardsAndBoss(save) {
    // Penjaga di Sayap Puzzle Barat & Cabang Rahasia Timur
    const guardSpawns = [
      { enemyId: 'tainted_slime', x: 8 * 16, y: 24 * 16 },
      { enemyId: 'bramble_wisp', x: 10 * 16, y: 18.5 * 16 },
      { enemyId: 'tainted_slime', x: 36 * 16, y: 26 * 16 },
    ];
    for (const sp of guardSpawns) {
      const enemy = new EnemyBase(this, getEnemyDef(sp.enemyId), sp.x, sp.y);
      this.collisionManager.bindEntity(enemy.physicsAnchor, this.tilemapManager.layers.collision);
      this.depthSortManager.register({
        getFootY: () => enemy.getFootY(),
        setDepth: (d) => enemy.setDepth(d),
      });
      this.enemies.push(enemy);
    }

    // Boss Multi-Fase Pertama: Maheswara Watu (atau Altar Tantangan Ulang Boss jika sudah pernah dikalahkan!)
    const alreadyCleared = (save.dungeons?.clearedIds || []).includes(this.dungeonDef.id);
    if (!alreadyCleared) {
      this._spawnBossInstance(false);
    } else {
      this._activateRematchAltar();
    }
  }

  _spawnBossInstance(isRematch = false) {
    this._isRematchFight = isRematch;
    if (this.rematchAura && this.rematchAura.scene) {
      this.rematchAura.setVisible(false);
    }
    const bossDef = getBossDef(this.dungeonDef.bossId);
    this.boss = new BossController(this, bossDef, 22.5 * 16, 6.5 * 16, {
      onDefeated: () => this._handleBossVictory(isRematch),
    });
    this.collisionManager.bindEntity(this.boss.physicsAnchor, this.tilemapManager.layers.collision);
    this.depthSortManager.register({
      getFootY: () => this.boss.getFootY(),
      setDepth: (d) => this.boss.setDepth(d),
    });
    this.enemies.push(this.boss);
  }

  _activateRematchAltar() {
    if (!this.rematchAura) {
      this.rematchAura = this.add
        .circle(22.5 * 16, 6.5 * 16, 22, PALETTE.DAYA_CYAN, 0.22)
        .setStrokeStyle(2, PALETTE.TROPICAL_SUN, 0.85)
        .setDepth(6);
      this.tweens.add({
        targets: this.rematchAura,
        scale: 1.14,
        alpha: 0.36,
        duration: 1300,
        yoyo: true,
        repeat: -1,
      });
    } else if (this.rematchAura.scene) {
      this.rematchAura.setVisible(true);
    }

    if (!this.interactables.some((it) => it.id === 'boss_rematch_altar')) {
      this.interactables.push({
        id: 'boss_rematch_altar',
        kind: 'rematch',
        x: 22.5 * 16,
        y: 6.5 * 16,
        range: 34,
        promptY: 6.5 * 16 - 24,
        isAvailable: () => !this.boss || !this.boss.isAlive(),
        getActionLabel: () => i18n.t('world.interactActions.bossRematch'),
      });
    }
  }

  _checkCrystalHit(proj) {
    if (this.puzzleState.crystalDone || !this.crystalTarget) return false;
    const dist = Phaser.Math.Distance.Between(
      proj.sprite.x,
      proj.sprite.y,
      this.crystalTarget.x,
      this.crystalTarget.y - 6,
    );
    if (dist <= proj.radius + 14) {
      this.puzzleState.crystalDone = true;
      this.crystalTarget.sprite.setTexture('px_crystal_on');
      this.combatFeedback.showRingBurst(
        this.crystalTarget.x,
        this.crystalTarget.y - 6,
        28,
        PALETTE.DAYA_CYAN,
        340,
      );
      const done = (this.puzzleState.switchDone ? 1 : 0) + 1;
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dungeon.crystalHit', { done }),
        duration: 2400,
      });
      this._checkPuzzleSolved();
      return true;
    }
    return false;
  }

  _checkPuzzleSolved() {
    if (this.puzzleState.switchDone && this.puzzleState.crystalDone && !this.puzzleState.gateOpen) {
      this._openPuzzleGate(false);
    }
  }

  _openPuzzleGate(silent = false) {
    this.puzzleState.gateOpen = true;
    if (this.puzzleGateSprite && this.puzzleGateSprite.scene) {
      this.puzzleGateSprite.setVisible(false);
    }
    if (this.puzzleGateCollider) {
      this.collisionManager.removeStaticBox(this.puzzleGateCollider);
      this.puzzleGateCollider = null;
    }
    if (!silent) {
      this.combatFeedback.showRingBurst(22.5 * 16, 23 * 16, 36, PALETTE.TROPICAL_SUN, 420);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dungeon.puzzleSolved'),
        duration: 2800,
      });
    }
  }

  _openShortcutGate(silent = false) {
    this.puzzleState.shortcutOpen = true;
    if (this.leverSprite && this.leverSprite.scene) {
      this.leverSprite.setTexture('px_lever_on');
    }
    if (this.shortcutGateSprite && this.shortcutGateSprite.scene) {
      this.shortcutGateSprite.setVisible(false);
    }
    if (this.shortcutGateCollider) {
      this.collisionManager.removeStaticBox(this.shortcutGateCollider);
      this.shortcutGateCollider = null;
    }
    if (!silent) {
      const list = gameState.saveData?.dungeons?.shortcutsUnlocked || [];
      if (!list.includes('gua_tirta_shortcut_1')) {
        list.push('gua_tirta_shortcut_1');
        if (gameState.saveData?.dungeons) {
          gameState.saveData.dungeons.shortcutsUnlocked = list;
        }
      }
      gameState.persistRuntime();
      this.combatFeedback.showRingBurst(28.5 * 16, 24 * 16, 30, PALETTE.DAYA_CYAN, 360);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dungeon.shortcutUnlocked'),
        duration: 2800,
      });
    }
  }

  _handleBossVictory(isRematch = false) {
    const rw = this.dungeonDef.rewards;
    this.combatFeedback.showRingBurst(22.5 * 16, 6.5 * 16, 68, PALETTE.TROPICAL_SUN, 520);

    if (isRematch) {
      // Hadiah Tantangan Ulang Boss (farming Serpihan Daya & Keping tanpa duplikasi Relik)
      this.player.stats.gainExp(100);
      this.economySystem.addKeping(60);
      this.economySystem.addSerpihanDaya(2);
    } else {
      // Hadiah Boss Pertama: EXP, Keping, 5 Serpihan Daya, Relic Legendaris Inti Watu Penyeimbang
      this.player.stats.gainExp(rw.exp);
      this.economySystem.addKeping(rw.keping);
      this.economySystem.addSerpihanDaya(rw.serpihanDaya);
      for (const it of rw.items || []) {
        this.inventorySystem.addItem(it.itemId, it.qty, { allowPending: true });
      }
    }

    // Simpan status Dungeon Cleared, Boss Defeated, & Trofi Boss (untuk pajangan Rumah di Fase 8!)
    if (gameState.saveData) {
      const cleared = gameState.saveData.dungeons.clearedIds || [];
      if (!cleared.includes(this.dungeonDef.id)) cleared.push(this.dungeonDef.id);
      gameState.saveData.dungeons.clearedIds = cleared;

      const defeatedBosses = gameState.saveData.dungeons.defeatedBosses || [];
      if (!defeatedBosses.includes(this.dungeonDef.bossId)) {
        defeatedBosses.push(this.dungeonDef.bossId);
      }
      gameState.saveData.dungeons.defeatedBosses = defeatedBosses;

      const trophies = gameState.saveData.home.trophies || [];
      if (!trophies.includes(this.dungeonDef.trophyId)) trophies.push(this.dungeonDef.trophyId);
      gameState.saveData.home.trophies = trophies;
    }

    eventBus.emit(EVENTS.BOSS_CLEARED, {
      bossId: this.dungeonDef.bossId,
      dungeonId: this.dungeonDef.id,
      trophyId: this.dungeonDef.trophyId,
      isRematch,
    });
    gameState.persistRuntime();

    // Munculkan Altar Tantangan Ulang agar pemain bisa menantang lagi kapan saja
    this.time.delayedCall(1200, () => this._activateRematchAltar());

    eventBus.emit(EVENTS.UI_TOAST, {
      message: i18n.t(isRematch ? 'dungeon.bossRematchVictoryToast' : 'dungeon.bossDefeatedToast'),
      duration: 4200,
    });
  }

  _updateInteractables() {
    if (gameState.isAnyModalOpen()) {
      this.promptText.setVisible(false);
      this.activeTarget = null;
      this.blockedTarget = null;
      return;
    }

    let nearest = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
      if (item.isAvailable && !item.isAvailable()) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d <= item.range && d < bestDist) {
        bestDist = d;
        nearest = item;
      }
    }

    const combatLocked = Boolean(this.combatSystem?.isCombatInteractionLocked());
    if (nearest && combatLocked) {
      this.activeTarget = null;
      this.blockedTarget = nearest;
      this.promptText
        .setText(i18n.t('world.interactCombatLockedPrompt'))
        .setColor('#ff9b85')
        .setPosition(Math.round(nearest.x), Math.round(nearest.promptY))
        .setVisible(true);
      return;
    }

    this.blockedTarget = null;
    this.activeTarget = nearest;
    if (nearest) {
      this.promptText
        .setText(i18n.t('world.interactPrompt', { action: nearest.getActionLabel() }))
        .setColor('#f4c96b')
        .setPosition(Math.round(nearest.x), Math.round(nearest.promptY))
        .setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }
  }

  _tryInteract() {
    if (this.combatSystem?.isCombatInteractionLocked()) {
      if (this.blockedTarget) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('world.interactCombatLockedToast'),
          tone: 'danger',
          duration: 1800,
        });
      }
      return;
    }
    const t = this.activeTarget;
    if (!t) return;

    if (t.kind === 'switch' && !this.puzzleState.switchDone) {
      this.puzzleState.switchDone = true;
      this.switchSprite.setTexture('px_rune_switch_on');
      this.combatFeedback.showRingBurst(t.x, t.y, 24, PALETTE.DAYA_CYAN, 300);
      const done = 1 + (this.puzzleState.crystalDone ? 1 : 0);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dungeon.switchActivated', { done }),
        duration: 2200,
      });
      this._checkPuzzleSolved();
    } else if (t.kind === 'lever' && !this.puzzleState.shortcutOpen) {
      this._openShortcutGate(false);
    } else if (t.kind === 'sendang') {
      this.player.stats.restoreAll();
      gameState.persistRuntime();
      this.combatFeedback.showRingBurst(t.x, t.y, 28, PALETTE.DAYA_CYAN, 340);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dungeon.sendangHealed'),
        duration: 2400,
      });
    } else if (t.kind === 'chest' && !t.opened) {
      t.opened = true;
      this._secretChestJustOpened = true;
      t.sprite?.setTexture('px_chest_open');
      this.economySystem.addKeping(45);
      this.economySystem.addSerpihanDaya(2);
      this.inventorySystem.addItem('kalung_taring', 1, { allowPending: true });
      this.inventorySystem.addItem('penawar_noda', 2, { allowPending: true });

      const opened = gameState.saveData?.world?.openedChests || [];
      if (!opened.includes(t.id)) opened.push(t.id);
      if (gameState.saveData?.world) gameState.saveData.world.openedChests = opened;
      gameState.persistRuntime();

      this.combatFeedback.showRingBurst(t.x, t.y, 24, PALETTE.TROPICAL_SUN, 320);
      eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('world.chestOpened'), duration: 2800 });
    } else if (t.kind === 'rematch' && (!this.boss || !this.boss.isAlive())) {
      this.combatFeedback.showRingBurst(22.5 * 16, 6.5 * 16, 54, PALETTE.NODA_VIOLET, 420);
      this._spawnBossInstance(true);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('dungeon.bossRematchStartToast'),
        duration: 2800,
      });
    } else if (t.kind === 'exit') {
      this._exitToForest();
    }
  }

  update(time, delta) {
    if (this._isTransitioning) return;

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
        this._tryInteract();
      }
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
    this._updateInteractables();
    this.depthSortManager?.update();
    this.environmentObjects?.update(time, delta);
  }

  _exitToForest() {
    if (this._isTransitioning) return;
    this._isTransitioning = true;
    this.player?.input?.setLocked(true);
    eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
    gameState.persistRuntime();

    this.cameraManager.fadeOut(280, () => {
      this.scene.start(SCENES.WORLD, {
        regionId: this.dungeonDef.exitReturnRegion,
        spawnKey: 'from_dungeon',
      });
    });
  }

  _returnToTitle() {
    if (this._isTransitioning) return;
    this._isTransitioning = true;
    this.player?.input?.setLocked(true);
    eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
    gameState.persistRuntime();

    this.cameraManager.fadeOut(260, () => {
      this.scene.start(SCENES.TITLE);
    });
  }

  _cleanup() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];

    eventBus.emit(EVENTS.BOSS_HUD_HIDE, {});
    this.questSystem?.unbind();
    this.discoverySystem?.unbind();
    this.achievementSystem?.unbind();
    gameState.setRuntimeSystems(null);

    this.combatSystem?.destroy();
    this.lootDropManager?.destroy();
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    this.enemies = [];
    this.boss = null;

    this.player?.destroy();
    this.environmentObjects?.destroy();
    this.collisionManager?.destroy();
    this.tilemapManager?.destroy();
    this.depthSortManager?.clear();

    if (this.cavernOverlay && this.cavernOverlay.scene) this.cavernOverlay.destroy();
    if (this.promptText && this.promptText.scene) this.promptText.destroy();

    this.combatSystem = null;
    this.lootDropManager = null;
    this.player = null;
    this.environmentObjects = null;
    this.collisionManager = null;
    this.tilemapManager = null;
    this.depthSortManager = null;
    this.questSystem = null;
    this.discoverySystem = null;
    this.cameraManager = null;
  }
}
