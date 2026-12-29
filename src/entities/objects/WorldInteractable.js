import Phaser from 'phaser';
import { EVENTS, PALETTE } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { regionTransitionSystem } from '../../systems/RegionTransitionSystem.js';

// Interaksi yang membuka dialog/kolom teks atau panel menu dikunci saat bertarung;
// sementara aksi langsung (collect bahan, buka peti, masuk dungeon/rumah, prasasti) tetap bebas!
const COMBAT_BLOCKED_KINDS = new Set(['npc', 'shop', 'forge', 'fishing']);

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function makeTex(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  drawFn(ctx);
  tex.refresh();
}

export function ensureInteractableTextures(scene) {
  makeTex(scene, 'px_chest_closed', 18, 16, (ctx) => {
    px(ctx, 1, 11, 16, 4, 'rgba(10, 18, 16, 0.35)');
    px(ctx, 1, 3, 16, 11, '#4a2b17');
    px(ctx, 2, 4, 14, 9, '#8c5a34');
    px(ctx, 2, 7, 14, 2, '#c9a152');
    px(ctx, 7, 6, 4, 4, '#f4c96b');
    px(ctx, 8, 7, 2, 2, '#4a2b17');
  });

  makeTex(scene, 'px_chest_open', 18, 16, (ctx) => {
    px(ctx, 1, 11, 16, 4, 'rgba(10, 18, 16, 0.32)');
    px(ctx, 1, 2, 16, 5, '#5e3820');
    px(ctx, 2, 6, 14, 8, '#361f12');
    px(ctx, 2, 9, 14, 4, '#8c5a34');
    px(ctx, 2, 9, 14, 1, '#c9a152');
  });

  makeTex(scene, 'px_forge_table', 28, 24, (ctx) => {
    px(ctx, 2, 17, 24, 6, 'rgba(10, 18, 16, 0.36)');
    px(ctx, 2, 9, 16, 11, '#5e3820');
    px(ctx, 3, 8, 14, 6, '#96653d');
    px(ctx, 5, 9, 4, 3, '#c9a152');
    px(ctx, 17, 11, 9, 9, '#454e52');
    px(ctx, 16, 9, 11, 4, '#6e7a80');
    px(ctx, 18, 10, 7, 2, '#99a8ad');
    px(ctx, 10, 10, 4, 3, '#f27d3b');
    px(ctx, 11, 11, 2, 1, '#fff0b3');
  });

  makeTex(scene, 'px_node_ore', 16, 14, (ctx) => {
    px(ctx, 2, 9, 12, 4, 'rgba(10, 18, 16, 0.32)');
    px(ctx, 2, 5, 12, 7, '#4f5a5e');
    px(ctx, 4, 3, 8, 7, '#6f7e82');
    px(ctx, 5, 5, 3, 3, '#c7e3eb');
    px(ctx, 10, 7, 2, 2, '#f4c96b');
  });

  makeTex(scene, 'px_node_herb', 16, 16, (ctx) => {
    px(ctx, 3, 11, 10, 3, 'rgba(10, 18, 16, 0.25)');
    px(ctx, 7, 6, 2, 7, '#2d6b3b');
    px(ctx, 4, 5, 4, 4, '#4ca657');
    px(ctx, 8, 4, 4, 4, '#67d156');
    px(ctx, 6, 8, 4, 3, '#8fd14f');
  });

  makeTex(scene, 'px_node_daya_flower', 16, 16, (ctx) => {
    px(ctx, 3, 11, 10, 3, 'rgba(77, 225, 193, 0.25)');
    px(ctx, 7, 7, 2, 6, '#256e5c');
    px(ctx, 5, 4, 6, 4, '#4de1c1');
    px(ctx, 6, 3, 4, 6, '#4de1c1');
    px(ctx, 7, 5, 2, 2, '#e3fff8');
  });

  // Warung Desa Nusantara: tenda anyaman bergaris, meja kayu, kendi jamu, dan lentera hangat
  makeTex(scene, 'px_warung_desa', 36, 30, (ctx) => {
    // Bayangan tanah
    px(ctx, 2, 23, 32, 6, 'rgba(10, 18, 16, 0.36)');
    // Tiang bambu
    px(ctx, 4, 9, 3, 17, '#6e4726');
    px(ctx, 29, 9, 3, 17, '#6e4726');
    // Atap tenda bergaris terakota & krem
    px(ctx, 1, 2, 34, 8, '#8f3a2b');
    px(ctx, 2, 3, 32, 6, '#b84b37');
    for (let sx = 4; sx < 32; sx += 6) {
      px(ctx, sx, 3, 3, 6, '#e8cfa0');
    }
    px(ctx, 2, 9, 32, 2, '#5e2319');
    // Meja dagangan kayu
    px(ctx, 4, 16, 28, 10, '#5e3820');
    px(ctx, 5, 15, 26, 4, '#9e6c3f');
    px(ctx, 5, 19, 26, 1, '#c9a152');
    // Kendi jamu, keranjang herbal & kain tenun di atas meja
    px(ctx, 8, 11, 4, 5, '#d96b43');
    px(ctx, 9, 10, 2, 2, '#f4c96b');
    px(ctx, 14, 12, 5, 4, '#4ca657');
    px(ctx, 15, 11, 3, 2, '#8fd14f');
    px(ctx, 21, 12, 6, 4, '#3b8c7c');
    px(ctx, 22, 13, 4, 2, '#f4c96b');
    // Lentera gantung kanan
    px(ctx, 28, 11, 3, 4, '#f4c96b');
    px(ctx, 29, 12, 1, 2, '#fff8d6');
  });
}

