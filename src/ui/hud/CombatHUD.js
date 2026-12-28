import { EVENTS, PALETTE, SCENES, STATUS_TYPES, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { virtualInput } from '../../core/VirtualInputState.js';
import { getEquipmentDef } from '../../data/equipment.js';
import { getSkillById } from '../../data/skills.js';
import { drawItemIcon } from '../components/ItemIconDrawer.js';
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
 * CombatHUD (Desain Tengah-Bawah ramah PC & Mobile):
 * - Tengah Bawah Atas: Level, EXP tipis, & 3 Resource Bar (HP, Stamina, Daya) + efek status
 * - Tengah Bawah Dock: 2 Slot Senjata [TAB], 3 Skill Aktif [Q/R/F], & 4 Quick-Use [1-4]
 *   (seluruh slot dapat diklik/disentuh langsung dan bebas tabrakan dari Virtual Analog / Tombol Aksi!)
 */
export class CombatHUD {
  constructor(scene) {
    this.scene = scene;
    ensureCombatTextures(scene);

    this.lastStats = null;
    this.root = scene.add.container(0, 0).setDepth(110).setVisible(false);

    this._buildCenterBottomBars();
    this._buildBottomCombatDock();

    this._unsubs = [
      eventBus.on(EVENTS.SCENE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.SAVE_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.INVENTORY_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.EQUIPMENT_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.ACHIEVEMENT_UPDATED, () => this.refresh()),
      eventBus.on(EVENTS.PLAYER_STATS_UPDATED, (snapshot) => {
        this.lastStats = snapshot;
        this.refresh();
      }),
    ];

    this.refresh();
  }

  _buildCenterBottomBars() {
    const w = 340;
    const h = 48;
    const x = VIEWPORT.WIDTH / 2 - w / 2;
    const y = VIEWPORT.HEIGHT - 106;
    this.barRect = { x, y, w, h };

    this.topBg = this.scene.add.graphics();
    this._drawCenterBoxFrame(false);

    // Badge [C] kecil di pojok kanan atas kotak bar (penanda klik untuk buka Profil & Atribut)
    const cBadgeBg = this.scene.add.graphics();
    cBadgeBg.fillStyle(0x0b1514, 0.96);
    cBadgeBg.fillRect(x + w - 13, y - 5, 16, 12);
    cBadgeBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.9);
    cBadgeBg.strokeRect(x + w - 13, y - 5, 16, 12);
    const cBadgeTxt = this.scene.add
      .text(x + w - 5, y + 1, 'C', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    this.nameText = this.scene.add.text(x + 8, y + 3, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.hpValue = this.scene.add
      .text(x + w - 20, y + 3, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffb0b0',
      })
      .setOrigin(1, 0);

    this.barGraphics = this.scene.add.graphics();

    this.staValue = this.scene.add.text(x + 8, y + 33, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '9px',
      color: '#c9f29b',
    });

    this.dayaValue = this.scene.add
      .text(x + w - 8, y + 33, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        color: '#9ef5e6',
      })
      .setOrigin(1, 0);

    // Zona klik/sentuh seluruh kotak Nama + HP/Stamina/Daya/EXP -> buka CharacterMenuUI [C]
    this.profileHit = this.scene.add
      .rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    this.profileHit.on('pointerover', () => this._drawCenterBoxFrame(true));
    this.profileHit.on('pointerout', () => this._drawCenterBoxFrame(false));
    this.profileHit.on('pointerdown', () => {
      if (gameState.isAnyModalOpen()) return;
      eventBus.emit(EVENTS.UI_OPEN_MODAL, { modal: 'character' });
    });

    this.statusText = this.scene.add
      .text(VIEWPORT.WIDTH / 2, y - 14, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f3ead3',
        backgroundColor: 'rgba(16, 29, 28, 0.85)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.root.add([
      this.topBg,
      this.nameText,
      this.hpValue,
      this.barGraphics,
      this.staValue,
      this.dayaValue,
      cBadgeBg,
      cBadgeTxt,
      this.profileHit,
      this.statusText,
    ]);
  }

  _drawCenterBoxFrame(hovered) {
    const { x, y, w, h } = this.barRect;
    this.topBg.clear();
    this.topBg.fillStyle(hovered ? 0x1e3834 : PALETTE.WOOD_DARK, hovered ? 0.94 : 0.86);
    this.topBg.fillRect(x, y, w, h);
    this.topBg.lineStyle(hovered ? 2 : 1, hovered ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, 0.9);
    this.topBg.strokeRect(x, y, w, h);
  }

  _buildBottomCombatDock() {
    const dockW = 556;
    const dockH = 48;
    const dockY = VIEWPORT.HEIGHT - 30;
    const startX = VIEWPORT.WIDTH / 2 - dockW / 2;

    this.dockBg = this.scene.add.graphics();
    this.dockBg.fillStyle(PALETTE.WOOD_DARK, 0.9);
    this.dockBg.fillRect(startX, dockY - 24, dockW, dockH);
    this.dockBg.lineStyle(2, PALETTE.WOOD_BORDER, 0.85);
    this.dockBg.strokeRect(startX, dockY - 24, dockW, dockH);
    this.root.add(this.dockBg);

    // 2 Slot Senjata (Tab) — dapat diklik/sentuh langsung
    this.weaponSlotViews = [0, 1].map((slotIndex) => {
      const sx = startX + 8 + slotIndex * 74;
      const bg = this.scene.add.graphics();
      const icon = this.scene.add.image(sx + 14, dockY + 2, 'px_weapon_sword').setScale(1.15);
      const badge = this.scene.add.text(sx + 3, dockY - 19, slotIndex === 0 ? 'TAB·1' : 'TAB·2', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        color: '#c9be9f',
      });
      const name = this.scene.add.text(sx + 25, dockY - 8, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f3ead3',
        wordWrap: { width: 44 },
      });
      const hit = this.scene.add
        .rectangle(sx + 35, dockY, 70, 40, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        if (gameState.isAnyModalOpen()) return;
        virtualInput.queueSwapWeapon();
      });

      this.root.add([bg, icon, badge, name, hit]);
      return { slotIndex, x: sx, y: dockY, bg, icon, badge, name, hit };
    });

    // 3 Slot Skill Aktif (Q / R / F) — dapat diklik/sentuh langsung!
    this.skillSlotViews = [0, 1, 2].map((idx) => {
      const sx = startX + 162 + idx * 72;
      const bg = this.scene.add.graphics();
      const keyText = this.scene.add.text(sx + 3, dockY - 18, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c96b',
      });
      const costText = this.scene.add
        .text(sx + 64, dockY - 18, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          color: '#4de1c1',
        })
        .setOrigin(1, 0);
      const nameText = this.scene.add
        .text(sx + 34, dockY + 1, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#f3ead3',
          align: 'center',
          wordWrap: { width: 64 },
        })
        .setOrigin(0.5);
      const cdText = this.scene.add
        .text(sx + 34, dockY + 13, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#f7d154',
        })
        .setOrigin(0.5);
      const hit = this.scene.add
        .rectangle(sx + 34, dockY, 68, 40, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        if (gameState.isAnyModalOpen()) return;
        virtualInput.queueSkill(idx);
      });

      this.root.add([bg, keyText, costText, nameText, cdText, hit]);
      return { idx, x: sx, y: dockY, bg, keyText, costText, nameText, cdText, hit };
    });

    // 4 Slot Quick-Use Consumable (1-4) — memakai ikon pixel-art asli (botol jamu/cangkir/mangkuk)
    this.quickSlotViews = [0, 1, 2, 3].map((idx) => {
      const sx = startX + 382 + idx * 42;
      const bg = this.scene.add.graphics();
      const iconG = this.scene.add.graphics();
      const keyBadge = this.scene.add.text(sx + 3, dockY - 18, `[${idx + 1}]`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#c9be9f',
      });
      const qtyText = this.scene.add
        .text(sx + 36, dockY + 9, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#f3ead3',
        })
        .setOrigin(1, 0);
      const hit = this.scene.add
        .rectangle(sx + 19, dockY, 38, 40, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        if (gameState.isAnyModalOpen()) return;
        eventBus.emit(EVENTS.PLAYER_USE_QUICK_SLOT, { slotIndex: idx });
      });

      this.root.add([bg, iconG, keyBadge, qtyText, hit]);
      return { idx, x: sx, y: dockY, bg, iconG, keyBadge, qtyText, hit };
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
    const inventory = gameState.runtime.inventory;
    const { x, y, w } = this.barRect;

    const ptsSuffix = st.unspentStatPoints > 0 ? ` (+${st.unspentStatPoints})` : '';
    const titleLabel = gameState.runtime.achievementSystem?.getEquippedTitleLabel() || '';
    const nameWithTitle = titleLabel ? `${save.player.name} «${titleLabel}»` : save.player.name;
    this.nameText.setText(`${nameWithTitle} • Lv.${st.level}${ptsSuffix}`);
    this.hpValue.setText(`${i18n.t('combat.hp')} ${st.hp}/${st.maxHp}`);
    this.staValue.setText(`${i18n.t('combat.stamina')} ${st.stamina}/${st.maxStamina}`);
    this.dayaValue.setText(`${i18n.t('combat.daya')} ${st.daya}/${st.maxDaya}`);

    this.barGraphics.clear();
    // HP Bar utama penuh di tengah
    this._drawBar(x + 8, y + 16, w - 16, 9, st.hp / st.maxHp, PALETTE.HP_RED);
    // Stamina (kiri) & Daya (kanan) berdampingan
    const halfW = (w - 24) / 2;
    this._drawBar(x + 8, y + 27, halfW, 5, st.stamina / st.maxStamina, PALETTE.STAMINA_GREEN);
    this._drawBar(x + 16 + halfW, y + 27, halfW, 5, st.daya / st.maxDaya, PALETTE.DAYA_CYAN);
    // EXP bar halus paling bawah
    this._drawBar(x + 8, y + 44, w - 16, 3, st.expNext > 0 ? st.exp / st.expNext : 0, PALETTE.TROPICAL_SUN);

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
      view.bg.fillRect(view.x, view.y - 20, 70, 40);
      view.bg.lineStyle(2, isActive ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, isActive ? 1 : 0.55);
      view.bg.strokeRect(view.x, view.y - 20, 70, 40);

      if (def) {
        const iconKey = WEAPON_ICON_KEYS[def.weaponType] || WEAPON_ICON_KEYS.sword;
        const plus = entry.forgeLevel > 0 ? `+${entry.forgeLevel}` : '';
        const nm = i18n.t(def.nameKey);
        view.icon.setTexture(iconKey).setVisible(true);
        view.name.setText(`${nm.length > 9 ? nm.slice(0, 8) : nm}${plus}`);
      } else {
        view.icon.setVisible(false);
        view.name.setText('—');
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
      view.bg.fillRect(view.x, view.y - 20, 68, 40);
      view.bg.lineStyle(2, ready ? skill.color : 0x4b5755, ready ? 1 : 0.7);
      view.bg.strokeRect(view.x, view.y - 20, 68, 40);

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
      view.bg.fillRect(view.x, view.y - 20, 38, 40);
      view.bg.lineStyle(1, hasStock ? PALETTE.STAMINA_GREEN : PALETTE.WOOD_BORDER, hasStock ? 0.9 : 0.45);
      view.bg.strokeRect(view.x, view.y - 20, 38, 40);

      view.iconG.clear();
      if (hasStock) {
        drawItemIcon(view.iconG, view.x + 19, view.y + 1, q.def);
        view.qtyText.setText(`×${q.qty}`).setVisible(true);
      } else {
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
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
