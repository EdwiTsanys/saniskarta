import { BALANCE_CONFIG } from '../../config/balanceConfig.js';
import { EVENTS, PALETTE, RARITY_COLORS, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { getForgeRequirements } from '../../data/recipes.js';
import { craftingForgeSystem } from '../../systems/CraftingForgeSystem.js';
import { drawItemIcon } from '../components/ItemIconDrawer.js';
import { PixelButton } from '../components/PixelButton.js';

const ROWS_PER_PAGE = 8;

/**
 * CraftForgeUI [K atau E di Meja Tempa]:
 * - Tab 1: Craft Tier (senjata Tier 2, zirah, aksesori, dan jamu Nusantara)
 * - Tab 2: Tempa Ringan (+1 s/d +5, 100% berhasil tanpa risiko gagal/rusak)
 */
export class CraftForgeUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.activeTab = 'craft'; // 'craft' | 'forge'
    this.page = 0;
    this.selectedIdx = 0;
    this._currentList = [];

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 700;
    const h = 446;
    const left = cx - w / 2;
    const top = cy - h / 2;

    this.root = scene.add.container(0, 0).setDepth(220).setVisible(false);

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
    this.panelBg.lineBetween(left + 18, top + 44, left + w - 18, top + 44);
    this.panelBg.lineBetween(left + 356, top + 90, left + 356, top + h - 52);

    this.titleText = scene.add.text(left + 22, top + 14, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.currencyText = scene.add
      .text(left + w - 22, top + 16, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(1, 0);

    this.btnTabCraft = new PixelButton(scene, {
      x: left + 185,
      y: top + 66,
      width: 326,
      height: 28,
      label: '',
      fontSize: '12px',
      onClick: () => {
        this.activeTab = 'craft';
        this.page = 0;
        this.selectedIdx = 0;
        this.refresh();
      },
    });

    this.btnTabForge = new PixelButton(scene, {
      x: left + 520,
      y: top + 66,
      width: 316,
      height: 28,
      label: '',
      fontSize: '12px',
      onClick: () => {
        this.activeTab = 'forge';
        this.page = 0;
        this.selectedIdx = 0;
        this.refresh();
      },
    });

    // Daftar kiri (8 baris)
    this.rowViews = [];
    for (let i = 0; i < ROWS_PER_PAGE; i += 1) {
      const ry = top + 102 + i * 30;
      const bg = scene.add.graphics();
      const iconG = scene.add.graphics();
      const label = scene.add.text(left + 50, ry + 7, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      const tag = scene.add
        .text(left + 340, ry + 7, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          color: '#9db3ae',
        })
        .setOrigin(1, 0);
      const hit = scene.add
        .rectangle(left + 184, ry + 13, 328, 26, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        const globalIdx = this.page * ROWS_PER_PAGE + i;
        if (globalIdx < this._currentList.length) {
          this.selectedIdx = globalIdx;
          this.refresh();
        }
      });

      this.rowViews.push({ ry, left, bg, iconG, label, tag, hit });
    }

    this.btnPrevPage = new PixelButton(scene, {
      x: left + 136,
      y: top + 362,
      width: 80,
      height: 26,
      label: '◀',
      fontSize: '11px',
      onClick: () => {
        if (this.page > 0) {
          this.page -= 1;
          this.refresh();
        }
      },
    });
    this.btnNextPage = new PixelButton(scene, {
      x: left + 232,
      y: top + 362,
      width: 80,
      height: 26,
      label: '▶',
      fontSize: '11px',
      onClick: () => {
        this.page += 1;
        this.refresh();
      },
    });

    // Panel Detail Kanan
    const dx = left + 374;
    this.detailIconG = scene.add.graphics();
    this.detailName = scene.add.text(dx + 40, top + 100, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#f4c96b',
      wordWrap: { width: 264 },
    });
    this.detailDesc = scene.add.text(dx, top + 132, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#c9be9f',
      wordWrap: { width: 304 },
      lineSpacing: 4,
    });
    this._detailIconOrigin = { x: dx + 16, y: top + 111 };
    this.materialsHeader = scene.add.text(dx, top + 184, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#4de1c1',
    });
    this.materialsBody = scene.add.text(dx, top + 206, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#f3ead3',
      lineSpacing: 6,
    });
    this.guaranteeText = scene.add.text(dx, top + 312, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#8fd14f',
      wordWrap: { width: 304 },
    });

    this.btnExecute = new PixelButton(scene, {
      x: dx + 150,
      y: top + 356,
      width: 300,
      height: 36,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => this._executeSelected(),
    });

    this.btnClose = new PixelButton(scene, {
      x: cx,
      y: top + 412,
      width: 220,
      height: 32,
      label: '',
      fontSize: '12px',
      onClick: () => this.close(),
    });

    this.root.add([
      this.backdrop,
      this.panelBg,
      this.titleText,
      this.currencyText,
      this.btnTabCraft.container,
      this.btnTabForge.container,
      ...this.rowViews.flatMap((r) => [r.bg, r.iconG, r.label, r.tag, r.hit]),
      this.btnPrevPage.container,
      this.btnNextPage.container,
      this.detailIconG,
      this.detailName,
      this.detailDesc,
      this.materialsHeader,
      this.materialsBody,
      this.guaranteeText,
      this.btnExecute.container,
      this.btnClose.container,
    ]);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.INVENTORY_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.EQUIPMENT_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
    ];
  }

  open() {
    this.isOpen = true;
    gameState.setActiveModal('craft');
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    if (gameState.activeModal === 'craft') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
  }

  refresh() {
    const { inventory, equipment, economy } = gameState.runtime;
    if (!inventory || !equipment || !economy) return;

    this.titleText.setText(i18n.t('menus.craft.title'));
    this.currencyText.setText(`${i18n.t('currencies.keping')}: ${economy.keping}`);
    this.btnTabCraft
      .setLabel(i18n.t('menus.craft.tabCraft'))
      .setVariant(this.activeTab === 'craft' ? 'primary' : 'secondary');
    this.btnTabForge
      .setLabel(i18n.t('menus.craft.tabForge'))
      .setVariant(this.activeTab === 'forge' ? 'primary' : 'secondary');
    this.btnClose.setLabel(i18n.t('common.close'));

    this._currentList =
      this.activeTab === 'craft'
        ? craftingForgeSystem.getRecipes()
        : equipment.getForgeableTargets(inventory);

    const maxPage = Math.max(0, Math.ceil(this._currentList.length / ROWS_PER_PAGE) - 1);
    if (this.page > maxPage) this.page = maxPage;
    if (this.selectedIdx >= this._currentList.length) {
      this.selectedIdx = Math.max(0, this._currentList.length - 1);
    }

    const slice = this._currentList.slice(
      this.page * ROWS_PER_PAGE,
      (this.page + 1) * ROWS_PER_PAGE,
    );

    this.rowViews.forEach((row, i) => {
      const item = slice[i];
      const globalIdx = this.page * ROWS_PER_PAGE + i;
      row.bg.clear();
      row.iconG.clear();

      if (!item) {
        row.label.setVisible(false);
        row.tag.setVisible(false);
        return;
      }

      const selected = globalIdx === this.selectedIdx;
      row.bg.fillStyle(selected ? 0x224a40 : 0x162220, 1);
      row.bg.fillRect(row.left + 20, row.ry, 328, 26);
      row.bg.lineStyle(1, selected ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, selected ? 1 : 0.45);
      row.bg.strokeRect(row.left + 20, row.ry, 328, 26);

      if (this.activeTab === 'craft') {
        const outDef = getAnyItemDef(item.outputId);
        const check = craftingForgeSystem.canCraft(item.id, inventory, economy);
        drawItemIcon(row.iconG, row.left + 34, row.ry + 13, outDef);
        row.label
          .setText(`${i18n.t(outDef.nameKey)}${item.outputQty > 1 ? ` ×${item.outputQty}` : ''}`)
          .setColor(RARITY_COLORS[outDef.rarity] || '#f3ead3')
          .setVisible(true);
        row.tag
          .setText(`${item.kepingCost} K`)
          .setColor(check.ok ? '#8fd14f' : '#d97a41')
          .setVisible(true);
      } else {
        const plus = item.forgeLevel > 0 ? ` +${item.forgeLevel}` : '';
        drawItemIcon(row.iconG, row.left + 34, row.ry + 13, item.def);
        row.label
          .setText(`${i18n.t(item.def.nameKey)}${plus}`)
          .setColor(RARITY_COLORS[item.def.rarity] || '#f3ead3')
          .setVisible(true);
        row.tag
          .setText(
            item.source === 'equipped'
              ? i18n.t('menus.craft.equippedTag')
              : i18n.t('menus.craft.bagTag'),
          )
          .setColor(item.source === 'equipped' ? '#4de1c1' : '#9db3ae')
          .setVisible(true);
      }
    });

    this.btnPrevPage.setDisabled(this.page <= 0);
    this.btnNextPage.setDisabled(this.page >= maxPage);

    this._refreshDetail(inventory, economy);
  }

  _refreshDetail(inventory, economy) {
    const selected = this._currentList[this.selectedIdx];
    this.materialsHeader.setText(i18n.t('menus.craft.materialsLabel'));

    this.detailIconG.clear();
    if (!selected) {
      this.detailName.setText('');
      this.detailDesc.setText(i18n.t('menus.craft.noForgeable'));
      this.materialsBody.setText('');
      this.guaranteeText.setText('');
      this.btnExecute.setVisible(false);
      return;
    }

    this.btnExecute.setVisible(true);
    const activeDef = this.activeTab === 'craft' ? getAnyItemDef(selected.outputId) : selected.def;
    if (activeDef && this._detailIconOrigin) {
      const { x: ix, y: iy } = this._detailIconOrigin;
      this.detailIconG.fillStyle(0x101c1a, 1);
      this.detailIconG.fillRect(ix - 15, iy - 15, 30, 30);
      this.detailIconG.lineStyle(1, PALETTE.WOOD_BORDER, 0.9);
      this.detailIconG.strokeRect(ix - 15, iy - 15, 30, 30);
      drawItemIcon(this.detailIconG, ix, iy, activeDef);
    }

    if (this.activeTab === 'craft') {
      const outDef = getAnyItemDef(selected.outputId);
      const check = craftingForgeSystem.canCraft(selected.id, inventory, economy);
      this.detailName
        .setText(`${i18n.t(outDef.nameKey)}${selected.outputQty > 1 ? ` ×${selected.outputQty}` : ''}`)
        .setColor(RARITY_COLORS[outDef.rarity] || '#f4c96b');
      this.detailDesc.setText(i18n.t(outDef.descKey));
      this.guaranteeText.setText('');

      const lines = selected.materials.map((m) => {
        const mDef = getAnyItemDef(m.itemId);
        const owned = inventory.countItem(m.itemId);
        const mark = owned >= m.qty ? '✓' : '✗';
        return `${mark} ${i18n.t(mDef.nameKey)}: ${owned}/${m.qty}`;
      });
      const kMark = economy.hasKeping(selected.kepingCost) ? '✓' : '✗';
      lines.push(`${kMark} ${i18n.t('currencies.keping')}: ${economy.keping}/${selected.kepingCost}`);
      this.materialsBody.setText(lines.join('\n'));

      this.btnExecute.setLabel(i18n.t('menus.craft.craftBtn')).setDisabled(!check.ok);
    } else {
      const plus = selected.forgeLevel > 0 ? ` +${selected.forgeLevel}` : '';
      this.detailName
        .setText(`${i18n.t(selected.def.nameKey)}${plus}`)
        .setColor(RARITY_COLORS[selected.def.rarity] || '#f4c96b');
      this.detailDesc.setText(i18n.t(selected.def.descKey));
      this.guaranteeText.setText(i18n.t('menus.craft.forgeGuarantee'));

      if (selected.forgeLevel >= BALANCE_CONFIG.EQUIPMENT.MAX_FORGE_LEVEL) {
        this.materialsBody.setText(i18n.t('menus.craft.forgeMaxed'));
        this.btnExecute.setLabel(i18n.t('common.max')).setDisabled(true);
        return;
      }

      const req = getForgeRequirements(selected.forgeLevel);
      const check = craftingForgeSystem.canForge(selected, inventory, economy);
      const lines = req.materials.map((m) => {
        const mDef = getAnyItemDef(m.itemId);
        const owned = inventory.countItem(m.itemId);
        const mark = owned >= m.qty ? '✓' : '✗';
        return `${mark} ${i18n.t(mDef.nameKey)}: ${owned}/${m.qty}`;
      });
      const kMark = economy.hasKeping(req.kepingCost) ? '✓' : '✗';
      lines.push(`${kMark} ${i18n.t('currencies.keping')}: ${economy.keping}/${req.kepingCost}`);
      this.materialsBody.setText(lines.join('\n'));

      this.btnExecute
        .setLabel(i18n.t('menus.craft.forgeBtn', { next: req.nextLevel }))
        .setDisabled(!check.ok);
    }
  }

  _executeSelected() {
    const selected = this._currentList[this.selectedIdx];
    const { player, inventory, equipment, economy } = gameState.runtime;
    if (!selected || !player || !inventory || !equipment || !economy) return;

    if (this.activeTab === 'craft') {
      const res = craftingForgeSystem.craft(selected.id, inventory, economy);
      if (res.ok) {
        gameState.persistRuntime();
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.craft.craftSuccess', { item: i18n.t(res.outputDef.nameKey) }),
          duration: 2000,
        });
      } else {
        const key =
          res.reason === 'bag_full'
            ? 'menus.craft.bagFullCraft'
            : 'menus.craft.insufficientMaterials';
        eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(key), tone: 'danger' });
      }
      this.refresh();
    } else {
      const res = craftingForgeSystem.forge(selected, inventory, economy, equipment);
      if (res.ok) {
        player.syncEquipmentVisuals();
        gameState.persistRuntime();
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.craft.forgeSuccess', {
            item: i18n.t(selected.def.nameKey),
            level: res.forgeLevel,
          }),
          duration: 2200,
        });
      } else {
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.craft.insufficientMaterials'),
          tone: 'danger',
        });
      }
      this.refresh();
    }
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