/**
 * WorldInteractableManager (Multi-Region Fase 5):
 * Mengelola Batu Prasasti (aktivasi Fast Travel & checkpoint), Meja Tempa, Peti Harta,
 * Pintu Gua Dungeon (Fase 7), dan Node Bahan Alam sesuai regionId aktif.
 */
export class WorldInteractableManager {
  constructor(scene, collisionManager, depthSortManager, systems) {
    this.scene = scene;
    this.collisionManager = collisionManager;
    this.depthSortManager = depthSortManager;
    this.inventory = systems.inventory;
    this.economy = systems.economy;
    this.feedback = systems.feedback;
    this.regionId = 'desa_awal';
    this.items = [];
    this.activeTarget = null;
    this.blockedTarget = null;
    this._combatToastCooldownMs = 0;
    this.npcManager = null;

    ensureInteractableTextures(scene);

    this.promptText = scene.add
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
  }

  populateForRegion(regionId, prasastiPoint) {
    this.regionId = regionId;
    const openedChests = new Set(gameState.saveData?.world?.openedChests || []);

    // 1. Batu Prasasti pada setiap wilayah yang dapat dimainkan
    this.items.push({
      id: `prasasti_${regionId}`,
      kind: 'prasasti',
      x: prasastiPoint.x,
      y: prasastiPoint.y - 12,
      range: 36,
      promptY: prasastiPoint.y - 46,
      getActionLabel: () => i18n.t('world.interactActions.prasasti'),
    });

    if (regionId === 'desa_awal') {
      this._populateDesaAwalExtras(openedChests);
    } else if (regionId === 'hutan_purba') {
      this._populateHutanPurbaExtras(openedChests);
    } else if (regionId === 'pesisir_selatan') {
      this._populatePesisirSelatanExtras(openedChests);
    }
  }

