import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { timeManager } from '../core/TimeManager.js';
import {
  COOKING_RECIPES,
  GARDEN_SEEDS,
  HOME_DECOR_GRID_BOUNDS,
  HOME_FURNITURE_DB,
  HOME_UPGRADE_TIERS,
  MAX_GARDEN_PLOT_COUNT,
  MAX_HOME_LEVEL,
  MAX_PROCESSING_SLOT_COUNT,
  PROCESSING_RECIPES,
  TROPHY_DISPLAY_LIST,
} from '../data/lifeActivities.js';

/**
 * HomeLifeSystem (Fase 8):
 * Mengelola seluruh logika Rumah Pribadi & Aktivitas Santai secara terpisah dari UI:
 * - Masak & Jamu Nusantara
 * - Kebun Herbal (6 petak berbasis timestamp — berjalan saat offline/eksplorasi)
 * - Processing Material (2 slot berbasis timestamp — aman terhadap tas penuh)
 * - Storage Chest (menggunakan inventory.storageChest yang sudah tersedia)
 * - Penempatan Furnitur Berbasis Grid (validasi batas & anti-tumpuk)
 * - Pajangan Relik & Trofi Boss
 */
export class HomeLifeSystem {
  constructor(initialHomeData = null) {
    const raw = initialHomeData || {};
    this.level = Math.max(1, Math.min(MAX_HOME_LEVEL, Math.floor(raw.level || 1)));
    this.furniture = Array.isArray(raw.furniture)
      ? raw.furniture.map((f) => ({ ...f }))
      : [];
    this.trophies = Array.isArray(raw.trophies) ? [...raw.trophies] : [];

    // Petak kebun herbal (hingga 8 petak di Lv.3)
    const savedPlots = Array.isArray(raw.gardenPlots) ? raw.gardenPlots : [];
    this.gardenPlots = Array.from({ length: MAX_GARDEN_PLOT_COUNT }, (_, idx) => {
      const p = savedPlots[idx];
      if (p && p.seedId && typeof p.plantedAt === 'number') {
        return { plotIndex: idx, seedId: p.seedId, plantedAt: p.plantedAt };
      }
      return { plotIndex: idx, seedId: null, plantedAt: null };
    });

    // Slot pengolahan material (hingga 4 slot di Lv.3)
    const savedJobs = Array.isArray(raw.processingJobs) ? raw.processingJobs : [];
    this.processingJobs = Array.from({ length: MAX_PROCESSING_SLOT_COUNT }, (_, idx) => {
      const j = savedJobs[idx];
      if (j && j.recipeId && typeof j.startedAt === 'number') {
        return { slotIndex: idx, recipeId: j.recipeId, startedAt: j.startedAt };
      }
      return { slotIndex: idx, recipeId: null, startedAt: null };
    });
  }

  getTierDef(level = this.level) {
    return HOME_UPGRADE_TIERS[level] || HOME_UPGRADE_TIERS[1];
  }

  getNextTierDef() {
    if (this.level >= MAX_HOME_LEVEL) return null;
    return HOME_UPGRADE_TIERS[this.level + 1] || null;
  }

  getMaxGardenPlots() {
    return this.getTierDef().maxGardenPlots;
  }

  getMaxProcessingSlots() {
    return this.getTierDef().maxProcessingSlots;
  }

  getSpeedMultiplier() {
    return this.getTierDef().speedMultiplier || 1.0;
  }

  getRestBuff() {
    return this.getTierDef().restBuff || null;
  }

  canUpgrade(inventory, economy) {
    const next = this.getNextTierDef();
    if (!next) return { ok: false, reason: 'max_level' };
    if (!inventory || !economy) return { ok: false, reason: 'invalid' };
    const c = next.cost;
    if (c.keping > 0 && !economy.hasKeping(c.keping)) {
      return { ok: false, reason: 'not_enough_keping', next };
    }
    if (c.serpihanDaya > 0 && !economy.hasSerpihanDaya(c.serpihanDaya)) {
      return { ok: false, reason: 'not_enough_serpihan', next };
    }
    for (const req of c.items || []) {
      if (inventory.countItem(req.itemId) < req.qty) {
        return { ok: false, reason: 'missing_ingredients', next };
      }
    }
    return { ok: true, next };
  }

