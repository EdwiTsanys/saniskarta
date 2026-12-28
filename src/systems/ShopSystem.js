import { EVENTS, ITEM_CATEGORIES } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { getAnyItemDef } from '../data/itemRegistry.js';
import { getShopEntry } from '../data/shop.js';

/**
 * ShopSystem (Tahap #5 — Warung Desa):
 * Menangani pembelian dan penjualan item secara aman tanpa merusak data tas atau mata uang.
 */
export class ShopSystem {
  buyItem(entryId, inventory, economy) {
    const entry = getShopEntry(entryId);
    if (!entry || !inventory || !economy) {
      return { ok: false, reason: 'invalid' };
    }
    const def = getAnyItemDef(entry.itemId);
    if (!def) return { ok: false, reason: 'invalid' };

    const costKeping = entry.costKeping || 0;
    const costSerpihan = entry.costSerpihan || 0;

    if (costKeping > 0 && !economy.hasKeping(costKeping)) {
      return { ok: false, reason: 'not_enough_keping' };
    }
    if (costSerpihan > 0 && !economy.hasSerpihanDaya(costSerpihan)) {
      return { ok: false, reason: 'not_enough_serpihan' };
    }
    if (!inventory.canFit(entry.itemId, entry.qty)) {
      return { ok: false, reason: 'inventory_full' };
    }

    if (costKeping > 0) economy.spendKeping(costKeping);
    if (costSerpihan > 0) economy.spendSerpihanDaya(costSerpihan);
    inventory.addItem(entry.itemId, entry.qty, { allowPending: false });

    eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
    eventBus.emit(EVENTS.SHOP_TRANSACTION, {
      action: 'buy',
      itemId: entry.itemId,
      qty: entry.qty,
      costKeping,
      costSerpihan,
    });
    return { ok: true, itemId: entry.itemId, qty: entry.qty, costKeping, costSerpihan };
  }

  getSellPrice(itemId) {
    const def = getAnyItemDef(itemId);
    if (!def || def.category === ITEM_CATEGORIES.KEY_ITEM) return 0;
    return Math.max(1, Math.floor(def.sellPrice ?? 5));
  }

  getSellableBagItems(inventory) {
    if (!inventory) return [];
    const list = [];
    inventory.items.forEach((slot, bagIndex) => {
      const def = getAnyItemDef(slot.itemId);
      if (!def || def.category === ITEM_CATEGORIES.KEY_ITEM) return;
      const unitPrice = this.getSellPrice(slot.itemId);
      if (unitPrice <= 0) return;
      list.push({
        bagIndex,
        itemId: slot.itemId,
        uid: slot.uid || null,
        qty: slot.qty || 1,
        forgeLevel: slot.forgeLevel || 0,
        unitPrice,
        def,
      });
    });
    return list;
  }

  sellBagIndex(bagIndex, qty, inventory, economy) {
    if (!inventory || !economy || bagIndex < 0 || bagIndex >= inventory.items.length) {
      return { ok: false, reason: 'invalid' };
    }
    const slot = inventory.items[bagIndex];
    if (!slot) return { ok: false, reason: 'invalid' };

    const unitPrice = this.getSellPrice(slot.itemId);
    if (unitPrice <= 0) return { ok: false, reason: 'cannot_sell' };

    const sellQty = slot.uid ? 1 : Math.min(slot.qty || 1, Math.max(1, Math.floor(qty)));
    const totalGold = unitPrice * sellQty;

    if (slot.uid) {
      inventory.items.splice(bagIndex, 1);
      eventBus.emit(EVENTS.INVENTORY_UPDATED, inventory.serialize());
    } else {
      inventory.removeItem(slot.itemId, sellQty);
    }

    economy.addKeping(totalGold);
    eventBus.emit(EVENTS.SFX_PLAY, { type: 'chime' });
    eventBus.emit(EVENTS.SHOP_TRANSACTION, {
      action: 'sell',
      itemId: slot.itemId,
      qty: sellQty,
      earnedKeping: totalGold,
    });
    return { ok: true, itemId: slot.itemId, qty: sellQty, earnedKeping: totalGold };
  }
}

export const shopSystem = new ShopSystem();
