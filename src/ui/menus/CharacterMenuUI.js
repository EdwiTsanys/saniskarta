import { EVENTS, PALETTE, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { ACTIVE_SKILLS, DEFAULT_ACTIVE_SKILL_IDS } from '../../data/skills.js';
import { LayeredSprite } from '../../entities/player/LayeredSprite.js';
import { getMasteryExpForNextLevel } from '../../entities/player/PlayerStats.js';
import { PixelButton } from '../components/PixelButton.js';

const STAT_KEYS = ['vit', 'str', 'agi', 'spr', 'end'];
const MASTERY_TYPES = ['sword', 'keris', 'spear', 'bow'];

/**
 * CharacterMenuUI [C] — Fokus Profil, Atribut, Stat Lengkap + Buff Aktif,
 * Progress Bar Kemahiran Senjata, & Daftar 3 Skill Aktif Nusantara.
 * (Seluruh 7 Slot Perlengkapan kini dikelola langsung secara visual di InventoryUI [I].)
 */
export class CharacterMenuUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.charPreview = null;

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 740;
    const h = 452;
    const left = cx - w / 2;
    const top = cy - h / 2;
    this.bounds = { cx, cy, w, h, left, top };

    this.root = scene.add.container(0, 0).setDepth(210).setVisible(false);

    this.backdrop = scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.74)
      .setInteractive();

    this.panelBg = scene.add.graphics();
    this.panelBg.fillStyle(0x091110, 0.96);
    this.panelBg.fillRect(left + 4, top + 4, w, h);
    this.panelBg.fillStyle(PALETTE.WOOD_DARK, 1);
    this.panelBg.fillRect(left, top, w, h);
    this.panelBg.lineStyle(3, PALETTE.WOOD_BORDER, 1);
    this.panelBg.strokeRect(left + 1, top + 1, w - 2, h - 2);
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.45);
    this.panelBg.lineBetween(left + 18, top + 44, left + w - 18, top + 44);
    this.panelBg.lineBetween(cx - 10, top + 52, cx - 10, top + h - 50);

    // Kartu profil kiri atas
    this.panelBg.fillStyle(0x132220, 0.95);
    this.panelBg.fillRect(left + 20, top + 54, 326, 84);
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.55);
    this.panelBg.strokeRect(left + 20, top + 54, 326, 84);

    this.titleText = scene.add
      .text(cx, top + 22, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0.5);

    // --- KOLOM KIRI: KARTU PROFIL + EXP BAR + 5 ATRIBUT INTI ---
    const col1X = left + 22;
    this.profileNameText = scene.add.text(left + 92, top + 64, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });
    this.profileLevelText = scene.add.text(left + 92, top + 84, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#4de1c1',
    });
    this.expBarGraphics = scene.add.graphics();
    this.profileEconomyText = scene.add.text(left + 92, top + 118, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#c9be9f',
    });

    this.attrTitle = scene.add.text(col1X, top + 150, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.pointsText = scene.add
      .text(cx - 24, top + 150, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#8fd14f',
      })
      .setOrigin(1, 0);

    this.statRows = STAT_KEYS.map((key, idx) => {
      const ry = top + 176 + idx * 42;
      const bg = scene.add.graphics();
      bg.fillStyle(0x162422, 0.92);
      bg.fillRect(col1X, ry, 324, 36);
      bg.lineStyle(1, PALETTE.WOOD_BORDER, 0.35);
      bg.strokeRect(col1X, ry, 324, 36);

      const label = scene.add.text(col1X + 10, ry + 4, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      const hint = scene.add.text(col1X + 10, ry + 20, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        color: '#9db3ae',
      });
      const val = scene.add
        .text(cx - 66, ry + 10, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#f4c96b',
        })
        .setOrigin(1, 0);
      const btn = new PixelButton(scene, {
        x: cx - 40,
        y: ry + 18,
        width: 30,
        height: 24,
        label: '+',
        fontSize: '14px',
        variant: 'primary',
        onClick: () => this._allocate(key),
      });
      return { key, bg, label, hint, val, btn };
    });

    // --- KOLOM KANAN: STAT LENGKAP + BUFF AKTIF + KEMAHIRAN SENJATA + 3 SKILL AKTIF ---
    const col2X = cx + 8;

    this.derivedTitle = scene.add.text(col2X, top + 54, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });
    this.derivedBox = scene.add.graphics();
    this.derivedBox.fillStyle(0x132220, 0.92);
    this.derivedBox.fillRect(col2X, top + 72, 344, 84);
    this.derivedBox.lineStyle(1, PALETTE.WOOD_BORDER, 0.4);
    this.derivedBox.strokeRect(col2X, top + 72, 344, 84);

    this.derivedBody = scene.add.text(col2X + 10, top + 78, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#f3ead3',
      lineSpacing: 5,
    });
    this.buffText = scene.add.text(col2X + 10, top + 138, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#8fd14f',
    });

    // Kemahiran Senjata dengan progress bar
    this.masteryTitle = scene.add.text(col2X, top + 166, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });
    this.masteryBarsG = scene.add.graphics();
    this.masteryRows = MASTERY_TYPES.map((type, idx) => {
      const ry = top + 186 + idx * 24;
      const label = scene.add.text(col2X, ry, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#f3ead3',
      });
      const val = scene.add
        .text(col2X + 344, ry, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          color: '#4de1c1',
        })
        .setOrigin(1, 0);
      return { type, ry, col2X, label, val };
    });

    // 3 Skill Aktif Nusantara
    this.skillsTitle = scene.add.text(col2X, top + 286, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });
    this.skillCards = DEFAULT_ACTIVE_SKILL_IDS.map((skillId, idx) => {
      const sy = top + 304 + idx * 32;
      const sk = ACTIVE_SKILLS[skillId];
      const bg = scene.add.graphics();
      bg.fillStyle(0x162422, 0.94);
      bg.fillRect(col2X, sy, 344, 28);
      bg.lineStyle(1, sk.color, 0.75);
      bg.strokeRect(col2X, sy, 344, 28);

      const badge = scene.add.text(col2X + 8, sy + 7, `[${sk.hotkey}]`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: `#${sk.color.toString(16).padStart(6, '0')}`,
      });
      const name = scene.add.text(col2X + 38, sy + 3, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      const meta = scene.add
        .text(col2X + 338, sy + 3, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          color: '#4de1c1',
        })
        .setOrigin(1, 0);
      const desc = scene.add.text(col2X + 38, sy + 15, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        color: '#9db3ae',
      });
      return { skillId, sk, bg, badge, name, meta, desc };
    });

    this.equipTipText = scene.add
      .text(left + 22, top + h - 30, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '10px',
        color: '#9db3ae',
      });

    this.btnClose = new PixelButton(scene, {
      x: left + w - 110,
      y: top + h - 24,
      width: 170,
      height: 30,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => this.close(),
    });

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.titleText,
      this.profileNameText,
      this.profileLevelText,
      this.expBarGraphics,
      this.profileEconomyText,
      this.attrTitle,
      this.pointsText,
      ...this.statRows.flatMap((r) => [r.bg, r.label, r.hint, r.val, r.btn.container]),
      this.derivedTitle,
      this.derivedBox,
      this.derivedBody,
      this.buffText,
      this.masteryTitle,
      this.masteryBarsG,
      ...this.masteryRows.flatMap((m) => [m.label, m.val]),
      this.skillsTitle,
      ...this.skillCards.flatMap((s) => [s.bg, s.badge, s.name, s.meta, s.desc]),
      this.equipTipText,
      this.btnClose.container,
    ]);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.PLAYER_STATS_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.EQUIPMENT_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.ACHIEVEMENT_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
    ];
  }

  _ensurePreview() {
    const save = gameState.saveData;
    const appearance = save?.player?.appearance || {};
    const { left, top } = this.bounds;
    const px = left + 54;
    const py = top + 124;

    if (!this.charPreview) {
      this.charPreview = new LayeredSprite(this.scene, px, py, appearance, {
        showWeapon: true,
        weaponType: 'sword',
      });
      this.charPreview.container.setScale(2.5);
      this.root.add(this.charPreview.container);
    } else {
      this.charPreview.setAppearance(appearance);
    }

    const { player, equipment } = gameState.runtime;
    if (player && this.charPreview) {
      const activeWeapon = player.stats.getActiveWeapon();
      if (activeWeapon) this.charPreview.setWeaponType(activeWeapon.type);
      this.charPreview.setHeadgearVisual(equipment?.getEquippedHeadVisualColor() || null);
    }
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
    const { player, economy } = gameState.runtime;
    if (!player) return;

    this._ensurePreview();
    const snap = player.stats.getSnapshot();
    const name = gameState.saveData?.player?.name || 'Raka';
    const { left, top } = this.bounds;

    this.titleText.setText(i18n.t('menus.character.title'));
    const titleLabel = gameState.runtime.achievementSystem?.getEquippedTitleLabel() || '';
    this.profileNameText.setText(titleLabel ? `${name} «${titleLabel}»` : name);
    this.profileLevelText.setText(`Lv.${snap.level}   •   EXP ${snap.exp}/${snap.expNext}`);
    this.profileEconomyText.setText(
      `${i18n.t('currencies.keping')}: ${economy?.keping ?? 0}   •   ${i18n.t('currencies.serpihan_daya')}: ${economy?.serpihanDaya ?? 0}`,
    );

    // Bar Progress EXP
    const expRatio = snap.expNext > 0 ? Math.min(1, snap.exp / snap.expNext) : 1;
    this.expBarGraphics.clear();
    this.expBarGraphics.fillStyle(0x0b1514, 1);
    this.expBarGraphics.fillRect(left + 92, top + 102, 240, 10);
    this.expBarGraphics.fillStyle(PALETTE.DAYA_CYAN, 1);
    this.expBarGraphics.fillRect(left + 93, top + 103, Math.max(4, Math.round(238 * expRatio)), 8);

    this.attrTitle.setText(i18n.t('menus.character.attributesTitle'));
    this.pointsText.setText(
      i18n.t('menus.character.unspentPoints', { points: snap.unspentStatPoints }),
    );
    this.btnClose.setLabel(i18n.t('common.close'));
    this.equipTipText.setText(i18n.t('menus.character.equipMovedTip'));

    for (const row of this.statRows) {
      row.label.setText(`${i18n.t(`stats.${row.key}`)} (${row.key.toUpperCase()})`);
      row.hint.setText(i18n.t(`menus.character.statHints.${row.key}`));
      row.val.setText(`${snap.attributes[row.key]}`);
      row.btn.setDisabled(snap.unspentStatPoints <= 0);
    }

    // Ringkasan Kekuatan Lengkap + Buff Makanan/Jamu Aktif
    this.derivedTitle.setText(i18n.t('menus.character.derivedTitle'));
    this.derivedBody.setText(
      [
        `${i18n.t('combat.hp')}: ${snap.hp}/${snap.maxHp}     ${i18n.t('combat.stamina')}: ${snap.maxStamina}     ${i18n.t('combat.daya')}: ${snap.maxDaya}`,
        `${i18n.t('menus.character.atk')}: ${snap.derived.atk}       ${i18n.t('menus.character.def')}: ${snap.derived.def}       ${i18n.t('menus.character.crit')}: ${Math.round(snap.derived.critChance * 100)}%`,
        `${i18n.t('menus.character.spd')}: ${snap.derived.moveSpeed}    ${i18n.t('menus.character.skillPower')}: +${snap.derived.skillPower}    ${i18n.t('menus.character.stagger')}: +${snap.derived.staggerBonus}`,
      ].join('\n'),
    );

    const buffs = player.stats.activeBuffs || [];
    if (buffs.length > 0) {
      const list = buffs
        .map((b) => {
          const sec = Math.ceil(b.remainingMs / 1000);
          return `${b.stat.toUpperCase()} (${sec}s)`;
        })
        .join(', ');
      this.buffText.setText(`${i18n.t('menus.character.activeBuffs')}: ${list}`).setColor('#8fd14f');
    } else {
      this.buffText.setText(`${i18n.t('menus.character.activeBuffs')}: ${i18n.t('menus.character.noActiveBuff')}`).setColor('#7c8f8b');
    }

    // Kemahiran Senjata + Progress Bar
    this.masteryTitle.setText(i18n.t('menus.character.masteryTitle'));
    this.masteryBarsG.clear();
    for (const row of this.masteryRows) {
      const m = snap.weaponMastery[row.type] || { level: 1, exp: 0 };
      const need = getMasteryExpForNextLevel(m.level);
      const ratio = need > 0 ? Math.min(1, m.exp / need) : 1;
      const bonusPct = (m.level - 1) * 4;

      row.label.setText(i18n.t(`combat.weaponTypes.${row.type}`));
      row.val.setText(`Lv.${m.level} (+${bonusPct}%)`);

      const bx = row.col2X + 108;
      const by = row.ry + 3;
      this.masteryBarsG.fillStyle(0x0c1716, 1);
      this.masteryBarsG.fillRect(bx, by, 140, 8);
      this.masteryBarsG.fillStyle(PALETTE.TROPICAL_SUN, 0.9);
      this.masteryBarsG.fillRect(bx + 1, by + 1, Math.max(3, Math.round(138 * ratio)), 6);
    }

    // 3 Skill Aktif Nusantara
    this.skillsTitle.setText(i18n.t('menus.character.skillsTitle'));
    for (const card of this.skillCards) {
      card.name.setText(i18n.t(card.sk.nameKey));
      card.meta.setText(`${card.sk.dayaCost} ${i18n.t('combat.daya')} • ${card.sk.cooldownMs / 1000}s`);
      card.desc.setText(i18n.t(`menus.character.skillDesc.${card.skillId}`));
    }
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

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.charPreview) {
      this.charPreview.destroy();
      this.charPreview = null;
    }
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
