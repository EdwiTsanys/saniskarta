import { EVENTS, PALETTE, SCENES, STATUS_TYPES, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getEquipmentDef } from '../../data/equipment.js';
import { getSkillById } from '../../data/skills.js';
import { ensureCombatTextures } from '../../entities/player/WeaponVisualGenerator.js';

const WEAPON_ICON_KEYS = {
  sword: 'px_weapon_sword',
  keris: 'px_weapon_keris',
  spear: 'px_weapon_spear',
  bow: 'px_weapon_bow',
};

const STATUS_BADGE_COLORS = {
  [STATUS_TYPES.POISON]: '#67d156',
  [STATUS_TYPES.BURN]: '#f27d3b',
  [STATUS_TYPES.STAGGER]: '#f7d154',
  [STATUS_TYPES.NODA]: '#b67cff',
};

/**
 * CombatHUD Fase 4:
 * - Kiri Atas: Nama, Level + EXP bar, 3 Resource Bar (HP/Stamina/Daya), Keping & Serpihan Daya, Status
 * - Bawah Tengah: 2 Slot Senjata (Tab) + 3 Skill Aktif (Q/R/F) + 4 Quick-Use Consumable (1-4)
 */
export class CombatHUD {
  constructor(scene) {
    this.scene = scene;
    ensureCombatTextures(scene);

    this.lastStats = null;
    this.root = scene.add.container(0, 0).setDepth(110).setVisible(false);

    this._buildTopLeftBars();
    this._buildBottomCombatDock();

    this._unsubs = [
      eventBus.on(EVENTS.SCENE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.INVENTORY_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.EQUIPMENT_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.PLAYER_STATS_UPDATED, (snapshot) => {
        this.lastStats = snapshot;
        this.refresh();
      }),
    ];

    this.refresh();
  }

