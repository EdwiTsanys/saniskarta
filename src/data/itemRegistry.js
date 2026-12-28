import { getEquipmentDef } from './equipment.js';
import { getItemDef } from './items.js';

/**
 * Lookup terpadu seluruh item (Consumable, Material, Key Item, maupun Equipment 7 slot).
 */
export function getAnyItemDef(itemId) {
  return getEquipmentDef(itemId) || getItemDef(itemId) || null;
}
