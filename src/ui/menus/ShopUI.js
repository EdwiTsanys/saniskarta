import { EVENTS, PALETTE, RARITY_COLORS, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import { SHOP_CATALOG, SHOP_CATEGORIES } from '../../data/shop.js';
import { shopSystem } from '../../systems/ShopSystem.js';
import { drawItemIcon } from '../components/ItemIconDrawer.js';
import { PixelButton } from '../components/PixelButton.js';

const PAGE_SIZE = 6;

/**
 * ShopUI (Tahap #5 — Warung Desa):
 * Antarmuka Beli & Jual Barang di Desa Awal yang nyaman untuk Desktop & Mobile.
 */
export class ShopUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.mode = 'buy'; // 'buy' | 'sell'
    this.buyCategory = 'all';
    this.page = 0;

    this.root = scene.add.container(0, 0).setDepth(1185).setVisible(false);
    this.contentGroup = scene.add.container(0, 0);
    this._buildChrome();
    this.root.add(this.contentGroup);

    this._unsubs = [
      eventBus.on(EVENTS.SHOP_OPEN, () => this.open()),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this._renderBody();
      }),
      eventBus.on(EVENTS.ECONOMY_UPDATED, () => {
        if (this.isOpen) this._renderBody();
      }),
      eventBus.on(EVENTS.INVENTORY_UPDATED, () => {
        if (this.isOpen) this._renderBody();
      }),
    ];
  }

  _buildChrome() {
    const cx = VIEWPORT.WIDTH / 2;
    const cy = VIEWPORT.HEIGHT / 2;
    const w = 780;
    const h = 446;

    const backdrop = this.scene.add
      .rectangle(cx, cy, VIEWPORT.WIDTH, VIEWPORT.HEIGHT, 0x07100f, 0.72)
      .setInteractive();
    this.root.add(backdrop);

    const frame = this.scene.add.rectangle(cx, cy, w, h, PALETTE.WOOD_DARK, 0.98);
    frame.setStrokeStyle(3, PALETTE.WOOD_BORDER);
    this.root.add(frame);

    this.titleText = this.scene.add
      .text(cx - w / 2 + 20, cy - h / 2 + 16, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(0, 0);
    this.root.add(this.titleText);

    this.walletText = this.scene.add
      .text(cx + w / 2 - 120, cy - h / 2 + 20, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(1, 0);
    this.root.add(this.walletText);

    this.closeBtn = new PixelButton(this.scene, {
      x: cx + w / 2 - 58,
      y: cy - h / 2 + 26,
      width: 90,
      height: 26,
      label: '✕ [ESC]',
      fontSize: '11px',
      onClick: () => this.close(),
    });
    this.root.add(this.closeBtn.container);

    // Tab Utama: Beli | Jual
    this.btnBuyTab = new PixelButton(this.scene, {
      x: cx - w / 2 + 100,
      y: cy - h / 2 + 60,
      width: 156,
      height: 26,
      label: 'Beli',
      fontSize: '11px',
      onClick: () => {
        this.mode = 'buy';
        this.page = 0;
        this._renderBody();
      },
    });
    this.btnSellTab = new PixelButton(this.scene, {
      x: cx - w / 2 + 266,
      y: cy - h / 2 + 60,
      width: 156,
      height: 26,
      label: 'Jual',
      fontSize: '11px',
      onClick: () => {
        this.mode = 'sell';
        this.page = 0;
        this._renderBody();
      },
    });
    this.root.add([this.btnBuyTab.container, this.btnSellTab.container]);
  }

  open() {
    this.isOpen = true;
    this.page = 0;
    gameState.setActiveModal('shop');
    this.root.setVisible(true);
    this._renderBody();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.setVisible(false);
    if (gameState.activeModal === 'shop') {
      gameState.setActiveModal(null);
    }
    gameState.persistRuntime();
  }

  _clearContent() {
    this.contentGroup.removeAll(true);
  }

  _addText(x, y, text, opts = {}) {
    const t = this.scene.add.text(x, y, text, {
      fontFamily: 'Courier New, monospace',
      fontSize: opts.fontSize || '12px',
      fontStyle: opts.bold ? 'bold' : 'normal',
      color: opts.color || '#f3ead3',
      wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
    });
    if (opts.originX !== undefined || opts.originY !== undefined) {
      t.setOrigin(opts.originX ?? 0, opts.originY ?? 0);
    }
    this.contentGroup.add(t);
    return t;
  }

  _addBtn(x, y, w, h, label, onClick, fontSize = '11px') {
    const b = new PixelButton(this.scene, {
      x,
      y,
      width: w,
      height: h,
      label,
      fontSize,
      onClick,
    });
    this.contentGroup.add(b.container);
    return b;
  }

  _renderBody() {
    this._clearContent();
    const rt = gameState.runtime;
    const keping = rt.economy?.keping ?? 0;
    const serpihan = rt.economy?.serpihanDaya ?? 0;

    this.titleText.setText(i18n.t('shop.title'));
    this.walletText.setText(
      `${keping} ${i18n.t('currencies.keping')}  •  ${serpihan} ${i18n.t('currencies.serpihan_daya')}`,
    );

    const buyLbl = i18n.t('shop.tabBuy');
    const sellLbl = i18n.t('shop.tabSell');
    this.btnBuyTab.setLabel(this.mode === 'buy' ? `▸ ${buyLbl}` : buyLbl);
    this.btnSellTab.setLabel(this.mode === 'sell' ? `▸ ${sellLbl}` : sellLbl);

    if (!rt.inventory || !rt.economy) return;

    if (this.mode === 'buy') {
      this._renderBuyList(rt);
    } else {
      this._renderSellList(rt);
    }
  }

  _renderBuyList(rt) {
    const left = 112;

    // Sub-filter kategori di kanan tab
    SHOP_CATEGORIES.forEach((cat, idx) => {
      const lbl = i18n.t(`shop.categories.${cat}`);
      this._addBtn(
        525 + idx * 84,
        107,
        78,
        22,
        this.buyCategory === cat ? `▸${lbl}` : lbl,
        () => {
          this.buyCategory = cat;
          this.page = 0;
          this._renderBody();
        },
        '9px',
      );
    });

    this._addText(left, 128, i18n.t('shop.buyDesc'), { color: '#c9be9f', fontSize: '11px' });

    const filtered = SHOP_CATALOG.filter(
      (e) => this.buyCategory === 'all' || e.category === this.buyCategory,
    );
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    this.page = Math.max(0, Math.min(this.page, totalPages - 1));
    const slice = filtered.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);

    let y = 152;
    for (const entry of slice) {
      const def = getAnyItemDef(entry.itemId);
      if (!def) continue;

      const owned = rt.inventory.countItem(entry.itemId);
      const canAfford =
        rt.economy.hasKeping(entry.costKeping || 0) &&
        rt.economy.hasSerpihanDaya(entry.costSerpihan || 0);

      const card = this.scene.add.rectangle(480, y + 21, 736, 42, 0x182624, 0.94);
      card.setStrokeStyle(1, canAfford ? PALETTE.WOOD_BORDER : 0x455956);
      this.contentGroup.add(card);

      // Bingkai + Ikon pixel-art item asli
      const iconBox = this.scene.add.rectangle(left + 18, y + 21, 28, 28, 0x0f1a19, 0.95);
      iconBox.setStrokeStyle(1, 0x4b5e5a);
      const iconG = this.scene.add.graphics();
      drawItemIcon(iconG, left + 18, y + 21, def);
      this.contentGroup.add([iconBox, iconG]);

      const rarityHex = RARITY_COLORS[def.rarity] || '#f3ead3';
      const titleLine = `${i18n.t(def.nameKey)}${entry.qty > 1 ? ` ×${entry.qty}` : ''}`;
      this._addText(left + 40, y + 5, titleLine, { bold: true, color: rarityHex, fontSize: '12px' });
      this._addText(left + 40, y + 22, i18n.t(def.descKey), {
        color: '#c9be9f',
        fontSize: '9px',
        wrap: 425,
      });

      this._addText(left + 480, y + 14, `${i18n.t('shop.ownedLabel')}: ${owned}`, {
        color: '#a8f0e2',
        fontSize: '10px',
      });

      const priceParts = [`${entry.costKeping}K`];
      if (entry.costSerpihan) priceParts.push(`${entry.costSerpihan}D`);
      const priceLabel = `${i18n.t('shop.buyBtn')} (${priceParts.join('+')})`;

      this._addBtn(
        776,
        y + 21,
        134,
        28,
        priceLabel,
        () => {
          const res = shopSystem.buyItem(entry.id, rt.inventory, rt.economy);
          if (res.ok) {
            gameState.persistRuntime();
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t('shop.boughtToast', {
                qty: res.qty,
                item: i18n.t(def.nameKey),
              }),
              duration: 1800,
            });
          } else {
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t(`shop.errors.${res.reason}`),
              tone: 'danger',
              duration: 2000,
            });
          }
          this._renderBody();
        },
        '10px',
      );
      y += 46;
    }

    this._renderPagination(totalPages);
  }

  _renderSellList(rt) {
    const left = 112;
    this._addText(left, 128, i18n.t('shop.sellDesc'), { color: '#c9be9f', fontSize: '11px' });

    const sellables = shopSystem.getSellableBagItems(rt.inventory);
    if (sellables.length === 0) {
      this._addText(VIEWPORT.WIDTH / 2, 260, i18n.t('shop.sellEmpty'), {
        originX: 0.5,
        color: '#c9be9f',
        fontSize: '13px',
      });
      return;
    }

    const totalPages = Math.max(1, Math.ceil(sellables.length / PAGE_SIZE));
    this.page = Math.max(0, Math.min(this.page, totalPages - 1));
    const slice = sellables.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);

    let y = 152;
    for (const item of slice) {
      const card = this.scene.add.rectangle(480, y + 21, 736, 42, 0x182624, 0.94);
      card.setStrokeStyle(1, 0x526b66);
      this.contentGroup.add(card);

      const iconBox = this.scene.add.rectangle(left + 18, y + 21, 28, 28, 0x0f1a19, 0.95);
      iconBox.setStrokeStyle(1, 0x4b5e5a);
      const iconG = this.scene.add.graphics();
      drawItemIcon(iconG, left + 18, y + 21, item.def);
      this.contentGroup.add([iconBox, iconG]);

      const rarityHex = RARITY_COLORS[item.def.rarity] || '#f3ead3';
      const forgeSuffix = item.forgeLevel > 0 ? ` +${item.forgeLevel}` : '';
      const qtySuffix = item.qty > 1 ? ` ×${item.qty}` : '';
      this._addText(left + 40, y + 6, `${i18n.t(item.def.nameKey)}${forgeSuffix}${qtySuffix}`, {
        bold: true,
        color: rarityHex,
        fontSize: '12px',
      });
      this._addText(
        left + 40,
        y + 23,
        `${i18n.t('shop.sellPriceEach')}: +${item.unitPrice} ${i18n.t('currencies.keping')}`,
        { color: '#f4c96b', fontSize: '10px' },
      );

      this._addBtn(
        680,
        y + 21,
        112,
        26,
        `${i18n.t('shop.sellOneBtn')} (+${item.unitPrice}K)`,
        () => {
          const res = shopSystem.sellBagIndex(item.bagIndex, 1, rt.inventory, rt.economy);
          if (res.ok) {
            gameState.persistRuntime();
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t('shop.soldToast', {
                qty: res.qty,
                item: i18n.t(item.def.nameKey),
                keping: res.earnedKeping,
              }),
              duration: 1800,
            });
          }
          this._renderBody();
        },
        '9px',
      );

      if (!item.uid && item.qty > 1) {
        this._addBtn(
          792,
          y + 21,
          96,
          26,
          `${i18n.t('shop.sellAllBtn')} (+${item.unitPrice * item.qty}K)`,
          () => {
            const res = shopSystem.sellBagIndex(item.bagIndex, item.qty, rt.inventory, rt.economy);
            if (res.ok) {
              gameState.persistRuntime();
              eventBus.emit(EVENTS.UI_TOAST, {
                message: i18n.t('shop.soldToast', {
                  qty: res.qty,
                  item: i18n.t(item.def.nameKey),
                  keping: res.earnedKeping,
                }),
                duration: 1800,
              });
            }
            this._renderBody();
          },
          '9px',
        );
      }
      y += 46;
    }

    this._renderPagination(totalPages);
  }

  _renderPagination(totalPages) {
    if (totalPages <= 1) return;
    const cy = 446;
    this._addBtn(360, cy, 88, 24, '◀ Prev', () => {
      this.page = (this.page - 1 + totalPages) % totalPages;
      this._renderBody();
    }, '10px');
    this._addText(480, cy, `${this.page + 1} / ${totalPages}`, {
      originX: 0.5,
      originY: 0.5,
      bold: true,
      color: '#f4c96b',
      fontSize: '11px',
    });
    this._addBtn(600, cy, 88, 24, 'Next ▶', () => {
      this.page = (this.page + 1) % totalPages;
      this._renderBody();
    }, '10px');
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy();
  }
}