  _buildTopLeftBars() {
    const x = 14;
    const y = 12;
    const w = 248;
    const h = 108;

    this.topBg = this.scene.add.graphics();
    this.topBg.fillStyle(PALETTE.WOOD_DARK, 0.9);
    this.topBg.fillRect(x, y, w, h);
    this.topBg.lineStyle(2, PALETTE.WOOD_BORDER, 0.9);
    this.topBg.strokeRect(x, y, w, h);

    this.nameText = this.scene.add.text(x + 10, y + 6, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.statPointHint = this.scene.add
      .text(x + w - 10, y + 7, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#8fd14f',
      })
      .setOrigin(1, 0);

    this.barGraphics = this.scene.add.graphics();

    this.hpLabel = this.scene.add.text(x + 10, y + 30, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffb0b0',
    });
    this.hpValue = this.scene.add
      .text(x + w - 10, y + 30, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#f3ead3',
      })
      .setOrigin(1, 0);

    this.staLabel = this.scene.add.text(x + 10, y + 48, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#c9f29b',
    });
    this.staValue = this.scene.add
      .text(x + w - 10, y + 48, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#f3ead3',
      })
      .setOrigin(1, 0);

    this.dayaLabel = this.scene.add.text(x + 10, y + 66, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#8cf5de',
    });
    this.dayaValue = this.scene.add
      .text(x + w - 10, y + 66, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#f3ead3',
      })
      .setOrigin(1, 0);

    this.currencyText = this.scene.add.text(x + 10, y + 87, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.statusText = this.scene.add.text(x, y + h + 5, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#f3ead3',
      backgroundColor: 'rgba(16, 29, 28, 0.85)',
      padding: { x: 6, y: 2 },
    });

    this.root.add([
      this.topBg,
      this.nameText,
      this.statPointHint,
      this.barGraphics,
      this.hpLabel,
      this.hpValue,
      this.staLabel,
      this.staValue,
      this.dayaLabel,
      this.dayaValue,
      this.currencyText,
      this.statusText,
    ]);
  }

  _buildBottomCombatDock() {
    const dockY = VIEWPORT.HEIGHT - 58;
    const dockW = 720;
    const startX = VIEWPORT.WIDTH / 2 - dockW / 2;

    this.dockBg = this.scene.add.graphics();
    this.dockBg.fillStyle(PALETTE.WOOD_DARK, 0.9);
    this.dockBg.fillRect(startX, dockY - 24, dockW, 52);
    this.dockBg.lineStyle(2, PALETTE.WOOD_BORDER, 0.85);
    this.dockBg.strokeRect(startX, dockY - 24, dockW, 52);
    this.root.add(this.dockBg);

    // 2 Slot Senjata (Tab)
    this.weaponSlotViews = [0, 1].map((slotIndex) => {
      const sx = startX + 8 + slotIndex * 102;
      const bg = this.scene.add.graphics();
      const icon = this.scene.add.image(sx + 16, dockY + 2, 'px_weapon_sword').setScale(1.3);
      const badge = this.scene.add.text(sx + 3, dockY - 19, slotIndex === 0 ? 'TAB·1' : 'TAB·2', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        color: '#c9be9f',
      });
      const name = this.scene.add.text(sx + 30, dockY - 8, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f3ead3',
        wordWrap: { width: 64 },
      });

      this.root.add([bg, icon, badge, name]);
      return { slotIndex, x: sx, y: dockY, bg, icon, badge, name };
    });

    // 3 Slot Skill Aktif (Q / R / F)
    this.skillSlotViews = [0, 1, 2].map((idx) => {
      const sx = startX + 218 + idx * 90;
      const bg = this.scene.add.graphics();
      const keyText = this.scene.add.text(sx + 4, dockY - 18, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f4c96b',
      });
      const costText = this.scene.add
        .text(sx + 80, dockY - 18, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          color: '#4de1c1',
        })
        .setOrigin(1, 0);
      const nameText = this.scene.add
        .text(sx + 42, dockY + 1, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#f3ead3',
          align: 'center',
          wordWrap: { width: 78 },
        })
        .setOrigin(0.5);
      const cdText = this.scene.add
        .text(sx + 42, dockY + 13, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f7d154',
        })
        .setOrigin(0.5);

      this.root.add([bg, keyText, costText, nameText, cdText]);
      return { idx, x: sx, y: dockY, bg, keyText, costText, nameText, cdText };
    });

    // 4 Slot Quick-Use Consumable (1-4)
    this.quickSlotViews = [0, 1, 2, 3].map((idx) => {
      const sx = startX + 496 + idx * 54;
      const bg = this.scene.add.graphics();
      const swatch = this.scene.add.rectangle(sx + 24, dockY + 1, 14, 14, 0xf4c96b).setVisible(false);
      const keyBadge = this.scene.add.text(sx + 4, dockY - 18, `[${idx + 1}]`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#c9be9f',
      });
      const qtyText = this.scene.add
        .text(sx + 45, dockY + 9, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f3ead3',
        })
        .setOrigin(1, 0);
      const hit = this.scene.add
        .rectangle(sx + 24, dockY + 2, 48, 42, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        if (gameState.isAnyModalOpen()) return;
        eventBus.emit(EVENTS.PLAYER_USE_QUICK_SLOT, { slotIndex: idx });
      });

      this.root.add([bg, swatch, keyBadge, qtyText, hit]);
      return { idx, x: sx, y: dockY, bg, swatch, keyBadge, qtyText };
    });
  }

  refresh() {
    const inPlay =
      gameState.activeSceneKey === SCENES.WORLD ||
      gameState.activeSceneKey === SCENES.DUNGEON ||
      gameState.activeSceneKey === SCENES.HOME;
    const visible = inPlay && Boolean(gameState.saveData) && Boolean(this.lastStats);
    this.root.setVisible(visible);
    if (!visible) return;

    const save = gameState.saveData;
    const st = this.lastStats;
    const economy = gameState.runtime.economy;
    const inventory = gameState.runtime.inventory;

    this.nameText.setText(`${save.player.name}  •  Lv.${st.level}`);
    this.statPointHint.setText(st.unspentStatPoints > 0 ? `+${st.unspentStatPoints} [C]` : '');

    this.hpLabel.setText(i18n.t('combat.hp'));
    this.staLabel.setText(i18n.t('combat.stamina'));
    this.dayaLabel.setText(i18n.t('combat.daya'));

    this.hpValue.setText(`${st.hp}/${st.maxHp}`);
    this.staValue.setText(`${st.stamina}/${st.maxStamina}`);
    this.dayaValue.setText(`${st.daya}/${st.maxDaya}`);

    if (economy) {
      this.currencyText.setText(
        `${i18n.t('currencies.keping')}: ${economy.keping}  •  ${i18n.t('currencies.serpihan_daya')}: ${economy.serpihanDaya}`,
      );
    }

    // EXP bar tipis + 3 Resource Bar
    const bx = 56;
    const bw = 136;
    this.barGraphics.clear();
    this._drawBar(24, 34, 228, 4, st.expNext > 0 ? st.exp / st.expNext : 0, PALETTE.TROPICAL_SUN);
    this._drawBar(bx, 43, bw, 10, st.hp / st.maxHp, PALETTE.HP_RED);
    this._drawBar(bx, 61, bw, 10, st.stamina / st.maxStamina, PALETTE.STAMINA_GREEN);
    this._drawBar(bx, 79, bw, 10, st.daya / st.maxDaya, PALETTE.DAYA_CYAN);

    // Status aktif
    if (st.statuses && st.statuses.length > 0) {
      const parts = st.statuses.map(
        (s) => `${i18n.t(`combat.statuses.${s.type}`)} ${(s.remainingMs / 1000).toFixed(1)}s`,
      );
      this.statusText
        .setText(parts.join('  •  '))
        .setColor(STATUS_BADGE_COLORS[st.statuses[0].type] || '#f3ead3')
        .setVisible(true);
    } else {
      this.statusText.setVisible(false);
    }

    // 2 Slot Senjata
    for (const view of this.weaponSlotViews) {
      const entry = st.weaponEntries?.[view.slotIndex] || null;
      const def = entry ? getEquipmentDef(entry.itemId) : null;
      const isActive = st.activeWeaponSlot === view.slotIndex;

      view.bg.clear();
      view.bg.fillStyle(isActive ? 0x20473f : 0x192422, 1);
      view.bg.fillRect(view.x, view.y - 20, 96, 42);
      view.bg.lineStyle(2, isActive ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, isActive ? 1 : 0.55);
      view.bg.strokeRect(view.x, view.y - 20, 96, 42);

      if (def) {
        const iconKey = WEAPON_ICON_KEYS[def.weaponType] || WEAPON_ICON_KEYS.sword;
        const plus = entry.forgeLevel > 0 ? ` +${entry.forgeLevel}` : '';
        view.icon.setTexture(iconKey).setVisible(true);
        view.name.setText(`${i18n.t(def.nameKey)}${plus}`);
      } else {
        view.icon.setVisible(false);
        view.name.setText(`— ${i18n.t('common.empty')} —`);
      }
      view.badge.setColor(isActive ? '#4de1c1' : '#9db3ae');
    }

    // 3 Slot Skill Aktif
    for (const view of this.skillSlotViews) {
      const skill = getSkillById(st.activeSkillIds[view.idx]);
      if (!skill) continue;

      const cdMs = st.skillCooldowns[view.idx] || 0;
      const enoughDaya = st.daya >= skill.dayaCost;
      const ready = cdMs <= 0 && enoughDaya;

      view.bg.clear();
      view.bg.fillStyle(ready ? 0x1d3330 : 0x151c1b, 1);
      view.bg.fillRect(view.x, view.y - 20, 84, 42);
      view.bg.lineStyle(2, ready ? skill.color : 0x4b5755, ready ? 1 : 0.7);
      view.bg.strokeRect(view.x, view.y - 20, 84, 42);

      view.keyText.setText(`[${skill.hotkey}]`);
      view.costText.setText(`${skill.dayaCost}`).setColor(enoughDaya ? '#4de1c1' : '#ff7777');
      view.nameText.setText(i18n.t(skill.nameKey)).setColor(ready ? '#f3ead3' : '#7f8f8c');
      view.cdText.setText(cdMs > 0 ? `${(cdMs / 1000).toFixed(1)}s` : '');
    }

    // 4 Slot Quick-Use Consumable
    for (const view of this.quickSlotViews) {
      const q = inventory ? inventory.getQuickSlotItem(view.idx) : null;
      const hasStock = q && q.qty > 0 && q.def;

      view.bg.clear();
      view.bg.fillStyle(hasStock ? 0x1d3326 : 0x151c1b, 1);
      view.bg.fillRect(view.x, view.y - 20, 48, 42);
      view.bg.lineStyle(1, hasStock ? PALETTE.STAMINA_GREEN : PALETTE.WOOD_BORDER, hasStock ? 0.9 : 0.45);
      view.bg.strokeRect(view.x, view.y - 20, 48, 42);

      if (hasStock) {
        view.swatch.setFillStyle(q.def.iconColor ?? 0xf4c96b).setVisible(true);
        view.qtyText.setText(`×${q.qty}`).setVisible(true);
      } else {
        view.swatch.setVisible(false);
        view.qtyText.setVisible(false);
      }
    }
  }

  _drawBar(x, y, width, height, ratio, color) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    this.barGraphics.fillStyle(0x0c1413, 1);
    this.barGraphics.fillRect(x, y, width, height);
    this.barGraphics.fillStyle(color, 1);
    this.barGraphics.fillRect(x + 1, y + 1, Math.round((width - 2) * clamped), Math.max(1, height - 2));
    this.barGraphics.lineStyle(1, PALETTE.WOOD_BORDER, 0.55);
    this.barGraphics.strokeRect(x, y, width, height);
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