  upgradeHome(inventory, economy) {
    const check = this.canUpgrade(inventory, economy);
    if (!check.ok) return check;
    const c = check.next.cost;
    if (c.keping > 0) economy.spendKeping(c.keping);
    if (c.serpihanDaya > 0) economy.spendSerpihanDaya(c.serpihanDaya);
    for (const req of c.items || []) {
      inventory.removeItem(req.itemId, req.qty);
    }
    this.level = check.next.level;
    eventBus.emit(EVENTS.SFX_PLAY, { type: 'fanfare' });
    eventBus.emit(EVENTS.HOME_UPGRADED, { level: this.level, tier: check.next });
    this._emitUpdated();
    return { ok: true, level: this.level, tier: check.next };
  }

  _emitUpdated() {
    eventBus.emit(EVENTS.HOME_UPDATED, this.serialize());
  }

  // ==================== 1. MASAK & JAMU ====================

  canCook(recipeId, inventory) {
    const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe || !inventory) return { ok: false, reason: 'invalid' };
    for (const ing of recipe.ingredients) {
      if (inventory.countItem(ing.itemId) < ing.qty) {
        return { ok: false, reason: 'missing_ingredients', recipe };
      }
    }
    return { ok: true, recipe };
  }

  cookRecipe(recipeId, inventory) {
    const check = this.canCook(recipeId, inventory);
    if (!check.ok) return check;

    const { recipe } = check;
    // Pastikan tidak kehilangan bahan jika tas penuh
    if (!inventory.canFit(recipe.resultItemId, recipe.resultQty)) {
      return { ok: false, reason: 'inventory_full', recipe };
    }

    for (const ing of recipe.ingredients) {
      inventory.removeItem(ing.itemId, ing.qty);
    }
    inventory.addItem(recipe.resultItemId, recipe.resultQty, { allowPending: false });

    eventBus.emit(EVENTS.COOKING_COMPLETED, {
      recipeId: recipe.id,
      resultItemId: recipe.resultItemId,
      resultQty: recipe.resultQty,
    });
    return { ok: true, recipe };
  }

  // ==================== 2. KEBUN HERBAL (TIMESTAMP) ====================

  getPlotStatus(plotIndex, now = timeManager.now()) {
    const plot = this.gardenPlots[plotIndex];
    if (!plot || !plot.seedId) {
      return { plotIndex, state: 'empty', progress: 0, remainingMs: 0, seed: null };
    }
    const seed = GARDEN_SEEDS[plot.seedId];
    if (!seed) {
      return { plotIndex, state: 'empty', progress: 0, remainingMs: 0, seed: null };
    }
    const speed = this.getSpeedMultiplier();
    const effDuration = Math.max(1000, Math.round(seed.durationMs / speed));
    const elapsed = timeManager.calculateElapsedMs(plot.plantedAt, now);
    const progress = Math.min(1, elapsed / effDuration);
    const remainingMs = Math.max(0, effDuration - elapsed);
    const state = progress >= 1 ? 'ready' : 'growing';
    return { plotIndex, state, progress, remainingMs, seed };
  }

  plantSeed(plotIndex, seedId, economy, now = timeManager.now()) {
    if (plotIndex < 0 || plotIndex >= this.getMaxGardenPlots()) return { ok: false, reason: 'locked_plot' };
    const plot = this.gardenPlots[plotIndex];
    const seed = GARDEN_SEEDS[seedId];
    if (!plot || !seed) return { ok: false, reason: 'invalid' };
    if (plot.seedId) return { ok: false, reason: 'occupied' };
    if (seed.costKeping > 0 && (!economy || !economy.spendKeping(seed.costKeping))) {
      return { ok: false, reason: 'not_enough_keping' };
    }

    plot.seedId = seed.id;
    plot.plantedAt = now;
    this._emitUpdated();
    return { ok: true, plot: { ...plot }, seed };
  }

  harvestPlot(plotIndex, inventory, now = timeManager.now()) {
    const status = this.getPlotStatus(plotIndex, now);
    if (status.state !== 'ready' || !status.seed) {
      return { ok: false, reason: 'not_ready' };
    }
    if (!inventory.canFit(status.seed.yieldItemId, status.seed.yieldQty)) {
      return { ok: false, reason: 'inventory_full' };
    }

    inventory.addItem(status.seed.yieldItemId, status.seed.yieldQty, { allowPending: false });
    this.gardenPlots[plotIndex] = { plotIndex, seedId: null, plantedAt: null };
    this._emitUpdated();
    return {
      ok: true,
      itemId: status.seed.yieldItemId,
      qty: status.seed.yieldQty,
    };
  }

  countReadyGardenPlots(now = timeManager.now()) {
    let n = 0;
    const max = this.getMaxGardenPlots();
    for (let i = 0; i < max; i += 1) {
      if (this.getPlotStatus(i, now).state === 'ready') n += 1;
    }
    return n;
  }

  // ==================== 3. PROCESSING MATERIAL (TIMESTAMP) ====================

  getProcessingStatus(slotIndex, now = timeManager.now()) {
    const job = this.processingJobs[slotIndex];
    if (!job || !job.recipeId) {
      return { slotIndex, state: 'idle', progress: 0, remainingMs: 0, recipe: null };
    }
    const recipe = PROCESSING_RECIPES[job.recipeId];
    if (!recipe) {
      return { slotIndex, state: 'idle', progress: 0, remainingMs: 0, recipe: null };
    }
    const speed = this.getSpeedMultiplier();
    const effDuration = Math.max(1000, Math.round(recipe.durationMs / speed));
    const elapsed = timeManager.calculateElapsedMs(job.startedAt, now);
    const progress = Math.min(1, elapsed / effDuration);
    const remainingMs = Math.max(0, effDuration - elapsed);
    const state = progress >= 1 ? 'completed' : 'producing';
    return { slotIndex, state, progress, remainingMs, recipe };
  }

  startProcessing(slotIndex, recipeId, inventory, now = timeManager.now()) {
    if (slotIndex < 0 || slotIndex >= this.getMaxProcessingSlots()) return { ok: false, reason: 'locked_slot' };
    const job = this.processingJobs[slotIndex];
    const recipe = PROCESSING_RECIPES[recipeId];
    if (!job || !recipe || !inventory) return { ok: false, reason: 'invalid' };
    if (job.recipeId) return { ok: false, reason: 'slot_busy' };

    for (const ing of recipe.ingredients) {
      if (inventory.countItem(ing.itemId) < ing.qty) {
        return { ok: false, reason: 'missing_ingredients' };
      }
    }
    for (const ing of recipe.ingredients) {
      inventory.removeItem(ing.itemId, ing.qty);
    }

    job.recipeId = recipe.id;
    job.startedAt = now;
    this._emitUpdated();
    return { ok: true, job: { ...job }, recipe };
  }

  claimProcessing(slotIndex, inventory, now = timeManager.now()) {
    const status = this.getProcessingStatus(slotIndex, now);
    if (status.state !== 'completed' || !status.recipe) {
      return { ok: false, reason: 'not_ready' };
    }
    if (!inventory.canFit(status.recipe.resultItemId, status.recipe.resultQty)) {
      // Jangan hilangkan hasil bila tas penuh!
      return { ok: false, reason: 'inventory_full' };
    }

    inventory.addItem(status.recipe.resultItemId, status.recipe.resultQty, { allowPending: false });
    this.processingJobs[slotIndex] = { slotIndex, recipeId: null, startedAt: null };
    this._emitUpdated();
    return {
      ok: true,
      itemId: status.recipe.resultItemId,
      qty: status.recipe.resultQty,
    };
  }

  countReadyProcessingJobs(now = timeManager.now()) {
    let n = 0;
    const max = this.getMaxProcessingSlots();
    for (let i = 0; i < max; i += 1) {
      if (this.getProcessingStatus(i, now).state === 'completed') n += 1;
    }
    return n;
  }

  // ==================== 4. STORAGE CHEST ====================

  depositToChest(itemId, qty, inventory) {
    if (!inventory || qty <= 0) return { ok: false, reason: 'invalid' };
    const existing = inventory.items.find((it) => it.itemId === itemId && !it.uid);
    if (!existing || existing.qty < qty) {
      return { ok: false, reason: 'not_found_or_equipment' };
    }
    inventory.removeItem(itemId, qty);
    const chestSlot = inventory.storageChest.find((c) => c.itemId === itemId && !c.uid);
    if (chestSlot) {
      chestSlot.qty += qty;
    } else {
      inventory.storageChest.push({ itemId, qty });
    }
    eventBus.emit(EVENTS.INVENTORY_UPDATED, inventory.serialize());
    return { ok: true, itemId, qty };
  }

  withdrawFromChest(chestIndex, qty, inventory) {
    if (!inventory || qty <= 0) return { ok: false, reason: 'invalid' };
    const entry = inventory.storageChest[chestIndex];
    if (!entry) return { ok: false, reason: 'not_found' };
    const takeQty = Math.min(entry.qty, qty);
    if (!inventory.canFit(entry.itemId, takeQty)) {
      return { ok: false, reason: 'inventory_full' };
    }
    inventory.addItem(entry.itemId, takeQty, { allowPending: false });
    entry.qty -= takeQty;
    if (entry.qty <= 0) {
      inventory.storageChest.splice(chestIndex, 1);
    }
    eventBus.emit(EVENTS.INVENTORY_UPDATED, inventory.serialize());
    return { ok: true, itemId: entry.itemId, qty: takeQty };
  }

  // ==================== 5. GRID FURNITURE PLACEMENT ====================

  canPlaceFurnitureAt(gx, gy) {
    const b = HOME_DECOR_GRID_BOUNDS;
    if (gx < b.minX || gx > b.maxX || gy < b.minY || gy > b.maxY) {
      return { ok: false, reason: 'out_of_bounds' };
    }
    if (b.blockedTiles.includes(`${gx},${gy}`)) {
      return { ok: false, reason: 'blocked_tile' };
    }
    if (this.furniture.some((f) => f.gx === gx && f.gy === gy)) {
      return { ok: false, reason: 'occupied' };
    }
    return { ok: true };
  }

  placeFurniture(furnitureId, gx, gy, economy = null) {
    const def = HOME_FURNITURE_DB[furnitureId];
    if (!def) return { ok: false, reason: 'invalid_furniture' };
    const posCheck = this.canPlaceFurnitureAt(gx, gy);
    if (!posCheck.ok) return posCheck;

    if (def.costKeping > 0) {
      if (!economy || !economy.spendKeping(def.costKeping)) {
        return { ok: false, reason: 'not_enough_keping' };
      }
    }

    const entry = { furnitureId: def.id, gx, gy };
    this.furniture.push(entry);
    this._emitUpdated();
    return { ok: true, entry };
  }

  removeFurnitureAt(gx, gy) {
    const idx = this.furniture.findIndex((f) => f.gx === gx && f.gy === gy);
    if (idx < 0) return { ok: false, reason: 'empty' };
    const [removed] = this.furniture.splice(idx, 1);
    this._emitUpdated();
    return { ok: true, removed };
  }

  // ==================== 6. PAJANGAN RELIK & TROFI BOSS ====================

  getShowcaseEntries(inventory = null, equipment = null) {
    return TROPHY_DISPLAY_LIST.map((entry) => {
      let unlocked = false;
      if (entry.kind === 'trophy') {
        unlocked = this.trophies.includes(entry.id);
      } else if (entry.kind === 'relic') {
        const inBag = inventory ? inventory.countItem(entry.id) > 0 : false;
        const equipped = equipment?.slots?.relic?.itemId === entry.id;
        unlocked = inBag || equipped;
      }
      return { ...entry, unlocked };
    });
  }

  addTrophy(trophyId) {
    if (!trophyId || this.trophies.includes(trophyId)) return false;
    this.trophies.push(trophyId);
    this._emitUpdated();
    return true;
  }

  serialize() {
    return {
      level: this.level,
      furniture: this.furniture.map((f) => ({ ...f })),
      trophies: [...this.trophies],
      gardenPlots: this.gardenPlots.map((p) => ({ ...p })),
      processingJobs: this.processingJobs.map((j) => ({ ...j })),
    };
  }
}