  _populateDesaAwalExtras(openedChests) {
    // Pintu Rumah Pribadi Pemain (Fase 8)
    this.items.push({
      id: 'home_door_desa',
      kind: 'home_door',
      x: 10 * 16,
      y: 10.5 * 16,
      range: 32,
      promptY: 8.6 * 16,
      getActionLabel: () => i18n.t('world.interactActions.enterHome'),
    });

    // Spot Memancing Sungai Desa Awal
    const fishSprite = this.scene.add.image(30.4 * 16, 16.5 * 16, 'px_fishing_spot').setOrigin(0.5, 0.5).setDepth(50);
    this.items.push({
      id: 'fishing_spot_desa',
      kind: 'fishing',
      regionId: 'desa_awal',
      x: 30.2 * 16,
      y: 16.5 * 16,
      range: 34,
      promptY: 15.2 * 16,
      sprite: fishSprite,
      getActionLabel: () => i18n.t('world.interactActions.fishing'),
    });

    const forgeX = 25.5 * 16;
    const forgeY = 10.5 * 16;
    const forgeSprite = this.scene.add.image(forgeX, forgeY, 'px_forge_table').setOrigin(0.5, 1);
    this.collisionManager.addStaticBox(forgeX, forgeY - 8, 24, 12);
    this.depthSortManager.register({
      getFootY: () => forgeSprite.y,
      setDepth: (d) => forgeSprite.setDepth(d),
    });
    this.items.push({
      id: 'forge_table_desa',
      kind: 'forge',
      x: forgeX,
      y: forgeY - 6,
      range: 34,
      promptY: forgeY - 28,
      sprite: forgeSprite,
      getActionLabel: () => i18n.t('world.interactActions.forge'),
    });

    // Warung Desa (Tahap #5 — Toko Beli & Jual Barang di jalur tengah Desa Awal)
    const shopX = 16.8 * 16;
    const shopY = 12.6 * 16;
    const shopSprite = this.scene.add.image(shopX, shopY, 'px_warung_desa').setOrigin(0.5, 1);
    this.collisionManager.addStaticBox(shopX, shopY - 8, 30, 12);
    this.depthSortManager.register({
      getFootY: () => shopSprite.y,
      setDepth: (d) => shopSprite.setDepth(d),
    });
    const shopLanternGlow = this.scene.add
      .circle(shopX + 11, shopY - 17, 14, PALETTE.TROPICAL_SUN, 0.14)
      .setDepth(55);
    this.scene.tweens.add({
      targets: shopLanternGlow,
      alpha: 0.24,
      scale: 1.12,
      duration: 1400,
      yoyo: true,
      repeat: -1,
    });
    this.items.push({
      id: 'warung_desa_awal',
      kind: 'shop',
      x: shopX,
      y: shopY - 6,
      range: 36,
      promptY: shopY - 34,
      sprite: shopSprite,
      extraSprite: shopLanternGlow,
      getActionLabel: () => i18n.t('world.interactActions.shop'),
    });

    this._addChests(openedChests, [
      {
        id: 'chest_desa_home',
        x: 13.5 * 16,
        y: 10.5 * 16,
        rewards: {
          keping: 20,
          items: [
            { itemId: 'ikat_desa', qty: 1 },
            { itemId: 'bijih_besi', qty: 3 },
            { itemId: 'jamu_kunyit', qty: 2 },
          ],
        },
      },
      {
        id: 'chest_desa_east_grove',
        x: 40 * 16,
        y: 12.5 * 16,
        rewards: {
          keping: 35,
          serpihanDaya: 2,
          items: [
            { itemId: 'relik_embun', qty: 1 },
            { itemId: 'bunga_daya', qty: 2 },
          ],
        },
      },
    ]);

    this._addGatherNodes([
      { id: 'ore_1', x: 29 * 16, y: 21 * 16, texture: 'px_node_ore', itemId: 'bijih_besi', qty: 2 },
      { id: 'ore_2', x: 37 * 16, y: 14 * 16, texture: 'px_node_ore', itemId: 'bijih_besi', qty: 2 },
      { id: 'herb_1', x: 7.5 * 16, y: 15.5 * 16, texture: 'px_node_herb', itemId: 'daun_sambiloto', qty: 2 },
      { id: 'herb_2', x: 16 * 16, y: 25 * 16, texture: 'px_node_herb', itemId: 'daun_sambiloto', qty: 2 },
      { id: 'daya_1', x: 38.5 * 16, y: 19 * 16, texture: 'px_node_daya_flower', itemId: 'bunga_daya', qty: 1 },
      { id: 'daya_2', x: 20.5 * 16, y: 4.5 * 16, texture: 'px_node_daya_flower', itemId: 'bunga_daya', qty: 1 },
    ]);
  }

