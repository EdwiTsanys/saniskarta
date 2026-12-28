import { EVENTS, ITEM_CATEGORIES, PALETTE, RARITY_COLORS, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { PixelButton } from '../components/PixelButton.js';

const TABS = [
  ITEM_CATEGORIES.EQUIPMENT,
  ITEM_CATEGORIES.CONSUMABLE,
  ITEM_CATEGORIES.MATERIAL,
  ITEM_CATEGORIES.KEY_ITEM,
];
const ROWS_PER_PAGE = 8;

/**
 * InventoryUI [I]: 4 Tab terkategori (Equipment, Consumable, Material, Key Item & Lore),
 * kapasitas slot + Perluas Tas, Pending Rewards claim, Equip, Use, Quick-Use 1-4, & Jual.
 */
export class InventoryUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.activeTab = ITEM_CATEGORIES.EQUIPMENT;
    this.page = 0;
    this.selectedEntry = null;

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 700;
    const h = 446;
    const left = cx - w / 2;
    const top = cy - h / 2;

    this.root = scene.add.container(0, 0).setDepth(215).setVisible(false);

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

    // 4 Tab Kategori
    this.tabButtons = TABS.map((cat, idx) => {
      const btn = new PixelButton(scene, {
        x: left + 96 + idx * 168,
        y: top + 66,
        width: 158,
        height: 28,
        label: '',
        fontSize: '11px',
        onClick: () => {
          this.activeTab = cat;
          this.page = 0;
          this.selectedEntry = null;
          this.refresh();
        },
      });
      return { cat, btn };
    });

    // Pending Rewards Banner (hanya tampil jika ada hadiah tertunda saat tas penuh)
    this.btnPending = new PixelButton(scene, {
      x: left + 186,
      y: top + 104,
      width: 332,
      height: 24,
      label: '',
      fontSize: '10px',
      variant: 'primary',
      onClick: () => this._claimPending(),
    });
    this.btnPending.setVisible(false);

    // Daftar Item (8 baris)
    this.rowViews = [];
    for (let i = 0; i < ROWS_PER_PAGE; i += 1) {
      const ry = top + 124 + i * 28;
      const bg = scene.add.graphics();
      const swatch = scene.add.rectangle(left + 32, ry + 12, 12, 12, 0xffffff);
      const nameText = scene.add.text(left + 46, ry + 6, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      const qtyText = scene.add
        .text(left + 340, ry + 6, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '11px',
          color: '#c9be9f',
        })
        .setOrigin(1, 0);
      const hit = scene.add
        .rectangle(left + 184, ry + 12, 328, 24, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this._selectRow(i));

      this.rowViews.push({ ry, left, bg, swatch, nameText, qtyText, hit, entry: null });
    }

    // Pagination & Kapasitas Tas
    this.capacityText = scene.add.text(left + 22, top + 356, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#4de1c1',
    });

    this.btnPrevPage = new PixelButton(scene, {
      x: left + 278,
      y: top + 362,
      width: 34,
      height: 24,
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
      x: left + 320,
      y: top + 362,
      width: 34,
      height: 24,
      label: '▶',
      fontSize: '11px',
      onClick: () => {
        this.page += 1;
        this.refresh();
      },
    });

    this.btnExpandBag = new PixelButton(scene, {
      x: left + 186,
      y: top + 404,
      width: 328,
      height: 30,
      label: '',
      fontSize: '11px',
      onClick: () => this._expandBag(),
    });

    // Panel Detail Kanan
    const dx = left + 374;
    this.detailName = scene.add.text(dx, top + 98, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f4c96b',
      wordWrap: { width: 304 },
    });
    this.detailMeta = scene.add.text(dx, top + 122, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#4de1c1',
    });
    this.detailDesc = scene.add.text(dx, top + 146, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#f3ead3',
      wordWrap: { width: 304 },
      lineSpacing: 4,
    });

    // Tombol Aksi Kontekstual
    this.btnActionPrimary = new PixelButton(scene, {
      x: dx + 150,
      y: top + 244,
      width: 300,
      height: 32,
      label: '',
      fontSize: '12px',
      variant: 'primary',
      onClick: () => this._handlePrimaryAction(),
    });

    this.btnActionSecondary = new PixelButton(scene, {
      x: dx + 150,
      y: top + 284,
      width: 300,
      height: 30,
      label: '',
      fontSize: '11px',
      onClick: () => this._handleSecondaryAction(),
    });

    // 4 Tombol Assign Quick-Use Slot (hanya tampil untuk Consumable)
    this.quickAssignBtns = [0, 1, 2, 3].map((slotIdx) =>
      new PixelButton(scene, {
        x: dx + 35 + slotIdx * 76,
        y: top + 284,
        width: 70,
        height: 28,
        label: `[${slotIdx + 1}]`,
        fontSize: '11px',
        onClick: () => this._assignQuickSlot(slotIdx),
      }),
    );

    this.btnSell = new PixelButton(scene, {
      x: dx + 150,
      y: top + 324,
      width: 300,
      height: 30,
      label: '',
      fontSize: '11px',
      variant: 'danger',
      onClick: () => this._handleSell(),
    });

    this.btnClose = new PixelButton(scene, {
      x: dx + 150,
      y: top + 404,
      width: 240,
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
      this.currencyText,
      ...this.tabButtons.map((t) => t.btn.container),
      this.btnPending.container,
      ...this.rowViews.flatMap((r) => [r.bg, r.swatch, r.nameText, r.qtyText, r.hit]),
      this.capacityText,
      this.btnPrevPage.container,
      this.btnNextPage.container,
      this.btnExpandBag.container,
      this.detailName,
      this.detailMeta,
      this.detailDesc,
      this.btnActionPrimary.container,
      this.btnActionSecondary.container,
      ...this.quickAssignBtns.map((b) => b.container),
      this.btnSell.container,
      this.btnClose.container,
    ]);

    this._unsubs = [
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.INVENTORY_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => {
        if (this.isOpen) this.refresh();
      }),
    ];
  }

  open() {
    this.isOpen = true;
    gameState.setActiveModal('inventory');
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    if (gameState.activeModal === 'inventory') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
  }

  refresh() {
    const { inventory, economy } = gameState.runtime;
    if (!inventory || !economy) return;

    this.titleText.setText(i18n.t('menus.inventory.title'));
    this.currencyText.setText(
      `${i18n.t('currencies.keping')}: ${economy.keping}  •  ${i18n.t('currencies.serpihan_daya')}: ${economy.serpihanDaya}`,
    );
    this.btnClose.setLabel(i18n.t('common.close'));

    for (const tab of this.tabButtons) {
      tab.btn.setLabel(i18n.t(`menus.inventory.tabs.${tab.cat}`));
      tab.btn.setVariant(this.activeTab === tab.cat ? 'primary' : 'secondary');
    }

    // Pending Rewards
    const pendingCount = inventory.pendingRewards.length;
    if (pendingCount > 0) {
      this.btnPending
        .setLabel(i18n.t('menus.inventory.pendingBanner', { count: pendingCount }))
        .setVisible(true);
    } else {
      this.btnPending.setVisible(false);
    }

    // Filter item tab aktif
    const list = inventory.getItemsByCategory(this.activeTab);
    const maxPage = Math.max(0, Math.ceil(list.length / ROWS_PER_PAGE) - 1);
    if (this.page > maxPage) this.page = maxPage;

    const slice = list.slice(this.page * ROWS_PER_PAGE, (this.page + 1) * ROWS_PER_PAGE);

    // Pastikan selectedEntry masih valid
    if (this.selectedEntry) {
      const stillThere = list.find((e) =>
        this.selectedEntry.uid ? e.uid === this.selectedEntry.uid : e.itemId === this.selectedEntry.itemId,
      );
      this.selectedEntry = stillThere || slice[0] || null;
    } else {
      this.selectedEntry = slice[0] || null;
    }

    this.rowViews.forEach((row, i) => {
      const entry = slice[i] || null;
      row.entry = entry;
      row.bg.clear();

      if (!entry) {
        row.swatch.setVisible(false);
        row.nameText.setVisible(false);
        row.qtyText.setVisible(false);
        return;
      }

      const isSelected =
        this.selectedEntry &&
        (entry.uid ? entry.uid === this.selectedEntry.uid : entry.itemId === this.selectedEntry.itemId);

      row.bg.fillStyle(isSelected ? 0x224a40 : 0x162220, 1);
      row.bg.fillRect(row.left + 20, row.ry, 328, 24);
      row.bg.lineStyle(1, isSelected ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, isSelected ? 1 : 0.45);
      row.bg.strokeRect(row.left + 20, row.ry, 328, 24);

      row.swatch.setFillStyle(entry.def.iconColor ?? 0xf4c96b).setVisible(true);
      const plus = entry.forgeLevel > 0 ? ` +${entry.forgeLevel}` : '';
      row.nameText
        .setText(`${i18n.t(entry.def.nameKey)}${plus}`)
        .setColor(RARITY_COLORS[entry.def.rarity] || '#f3ead3')
        .setVisible(true);

      row.qtyText
        .setText(entry.def.category === ITEM_CATEGORIES.EQUIPMENT ? i18n.t(`slots.${entry.def.slot === 'weapon' ? 'weaponPrimary' : entry.def.slot}`) : `×${entry.qty}`)
        .setVisible(true);
    });

    this.capacityText.setText(
      i18n.t('menus.inventory.capacity', {
        used: inventory.getUsedSlots(),
        max: inventory.capacity,
      }),
    );
    this.btnPrevPage.setDisabled(this.page <= 0);
    this.btnNextPage.setDisabled(this.page >= maxPage);

    const expandCost = inventory.getNextBagExpansionCost();
    if (expandCost === null) {
      this.btnExpandBag.setLabel(i18n.t('menus.inventory.bagMaxed')).setDisabled(true);
    } else {
      this.btnExpandBag
        .setLabel(i18n.t('menus.inventory.expandBag', { cost: expandCost }))
        .setDisabled(!economy.hasKeping(expandCost));
    }

    this._refreshDetailPanel();
  }

  _refreshDetailPanel() {
    const entry = this.selectedEntry;
    if (!entry || !entry.def) {
      this.detailName.setText('');
      this.detailMeta.setText('');
      this.detailDesc.setText(i18n.t('menus.inventory.noItemSelected'));
      this.btnActionPrimary.setVisible(false);
      this.btnActionSecondary.setVisible(false);
      this.quickAssignBtns.forEach((b) => b.setVisible(false));
      this.btnSell.setVisible(false);
      return;
    }

    const def = entry.def;
    const plus = entry.forgeLevel > 0 ? ` +${entry.forgeLevel}` : '';
    this.detailName
      .setText(`${i18n.t(def.nameKey)}${plus}`)
      .setColor(RARITY_COLORS[def.rarity] || '#f4c96b');
    this.detailMeta.setText(
      `${i18n.t(`rarities.${def.rarity}`)}  •  ${i18n.t(`menus.inventory.tabs.${def.category}`)}`,
    );
    this.detailDesc.setText(i18n.t(def.descKey));

    // Reset visibilitas tombol aksi
    this.btnActionPrimary.setVisible(false);
    this.btnActionSecondary.setVisible(false);
    this.quickAssignBtns.forEach((b) => b.setVisible(false));
    this.btnSell.setVisible(false);

    if (def.category === ITEM_CATEGORIES.EQUIPMENT) {
      this.btnActionPrimary.setLabel(i18n.t('menus.inventory.btnEquip1')).setVisible(true);
      if (def.slot === 'weapon') {
        this.btnActionSecondary.setLabel(i18n.t('menus.inventory.btnEquip2')).setVisible(true);
      }
      if (def.sellPrice > 0) {
        this.btnSell
          .setLabel(i18n.t('menus.inventory.btnSell', { price: def.sellPrice }))
          .setVisible(true);
      }
    } else if (def.category === ITEM_CATEGORIES.CONSUMABLE) {
      this.btnActionPrimary.setLabel(i18n.t('menus.inventory.btnUse')).setVisible(true);
      this.quickAssignBtns.forEach((b) => b.setVisible(true));
      if (def.sellPrice > 0) {
        this.btnSell
          .setLabel(i18n.t('menus.inventory.btnSell', { price: def.sellPrice }))
          .setVisible(true);
      }
    } else if (def.category === ITEM_CATEGORIES.MATERIAL && def.sellPrice > 0) {
      this.btnSell
        .setLabel(i18n.t('menus.inventory.btnSell', { price: def.sellPrice }))
        .setVisible(true);
    }
  }

  _selectRow(rowIndex) {
    const entry = this.rowViews[rowIndex]?.entry;
    if (!entry) return;
    this.selectedEntry = entry;
    this.refresh();
  }

  _handlePrimaryAction() {
    const entry = this.selectedEntry;
    const { player, inventory, equipment } = gameState.runtime;
    if (!entry || !player || !inventory || !equipment) return;

    if (entry.def.category === ITEM_CATEGORIES.EQUIPMENT) {
      const res = equipment.equipFromInventory(entry.uid, inventory, 'weaponPrimary');
      if (res.ok) {
        player.syncEquipmentVisuals();
        gameState.persistRuntime();
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.inventory.equippedToast', { item: i18n.t(entry.def.nameKey) }),
          duration: 1600,
        });
        this.selectedEntry = null;
        this.refresh();
      }
    } else if (entry.def.category === ITEM_CATEGORIES.CONSUMABLE) {
      if (inventory.removeItem(entry.itemId, 1)) {
        player.stats.applyConsumableEffect(entry.def.effect);
        gameState.persistRuntime();
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('combat.consumedItem', { item: i18n.t(entry.def.nameKey) }),
          duration: 1500,
        });
        this.refresh();
      }
    }
  }

  _handleSecondaryAction() {
    const entry = this.selectedEntry;
    const { player, inventory, equipment } = gameState.runtime;
    if (!entry || entry.def.slot !== 'weapon' || !player || !inventory || !equipment) return;

    const res = equipment.equipFromInventory(entry.uid, inventory, 'weaponSecondary');
    if (res.ok) {
      player.syncEquipmentVisuals();
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.equippedToast', { item: i18n.t(entry.def.nameKey) }),
        duration: 1600,
      });
      this.selectedEntry = null;
      this.refresh();
    }
  }

  _assignQuickSlot(slotIdx) {
    const entry = this.selectedEntry;
    const { inventory } = gameState.runtime;
    if (!entry || !inventory) return;
    if (inventory.assignQuickSlot(slotIdx, entry.itemId)) {
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.quickAssigned', {
          item: i18n.t(entry.def.nameKey),
          slot: slotIdx + 1,
        }),
        duration: 1600,
      });
    }
  }

  _handleSell() {
    const entry = this.selectedEntry;
    const { inventory, economy } = gameState.runtime;
    if (!entry || !entry.def?.sellPrice || !inventory || !economy) return;

    const removed =
      entry.def.category === ITEM_CATEGORIES.EQUIPMENT
        ? Boolean(inventory.removeEquipmentByUid(entry.uid))
        : inventory.removeItem(entry.itemId, 1);

    if (removed) {
      economy.addKeping(entry.def.sellPrice);
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.soldToast', {
          item: i18n.t(entry.def.nameKey),
          price: entry.def.sellPrice,
        }),
        duration: 1600,
      });
      this.refresh();
    }
  }

  _expandBag() {
    const { inventory, economy } = gameState.runtime;
    if (!inventory || !economy) return;
    const res = inventory.expandBag(economy);
    if (res.ok) {
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.bagExpanded', { max: res.capacity }),
        duration: 2200,
      });
      this.refresh();
    } else if (res.reason === 'no_keping') {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.notEnoughKeping'),
        tone: 'danger',
      });
    }
  }

  _claimPending() {
    const { inventory } = gameState.runtime;
    if (!inventory) return;
    const res = inventory.claimPendingRewards();
    if (res.claimed > 0) {
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('menus.inventory.pendingClaimed') });
    } else {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.pendingStillFull'),
        tone: 'danger',
      });
    }
    this.refresh();
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
