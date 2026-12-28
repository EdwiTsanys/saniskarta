/**
 * Katalog Warung Desa (Tahap #5 — Village Shop):
 * Menjual ramuan Nusantara, bahan kerajinan & olahan, serta perlengkapan awal/langka.
 * Menggunakan 100% ID resmi dari ITEM_DATABASE & EQUIPMENT_DATABASE.
 */
export const SHOP_CATEGORIES = ['all', 'consumable', 'material', 'equipment'];

export const SHOP_CATALOG = [
  // --- RAMUAN & HIDANGAN ---
  { id: 'shop_jamu_kunyit', itemId: 'jamu_kunyit', category: 'consumable', qty: 1, costKeping: 14 },
  { id: 'shop_teh_jahe', itemId: 'teh_jahe', category: 'consumable', qty: 1, costKeping: 18 },
  { id: 'shop_nasi_liwet', itemId: 'nasi_liwet', category: 'consumable', qty: 1, costKeping: 30 },
  { id: 'shop_wedang_uwuh', itemId: 'wedang_uwuh', category: 'consumable', qty: 1, costKeping: 36 },
  { id: 'shop_penawar_noda', itemId: 'penawar_noda', category: 'consumable', qty: 1, costKeping: 45 },

  // --- BAHAN ALAM & OLAHAN ---
  { id: 'shop_kayu_jati', itemId: 'kayu_jati', category: 'material', qty: 2, costKeping: 12 },
  { id: 'shop_bijih_besi', itemId: 'bijih_besi', category: 'material', qty: 2, costKeping: 18 },
  { id: 'shop_rimpang_kunyit', itemId: 'rimpang_kunyit', category: 'material', qty: 2, costKeping: 14 },
  { id: 'shop_jahe_merah', itemId: 'jahe_merah', category: 'material', qty: 2, costKeping: 20 },
  { id: 'shop_daun_sambiloto', itemId: 'daun_sambiloto', category: 'material', qty: 2, costKeping: 14 },
  { id: 'shop_bunga_daya', itemId: 'bunga_daya', category: 'material', qty: 1, costKeping: 28 },
  { id: 'shop_papan_jati', itemId: 'papan_jati', category: 'material', qty: 1, costKeping: 24 },
  { id: 'shop_ingot_besi', itemId: 'ingot_besi', category: 'material', qty: 1, costKeping: 32 },

  // --- PERLENGKAPAN DESA ---
  { id: 'shop_ikat_desa', itemId: 'ikat_desa', category: 'equipment', qty: 1, costKeping: 40 },
  { id: 'shop_zirah_tenun', itemId: 'zirah_tenun', category: 'equipment', qty: 1, costKeping: 55 },
  { id: 'shop_sandal_anyam', itemId: 'sandal_anyam', category: 'equipment', qty: 1, costKeping: 42 },
  { id: 'shop_gelang_akar', itemId: 'gelang_akar', category: 'equipment', qty: 1, costKeping: 75 },
  { id: 'shop_tudung_rimba', itemId: 'tudung_rimba', category: 'equipment', qty: 1, costKeping: 95, costSerpihan: 1 },
];

export function getShopEntry(entryId) {
  return SHOP_CATALOG.find((e) => e.id === entryId) || null;
}