  _populateHutanPurbaExtras(openedChests) {
    // Spot Memancing Sungai Berkabut Hutan Purba
    const fishSprite = this.scene.add.image(26.2 * 16, 13.8 * 16, 'px_fishing_spot').setOrigin(0.5, 0.5).setDepth(50);
    this.items.push({
      id: 'fishing_spot_hutan',
      kind: 'fishing',
      regionId: 'hutan_purba',
      x: 26.2 * 16,
      y: 14.3 * 16,
      range: 36,
      promptY: 12.8 * 16,
      sprite: fishSprite,
      getActionLabel: () => i18n.t('world.interactActions.fishing'),
    });

    // Gerbang Gua Dungeon Hutan Purba (siap Fase 7)
    this.items.push({
      id: 'dungeon_gate_hutan',
      kind: 'dungeon_gate',
      x: 11 * 16,
      y: 6 * 16,
      range: 36,
      promptY: 3.4 * 16,
      getActionLabel: () => i18n.t('world.interactActions.dungeonEntrance'),
    });

    this._addChests(openedChests, [
      {
        id: 'chest_hutan_sw_glade',
        x: 9.5 * 16,
        y: 24 * 16,
        rewards: {
          keping: 35,
          items: [
            { itemId: 'tudung_rimba', qty: 1 },
            { itemId: 'penawar_noda', qty: 2 },
            { itemId: 'nasi_liwet', qty: 2 },
          ],
        },
      },
      {
        id: 'chest_hutan_ne_ruins',
        x: 41.5 * 16,
        y: 7 * 16,
        rewards: {
          keping: 55,
          serpihanDaya: 3,
          items: [
            { itemId: 'relik_angin', qty: 1 },
            { itemId: 'bunga_daya', qty: 3 },
          ],
        },
      },
    ]);

    this._addGatherNodes([
      { id: 'hutan_daya_1', x: 11 * 16, y: 26 * 16, texture: 'px_node_daya_flower', itemId: 'bunga_daya', qty: 2 },
      { id: 'hutan_daya_2', x: 36 * 16, y: 16 * 16, texture: 'px_node_daya_flower', itemId: 'bunga_daya', qty: 2 },
      { id: 'hutan_ore_1', x: 35 * 16, y: 8.5 * 16, texture: 'px_node_ore', itemId: 'bijih_besi', qty: 3 },
      { id: 'hutan_ore_2', x: 16 * 16, y: 6.5 * 16, texture: 'px_node_ore', itemId: 'bijih_besi', qty: 2 },
      { id: 'hutan_herb_1', x: 28 * 16, y: 24 * 16, texture: 'px_node_herb', itemId: 'daun_sambiloto', qty: 3 },
      { id: 'hutan_herb_2', x: 19 * 16, y: 19 * 16, texture: 'px_node_herb', itemId: 'kayu_jati', qty: 2 },
    ]);
  }

  _populatePesisirSelatanExtras(openedChests) {
    // Spot Memancing Laut di ujung Dermaga Kayu Pesisir Selatan
    const fishSprite = this.scene.add
      .image(16.8 * 16, 26.8 * 16, 'px_fishing_spot')
      .setOrigin(0.5, 0.5)
      .setDepth(50);
    this.items.push({
      id: 'fishing_spot_pesisir',
      kind: 'fishing',
      regionId: 'pesisir_selatan',
      x: 16.8 * 16,
      y: 26.2 * 16,
      range: 36,
      promptY: 24.6 * 16,
      sprite: fishSprite,
      getActionLabel: () => i18n.t('world.interactActions.fishingSea'),
    });

    this._addChests(openedChests, [
      {
        id: 'chest_pesisir_west_cove',
        x: 8.5 * 16,
        y: 17.5 * 16,
        rewards: {
          keping: 55,
          serpihanDaya: 2,
          items: [
            { itemId: 'mutiara_pesisir', qty: 2 },
            { itemId: 'penawar_noda', qty: 2 },
          ],
        },
      },
      {
        id: 'chest_pesisir_watu_layar',
        x: 41.5 * 16,
        y: 13.5 * 16,
        rewards: {
          keping: 85,
          serpihanDaya: 3,
          items: [
            { itemId: 'relik_samudra', qty: 1 },
            { itemId: 'karang_mutiara', qty: 3 },
          ],
        },
      },
    ]);

    this._addGatherNodes([
      { id: 'pesisir_coral_1', x: 12 * 16, y: 19.5 * 16, texture: 'px_node_ore', itemId: 'karang_mutiara', qty: 2 },
      { id: 'pesisir_coral_2', x: 30 * 16, y: 20 * 16, texture: 'px_node_ore', itemId: 'karang_mutiara', qty: 2 },
      { id: 'pesisir_coral_3', x: 38 * 16, y: 18 * 16, texture: 'px_node_ore', itemId: 'bijih_besi', qty: 3 },
      { id: 'pesisir_daya_1', x: 33 * 16, y: 8.5 * 16, texture: 'px_node_daya_flower', itemId: 'bunga_daya', qty: 2 },
      { id: 'pesisir_daya_2', x: 10 * 16, y: 9.5 * 16, texture: 'px_node_daya_flower', itemId: 'bunga_daya', qty: 2 },
      { id: 'pesisir_herb_1', x: 27 * 16, y: 8.5 * 16, texture: 'px_node_herb', itemId: 'kayu_jati', qty: 3 },
    ]);
  }

