import { ITEM_CATEGORIES, RARITIES } from '../config/constants.js';

/**
 * Database item non-equipment (Consumable, Material, Key Item & Lore).
 * Seluruh teks menggunakan kunci lokalisasi dan ID stabil.
 */
export const ITEM_DATABASE = {
  // --- CONSUMABLES (stack 20) ---
  jamu_kunyit: {
    id: 'jamu_kunyit',
    category: ITEM_CATEGORIES.CONSUMABLE,
    rarity: RARITIES.COMMON,
    nameKey: 'items.jamu_kunyit.name',
    descKey: 'items.jamu_kunyit.desc',
    iconColor: 0xf4c96b,
    sellPrice: 8,
    effect: { healHp: 40 },
  },
  teh_jahe: {
    id: 'teh_jahe',
    category: ITEM_CATEGORIES.CONSUMABLE,
    rarity: RARITIES.COMMON,
    nameKey: 'items.teh_jahe.name',
    descKey: 'items.teh_jahe.desc',
    iconColor: 0x8fd14f,
    sellPrice: 10,
    effect: { restoreStamina: 45, restoreDaya: 22 },
  },
  nasi_liwet: {
    id: 'nasi_liwet',
    category: ITEM_CATEGORIES.CONSUMABLE,
    rarity: RARITIES.UNCOMMON,
    nameKey: 'items.nasi_liwet.name',
    descKey: 'items.nasi_liwet.desc',
    iconColor: 0xf3ead3,
    sellPrice: 18,
    effect: { healHp: 70, clearStatuses: ['poison'] },
  },
  penawar_noda: {
    id: 'penawar_noda',
    category: ITEM_CATEGORIES.CONSUMABLE,
    rarity: RARITIES.RARE,
    nameKey: 'items.penawar_noda.name',
    descKey: 'items.penawar_noda.desc',
    iconColor: 0x4de1c1,
    sellPrice: 28,
    effect: { restoreDaya: 28, clearStatuses: ['noda', 'poison', 'burn'] },
  },

  // --- MATERIALS (stack 99) ---
  kayu_jati: {
    id: 'kayu_jati',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.COMMON,
    nameKey: 'items.kayu_jati.name',
    descKey: 'items.kayu_jati.desc',
    iconColor: 0x9c663b,
    sellPrice: 4,
  },
  bijih_besi: {
    id: 'bijih_besi',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.COMMON,
    nameKey: 'items.bijih_besi.name',
    descKey: 'items.bijih_besi.desc',
    iconColor: 0x96a8ad,
    sellPrice: 6,
  },
  taring_celeng: {
    id: 'taring_celeng',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.COMMON,
    nameKey: 'items.taring_celeng.name',
    descKey: 'items.taring_celeng.desc',
    iconColor: 0xebe0c7,
    sellPrice: 7,
  },
  inti_noda: {
    id: 'inti_noda',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.UNCOMMON,
    nameKey: 'items.inti_noda.name',
    descKey: 'items.inti_noda.desc',
    iconColor: 0x9b5de5,
    sellPrice: 12,
  },
  ranting_mistis: {
    id: 'ranting_mistis',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.UNCOMMON,
    nameKey: 'items.ranting_mistis.name',
    descKey: 'items.ranting_mistis.desc',
    iconColor: 0x67d156,
    sellPrice: 10,
  },
  daun_sambiloto: {
    id: 'daun_sambiloto',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.COMMON,
    nameKey: 'items.daun_sambiloto.name',
    descKey: 'items.daun_sambiloto.desc',
    iconColor: 0x4ca657,
    sellPrice: 5,
  },
  bunga_daya: {
    id: 'bunga_daya',
    category: ITEM_CATEGORIES.MATERIAL,
    rarity: RARITIES.RARE,
    nameKey: 'items.bunga_daya.name',
    descKey: 'items.bunga_daya.desc',
    iconColor: 0x4de1c1,
    sellPrice: 16,
  },

  // --- KEY ITEMS & LORE (terpisah, tanpa beban slot tas) ---
  peta_desa_awal: {
    id: 'peta_desa_awal',
    category: ITEM_CATEGORIES.KEY_ITEM,
    rarity: RARITIES.UNCOMMON,
    nameKey: 'items.peta_desa_awal.name',
    descKey: 'items.peta_desa_awal.desc',
    iconColor: 0xf4c96b,
    sellPrice: 0,
  },
};

export function getItemDef(itemId) {
  return ITEM_DATABASE[itemId] || null;
}
