import {
  EVENTS,
  ITEM_CATEGORIES,
  PALETTE,
  RARITY_COLORS,
  VIEWPORT,
} from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getEquipmentDef } from '../../data/equipment.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { LayeredSprite } from '../../entities/player/LayeredSprite.js';
import { drawEmptySlotGlyph, drawItemIcon } from '../components/ItemIconDrawer.js';
import { PixelButton } from '../components/PixelButton.js';

const TABS = [
  ITEM_CATEGORIES.EQUIPMENT,
  ITEM_CATEGORIES.CONSUMABLE,
  ITEM_CATEGORIES.MATERIAL,
  ITEM_CATEGORIES.KEY_ITEM,
];

const GRID_COLS = 5;
const GRID_ROWS = 4;
const ITEMS_PER_PAGE = GRID_COLS * GRID_ROWS; // 20 kotak per halaman

// Tata letak 7 Slot Equipment (2 kolom rapi di sebelah kanan preview karakter)
const PAPERDOLL_SLOTS = [
  { slot: 'head', col: 0, row: 0 },
  { slot: 'body', col: 1, row: 0 },
  { slot: 'accessory', col: 0, row: 1 },
  { slot: 'feet', col: 1, row: 1 },
  { slot: 'weaponPrimary', col: 0, row: 2 },
  { slot: 'weaponSecondary', col: 1, row: 2 },
  { slot: 'relic', col: 0, row: 3, wide: true },
];

/**
 * InventoryUI [I] — Desain Paper-Doll RPG Terpadu:
 * - Kiri: Stat ringkas, Preview Karakter live (LayeredSprite), 4 Slot Quick-Use [1-4], & 7 Slot Equipment.
 * - Kanan: Tab 4 kategori + Grid Kotak Item (5×4) + Kapasitas & Perluas Tas.
 * - Popup Detail & Aksi muncul mengambang ketika item di grid atau slot equipment di-klik!
 */
