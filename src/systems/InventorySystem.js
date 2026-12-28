import { BALANCE_CONFIG } from '../config/balanceConfig.js';
import { EVENTS, ITEM_CATEGORIES } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { getAnyItemDef } from '../data/itemRegistry.js';

let uidCounter = 1;
export function createEquipmentUid(itemId) {
  uidCounter += 1;
  return `eq_${itemId}_${Date.now().toString(36)}_${uidCounter}`;
}

/**
 * InventorySystem (Keputusan #11):
 * - 4 Tab: Equipment (stack 1), Consumable (stack 20), Material (stack 99), Key Item (terpisah/0 beban)
 * - Kapasitas awal 24 slot, dapat diperluas (+6 slot) hingga 60 slot
 * - 4 Slot Quick-Use HUD (1-4)
 * - Proteksi Tas Penuh via Pending Rewards
 */
export class InventorySystem {
  constructor(initialData = null) {
    this.capacity = Math.min(
      BALANCE_CONFIG.INVENTORY.MAX_SLOTS,
      Math.max(BALANCE_CONFIG.INVENTORY.INITIAL_SLOTS, initialData?.capacity ?? BALANCE_CONFIG.INVENTORY.INITIAL_SLOTS),
    );
    this.items = Array.isArray(initialData?.items)
      ? initialData.items.map((it) => ({ ...it }))
      : [];
    this.keyItems = Array.isArray(initialData?.keyItems)
      ? initialData.keyItems.map((it) => ({ ...it }))
      : [];
    this.quickUse = Array.isArray(initialData?.quickUse)
      ? [0, 1, 2, 3].map((i) => initialData.quickUse[i] || null)
      : [null, null, null, null];
    this.pendingRewards = Array.isArray(initialData?.pendingRewards)
      ? initialData.pendingRewards.map((it) => ({ ...it }))
      : [];
    this.storageChest = Array.isArray(initialData?.storageChest)
      ? initialData.storageChest.map((it) => ({ ...it }))
      : [];
  }

  getUsedSlots() {
    return this.items.length;
  }

  getFreeSlots() {
    return Math.max(0, this.capacity - this.items.length);
  }

  getNextBagExpansionCost() {
    if (this.capacity >= BALANCE_CONFIG.INVENTORY.MAX_SLOTS) return null;
    const step = Math.floor((this.capacity - BALANCE_CONFIG.INVENTORY.INITIAL_SLOTS) / 6);
    return 40 + step * 35;
  }

  expandBag(economySystem) {
    const cost = this.getNextBagExpansionCost();
    if (cost === null) return { ok: false, reason: 'maxed' };
    if (!economySystem.spendKeping(cost)) return { ok: false, reason: 'no_keping', cost };

    this.capacity = Math.min(BALANCE_CONFIG.INVENTORY.MAX_SLOTS, this.capacity + 6);
    this._emit();
    return { ok: true, capacity: this.capacity, cost };
  }

  canFit(itemId, qty = 1) {
    const def = getAnyItemDef(itemId);
    if (!def || qty <= 0) return false;
    if (def.category === ITEM_CATEGORIES.KEY_ITEM) return true;

    const stackLimit = BALANCE_CONFIG.INVENTORY.STACK_LIMITS[def.category] ?? 1;
    if (def.category === ITEM_CATEGORIES.EQUIPMENT || stackLimit === 1) {
      return this.getFreeSlots() >= qty;
    }

    let remaining = qty;
    for (const entry of this.items) {
      if (entry.itemId === itemId && entry.qty < stackLimit) {
        remaining -= stackLimit - entry.qty;
        if (remaining <= 0) return true;
      }
    }
    const neededSlots = Math.ceil(remaining / stackLimit);
    return this.getFreeSlots() >= neededSlots;
  }

  /**
   * Tambahkan item ke inventory. Jika tas penuh dan `allowPending` aktif,
   * sisa item diamankan ke `pendingRewards` sehingga hadiah tidak pernah hilang.
   */
  addItem(itemId, qty = 1, { forgeLevel = 0, uid = null, allowPending = true, silent = false } = {}) {
    const def = getAnyItemDef(itemId);
    if (!def || qty <= 0) return { ok: false, added: 0, pending: 0 };

    if (def.category === ITEM_CATEGORIES.KEY_ITEM) {
      const existing = this.keyItems.find((k) => k.itemId === itemId);
      if (existing) {
        existing.qty += qty;
      } else {
        this.keyItems.push({ itemId, qty });
      }
      this._emit();
      if (!silent) eventBus.emit(EVENTS.ITEM_ACQUIRED, { itemId, qty, pending: 0 });
      return { ok: true, added: qty, pending: 0 };
    }

    const stackLimit = BALANCE_CONFIG.INVENTORY.STACK_LIMITS[def.category] ?? 1;
    let remaining = qty;
    let added = 0;

    if (def.category === ITEM_CATEGORIES.EQUIPMENT || stackLimit === 1) {
      while (remaining > 0 && this.getFreeSlots() > 0) {
        this.items.push({
          uid: uid && added === 0 ? uid : createEquipmentUid(itemId),
          itemId,
          qty: 1,
          forgeLevel: Math.max(0, Math.min(BALANCE_CONFIG.EQUIPMENT.MAX_FORGE_LEVEL, forgeLevel)),
        });
        remaining -= 1;
        added += 1;
      }
    } else {
      // Isi stack yang sudah ada terlebih dahulu
      for (const entry of this.items) {
        if (remaining <= 0) break;
        if (entry.itemId === itemId && entry.qty < stackLimit) {
          const take = Math.min(remaining, stackLimit - entry.qty);
          entry.qty += take;
          remaining -= take;
          added += take;
        }
      }
      // Buat stack baru selama slot tersedia
      while (remaining > 0 && this.getFreeSlots() > 0) {
        const take = Math.min(remaining, stackLimit);
        this.items.push({ itemId, qty: take });
        remaining -= take;
        added += take;
      }
    }

    let pending = 0;
    if (remaining > 0 && allowPending) {
      this.pendingRewards.push({ itemId, qty: remaining, forgeLevel });
      pending = remaining;
      remaining = 0;
    }

    if (added > 0 || pending > 0) {
      this._emit();
      if (!silent) eventBus.emit(EVENTS.ITEM_ACQUIRED, { itemId, qty: added, pending });
    }

    return { ok: added > 0 || pending > 0, added, pending };
  }