  _addChests(openedChests, chests) {
    for (const c of chests) {
      const isOpen = openedChests.has(c.id);
      const sprite = this.scene.add
        .image(c.x, c.y, isOpen ? 'px_chest_open' : 'px_chest_closed')
        .setOrigin(0.5, 1);
      this.collisionManager.addStaticBox(c.x, c.y - 5, 14, 8);
      this.depthSortManager.register({
        getFootY: () => sprite.y,
        setDepth: (d) => sprite.setDepth(d),
      });
      this.items.push({
        id: c.id,
        kind: 'chest',
        x: c.x,
        y: c.y - 4,
        range: 28,
        promptY: c.y - 20,
        sprite,
        opened: isOpen,
        rewards: c.rewards,
        getActionLabel: () => i18n.t('world.interactActions.chest'),
      });
    }
  }

  _addGatherNodes(gatherNodes) {
    for (const node of gatherNodes) {
      const sprite = this.scene.add.image(node.x, node.y, node.texture).setOrigin(0.5, 1);
      this.depthSortManager.register({
        getFootY: () => sprite.y,
        setDepth: (d) => sprite.setDepth(d),
      });
      this.items.push({
        id: node.id,
        kind: 'gather',
        x: node.x,
        y: node.y - 4,
        range: 26,
        promptY: node.y - 18,
        sprite,
        itemId: node.itemId,
        qty: node.qty,
        respawnTimerMs: 0,
        getActionLabel: () => {
          const def = getAnyItemDef(node.itemId);
          return i18n.t('world.interactActions.gather', {
            item: def ? i18n.t(def.nameKey) : node.itemId,
          });
        },
      });
    }
  }

  registerNpcs(npcManager) {
    this.npcManager = npcManager;
    for (const ent of npcManager.entities) {
      this.items.push({
        id: `npc_${ent.def.id}`,
        kind: 'npc',
        npcId: ent.def.id,
        npcEntity: ent,
        range: ent.def.interactRange ?? 34,
        get x() {
          return ent.x;
        },
        get y() {
          return ent.y - 4;
        },
        get promptY() {
          return ent.y - 38;
        },
        getActionLabel: () =>
          i18n.t('world.interactActions.talkNpc', { name: i18n.t(ent.def.nameKey) }),
      });
    }
  }

  update(deltaMs, player, combatLocked = false) {
    if (this._combatToastCooldownMs > 0) {
      this._combatToastCooldownMs = Math.max(0, this._combatToastCooldownMs - deltaMs);
    }

    for (const item of this.items) {
      if (item.kind === 'gather' && item.respawnTimerMs > 0) {
        item.respawnTimerMs = Math.max(0, item.respawnTimerMs - deltaMs);
        if (item.respawnTimerMs === 0 && item.sprite) {
          item.sprite.setVisible(true);
        }
      }
    }

    if (gameState.isAnyModalOpen()) {
      this.promptText.setVisible(false);
      this.activeTarget = null;
      this.blockedTarget = null;
      return;
    }

    let nearest = null;
    let bestDist = Infinity;

    for (const item of this.items) {
      if (item.kind === 'chest' && item.opened) continue;
      if (item.kind === 'gather' && item.respawnTimerMs > 0) continue;

      const d = Phaser.Math.Distance.Between(player.x, player.y, item.x, item.y);
      if (d <= item.range && d < bestDist) {
        bestDist = d;
        nearest = item;
      }
    }

    const isTargetBlocked = Boolean(
      nearest &&
        combatLocked &&
        (nearest.blocksInCombat || COMBAT_BLOCKED_KINDS.has(nearest.kind)),
    );

    if (isTargetBlocked) {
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

  hasBlockedTarget() {
    return Boolean(this.blockedTarget);
  }

  notifyCombatBlockedIfNearby() {
    if (!this.blockedTarget || this._combatToastCooldownMs > 0) return false;
    this._combatToastCooldownMs = 1500;
    eventBus.emit(EVENTS.UI_TOAST, {
      message: i18n.t('world.interactCombatLockedToast'),
      tone: 'danger',
      duration: 1800,
    });
    return true;
  }

  tryInteract(player) {
    const target = this.activeTarget;
    if (!target) return false;

    if (target.kind === 'prasasti') {
      player.stats.restoreAll();
      const attuneRes = regionTransitionSystem.attunePrasasti(this.regionId, gameState.saveData);
      gameState.persistRuntime();
      this.feedback.showRingBurst(target.x, target.y - 8, 30, PALETTE.DAYA_CYAN, 380);

      if (attuneRes.newlyAttuned) {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('world.prasastiActivated', {
            region: i18n.t(`regions.${this.regionId}`),
          }),
          duration: 3200,
        });
      } else {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('world.prasastiRestored'),
          duration: 2400,
        });
      }

