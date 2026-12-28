import { BALANCE_CONFIG } from '../config/balanceConfig.js';
import { EQUIP_SLOTS, EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { getEquipmentDef } from '../data/equipment.js';
import { createEquipmentUid } from './InventorySystem.js';

function normalizeSlotEntry(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const def = getEquipmentDef(raw);
    if (!def) return null;
    return { uid: createEquipmentUid(raw), itemId: raw, forgeLevel: 0 };
  }
  if (typeof raw === 'object' && raw.itemId && getEquipmentDef(raw.itemId)) {
    return {
      uid: raw.uid || createEquipmentUid(raw.itemId),
      itemId: raw.itemId,
      forgeLevel: Math.max(0, Math.min(BALANCE_CONFIG.EQUIPMENT.MAX_FORGE_LEVEL, raw.forgeLevel ?? 0)),
    };
  }
  return null;
}

/**
 * EquipmentSystem: mengelola 7 slot perlengkapan (2 senjata, kepala, zirah, alas kaki, aksesori, relic),
 * tanpa durability, serta perhitungan bonus stat dengan skala tempa +1 s/d +5 (+15% per tingkat).
 */
export class EquipmentSystem {
  constructor(initialData = null) {
    this.slots = {};
    for (const slot of EQUIP_SLOTS) {
      this.slots[slot] = normalizeSlotEntry(initialData?.[slot]);
    }
  }

  getSlot(slotName) {
    return this.slots[slotName] || null;
  }

  getWeaponForSlotIndex(slotIndex) {
    const key = slotIndex === 1 ? 'weaponSecondary' : 'weaponPrimary';
    const entry = this.slots[key];
    if (!entry) return null;
    const def = getEquipmentDef(entry.itemId);
    if (!def?.weaponDef) return null;

    const forgeMult = 1 + (entry.forgeLevel || 0) * 0.15;
    return {
      ...def.weaponDef,
      forgeLevel: entry.forgeLevel || 0,
      damage: Math.round(def.weaponDef.damage * forgeMult),
      staggerPower: Math.round(def.weaponDef.staggerPower * (1 + (entry.forgeLevel || 0) * 0.08)),
    };
  }

  equipFromInventory(uid, inventorySystem, preferredWeaponSlot = 'weaponPrimary') {
    const bagEntry = inventorySystem.getEquipmentByUid(uid);
    if (!bagEntry) return { ok: false, reason: 'not_found' };

    const def = getEquipmentDef(bagEntry.itemId);
    if (!def) return { ok: false, reason: 'invalid_equipment' };

    const targetSlot = def.slot === 'weapon' ? preferredWeaponSlot : def.slot;
    if (!EQUIP_SLOTS.includes(targetSlot)) return { ok: false, reason: 'invalid_slot' };

    // Lepas item lama (tukar langsung dalam 1 slot yang dibebaskan)
    const removed = inventorySystem.removeEquipmentByUid(uid);
    if (!removed) return { ok: false, reason: 'remove_failed' };

    const previous = this.slots[targetSlot];
    this.slots[targetSlot] = {
      uid: removed.uid,
      itemId: removed.itemId,
      forgeLevel: removed.forgeLevel || 0,
    };

    if (previous) {
      inventorySystem.addItem(previous.itemId, 1, {
        uid: previous.uid,
        forgeLevel: previous.forgeLevel || 0,
        allowPending: true,
        silent: true,
      });
    }

    this._emit();
    return { ok: true, slot: targetSlot, equipped: this.slots[targetSlot], previous };
  }

  unequipSlot(slotName, inventorySystem) {
    const current = this.slots[slotName];
    if (!current) return { ok: false, reason: 'empty' };
    if (inventorySystem.getFreeSlots() <= 0) return { ok: false, reason: 'bag_full' };

    this.slots[slotName] = null;
    inventorySystem.addItem(current.itemId, 1, {
      uid: current.uid,
      forgeLevel: current.forgeLevel || 0,
      allowPending: false,
      silent: true,
    });

    this._emit();
    return { ok: true, unequipped: current };
  }

  /**
   * Menghitung total bonus stat dari 7 slot (tidak menghitung kedua senjata sekaligus untuk ATK —
   * hanya senjata aktif yang dipakai di Combat, sedangkan bonus armor/aksesoris/relic selalu aktif).
   */
  getComputedBonuses(activeWeaponSlotIndex = 0) {
    const totals = {
      atk: 0,
      def: 0,
      hp: 0,
      stamina: 0,
      daya: 0,
      crit: 0,
      speed: 0,
      str: 0,
      dayaRegenBonus: 0,
    };

    const activeWeaponKey = activeWeaponSlotIndex === 1 ? 'weaponSecondary' : 'weaponPrimary';

    for (const slotName of EQUIP_SLOTS) {
      if ((slotName === 'weaponPrimary' || slotName === 'weaponSecondary') && slotName !== activeWeaponKey) {
        continue;
      }
      const entry = this.slots[slotName];
      if (!entry) continue;
      const def = getEquipmentDef(entry.itemId);
      if (!def?.stats) continue;

      const forgeMult = 1 + (entry.forgeLevel || 0) * 0.15;
      if (def.stats.atk) totals.atk += Math.round(def.stats.atk * forgeMult);
      if (def.stats.def) totals.def += Math.round(def.stats.def * forgeMult);
      if (def.stats.hp) totals.hp += Math.round(def.stats.hp * forgeMult);
      if (def.stats.stamina) totals.stamina += Math.round(def.stats.stamina * forgeMult);
      if (def.stats.daya) totals.daya += Math.round(def.stats.daya * forgeMult);
      if (def.stats.crit) totals.crit += def.stats.crit;
      if (def.stats.speed) totals.speed += def.stats.speed;
      if (def.stats.str) totals.str += def.stats.str;
      if (def.stats.dayaRegenBonus) totals.dayaRegenBonus += def.stats.dayaRegenBonus;
    }

    return totals;
  }

  getEquippedHeadVisualColor() {
    const head = this.slots.head;
    if (!head) return null;
    return getEquipmentDef(head.itemId)?.visualColor || null;
  }

  getForgeableTargets(inventorySystem) {
    const targets = [];

    for (const slotName of EQUIP_SLOTS) {
      const entry = this.slots[slotName];
      if (!entry) continue;
      const def = getEquipmentDef(entry.itemId);
      if (def?.forgeable) {
        targets.push({
          source: 'equipped',
          slotName,
          uid: entry.uid,
          itemId: entry.itemId,
          forgeLevel: entry.forgeLevel || 0,
          def,
          ref: entry,
        });
      }
    }

    for (const bagEntry of inventorySystem.items) {
      const def = getEquipmentDef(bagEntry.itemId);
      if (def?.forgeable) {
        targets.push({
          source: 'bag',
          uid: bagEntry.uid,
          itemId: bagEntry.itemId,
          forgeLevel: bagEntry.forgeLevel || 0,
          def,
          ref: bagEntry,
        });
      }
    }

    return targets;
  }

  serialize() {
    const out = {};
    for (const slot of EQUIP_SLOTS) {
      out[slot] = this.slots[slot] ? { ...this.slots[slot] } : null;
    }
    return out;
  }

  _emit() {
    eventBus.emit(EVENTS.EQUIPMENT_UPDATED, this.serialize());
  }
}