  claimPendingRewards() {
    if (this.pendingRewards.length === 0) return { claimed: 0, remaining: 0 };
    let claimed = 0;
    const stillPending = [];

    for (const reward of this.pendingRewards) {
      const res = this.addItem(reward.itemId, reward.qty, {
        forgeLevel: reward.forgeLevel || 0,
        allowPending: false,
        silent: true,
      });
      claimed += res.added;
      const leftover = reward.qty - res.added;
      if (leftover > 0) {
        stillPending.push({ ...reward, qty: leftover });
      }
    }

    this.pendingRewards = stillPending;
    this._emit();
    return { claimed, remaining: stillPending.length };
  }

  countItem(itemId) {
    const def = getAnyItemDef(itemId);
    if (!def) return 0;
    if (def.category === ITEM_CATEGORIES.KEY_ITEM) {
      return this.keyItems.filter((k) => k.itemId === itemId).reduce((sum, k) => sum + k.qty, 0);
    }
    return this.items.filter((it) => it.itemId === itemId).reduce((sum, it) => sum + (it.qty ?? 1), 0);
  }

  removeItem(itemId, qty = 1) {
    if (qty <= 0 || this.countItem(itemId) < qty) return false;
    let remaining = qty;

    for (let i = this.items.length - 1; i >= 0 && remaining > 0; i -= 1) {
      const entry = this.items[i];
      if (entry.itemId !== itemId) continue;
      const take = Math.min(remaining, entry.qty ?? 1);
      entry.qty = (entry.qty ?? 1) - take;
      remaining -= take;
      if (entry.qty <= 0) {
        this.items.splice(i, 1);
      }
    }

    this._emit();
    return true;
  }

  getEquipmentByUid(uid) {
    return this.items.find((it) => it.uid === uid) || null;
  }

  removeEquipmentByUid(uid) {
    const idx = this.items.findIndex((it) => it.uid === uid);
    if (idx === -1) return null;
    const [removed] = this.items.splice(idx, 1);
    this._emit();
    return removed;
  }

  getItemsByCategory(category) {
    if (category === ITEM_CATEGORIES.KEY_ITEM) {
      return this.keyItems.map((entry) => ({
        ...entry,
        def: getAnyItemDef(entry.itemId),
      }));
    }
    return this.items
      .map((entry) => ({ ...entry, def: getAnyItemDef(entry.itemId) }))
      .filter((entry) => entry.def && entry.def.category === category);
  }

  assignQuickSlot(slotIndex, itemId) {
    if (slotIndex < 0 || slotIndex >= BALANCE_CONFIG.INVENTORY.QUICK_USE_SLOTS) return false;
    const def = getAnyItemDef(itemId);
    if (!def || def.category !== ITEM_CATEGORIES.CONSUMABLE) return false;

    // Hindari duplikasi item yang sama di 2 quick slot
    for (let i = 0; i < this.quickUse.length; i += 1) {
      if (this.quickUse[i] === itemId) this.quickUse[i] = null;
    }
    this.quickUse[slotIndex] = itemId;
    this._emit();
    return true;
  }

  getQuickSlotItem(slotIndex) {
    const itemId = this.quickUse[slotIndex];
    if (!itemId) return null;
    const qty = this.countItem(itemId);
    return {
      itemId,
      qty,
      def: getAnyItemDef(itemId),
    };
  }

  serialize() {
    return {
      capacity: this.capacity,
      items: this.items.map((it) => ({ ...it })),
      keyItems: this.keyItems.map((it) => ({ ...it })),
      quickUse: [...this.quickUse],
      pendingRewards: this.pendingRewards.map((it) => ({ ...it })),
      storageChest: this.storageChest.map((it) => ({ ...it })),
    };
  }

  _emit() {
    eventBus.emit(EVENTS.INVENTORY_UPDATED, this.serialize());
  }
}