      if (attuneRes.newlyUnlockedRegions.length > 0) {
        const unlockedId = attuneRes.newlyUnlockedRegions[0];
        this.scene.time.delayedCall(900, () => {
          eventBus.emit(EVENTS.UI_TOAST, {
            message: i18n.t('world.regionUnlockedToast', {
              region: i18n.t(`regions.${unlockedId}`),
            }),
            duration: 3200,
          });
        });
      }
      return true;
    }

    if (target.kind === 'forge') {
      eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: 'craft' });
      return true;
    }

    if (target.kind === 'shop') {
      eventBus.emit(EVENTS.SHOP_OPEN, { shopId: target.id });
      return true;
    }

    if (target.kind === 'npc') {
      this.npcManager?.facePlayer(target.npcId, player.x);
      eventBus.emit(EVENTS.NPC_TALKED, { npcId: target.npcId });
      eventBus.emit(EVENTS.DIALOGUE_OPEN, { npcId: target.npcId });
      return true;
    }

    if (target.kind === 'dungeon_gate') {
      eventBus.emit(EVENTS.DUNGEON_GATE_INSPECTED, { gateId: target.id });
      eventBus.emit(EVENTS.DUNGEON_ENTER_REQUEST, { dungeonId: 'gua_tirta_purba' });
      return true;
    }

    if (target.kind === 'home_door') {
      eventBus.emit(EVENTS.HOME_ENTER_REQUEST, {});
      return true;
    }

    if (target.kind === 'fishing') {
      eventBus.emit(EVENTS.FISHING_START, { regionId: target.regionId || this.regionId });
      return true;
    }

    if (target.kind === 'chest' && !target.opened) {
      target.opened = true;
      target.sprite?.setTexture('px_chest_open');

      if (target.rewards.keping) this.economy.addKeping(target.rewards.keping);
      if (target.rewards.serpihanDaya) this.economy.addSerpihanDaya(target.rewards.serpihanDaya);
      for (const reward of target.rewards.items || []) {
        this.inventory.addItem(reward.itemId, reward.qty, { allowPending: true });
      }

      if (gameState.saveData?.world) {
        const list = gameState.saveData.world.openedChests || [];
        if (!list.includes(target.id)) list.push(target.id);
        gameState.saveData.world.openedChests = list;
      }
      gameState.persistRuntime();

      this.feedback.showRingBurst(target.x, target.y - 4, 24, PALETTE.TROPICAL_SUN, 320);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('world.chestOpened'),
        duration: 2800,
      });
      return true;
    }

    if (target.kind === 'gather' && target.respawnTimerMs <= 0) {
      target.respawnTimerMs = 20000;
      target.sprite?.setVisible(false);
      const res = this.inventory.addItem(target.itemId, target.qty, { allowPending: true });
      const def = getAnyItemDef(target.itemId);
      const name = def ? i18n.t(def.nameKey) : target.itemId;
      this.feedback.showFloatingText(target.x, target.y - 14, `+${target.qty} ${name}`, {
        color: '#8fd14f',
        fontSize: '9px',
      });
      eventBus.emit(EVENTS.UI_TOAST, {
        message:
          res.pending > 0
            ? i18n.t('menus.inventory.sentToPending', { item: name })
            : i18n.t('world.gatheredItem', { qty: target.qty, item: name }),
        duration: 1800,
      });
      gameState.persistRuntime();
      return true;
    }

    return false;
  }

  destroy() {
    if (this.promptText && this.promptText.scene) this.promptText.destroy();
    for (const item of this.items) {
      if (item.sprite && item.sprite.scene) item.sprite.destroy();
      if (item.extraSprite && item.extraSprite.scene) item.extraSprite.destroy();
    }
    this.items = [];
    this.activeTarget = null;
    this.blockedTarget = null;
    this._combatToastCooldownMs = 0;
    this.npcManager = null;
  }
}
