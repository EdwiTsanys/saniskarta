import { EQUIP_SLOTS, EVENTS, PALETTE, RARITY_COLORS, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getEquipmentDef } from '../../data/equipment.js';
import { getMasteryExpForNextLevel } from '../../entities/player/PlayerStats.js';
import { PixelButton } from '../components/PixelButton.js';

const STAT_KEYS = ['vit', 'str', 'agi', 'spr', 'end'];
const MASTERY_TYPES = ['sword', 'keris', 'spear', 'bow'];

/**
 * CharacterMenuUI [C]: menampilkan Level/EXP, 5 Atribut Inti (+3 poin/level),
 * Ringkasan Kekuatan, 7 Slot Perlengkapan (klik lepas ke Tas), dan Kemahiran Senjata.
 */
export class CharacterMenuUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 680;
    const h = 430;
    const left = cx - w / 2;
    const top = cy - h / 2;

    this.root = scene.add.container(0, 0).setDepth(210).setVisible(false);

    this.backdrop = scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.72)
      .setInteractive();

    this.panelBg = scene.add.graphics();
    this.panelBg.fillStyle(0x091110, 0.96);
    this.panelBg.fillRect(left + 4, top + 4, w, h);
    this.panelBg.fillStyle(PALETTE.WOOD_DARK, 1);
    this.panelBg.fillRect(left, top, w, h);
    this.panelBg.lineStyle(3, PALETTE.WOOD_BORDER, 1);
    this.panelBg.strokeRect(left + 1, top + 1, w - 2, h - 2);
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.45);
    this.panelBg.lineBetween(left + 18, top + 46, left + w - 18, top + 46);
    this.panelBg.lineBetween(cx - 12, top + 54, cx - 12, top + h - 54);

    this.titleText = scene.add
      .text(cx, top + 24, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    // --- Kiri: Profil, 5 Atribut, Ringkasan Kekuatan ---
    const col1X = left + 22;
    this.profileText = scene.add.text(col1X, top + 56, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#4de1c1',
    });

    this.attrTitle = scene.add.text(col1X, top + 82, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.pointsText = scene.add
      .text(cx - 24, top + 82, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#8fd14f',
      })
      .setOrigin(1, 0);

    this.statRows = STAT_KEYS.map((key, idx) => {
      const ry = top + 108 + idx * 30;
      const label = scene.add.text(col1X, ry, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#f3ead3',
      });
      const val = scene.add
        .text(cx - 66, ry, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f4c96b',
        })
        .setOrigin(1, 0);
      const btn = new PixelButton(scene, {
        x: cx - 40,
        y: ry + 7,
        width: 30,
        height: 22,
        label: '+',
        fontSize: '13px',
        variant: 'primary',
        onClick: () => this._allocate(key),
      });
      this.root.add([label, val, btn.container]);
      return { key, label, val, btn };
    });

    this.derivedTitle = scene.add.text(col1X, top + 266, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });
    this.derivedBody = scene.add.text(col1X, top + 286, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#c9be9f',
      lineSpacing: 5,
    });

    // --- Kanan: 7 Slot Equipment + Kemahiran Senjata ---
    const col2X = cx + 8;
    this.equipTitle = scene.add.text(col2X, top + 56, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.slotRows = EQUIP_SLOTS.map((slotName, idx) => {
      const ry = top + 82 + idx * 28;
      const bg = scene.add.graphics();
      const label = scene.add.text(col2X + 8, ry + 5, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#9db3ae',
      });
      const itemText = scene.add.text(col2X + 92, ry + 5, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      const hit = scene.add
        .rectangle(col2X + 154, ry + 11, 308, 24, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this._unequip(slotName));

      this.root.add([bg, label, itemText, hit]);
      return { slotName, ry, col2X, bg, label, itemText, hit };
    });

    this.masteryTitle = scene.add.text(col2X, top + 286, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });
    this.masteryBody = scene.add.text(col2X, top + 306, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#c9be9f',
      lineSpacing: 4,
    });

    this.btnClose = new PixelButton(scene, {
      x: cx,
      y: top + h - 26,
      width: 200,
      height: 32,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => this.close(),
    });

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.titleText,
      this.profileText,
      this.attrTitle,
      this.pointsText,
      this.derivedTitle,
      this.derivedBody,
      this.equipTitle,
      this.masteryTitle,
      this.masteryBody,
      this.btnClose.container,
    ]);
    // Pastikan elemen statRows & slotRows berada di atas panelBg
    this.statRows.forEach((r) => {
      this.root.bringToTop(r.label);
      this.root.bringToTop(r.val);
      this.root.bringToTop(r.btn.container);
    });
    this.slotRows.forEach((r) => {
      this.root.bringToTop(r.bg);
      this.root.bringToTop(r.label);
      this.root.bringToTop(r.itemText);
      this.root.bringToTop(r.hit);
    });

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => this.refresh()),
      eventBus.on(EVENTS.PLAYER_STATS_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.EQUIPMENT_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
    ];
  }

  open() {
    this.isOpen = true;
    gameState.setActiveModal('character');
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    if (gameState.activeModal === 'character') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
  }

  refresh() {
    const player = gameState.runtime.player;
    const equipment = gameState.runtime.equipment;
    if (!player || !equipment) return;

    const snap = player.stats.getSnapshot();
    const name = gameState.saveData?.player?.name || 'Raka';

    this.titleText.setText(i18n.t('menus.character.title'));
    this.profileText.setText(
      `${name}  •  Lv.${snap.level}  (EXP ${snap.exp}/${snap.expNext})`,
    );
    this.attrTitle.setText(i18n.t('menus.character.attributesTitle'));
    this.pointsText.setText(
      i18n.t('menus.character.unspentPoints', { points: snap.unspentStatPoints }),
    );
    this.btnClose.setLabel(i18n.t('common.close'));

    for (const row of this.statRows) {
      row.label.setText(`${i18n.t(`stats.${row.key}`)} (${row.key.toUpperCase()})`);
      row.val.setText(`${snap.attributes[row.key]}`);
      row.btn.setDisabled(snap.unspentStatPoints <= 0);
    }

    this.derivedTitle.setText(i18n.t('menus.character.derivedTitle'));
    this.derivedBody.setText(
      [
        `${i18n.t('menus.character.atk')}: ${snap.derived.atk}   |   ${i18n.t('menus.character.def')}: ${snap.derived.def}`,
        `${i18n.t('menus.character.crit')}: ${Math.round(snap.derived.critChance * 100)}%   |   ${i18n.t('menus.character.spd')}: ${snap.derived.moveSpeed}`,
        `${i18n.t('combat.hp')}: ${snap.hp}/${snap.maxHp}  •  ${i18n.t('combat.stamina')}: ${snap.maxStamina}  •  ${i18n.t('combat.daya')}: ${snap.maxDaya}`,
      ].join('\n'),
    );

    this.equipTitle.setText(i18n.t('menus.character.equipmentTitle'));
    for (const row of this.slotRows) {
      const entry = equipment.getSlot(row.slotName);
      const def = entry ? getEquipmentDef(entry.itemId) : null;

      row.bg.clear();
      row.bg.fillStyle(entry ? 0x1d3330 : 0x151e1d, 1);
      row.bg.fillRect(row.col2X, row.ry, 308, 24);
      row.bg.lineStyle(1, PALETTE.WOOD_BORDER, entry ? 0.85 : 0.4);
      row.bg.strokeRect(row.col2X, row.ry, 308, 24);

      row.label.setText(i18n.t(`slots.${row.slotName}`));
      if (def) {
        const plus = entry.forgeLevel > 0 ? ` +${entry.forgeLevel}` : '';
        row.itemText
          .setText(`${i18n.t(def.nameKey)}${plus}`)
          .setColor(RARITY_COLORS[def.rarity] || '#f3ead3');
      } else {
        row.itemText.setText(`— ${i18n.t('common.empty')} —`).setColor('#6e7d7a');
      }
    }

    this.masteryTitle.setText(i18n.t('menus.character.masteryTitle'));
    const masteryLines = MASTERY_TYPES.map((type) => {
      const m = snap.weaponMastery[type] || { level: 1, exp: 0 };
      const need = getMasteryExpForNextLevel(m.level);
      return `${i18n.t(`combat.weaponTypes.${type}`)}: Lv.${m.level} (${m.exp}/${need})`;
    });
    this.masteryBody.setText(masteryLines.join('\n'));
  }

  _allocate(statKey) {
    const player = gameState.runtime.player;
    if (!player) return;
    if (player.stats.allocateStat(statKey)) {
      player.syncEquipmentVisuals();
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.character.statAllocated', { stat: i18n.t(`stats.${statKey}`) }),
        duration: 1500,
      });
      this.refresh();
    }
  }

  _unequip(slotName) {
    const { player, equipment, inventory } = gameState.runtime;
    if (!player || !equipment || !inventory) return;
    const current = equipment.getSlot(slotName);
    if (!current) return;

    const res = equipment.unequipSlot(slotName, inventory);
    if (!res.ok) {
      if (res.reason === 'bag_full') {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.character.bagFullUnequip'),
          tone: 'danger',
        });
      }
      return;
    }

    const def = getEquipmentDef(current.itemId);
    player.syncEquipmentVisuals();
    gameState.persistRuntime();
    eventBus.emit(EVENTS.UI_TOAST, {
      message: i18n.t('menus.character.unequipped', { item: def ? i18n.t(def.nameKey) : current.itemId }),
      duration: 1600,
    });
    this.refresh();
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