export class InventoryUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.activeTab = ITEM_CATEGORIES.EQUIPMENT;
    this.page = 0;
    this.popupContext = null; // { source: 'bag'|'equipped', entry, slotName?, anchorX, anchorY }
    this.charPreview = null;

    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 884;
    const h = 476;
    const left = cx - w / 2;
    const top = cy - h / 2;
    this.bounds = { cx, cy, w, h, left, top };

    this.root = scene.add.container(0, 0).setDepth(215).setVisible(false);

    // Backdrop gelap
    this.backdrop = scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x060c0b, 0.78)
      .setInteractive();
    this.backdrop.on('pointerdown', () => {
      if (this.popupContext) {
        this._closePopup();
      }
    });

    // Panel utama
    this.panelBg = scene.add.graphics();
    this.panelBg.fillStyle(0x08100f, 0.96);
    this.panelBg.fillRect(left + 4, top + 4, w, h);
    this.panelBg.fillStyle(PALETTE.WOOD_DARK, 1);
    this.panelBg.fillRect(left, top, w, h);
    this.panelBg.lineStyle(3, PALETTE.WOOD_BORDER, 1);
    this.panelBg.strokeRect(left + 1, top + 1, w - 2, h - 2);
    // Garis header & pemisah kolom kiri/kanan
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.45);
    this.panelBg.lineBetween(left + 16, top + 42, left + w - 16, top + 42);
    this.panelBg.lineBetween(left + 468, top + 48, left + 468, top + h - 14);

    // Area pedestal karakter di tengah-kiri
    this.panelBg.fillStyle(0x111d1c, 0.95);
    this.panelBg.fillRect(left + 132, top + 56, 152, 232);
    this.panelBg.lineStyle(1, PALETTE.WOOD_BORDER, 0.5);
    this.panelBg.strokeRect(left + 132, top + 56, 152, 232);

    this.titleText = scene.add.text(left + 20, top + 12, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#f4c96b',
    });

    this.currencyText = scene.add
      .text(left + w - 120, top + 15, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(1, 0);

    this.btnClose = new PixelButton(scene, {
      x: left + w - 58,
      y: top + 21,
      width: 92,
      height: 26,
      label: '✕ [ESC]',
      fontSize: '11px',
      variant: 'secondary',
      onClick: () => this.close(),
    });

    this.root.add([this.backdrop, this.panelBg, this.titleText, this.currencyText, this.btnClose.container]);

    // --- KIRI 1: STAT RINGKAS ---
    this._buildQuickStats(left + 16, top + 64);

    // --- KIRI 2: PREVIEW KARAKTER & 4 SLOT QUICK-USE [1-4] ---
    this.charNameText = scene.add
      .text(left + 208, top + 72, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#4de1c1',
      })
      .setOrigin(0.5);
    this.charHintText = scene.add
      .text(left + 208, top + 272, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        color: '#9db3ae',
      })
      .setOrigin(0.5);
    this.root.add([this.charNameText, this.charHintText]);

    this._buildQuickUseGrid(left + 24, top + 306);

    // --- KIRI 3: 7 SLOT EQUIPMENT ---
    this._buildPaperDollSlots(left + 294, top + 56);

    // --- KANAN: 4 TAB + PENDING + GRID ITEM 5x4 + PAGINATION + EXPAND ---
    const rightX = left + 480;
    this.tabButtons = TABS.map((cat, idx) => {
      const btn = new PixelButton(scene, {
        x: rightX + 46 + idx * 98,
        y: top + 68,
        width: 94,
        height: 26,
        label: '',
        fontSize: '10px',
        onClick: () => {
          this.activeTab = cat;
          this.page = 0;
          this._closePopup();
          this.refresh();
        },
      });
      this.root.add(btn.container);
      return { cat, btn };
    });

    this.btnPending = new PixelButton(scene, {
      x: rightX + 193,
      y: top + 98,
      width: 386,
      height: 22,
      label: '',
      fontSize: '10px',
      variant: 'primary',
      onClick: () => this._claimPending(),
    });
    this.btnPending.setVisible(false);
    this.root.add(this.btnPending.container);

    this._buildItemGrid(rightX, top + 114);

    // Footer kanan: Kapasitas, Pagination, Expand Bag
    this.capacityText = scene.add.text(rightX + 2, top + 402, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      color: '#4de1c1',
    });
    this.pageText = scene.add
      .text(rightX + 332, top + 402, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        color: '#f3ead3',
      })
      .setOrigin(0.5, 0);

    this.btnPrevPage = new PixelButton(scene, {
      x: rightX + 290,
      y: top + 408,
      width: 30,
      height: 22,
      label: '◀',
      fontSize: '10px',
      onClick: () => {
        if (this.page > 0) {
          this.page -= 1;
          this._closePopup();
          this.refresh();
        }
      },
    });
    this.btnNextPage = new PixelButton(scene, {
      x: rightX + 372,
      y: top + 408,
      width: 30,
      height: 22,
      label: '▶',
      fontSize: '10px',
      onClick: () => {
        this.page += 1;
        this._closePopup();
        this.refresh();
      },
    });

    this.btnExpandBag = new PixelButton(scene, {
      x: rightX + 193,
      y: top + 444,
      width: 386,
      height: 28,
      label: '',
      fontSize: '11px',
      onClick: () => this._expandBag(),
    });

    this.root.add([
      this.capacityText,
      this.pageText,
      this.btnPrevPage.container,
      this.btnNextPage.container,
      this.btnExpandBag.container,
    ]);

    // --- POPUP DETAIL & AKSI (MELAYANG DI ATAS SEMUA ELEMEN) ---
    this._buildDetailPopup();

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
      eventBus.on(EVENTS.PLAYER_STATS_UPDATED, () => {
        if (this.isOpen) this._refreshQuickStats();
      }),
    ];
  }

  _buildQuickStats(x, startY) {
    const defs = [
      { key: 'hp', color: 0x67d156, glyph: '+' },
      { key: 'stamina', color: 0xf4c96b, glyph: '⚡' },
      { key: 'daya', color: 0x4de1c1, glyph: '✦' },
      { key: 'def', color: 0x73b9d7, glyph: '🛡' },
      { key: 'atk', color: 0xe06b53, glyph: '⚔' },
      { key: 'crit', color: 0xf7d154, glyph: '★' },
    ];
    this.quickStatRows = defs.map((d, idx) => {
      const y = startY + idx * 36;
      const badge = this.scene.add.circle(x + 12, y + 12, 11, 0x111d1c);
      badge.setStrokeStyle(2, d.color);
      const icon = this.scene.add
        .text(x + 12, y + 12, d.glyph, {
          fontFamily: 'Courier New, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: `#${d.color.toString(16).padStart(6, '0')}`,
        })
        .setOrigin(0.5);
      const label = this.scene.add.text(x + 28, y + 2, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        color: '#9db3ae',
      });
      const val = this.scene.add.text(x + 28, y + 13, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f3ead3',
      });
      this.root.add([badge, icon, label, val]);
      return { key: d.key, label, val };
    });
  }

  _buildQuickUseGrid(startX, startY) {
    this.quickUseTitle = this.scene.add.text(startX, startY - 14, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#c9be9f',
    });
    this.root.add(this.quickUseTitle);

    this.quickUseCards = [0, 1, 2, 3].map((idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * 62;
      const y = startY + row * 62;
      const bg = this.scene.add.graphics();
      const iconG = this.scene.add.graphics();
      const keyBadge = this.scene.add.text(x + 4, y + 3, `[${idx + 1}]`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#9db3ae',
      });
      const qtyText = this.scene.add
        .text(x + 51, y + 41, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#f4c96b',
        })
        .setOrigin(1, 0);
      const hit = this.scene.add
        .rectangle(x + 28, y + 28, 56, 56, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        const inv = gameState.runtime.inventory;
        const player = gameState.runtime.player;
        const itemId = inv?.quickUse?.[idx];
        if (!itemId || !player) return;
        const def = getAnyItemDef(itemId);
        if (def && inv.removeItem(itemId, 1)) {
          player.stats.applyConsumableEffect(def.effect);
          gameState.persistRuntime();
          eventBus.emit(EVENTS.UI_TOAST, {
            message: i18n.t('combat.consumedItem', { item: i18n.t(def.nameKey) }),
            duration: 1500,
          });
          this.refresh();
        }
      });

      this.root.add([bg, iconG, keyBadge, qtyText, hit]);
      return { idx, x, y, bg, iconG, keyBadge, qtyText, hit };
    });
  }

  _buildPaperDollSlots(startX, startY) {
    this.equipSlotsViews = PAPERDOLL_SLOTS.map((cfg) => {
      const cellW = cfg.wide ? 164 : 78;
      const cellH = 82;
      const x = startX + cfg.col * 86;
      const y = startY + cfg.row * 96;

      const bg = this.scene.add.graphics();
      const iconG = this.scene.add.graphics();
      const slotLabel = this.scene.add
        .text(x + cellW / 2, y + cellH - 13, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#c9be9f',
        })
        .setOrigin(0.5);
      const itemBadge = this.scene.add
        .text(x + cellW - 5, y + 4, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f4c96b',
        })
        .setOrigin(1, 0);
      const itemName = this.scene.add
        .text(x + cellW / 2, y + cellH - 27, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          color: '#f3ead3',
        })
        .setOrigin(0.5);

      const hit = this.scene.add
        .rectangle(x + cellW / 2, y + cellH / 2, cellW, cellH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this._onEquippedSlotClicked(cfg.slot, x + cellW, y + cellH / 2));

      this.root.add([bg, iconG, itemBadge, itemName, slotLabel, hit]);
      return { ...cfg, x, y, w: cellW, h: cellH, bg, iconG, itemBadge, itemName, slotLabel, hit };
    });
  }

  _buildItemGrid(startX, startY) {
    const cellW = 72;
    const cellH = 66;
    const gapX = 6;
    const gapY = 6;

    this.gridCells = [];
    for (let i = 0; i < ITEMS_PER_PAGE; i += 1) {
      const col = i % GRID_COLS;
      const row = Math.floor(i / GRID_COLS);
      const x = startX + col * (cellW + gapX);
      const y = startY + row * (cellH + gapY);

      const bg = this.scene.add.graphics();
      const iconG = this.scene.add.graphics();
      const badgeText = this.scene.add
        .text(x + cellW - 4, y + 3, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f4c96b',
        })
        .setOrigin(1, 0);
      const nameText = this.scene.add
        .text(x + cellW / 2, y + cellH - 12, '', {
          fontFamily: 'Courier New, monospace',
          fontSize: '8px',
          color: '#f3ead3',
        })
        .setOrigin(0.5);

      const hit = this.scene.add
        .rectangle(x + cellW / 2, y + cellH / 2, cellW, cellH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this._onGridCellClicked(i, x, y + cellH));

      this.root.add([bg, iconG, badgeText, nameText, hit]);
      this.gridCells.push({ i, x, y, w: cellW, h: cellH, bg, iconG, badgeText, nameText, hit, entry: null });
    }
  }

  _buildDetailPopup() {
    this.popupRoot = this.scene.add.container(0, 0).setDepth(260).setVisible(false);
    this.popupW = 292;
    this.popupH = 228;

    this.popupBg = this.scene.add.graphics();
    this.popupIconG = this.scene.add.graphics();

    // Hit blocker agar klik di dalam popup tidak menembus ke grid belakang
    this.popupBlocker = this.scene.add
      .rectangle(this.popupW / 2, this.popupH / 2, this.popupW, this.popupH, 0x000000, 0)
      .setInteractive();

    this.popupTitle = this.scene.add.text(44, 12, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f4c96b',
      wordWrap: { width: 205 },
    });
    this.popupMeta = this.scene.add.text(44, 30, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '9px',
      color: '#4de1c1',
    });
    this.popupStats = this.scene.add.text(14, 52, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#8fd14f',
      wordWrap: { width: 264 },
    });
    this.popupDesc = this.scene.add.text(14, 72, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '10px',
      color: '#f3ead3',
      wordWrap: { width: 264 },
      lineSpacing: 3,
    });

    this.popupCloseBtn = new PixelButton(this.scene, {
      x: this.popupW - 18,
      y: 18,
      width: 24,
      height: 22,
      label: '✕',
      fontSize: '10px',
      onClick: () => this._closePopup(),
    });

    this.btnPopPrimary = new PixelButton(this.scene, {
      x: 78,
      y: 148,
      width: 128,
      height: 26,
      label: '',
      fontSize: '10px',
      variant: 'primary',
      onClick: () => this._handlePopupPrimary(),
    });
    this.btnPopSecondary = new PixelButton(this.scene, {
      x: 214,
      y: 148,
      width: 128,
      height: 26,
      label: '',
      fontSize: '10px',
      onClick: () => this._handlePopupSecondary(),
    });

    this.popQuickBtns = [0, 1, 2, 3].map((slotIdx) =>
      new PixelButton(this.scene, {
        x: 42 + slotIdx * 69,
        y: 180,
        width: 62,
        height: 22,
        label: `[${slotIdx + 1}]`,
        fontSize: '10px',
        onClick: () => this._assignQuickSlot(slotIdx),
      }),
    );

    this.btnPopSell = new PixelButton(this.scene, {
      x: this.popupW / 2,
      y: 206,
      width: 264,
      height: 24,
      label: '',
      fontSize: '10px',
      variant: 'danger',
      onClick: () => this._handlePopupSell(),
    });

    this.popupRoot.add([
      this.popupBlocker,
      this.popupBg,
      this.popupIconG,
      this.popupTitle,
      this.popupMeta,
      this.popupStats,
      this.popupDesc,
      this.popupCloseBtn.container,
      this.btnPopPrimary.container,
      this.btnPopSecondary.container,
      ...this.popQuickBtns.map((b) => b.container),
      this.btnPopSell.container,
    ]);
    this.root.add(this.popupRoot);
  }

  _ensureCharPreview() {
    const save = gameState.saveData;
    const appearance = save?.player?.appearance || {};
    const { left, top } = this.bounds;
    const px = left + 208;
    const py = top + 246;

    if (!this.charPreview) {
      this.charPreview = new LayeredSprite(this.scene, px, py, appearance, {
        showWeapon: true,
        weaponType: 'sword',
      });
      this.charPreview.container.setScale(4.5);
      this.root.add(this.charPreview.container);
      // Pastikan popup selalu di atas preview karakter
      this.root.bringToTop(this.popupRoot);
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
    this.popupContext = null;
    this.popupRoot.setVisible(false);
    gameState.setActiveModal('inventory');
    this.refresh();
    this.root.setVisible(true);
  }

  close() {
    this.isOpen = false;
    this._closePopup();
    if (gameState.activeModal === 'inventory') {
      gameState.setActiveModal(null);
    }
    this.root.setVisible(false);
  }

  _closePopup() {
    this.popupContext = null;
    this.popupRoot.setVisible(false);
  }

  refresh() {
    const { inventory, economy, equipment } = gameState.runtime;
    if (!inventory || !economy || !equipment) return;

    this.titleText.setText(i18n.t('menus.inventory.title'));
    this.currencyText.setText(
      `${i18n.t('currencies.keping')}: ${economy.keping}  •  ${i18n.t('currencies.serpihan_daya')}: ${economy.serpihanDaya}`,
    );
    this.charNameText.setText(gameState.saveData?.player?.name || 'Raka');
    this.charHintText.setText(i18n.t('menus.inventory.clickToInspect'));
    this.quickUseTitle.setText(i18n.t('menus.inventory.quickSlotsLabel'));

    this._ensureCharPreview();
    this._refreshQuickStats();
    this._refreshQuickUseGrid(inventory);
    this._refreshPaperDollSlots(equipment);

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
    const maxPage = Math.max(0, Math.ceil(list.length / ITEMS_PER_PAGE) - 1);
    if (this.page > maxPage) this.page = maxPage;
    const slice = list.slice(this.page * ITEMS_PER_PAGE, (this.page + 1) * ITEMS_PER_PAGE);

    this.gridCells.forEach((cell, i) => {
      const entry = slice[i] || null;
      cell.entry = entry;
      cell.bg.clear();
      cell.iconG.clear();

      const isSelected =
        this.popupContext?.source === 'bag' &&
        entry &&
        (entry.uid
          ? entry.uid === this.popupContext.entry?.uid
          : entry.itemId === this.popupContext.entry?.itemId);

      const rarityHex = entry ? RARITY_COLORS[entry.def.rarity] || '#c9a152' : '#3a4a47';
      const borderColor = isSelected
        ? PALETTE.DAYA_CYAN
        : Number.parseInt(rarityHex.replace('#', ''), 16);

      cell.bg.fillStyle(entry ? (isSelected ? 0x1e4038 : 0x162422) : 0x111a19, 0.95);
      cell.bg.fillRect(cell.x, cell.y, cell.w, cell.h);
      cell.bg.lineStyle(isSelected ? 2 : 1, borderColor, entry ? 0.9 : 0.45);
      cell.bg.strokeRect(cell.x, cell.y, cell.w, cell.h);

      if (!entry) {
        cell.badgeText.setVisible(false);
        cell.nameText.setVisible(false);
        return;
      }

      drawItemIcon(cell.iconG, cell.x + cell.w / 2, cell.y + 26, entry.def);

      if (entry.def.category === ITEM_CATEGORIES.EQUIPMENT) {
        cell.badgeText.setText(entry.forgeLevel > 0 ? `+${entry.forgeLevel}` : '').setVisible(entry.forgeLevel > 0);
      } else {
        cell.badgeText.setText(`×${entry.qty}`).setVisible(true);
      }

      const rawName = i18n.t(entry.def.nameKey);
      const shortName = rawName.length > 11 ? `${rawName.slice(0, 10)}…` : rawName;
      cell.nameText.setText(shortName).setColor(rarityHex).setVisible(true);
    });

    this.capacityText.setText(
      i18n.t('menus.inventory.capacity', {
        used: inventory.getUsedSlots(),
        max: inventory.capacity,
      }),
    );
    this.pageText.setText(`${this.page + 1}/${maxPage + 1}`);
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

    if (this.popupContext) {
      this._renderPopup();
    }
  }

  _refreshQuickStats() {
    const player = gameState.runtime.player;
    if (!player) return;
    const snap = player.stats.getSnapshot();
    const map = {
      hp: { label: i18n.t('combat.hp'), val: `${snap.maxHp}` },
      stamina: { label: i18n.t('combat.stamina'), val: `${snap.maxStamina}` },
      daya: { label: i18n.t('combat.daya'), val: `${snap.maxDaya}` },
      def: { label: i18n.t('menus.character.def'), val: `${snap.derived.def}` },
      atk: { label: i18n.t('menus.character.atk'), val: `${snap.derived.atk}` },
      crit: { label: i18n.t('menus.character.crit'), val: `${Math.round(snap.derived.critChance * 100)}%` },
    };
    for (const r of this.quickStatRows) {
      r.label.setText(map[r.key].label);
      r.val.setText(map[r.key].val);
    }
  }

  _refreshQuickUseGrid(inventory) {
    for (const card of this.quickUseCards) {
      card.bg.clear();
      card.iconG.clear();
      const itemId = inventory.quickUse[card.idx];
      const qty = itemId ? inventory.countItem(itemId) : 0;
      const def = itemId ? getAnyItemDef(itemId) : null;

      card.bg.fillStyle(def && qty > 0 ? 0x1a2e2a : 0x111a19, 0.96);
      card.bg.fillRect(card.x, card.y, 56, 56);
      card.bg.lineStyle(1, def && qty > 0 ? PALETTE.DAYA_CYAN : PALETTE.WOOD_BORDER, def && qty > 0 ? 0.9 : 0.45);
      card.bg.strokeRect(card.x, card.y, 56, 56);

      if (def && qty > 0) {
        drawItemIcon(card.iconG, card.x + 28, card.y + 27, def);
        card.qtyText.setText(`${qty}`).setVisible(true);
      } else {
        card.qtyText.setVisible(false);
      }
    }
  }

  _refreshPaperDollSlots(equipment) {
    for (const sv of this.equipSlotsViews) {
      sv.bg.clear();
      sv.iconG.clear();

      const entry = equipment.getSlot(sv.slot);
      const def = entry ? getEquipmentDef(entry.itemId) : null;
      const isSelected =
        this.popupContext?.source === 'equipped' && this.popupContext?.slotName === sv.slot;

      const rarityHex = def ? RARITY_COLORS[def.rarity] || '#c9a152' : '#4a5a56';
      const borderCol = isSelected
        ? PALETTE.DAYA_CYAN
        : Number.parseInt(rarityHex.replace('#', ''), 16);

      sv.bg.fillStyle(def ? (isSelected ? 0x22473e : 0x182b27) : 0x111a19, 0.96);
      sv.bg.fillRect(sv.x, sv.y, sv.w, sv.h);
      sv.bg.lineStyle(isSelected ? 2 : 1, borderCol, def ? 0.9 : 0.5);
      sv.bg.strokeRect(sv.x, sv.y, sv.w, sv.h);

      sv.slotLabel.setText(i18n.t(`slots.${sv.slot}`));

      if (def) {
        drawItemIcon(sv.iconG, sv.x + sv.w / 2, sv.y + 26, def);
        sv.itemBadge
          .setText(entry.forgeLevel > 0 ? `+${entry.forgeLevel}` : '')
          .setVisible(entry.forgeLevel > 0);
        const raw = i18n.t(def.nameKey);
        const maxLen = sv.wide ? 22 : 11;
        sv.itemName
          .setText(raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw)
          .setColor(rarityHex)
          .setVisible(true);
      } else {
        drawEmptySlotGlyph(sv.iconG, sv.x + sv.w / 2, sv.y + 28, sv.slot);
        sv.itemBadge.setVisible(false);
        sv.itemName.setText('—').setColor('#546662').setVisible(true);
      }
    }
  }

  _onEquippedSlotClicked(slotName, anchorX, anchorY) {
    const equipment = gameState.runtime.equipment;
    const entry = equipment?.getSlot(slotName);
    if (!entry) {
      this._closePopup();
      return;
    }
    const def = getEquipmentDef(entry.itemId);
    if (!def) return;
    this.popupContext = {
      source: 'equipped',
      slotName,
      entry: { ...entry, def },
      anchorX,
      anchorY,
    };
    this.refresh();
  }

  _onGridCellClicked(cellIdx, anchorX, anchorY) {
    const entry = this.gridCells[cellIdx]?.entry;
    if (!entry) {
      this._closePopup();
      return;
    }
    this.popupContext = {
      source: 'bag',
      entry,
      anchorX,
      anchorY,
    };
    this.refresh();
  }

  _formatItemStats(def, forgeLevel = 0) {
    if (def.category === ITEM_CATEGORIES.EQUIPMENT && def.stats) {
      const mult = 1 + forgeLevel * 0.14;
      const parts = [];
      if (def.stats.atk) parts.push(`+${Math.round(def.stats.atk * mult)} ${i18n.t('menus.character.atk')}`);
      if (def.stats.def) parts.push(`+${Math.round(def.stats.def * mult)} ${i18n.t('menus.character.def')}`);
      if (def.stats.hp) parts.push(`+${Math.round(def.stats.hp * mult)} HP`);
      if (def.stats.stamina) parts.push(`+${def.stats.stamina} STA`);
      if (def.stats.daya) parts.push(`+${def.stats.daya} DAYA`);
      if (def.stats.crit) parts.push(`+${Math.round(def.stats.crit * 100)}% ${i18n.t('menus.character.crit')}`);
      if (def.stats.speed) parts.push(`+${def.stats.speed} ${i18n.t('menus.character.spd')}`);
      return parts.join(' • ');
    }
    return '';
  }

  _renderPopup() {
    const ctx = this.popupContext;
    if (!ctx || !ctx.entry?.def) {
      this._closePopup();
      return;
    }
    const { entry, source } = ctx;
    const def = entry.def;

    // Posisi popup di-clamp aman di dalam viewport
    const px = Math.max(24, Math.min(VIEWPORT.WIDTH - this.popupW - 24, ctx.anchorX - this.popupW / 2));
    const py = Math.max(24, Math.min(VIEWPORT.HEIGHT - this.popupH - 24, ctx.anchorY - 12));
    this.popupRoot.setPosition(Math.round(px), Math.round(py)).setVisible(true);
    this.root.bringToTop(this.popupRoot);

    const rarityHex = RARITY_COLORS[def.rarity] || '#f4c96b';
    const borderCol = Number.parseInt(rarityHex.replace('#', ''), 16);

    this.popupBg.clear();
    this.popupBg.fillStyle(0x091614, 0.98);
    this.popupBg.fillRect(0, 0, this.popupW, this.popupH);
    // Header hijau-zamrud halus seperti referensi popup RPG
    this.popupBg.fillStyle(0x16382f, 0.95);
    this.popupBg.fillRect(2, 2, this.popupW - 4, 44);
    this.popupBg.lineStyle(2, borderCol, 1);
    this.popupBg.strokeRect(1, 1, this.popupW - 2, this.popupH - 2);

    this.popupIconG.clear();
    drawItemIcon(this.popupIconG, 24, 24, def);

    const plus = entry.forgeLevel > 0 ? ` +${entry.forgeLevel}` : '';
    this.popupTitle.setText(`${i18n.t(def.nameKey)}${plus}`).setColor(rarityHex);
    const metaSlot =
      def.category === ITEM_CATEGORIES.EQUIPMENT
        ? i18n.t(`slots.${ctx.slotName || (def.slot === 'weapon' ? 'weaponPrimary' : def.slot)}`)
        : i18n.t(`menus.inventory.tabs.${def.category}`);
    this.popupMeta.setText(`${i18n.t(`rarities.${def.rarity}`)}  •  ${metaSlot}`);

    const statsLine = this._formatItemStats(def, entry.forgeLevel || 0);
    this.popupStats.setText(statsLine).setVisible(Boolean(statsLine));
    this.popupDesc.setY(statsLine ? 72 : 54).setText(i18n.t(def.descKey));

    // Reset tombol aksi popup
    this.btnPopPrimary.setVisible(false);
    this.btnPopSecondary.setVisible(false);
    this.popQuickBtns.forEach((b) => b.setVisible(false));
    this.btnPopSell.setVisible(false);

    if (source === 'equipped') {
      this.btnPopPrimary
        .setLabel(i18n.t('menus.inventory.btnUnequip'))
        .setVisible(true);
    } else if (def.category === ITEM_CATEGORIES.EQUIPMENT) {
      this.btnPopPrimary.setLabel(i18n.t('menus.inventory.btnEquip1')).setVisible(true);
      if (def.slot === 'weapon') {
        this.btnPopSecondary.setLabel(i18n.t('menus.inventory.btnEquip2')).setVisible(true);
      }
      if (def.sellPrice > 0) {
        this.btnPopSell
          .setLabel(i18n.t('menus.inventory.btnSell', { price: def.sellPrice }))
          .setVisible(true);
      }
    } else if (def.category === ITEM_CATEGORIES.CONSUMABLE) {
      this.btnPopPrimary.setLabel(i18n.t('menus.inventory.btnUse')).setVisible(true);
      this.popQuickBtns.forEach((b) => b.setVisible(true));
      if (def.sellPrice > 0) {
        this.btnPopSell
          .setLabel(i18n.t('menus.inventory.btnSell', { price: def.sellPrice }))
          .setVisible(true);
      }
    } else if (def.category === ITEM_CATEGORIES.MATERIAL && def.sellPrice > 0) {
      this.btnPopSell
        .setLabel(i18n.t('menus.inventory.btnSell', { price: def.sellPrice }))
        .setVisible(true);
    }
  }

  _handlePopupPrimary() {
    const ctx = this.popupContext;
    const { player, inventory, equipment } = gameState.runtime;
    if (!ctx || !player || !inventory || !equipment) return;

    if (ctx.source === 'equipped') {
      const res = equipment.unequipSlot(ctx.slotName, inventory);
      if (!res.ok) {
        if (res.reason === 'bag_full') {
          eventBus.emit(EVENTS.UI_TOAST, {
            message: i18n.t('menus.character.bagFullUnequip'),
            tone: 'danger',
          });
        }
        return;
      }
      player.syncEquipmentVisuals();
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.character.unequipped', { item: i18n.t(ctx.entry.def.nameKey) }),
        duration: 1600,
      });
      this._closePopup();
      this.refresh();
      return;
    }

    const entry = ctx.entry;
    if (entry.def.category === ITEM_CATEGORIES.EQUIPMENT) {
      const res = equipment.equipFromInventory(entry.uid, inventory, 'weaponPrimary');
      if (res.ok) {
        player.syncEquipmentVisuals();
        gameState.persistRuntime();
        eventBus.emit(EVENTS.UI_TOAST, {
          message: i18n.t('menus.inventory.equippedToast', { item: i18n.t(entry.def.nameKey) }),
          duration: 1600,
        });
        this._closePopup();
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
        if (inventory.countItem(entry.itemId) <= 0) this._closePopup();
        this.refresh();
      }
    }
  }

  _handlePopupSecondary() {
    const ctx = this.popupContext;
    const { player, inventory, equipment } = gameState.runtime;
    if (!ctx || ctx.source !== 'bag' || ctx.entry.def.slot !== 'weapon' || !player || !inventory || !equipment) {
      return;
    }

    const res = equipment.equipFromInventory(ctx.entry.uid, inventory, 'weaponSecondary');
    if (res.ok) {
      player.syncEquipmentVisuals();
      gameState.persistRuntime();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('menus.inventory.equippedToast', { item: i18n.t(ctx.entry.def.nameKey) }),
        duration: 1600,
      });
      this._closePopup();
      this.refresh();
    }
  }

  _assignQuickSlot(slotIdx) {
    const entry = this.popupContext?.entry;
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
      this.refresh();
    }
  }

  _handlePopupSell() {
    const ctx = this.popupContext;
    const { inventory, economy } = gameState.runtime;
    if (!ctx || ctx.source !== 'bag' || !ctx.entry?.def?.sellPrice || !inventory || !economy) return;

    const entry = ctx.entry;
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
      if (entry.def.category === ITEM_CATEGORIES.EQUIPMENT || inventory.countItem(entry.itemId) <= 0) {
        this._closePopup();
      }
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
    if (this.charPreview) {
      this.charPreview.destroy();
      this.charPreview = null;
    }
    if (this.root && this.root.scene) this.root.destroy(true);
  }
}
