/**
 * Database resep Craft Tier (perlengkapan & jamu Nusantara) + biaya Tempa +1 s/d +5 (100% berhasil).
 */
export const CRAFT_RECIPES = [
  {
    id: 'craft_jamu_kunyit',
    outputId: 'jamu_kunyit',
    outputQty: 2,
    kepingCost: 5,
    materials: [{ itemId: 'daun_sambiloto', qty: 2 }],
  },
  {
    id: 'craft_teh_jahe',
    outputId: 'teh_jahe',
    outputQty: 2,
    kepingCost: 8,
    materials: [
      { itemId: 'daun_sambiloto', qty: 1 },
      { itemId: 'bunga_daya', qty: 1 },
    ],
  },
  {
    id: 'craft_penawar_noda',
    outputId: 'penawar_noda',
    outputQty: 1,
    kepingCost: 15,
    materials: [
      { itemId: 'bunga_daya', qty: 2 },
      { itemId: 'inti_noda', qty: 1 },
    ],
  },
  {
    id: 'craft_parang_baja',
    outputId: 'parang_baja_sungai',
    outputQty: 1,
    kepingCost: 35,
    materials: [
      { itemId: 'bijih_besi', qty: 3 },
      { itemId: 'kayu_jati', qty: 2 },
    ],
  },
  {
    id: 'craft_keris_daya',
    outputId: 'keris_daya_pamor',
    outputQty: 1,
    kepingCost: 50,
    materials: [
      { itemId: 'bijih_besi', qty: 3 },
      { itemId: 'bunga_daya', qty: 2 },
      { itemId: 'inti_noda', qty: 2 },
    ],
  },
  {
    id: 'craft_tombak_besi',
    outputId: 'tombak_besi_rimba',
    outputQty: 1,
    kepingCost: 35,
    materials: [
      { itemId: 'bijih_besi', qty: 2 },
      { itemId: 'ranting_mistis', qty: 2 },
      { itemId: 'kayu_jati', qty: 2 },
    ],
  },
  {
    id: 'craft_busur_jati',
    outputId: 'busur_jati_kuat',
    outputQty: 1,
    kepingCost: 35,
    materials: [
      { itemId: 'kayu_jati', qty: 3 },
      { itemId: 'ranting_mistis', qty: 2 },
    ],
  },
  {
    id: 'craft_mantel_celeng',
    outputId: 'mantel_celeng',
    outputQty: 1,
    kepingCost: 40,
    materials: [
      { itemId: 'taring_celeng', qty: 3 },
      { itemId: 'kayu_jati', qty: 2 },
    ],
  },
  {
    id: 'craft_sepatu_rimba',
    outputId: 'sepatu_rimba',
    outputQty: 1,
    kepingCost: 30,
    materials: [
      { itemId: 'taring_celeng', qty: 2 },
      { itemId: 'ranting_mistis', qty: 1 },
    ],
  },
  {
    id: 'craft_kalung_taring',
    outputId: 'kalung_taring',
    outputQty: 1,
    kepingCost: 45,
    materials: [
      { itemId: 'taring_celeng', qty: 3 },
      { itemId: 'inti_noda', qty: 1 },
    ],
  },
];

/**
 * Biaya Tempa Ringan (+1 s/d +5), selalu 100% berhasil (Keputusan #09).
 */
export function getForgeRequirements(currentForgeLevel) {
  const next = currentForgeLevel + 1;
  return {
    nextLevel: next,
    kepingCost: 15 * next,
    materials: [
      { itemId: 'bijih_besi', qty: next },
      ...(next >= 3 ? [{ itemId: 'inti_noda', qty: next - 2 }] : []),
    ],
  };
}
