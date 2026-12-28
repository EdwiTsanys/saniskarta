import { EVENTS, PALETTE, VIEWPORT } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { gameState } from '../../core/GameState.js';
import { i18n } from '../../core/LocalizationManager.js';
import { getAnyItemDef } from '../../data/itemRegistry.js';
import {
  COOKING_RECIPES,
  GARDEN_SEEDS,
  HOME_DECOR_GRID_BOUNDS,
  HOME_FURNITURE_DB,
  HOME_UPGRADE_TIERS,
  PROCESSING_RECIPES,
} from '../../data/lifeActivities.js';
import { drawItemIcon } from '../components/ItemIconDrawer.js';
import { PixelButton } from '../components/PixelButton.js';

const TABS = ['cooking', 'chest', 'garden', 'processing', 'rest', 'decor', 'showcase', 'upgrade'];

function formatMsShort(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * HomeActivityUI (Fase 8):
 * Panel terpadu Rumah Pribadi yang dibuka saat berinteraksi dengan stasiun di HomeScene:
 * Masak/Jamu, Storage Chest, Kebun Herbal (timestamp), Meja Olah (timestamp),
 * Istirahat & Atur Waktu, Dekorasi Grid, serta Pajangan Relik & Trofi Boss.
 */
export class HomeActivityUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.activeTab = 'cooking';
    this.selectedSeedId = 'seed_kunyit';
    this.selectedFurnitureId = 'furn_meja_jati';

    this.root = scene.add.container(0, 0).setDepth(1180).setVisible(false);
    this.contentGroup = scene.add.container(0, 0);
    this._buildChrome();
    this.root.add(this.contentGroup);

    this._refreshAccum = 0;
    this._unsubs = [
      eventBus.on(EVENTS.HOME_ACTIVITY_OPEN, ({ tab }) => this.open(tab || 'cooking')),
      eventBus.on(EVENTS.LANGUAGE_CHANGED, () => {
        if (this.isOpen) this._renderBody();
      }),
      eventBus.on(EVENTS.HOME_UPDATED, () => {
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

    this.kepingText = this.scene.add
      .text(cx + w / 2 - 120, cy - h / 2 + 20, '', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c96b',
      })
      .setOrigin(1, 0);
    this.root.add(this.kepingText);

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

    // Bar Tab 8 Aktivitas (termasuk Upgrade Rumah)
    this.tabButtons = [];
    const tabW = 88;
    const startX = cx - w / 2 + 64;
    const tabY = cy - h / 2 + 60;
    TABS.forEach((tabId, idx) => {
      const btn = new PixelButton(this.scene, {
        x: startX + idx * (tabW + 5),
        y: tabY,
        width: tabW,
        height: 24,
        label: tabId,
        fontSize: '9px',
        onClick: () => {
          this.activeTab = tabId;
          this._renderBody();
        },
      });
      this.tabButtons.push({ tabId, btn });
      this.root.add(btn.container);
    });
  }

  open(tab = 'cooking') {
    this.activeTab = TABS.includes(tab) ? tab : 'cooking';
    this.isOpen = true;
    gameState.setActiveModal('home_activity');
    this.root.setVisible(true);
    this._renderBody();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.setVisible(false);
    if (gameState.activeModal === 'home_activity') {
      gameState.setActiveModal(null);
    }
    gameState.persistRuntime();
  }

  update(deltaMs) {
    if (!this.isOpen) return;
    if (this.activeTab === 'garden' || this.activeTab === 'processing') {
      this._refreshAccum += deltaMs;
      if (this._refreshAccum >= 1000) {
        this._refreshAccum = 0;
        this._renderBody();
      }
    }
  }

  _clearContent() {
    this.contentGroup.removeAll(true);
  }

  _renderBody() {
    this._clearContent();
    const rt = gameState.runtime;
    const tierDef = rt.homeLifeSystem?.getTierDef();
    const tierLabel = tierDef ? ` — ${i18n.t(tierDef.nameKey)} Lv.${tierDef.level}` : '';
    this.titleText.setText(`${i18n.t('home.title')}${tierLabel}`);

    const keping = rt.economy?.keping ?? 0;
    const serpihan = rt.economy?.serpihanDaya ?? 0;
    this.kepingText.setText(
      `${keping} ${i18n.t('currencies.keping')} • ${serpihan} ${i18n.t('currencies.serpihan_daya')}`,
    );

    for (const tb of this.tabButtons) {
      const label = i18n.t(`home.tabs.${tb.tabId}`);
      tb.btn.setLabel(tb.tabId === this.activeTab ? `▸${label}` : label);
    }

    if (!rt.homeLifeSystem || !rt.inventory) return;

    switch (this.activeTab) {
      case 'cooking':
        this._renderCooking(rt);
        break;
      case 'chest':
        this._renderChest(rt);
        break;
      case 'garden':
        this._renderGarden(rt);
        break;
      case 'processing':
        this._renderProcessing(rt);
        break;
      case 'rest':
        this._renderRest(rt);
        break;
      case 'decor':
        this._renderDecor(rt);
        break;
      case 'showcase':
        this._renderShowcase(rt);
        break;
      case 'upgrade':
        this._renderUpgrade(rt);
        break;
      default:
        break;
    }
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

  // --- 1. MASAK & JAMU ---
  _renderCooking(rt) {
    const left = 115;
    let y = 132;
    this._addText(left, y, i18n.t('home.cookingDesc'), { color: '#c9be9f', fontSize: '11px' });
    y += 24;

    for (const r of COOKING_RECIPES.slice(0, 6)) {
      const check = rt.homeLifeSystem.canCook(r.id, rt.inventory);
      const outDef = getAnyItemDef(r.resultItemId);
      const card = this.scene.add.rectangle(480, y + 21, 730, 44, 0x182624, 0.92);
      card.setStrokeStyle(1, check.ok ? PALETTE.DAYA_CYAN : 0x455956);
      this.contentGroup.add(card);

      if (outDef) {
        const iconBox = this.scene.add.rectangle(left + 20, y + 21, 28, 28, 0x0f1a19, 0.95);
        iconBox.setStrokeStyle(1, 0x4b5e5a);
        const iconG = this.scene.add.graphics();
        drawItemIcon(iconG, left + 20, y + 21, outDef);
        this.contentGroup.add([iconBox, iconG]);
      }

      this._addText(left + 42, y + 3, `${i18n.t(r.nameKey)} (×${r.resultQty})`, {
        bold: true,
        color: '#f4c96b',
        fontSize: '11px',
      });
      this._addText(left + 42, y + 17, i18n.t(r.descKey), {
        fontSize: '9px',
        color: '#c9be9f',
        wrap: 465,
      });

      const ingStr = r.ingredients
        .map((ing) => {
          const def = getAnyItemDef(ing.itemId);
          const have = rt.inventory.countItem(ing.itemId);
          return `${def ? i18n.t(def.nameKey) : ing.itemId} ${have}/${ing.qty}`;
        })
        .join('  •  ');
      this._addText(left + 42, y + 30, ingStr, {
        fontSize: '9px',
        color: check.ok ? '#8fd14f' : '#e08989',
      });

      this._addBtn(
        780,
        y + 21,
        112,
        26,
        i18n.t('home.cookBtn'),
        () => {
          const res = rt.homeLifeSystem.cookRecipe(r.id, rt.inventory);
          if (res.ok) {
            gameState.persistRuntime();
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t('home.cookedToast', { item: i18n.t(r.nameKey), qty: r.resultQty }),
              duration: 2200,
            });
          } else {
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t(`home.errors.${res.reason}`),
              duration: 2000,
            });
          }
          this._renderBody();
        },
      );
      y += 49;
    }
  }

  // --- 2. STORAGE CHEST ---
  _renderChest(rt) {
    const left = 115;
    const right = 495;
    this._addText(left, 132, i18n.t('home.chestBagCol'), { bold: true, color: '#f4c96b' });
    this._addText(right, 132, i18n.t('home.chestBoxCol'), { bold: true, color: '#4de1c1' });

    const stackables = rt.inventory.items.filter((it) => !it.uid);
    if (stackables.length === 0) {
      this._addText(left, 162, i18n.t('home.chestEmpty'), { color: '#c9be9f', fontSize: '11px' });
    }
    stackables.slice(0, 8).forEach((it, idx) => {
      const y = 160 + idx * 36;
      const def = getAnyItemDef(it.itemId);
      const name = def ? i18n.t(def.nameKey) : it.itemId;
      if (def) {
        const iconG = this.scene.add.graphics();
        drawItemIcon(iconG, left + 12, y + 10, def);
        this.contentGroup.add(iconG);
      }
      this._addText(left + 28, y + 4, `${name} ×${it.qty}`, { fontSize: '11px' });
      this._addBtn(left + 295, y + 10, 108, 24, i18n.t('home.depositBtn'), () => {
        rt.homeLifeSystem.depositToChest(it.itemId, 1, rt.inventory);
        gameState.persistRuntime();
        this._renderBody();
      }, '10px');
    });

    const chest = rt.inventory.storageChest;
    if (chest.length === 0) {
      this._addText(right, 162, i18n.t('home.chestEmpty'), { color: '#c9be9f', fontSize: '11px' });
    }
    chest.slice(0, 8).forEach((it, idx) => {
      const y = 160 + idx * 36;
      const def = getAnyItemDef(it.itemId);
      const name = def ? i18n.t(def.nameKey) : it.itemId;
      if (def) {
        const iconG = this.scene.add.graphics();
        drawItemIcon(iconG, right + 12, y + 10, def);
        this.contentGroup.add(iconG);
      }
      this._addText(right + 28, y + 4, `${name} ×${it.qty}`, { fontSize: '11px', color: '#a8f0e2' });
      this._addBtn(right + 285, y + 10, 108, 24, i18n.t('home.withdrawBtn'), () => {
        const res = rt.homeLifeSystem.withdrawFromChest(idx, 1, rt.inventory);
        if (!res.ok) {
          eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(`home.errors.${res.reason}`), duration: 2000 });
        }
        gameState.persistRuntime();
        this._renderBody();
      }, '10px');
    });
  }

  // --- 3. KEBUN HERBAL (6 PETAK TIMESTAMP) ---
  _renderGarden(rt) {
    const left = 115;
    this._addText(left, 130, i18n.t('home.gardenDesc'), { color: '#c9be9f', fontSize: '11px' });

    // Pemilih Bibit
    const seeds = Object.values(GARDEN_SEEDS);
    seeds.forEach((s, idx) => {
      const label = `${i18n.t(s.nameKey)} (${s.costKeping}K)`;
      this._addBtn(
        left + 86 + idx * 182,
        164,
        174,
        26,
        this.selectedSeedId === s.id ? `▸ ${label}` : label,
        () => {
          this.selectedSeedId = s.id;
          this._renderBody();
        },
        '10px',
      );
    });

    // Grid dinamis: 3x2 (Lv 1-2: 6 petak) atau 4x2 (Lv 3: 8 petak!)
    const maxPlots = rt.homeLifeSystem.getMaxGardenPlots();
    const cols = maxPlots > 6 ? 4 : 3;
    const cardW = cols === 4 ? 174 : 226;
    const stepX = cols === 4 ? 184 : 245;
    const startPlotX = cols === 4 ? 204 : 235;
    const barW = cardW - 26;

    for (let i = 0; i < maxPlots; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = startPlotX + col * stepX;
      const cy = 248 + row * 124;
      const st = rt.homeLifeSystem.getPlotStatus(i);

      const box = this.scene.add.rectangle(cx, cy, cardW, 106, 0x182624, 0.94);
      box.setStrokeStyle(
        2,
        st.state === 'ready' ? PALETTE.TROPICAL_SUN : st.state === 'growing' ? PALETTE.DAYA_CYAN : 0x455956,
      );
      this.contentGroup.add(box);

      const textLeft = cx - cardW / 2 + 10;
      this._addText(textLeft, cy - 42, i18n.t('home.plotLabel', { num: i + 1 }), {
        bold: true,
        color: '#f4c96b',
        fontSize: '11px',
      });

      if (st.state === 'empty') {
        this._addText(textLeft, cy - 18, i18n.t('home.plotEmpty'), {
          color: '#c9be9f',
          fontSize: '10px',
          wrap: cardW - 18,
        });
        this._addBtn(cx, cy + 26, Math.min(144, cardW - 22), 26, i18n.t('home.plantBtn'), () => {
          const res = rt.homeLifeSystem.plantSeed(i, this.selectedSeedId, rt.economy);
          if (!res.ok) {
            eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(`home.errors.${res.reason}`), duration: 2000 });
          } else {
            gameState.persistRuntime();
          }
          this._renderBody();
        }, '10px');
      } else if (st.state === 'growing') {
        this._addText(textLeft, cy - 18, i18n.t(st.seed.nameKey), { color: '#8fd14f', fontSize: '10px' });
        this._addText(
          textLeft,
          cy + 2,
          `${i18n.t('home.remaining')}: ${formatMsShort(st.remainingMs)}`,
          { color: '#c9be9f', fontSize: '10px' },
        );
        const barBg = this.scene.add.rectangle(cx, cy + 30, barW, 10, 0x0f1a19);
        const fillW = Math.max(4, Math.round(barW * st.progress));
        const barFill = this.scene.add.rectangle(cx - barW / 2 + fillW / 2, cy + 30, fillW, 8, PALETTE.DAYA_CYAN);
        this.contentGroup.add([barBg, barFill]);
      } else {
        this._addText(textLeft, cy - 18, `${i18n.t(st.seed.nameKey)} — ${i18n.t('home.readyLabel')}`, {
          color: '#f4c96b',
          bold: true,
          fontSize: '10px',
          wrap: cardW - 18,
        });
        this._addBtn(cx, cy + 26, Math.min(144, cardW - 22), 26, i18n.t('home.harvestBtn'), () => {
          const res = rt.homeLifeSystem.harvestPlot(i, rt.inventory);
          if (res.ok) {
            const def = getAnyItemDef(res.itemId);
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t('home.harvestedToast', {
                qty: res.qty,
                item: def ? i18n.t(def.nameKey) : res.itemId,
              }),
              duration: 2200,
            });
            gameState.persistRuntime();
          } else {
            eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(`home.errors.${res.reason}`), duration: 2000 });
          }
          this._renderBody();
        }, '10px');
      }
    }
  }

  // --- 4. MEJA OLAH MATERIAL (2 SLOT TIMESTAMP) ---
  _renderProcessing(rt) {
    const left = 115;
    this._addText(left, 130, i18n.t('home.processingDesc'), { color: '#c9be9f', fontSize: '11px' });

    // Slot Aktif Dinamis (2 slot Lv.1, 3 slot Lv.2, 4 slot Lv.3!)
    const maxSlots = rt.homeLifeSystem.getMaxProcessingSlots();
    const totalW = 730;
    const gap = 10;
    const cardW = Math.floor((totalW - gap * (maxSlots - 1)) / maxSlots);
    const leftEdge = 115;

    for (let s = 0; s < maxSlots; s += 1) {
      const sx = leftEdge + cardW / 2 + s * (cardW + gap);
      const sy = 205;
      const st = rt.homeLifeSystem.getProcessingStatus(s);

      const card = this.scene.add.rectangle(sx, sy, cardW, 96, 0x182624, 0.94);
      card.setStrokeStyle(2, st.state === 'completed' ? PALETTE.TROPICAL_SUN : 0x455956);
      this.contentGroup.add(card);

      const tLeft = sx - cardW / 2 + 10;
      const barW = cardW - 22;
      this._addText(tLeft, sy - 38, i18n.t('home.procSlotLabel', { num: s + 1 }), {
        bold: true,
        color: '#f4c96b',
        fontSize: '11px',
      });

      if (st.state === 'idle') {
        this._addText(tLeft, sy - 10, i18n.t('home.procIdle'), {
          color: '#c9be9f',
          fontSize: '10px',
          wrap: cardW - 18,
        });
      } else if (st.state === 'producing') {
        this._addText(tLeft, sy - 14, i18n.t(st.recipe.nameKey), { color: '#4de1c1', fontSize: '10px' });
        this._addText(
          tLeft,
          sy + 6,
          `${i18n.t('home.remaining')}: ${formatMsShort(st.remainingMs)}`,
          { color: '#c9be9f', fontSize: '10px' },
        );
        const barBg = this.scene.add.rectangle(sx, sy + 32, barW, 10, 0x0f1a19);
        const fillW = Math.max(4, Math.round(barW * st.progress));
        const barFill = this.scene.add.rectangle(sx - barW / 2 + fillW / 2, sy + 32, fillW, 8, PALETTE.DAYA_CYAN);
        this.contentGroup.add([barBg, barFill]);
      } else {
        this._addText(tLeft, sy - 14, `${i18n.t(st.recipe.nameKey)} — ${i18n.t('home.readyLabel')}`, {
          color: '#f4c96b',
          bold: true,
          fontSize: '10px',
          wrap: cardW - 18,
        });
        this._addBtn(sx, sy + 24, Math.min(138, cardW - 18), 26, i18n.t('home.claimBtn'), () => {
          const res = rt.homeLifeSystem.claimProcessing(s, rt.inventory);
          if (res.ok) {
            const def = getAnyItemDef(res.itemId);
            eventBus.emit(EVENTS.UI_TOAST, {
              message: i18n.t('home.claimedToast', {
                qty: res.qty,
                item: def ? i18n.t(def.nameKey) : res.itemId,
              }),
              duration: 2200,
            });
            gameState.persistRuntime();
          } else {
            eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(`home.errors.${res.reason}`), duration: 2200 });
          }
          this._renderBody();
        }, '10px');
      }
    }

    // Daftar Resep Olah untuk Memulai pada Slot Kosong
    let ry = 278;
    const speedMult = rt.homeLifeSystem.getSpeedMultiplier();
    for (const r of Object.values(PROCESSING_RECIPES)) {
      const ingStr = r.ingredients
        .map((i) => {
          const def = getAnyItemDef(i.itemId);
          return `${def ? i18n.t(def.nameKey) : i.itemId} ${rt.inventory.countItem(i.itemId)}/${i.qty}`;
        })
        .join(' + ');
      const effDur = Math.round(r.durationMs / speedMult);
      this._addText(left, ry + 4, `${i18n.t(r.nameKey)} ×${r.resultQty} (${formatMsShort(effDur)})`, {
        bold: true,
        color: '#f3ead3',
        fontSize: '12px',
      });
      this._addText(left, ry + 20, ingStr, { color: '#c9be9f', fontSize: '10px' });

      this._addBtn(765, ry + 14, 146, 26, i18n.t('home.startProcBtn'), () => {
        const freeSlot = rt.homeLifeSystem.processingJobs
          .slice(0, maxSlots)
          .findIndex((j) => !j.recipeId);
        if (freeSlot < 0) {
          eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('home.errors.slot_busy'), duration: 2000 });
          return;
        }
        const res = rt.homeLifeSystem.startProcessing(freeSlot, r.id, rt.inventory);
        if (res.ok) {
          gameState.persistRuntime();
          eventBus.emit(EVENTS.UI_TOAST, {
            message: i18n.t('home.procStartedToast', { item: i18n.t(r.nameKey) }),
            duration: 2200,
          });
        } else {
          eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(`home.errors.${res.reason}`), duration: 2000 });
        }
        this._renderBody();
      }, '10px');
      ry += 48;
    }
  }

  // --- 5. ISTIRAHAT & ATUR WAKTU ---
  _renderRest(rt) {
    const cx = VIEWPORT.WIDTH / 2;
    this._addText(cx, 155, i18n.t('home.restDesc'), {
      color: '#f3ead3',
      fontSize: '13px',
      originX: 0.5,
      wrap: 620,
    });

    const periods = [
      { key: 'morning', mins: 7 * 60 },
      { key: 'noon', mins: 12 * 60 },
      { key: 'evening', mins: 17 * 60 },
      { key: 'night', mins: 21 * 60 },
    ];
    periods.forEach((p, idx) => {
      this._addBtn(
        220 + idx * 173,
        245,
        158,
        42,
        `${i18n.t('home.restUntil')} ${i18n.t(`time.${p.key}`)}`,
        () => {
          rt.player?.stats?.restoreAll();
          const restBuff = rt.homeLifeSystem?.getRestBuff();
          if (restBuff) {
            rt.player?.stats?.applyConsumableEffect({ buff: restBuff });
          }
          if (rt.dayNightWeather) {
            rt.dayNightWeather.setMinutesOfDay(p.mins);
          }
          gameState.persistRuntime();
          eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
          eventBus.emit(EVENTS.UI_TOAST, {
            message: restBuff
              ? i18n.t('home.restedWithBuffToast', { period: i18n.t(`time.${p.key}`) })
              : i18n.t('home.restedToast', { period: i18n.t(`time.${p.key}`) }),
            duration: 2800,
          });
          this.close();
        },
        '11px',
      );
    });
  }

  // --- 6. DEKORASI GRID INTERIOR ---
  _renderDecor(rt) {
    const left = 115;
    this._addText(left, 128, i18n.t('home.decorDesc'), { color: '#c9be9f', fontSize: '11px' });

    // Daftar 6 furnitur di kiri
    const furns = Object.values(HOME_FURNITURE_DB);
    furns.forEach((f, idx) => {
      const fy = 164 + idx * 42;
      const costLabel = f.costKeping > 0 ? `${f.costKeping}K` : i18n.t('home.freeLabel');
      const label = `${i18n.t(f.nameKey)} (${costLabel})`;
      this._addBtn(
        228,
        fy,
        226,
        32,
        this.selectedFurnitureId === f.id ? `▸ ${label}` : label,
        () => {
          this.selectedFurnitureId = f.id;
          this._renderBody();
        },
        '10px',
      );
    });

    // Grid interaktif 12x5 di kanan (x: 7..18, y: 5..9)
    const b = HOME_DECOR_GRID_BOUNDS;
    const cellSize = 36;
    const originX = 395;
    const originY = 178;

    for (let gy = b.minY; gy <= b.maxY; gy += 1) {
      for (let gx = b.minX; gx <= b.maxX; gx += 1) {
        const px = originX + (gx - b.minX) * cellSize;
        const py = originY + (gy - b.minY) * cellSize;
        const blocked = b.blockedTiles.includes(`${gx},${gy}`);
        const placed = rt.homeLifeSystem.furniture.find((f) => f.gx === gx && f.gy === gy);

        const color = blocked ? 0x3b2424 : placed ? 0x2a5449 : 0x1d2b28;
        const cell = this.scene.add.rectangle(px, py, cellSize - 3, cellSize - 3, color, 0.95);
        cell.setStrokeStyle(1, placed ? PALETTE.TROPICAL_SUN : 0x526b66);

        if (!blocked) {
          cell.setInteractive({ useHandCursor: true });
          cell.on('pointerdown', () => {
            if (placed) {
              rt.homeLifeSystem.removeFurnitureAt(gx, gy);
              eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t('home.furnRemoved'), duration: 1500 });
            } else {
              const res = rt.homeLifeSystem.placeFurniture(this.selectedFurnitureId, gx, gy, rt.economy);
              if (!res.ok) {
                eventBus.emit(EVENTS.UI_TOAST, { message: i18n.t(`home.errors.${res.reason}`), duration: 1800 });
              }
            }
            gameState.persistRuntime();
            this._renderBody();
          });
        }
        this.contentGroup.add(cell);

        if (placed) {
          const def = HOME_FURNITURE_DB[placed.furnitureId];
          if (def && this.scene.textures.exists(def.textureKey)) {
            const ic = this.scene.add.image(px, py, def.textureKey).setScale(1.6);
            this.contentGroup.add(ic);
          }
        } else if (blocked) {
          this._addText(px, py, '×', { originX: 0.5, originY: 0.5, color: '#8f4d4d', fontSize: '12px' });
        }
      }
    }
    this._addText(378, 365, i18n.t('home.decorHint'), { color: '#c9be9f', fontSize: '10px' });
  }

  // --- 7. PAJANGAN RELIK & TROFI BOSS ---
  _renderShowcase(rt) {
    const left = 115;
    this._addText(left, 130, i18n.t('home.showcaseDesc'), { color: '#c9be9f', fontSize: '11px' });

    const entries = rt.homeLifeSystem.getShowcaseEntries(rt.inventory, rt.equipment);
    entries.forEach((entry, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 295 + col * 370;
      const cy = 200 + row * 94;

      const card = this.scene.add.rectangle(cx, cy, 345, 84, 0x182624, 0.94);
      card.setStrokeStyle(2, entry.unlocked ? entry.color : 0x3b4a48);
      this.contentGroup.add(card);

      const badge = this.scene.add.rectangle(cx - 135, cy, 36, 36, 0x0f1a19, 0.95);
      badge.setStrokeStyle(2, entry.unlocked ? entry.color : 0x455956);
      this.contentGroup.add(badge);

      const iconG = this.scene.add.graphics();
      if (entry.unlocked) {
        const relicDef = entry.kind === 'relic' ? getAnyItemDef(entry.id) : null;
        if (relicDef) {
          drawItemIcon(iconG, cx - 135, cy, relicDef);
        } else {
          // Ikon Trofi Tanduk Maheswara Watu pixel-art
          const tx = cx - 135;
          const ty = cy;
          iconG.fillStyle(0xf4c96b, 1);
          iconG.fillRect(tx - 6, ty + 5, 12, 4);
          iconG.fillRect(tx - 4, ty - 2, 8, 7);
          iconG.fillStyle(0xf3ead3, 1);
          iconG.fillRect(tx - 11, ty - 7, 5, 4);
          iconG.fillRect(tx - 8, ty - 4, 4, 4);
          iconG.fillRect(tx + 6, ty - 7, 5, 4);
          iconG.fillRect(tx + 4, ty - 4, 4, 4);
          iconG.fillStyle(0x4de1c1, 1);
          iconG.fillRect(tx - 2, ty - 1, 4, 3);
        }
      } else {
        this._addText(cx - 135, cy, '?', { originX: 0.5, originY: 0.5, bold: true, color: '#5f6e6b', fontSize: '16px' });
      }
      this.contentGroup.add(iconG);

      this._addText(
        cx - 106,
        cy - 30,
        entry.unlocked ? i18n.t(entry.nameKey) : '???',
        { bold: true, color: entry.unlocked ? '#f4c96b' : '#7c8a87', fontSize: '12px' },
      );
      this._addText(
        cx - 106,
        cy - 12,
        entry.unlocked ? i18n.t(entry.descKey) : i18n.t('home.showcaseLocked'),
        { color: '#c9be9f', fontSize: '9px', wrap: 264 },
      );
      this._addText(
        cx - 106,
        cy + 22,
        entry.unlocked ? `★ ${i18n.t('home.showcaseDisplayed')}` : i18n.t('home.showcaseNotOwned'),
        { color: entry.unlocked ? '#4de1c1' : '#7c8a87', fontSize: '9px', bold: true },
      );
    });
  }

  // --- 8. UPGRADE RUMAH (LV 1 -> 2 -> 3) ---
  _renderUpgrade(rt) {
    const left = 115;
    const curLv = rt.homeLifeSystem.level;
    this._addText(left, 128, i18n.t('home.upgradeDesc'), { color: '#c9be9f', fontSize: '11px' });

    const tiers = [HOME_UPGRADE_TIERS[1], HOME_UPGRADE_TIERS[2], HOME_UPGRADE_TIERS[3]];
    tiers.forEach((tier, idx) => {
      const y = 158 + idx * 96;
      const isOwned = curLv >= tier.level;
      const isNext = curLv + 1 === tier.level;
      const borderColor = isOwned
        ? PALETTE.DAYA_CYAN
        : isNext
          ? PALETTE.TROPICAL_SUN
          : 0x455956;

      const card = this.scene.add.rectangle(480, y + 40, 730, 84, 0x182624, 0.94);
      card.setStrokeStyle(2, borderColor);
      this.contentGroup.add(card);

      const statusTag = isOwned
        ? `★ ${i18n.t('home.upgradeOwned')}`
        : isNext
          ? i18n.t('home.upgradeAvailable')
          : i18n.t('home.upgradeLocked');

      this._addText(left + 12, y + 8, `Lv.${tier.level} — ${i18n.t(tier.nameKey)}`, {
        bold: true,
        color: isOwned ? '#4de1c1' : '#f4c96b',
        fontSize: '13px',
      });
      this._addText(left + 12, y + 26, i18n.t(tier.descKey), {
        color: '#f3ead3',
        fontSize: '10px',
        wrap: 520,
      });
      this._addText(left + 12, y + 43, `✦ ${i18n.t(tier.perkKey)}`, {
        color: '#8fd14f',
        fontSize: '10px',
      });

      if (tier.cost && !isOwned) {
        const parts = [`${tier.cost.keping} ${i18n.t('currencies.keping')}`];
        if (tier.cost.serpihanDaya > 0) {
          parts.push(`${tier.cost.serpihanDaya} ${i18n.t('currencies.serpihan_daya')}`);
        }
        for (const req of tier.cost.items || []) {
          const def = getAnyItemDef(req.itemId);
          const have = rt.inventory.countItem(req.itemId);
          parts.push(`${def ? i18n.t(def.nameKey) : req.itemId} ${have}/${req.qty}`);
        }
        this._addText(left + 12, y + 60, `${i18n.t('home.upgradeCostLabel')}: ${parts.join('  •  ')}`, {
          color: '#f4c96b',
          fontSize: '10px',
        });
      }

      if (isNext) {
        const check = rt.homeLifeSystem.canUpgrade(rt.inventory, rt.economy);
        this._addBtn(
          762,
          y + 40,
          144,
          34,
          i18n.t('home.upgradeBtn'),
          () => {
            const res = rt.homeLifeSystem.upgradeHome(rt.inventory, rt.economy);
            if (res.ok) {
              gameState.persistRuntime();
              eventBus.emit(EVENTS.UI_TOAST, {
                message: i18n.t('home.upgradedToast', {
                  tier: i18n.t(res.tier.nameKey),
                  level: res.level,
                }),
                duration: 3200,
              });
            } else {
              eventBus.emit(EVENTS.UI_TOAST, {
                message: i18n.t(`home.errors.${res.reason}`),
                tone: 'danger',
                duration: 2200,
              });
            }
            this._renderBody();
          },
          '11px',
        );
        if (!check.ok) {
          this._addText(762, y + 66, statusTag, {
            originX: 0.5,
            color: '#c9be9f',
            fontSize: '9px',
          });
        }
      } else {
        this._addText(762, y + 40, statusTag, {
          originX: 0.5,
          originY: 0.5,
          bold: true,
          color: isOwned ? '#4de1c1' : '#7c8a87',
          fontSize: '11px',
        });
      }
    });
  }

  destroy() {
    for (const unsub of this._unsubs) unsub();
    this._unsubs = [];
    if (this.root && this.root.scene) this.root.destroy();
  }
}
