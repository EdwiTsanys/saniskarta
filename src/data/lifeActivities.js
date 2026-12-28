/**
 * Database Aktivitas Santai & Rumah Pribadi SANISKARA (Fase 8):
 * - Masak & Jamu Nusantara (buff pertarungan)
 * - Tabel Tangkapan Memancing per wilayah
 * - Kebun Herbal berbasis timestamp (6 petak)
 * - Pengolahan Material (Processing) berbasis timestamp (2 slot)
 * - Furnitur Nusantara berbasis grid interior
 * - Pajangan Relik & Trofi Boss
 */

export const COOKING_RECIPES = [
  {
    id: 'cook_jamu_kunyit',
    resultItemId: 'jamu_kunyit',
    resultQty: 2,
    nameKey: 'items.jamu_kunyit.name',
    descKey: 'items.jamu_kunyit.desc',
    ingredients: [
      { itemId: 'rimpang_kunyit', qty: 1 },
      { itemId: 'daun_sambiloto', qty: 1 },
    ],
  },
  {
    id: 'cook_beras_kencur',
    resultItemId: 'jamu_beras_kencur',
    resultQty: 2,
    nameKey: 'items.jamu_beras_kencur.name',
    descKey: 'items.jamu_beras_kencur.desc',
    ingredients: [
      { itemId: 'jahe_merah', qty: 1 },
      { itemId: 'daun_sambiloto', qty: 1 },
    ],
  },
  {
    id: 'cook_wedang_uwuh',
    resultItemId: 'wedang_uwuh',
    resultQty: 1,
    nameKey: 'items.wedang_uwuh.name',
    descKey: 'items.wedang_uwuh.desc',
    ingredients: [
      { itemId: 'jahe_merah', qty: 1 },
      { itemId: 'rimpang_kunyit', qty: 1 },
      { itemId: 'kayu_jati', qty: 1 },
    ],
  },
  {
    id: 'cook_pepes_wader',
    resultItemId: 'pepes_wader',
    resultQty: 1,
    nameKey: 'items.pepes_wader.name',
    descKey: 'items.pepes_wader.desc',
    ingredients: [
      { itemId: 'ikan_wader', qty: 1 },
      { itemId: 'daun_sambiloto', qty: 1 },
    ],
  },
  {
    id: 'cook_sup_baung',
    resultItemId: 'sup_baung_daya',
    resultQty: 1,
    nameKey: 'items.sup_baung_daya.name',
    descKey: 'items.sup_baung_daya.desc',
    ingredients: [
      { itemId: 'ikan_baung_daya', qty: 1 },
      { itemId: 'bunga_daya', qty: 1 },
    ],
  },
  {
    id: 'cook_gulai_kakap',
    resultItemId: 'gulai_kakap',
    resultQty: 1,
    nameKey: 'items.gulai_kakap.name',
    descKey: 'items.gulai_kakap.desc',
    ingredients: [
      { itemId: 'ikan_kakap_karang', qty: 1 },
      { itemId: 'rimpang_kunyit', qty: 1 },
    ],
  },
];

export const FISHING_TABLES = {
  desa_awal: [
    { itemId: 'ikan_wader', weight: 62, rainBonus: 0, exp: 12 },
    { itemId: 'ikan_gabus', weight: 28, rainBonus: 14, exp: 20 },
    { itemId: 'rimpang_kunyit', weight: 10, rainBonus: 4, exp: 10 },
  ],
  hutan_purba: [
    { itemId: 'ikan_gabus', weight: 46, rainBonus: 0, exp: 20 },
    { itemId: 'ikan_baung_daya', weight: 36, rainBonus: 20, exp: 34 },
    { itemId: 'bunga_daya', weight: 18, rainBonus: 6, exp: 18 },
  ],
  pesisir_selatan: [
    { itemId: 'ikan_kakap_karang', weight: 52, rainBonus: 10, exp: 38 },
    { itemId: 'mutiara_pesisir', weight: 28, rainBonus: 18, exp: 42 },
    { itemId: 'ikan_baung_daya', weight: 20, rainBonus: 8, exp: 34 },
  ],
};

export const GARDEN_PLOT_COUNT = 6;
export const MAX_GARDEN_PLOT_COUNT = 8;

export const PROCESSING_SLOT_COUNT = 2;
export const MAX_PROCESSING_SLOT_COUNT = 4;

/**
 * Tingkatan Upgrade Rumah Pribadi (Lv 1 → Lv 2 → Lv 3):
 * Memberi nilai tambah nyata pada Kebun Herbal, Meja Olah, & Berkah Istirahat!
 */
export const HOME_UPGRADE_TIERS = {
  1: {
    level: 1,
    nameKey: 'home.tiers.lv1.name',
    descKey: 'home.tiers.lv1.desc',
    perkKey: 'home.tiers.lv1.perk',
    maxGardenPlots: 6,
    maxProcessingSlots: 2,
    speedMultiplier: 1.0,
    restBuff: null,
    cost: null,
  },
  2: {
    level: 2,
    nameKey: 'home.tiers.lv2.name',
    descKey: 'home.tiers.lv2.desc',
    perkKey: 'home.tiers.lv2.perk',
    maxGardenPlots: 6,
    maxProcessingSlots: 3,
    speedMultiplier: 1.25,
    restBuff: { id: 'buff_home_limasan', stat: 'def', amount: 4, durationMs: 180000 },
    cost: {
      keping: 80,
      serpihanDaya: 0,
      items: [
        { itemId: 'papan_jati', qty: 3 },
        { itemId: 'ingot_besi', qty: 2 },
      ],
    },
  },
  3: {
    level: 3,
    nameKey: 'home.tiers.lv3.name',
    descKey: 'home.tiers.lv3.desc',
    perkKey: 'home.tiers.lv3.perk',
    maxGardenPlots: 8,
    maxProcessingSlots: 4,
    speedMultiplier: 1.5,
    restBuff: { id: 'buff_home_pendopo', stat: 'atkMult', amount: 0.15, critBonus: 0.05, durationMs: 240000 },
    cost: {
      keping: 160,
      serpihanDaya: 2,
      items: [
        { itemId: 'papan_jati', qty: 5 },
        { itemId: 'ingot_besi', qty: 4 },
      ],
    },
  },
};

export const MAX_HOME_LEVEL = 3;

export const GARDEN_SEEDS = {
  seed_kunyit: {
    id: 'seed_kunyit',
    nameKey: 'home.seeds.seed_kunyit',
    yieldItemId: 'rimpang_kunyit',
    yieldQty: 2,
    costKeping: 5,
    durationMs: 120000, // 2 menit (dapat dipercepat via TimeManager dev scale)
    color: 0xf0b429,
  },
  seed_jahe: {
    id: 'seed_jahe',
    nameKey: 'home.seeds.seed_jahe',
    yieldItemId: 'jahe_merah',
    yieldQty: 2,
    costKeping: 8,
    durationMs: 180000, // 3 menit
    color: 0xd96b43,
  },
  seed_sambiloto: {
    id: 'seed_sambiloto',
    nameKey: 'home.seeds.seed_sambiloto',
    yieldItemId: 'daun_sambiloto',
    yieldQty: 3,
    costKeping: 6,
    durationMs: 150000, // 2.5 menit
    color: 0x4ca657,
  },
  seed_bunga_daya: {
    id: 'seed_bunga_daya',
    nameKey: 'home.seeds.seed_bunga_daya',
    yieldItemId: 'bunga_daya',
    yieldQty: 2,
    costKeping: 14,
    durationMs: 300000, // 5 menit
    color: 0x4de1c1,
  },
};

export const PROCESSING_RECIPES = {
  proc_papan_jati: {
    id: 'proc_papan_jati',
    nameKey: 'items.papan_jati.name',
    ingredients: [{ itemId: 'kayu_jati', qty: 2 }],
    resultItemId: 'papan_jati',
    resultQty: 1,
    durationMs: 90000, // 1.5 menit
  },
  proc_ingot_besi: {
    id: 'proc_ingot_besi',
    nameKey: 'items.ingot_besi.name',
    ingredients: [{ itemId: 'bijih_besi', qty: 2 }],
    resultItemId: 'ingot_besi',
    resultQty: 1,
    durationMs: 120000, // 2 menit
  },
  proc_penawar_noda: {
    id: 'proc_penawar_noda',
    nameKey: 'items.penawar_noda.name',
    ingredients: [
      { itemId: 'bunga_daya', qty: 1 },
      { itemId: 'inti_noda', qty: 1 },
    ],
    resultItemId: 'penawar_noda',
    resultQty: 2,
    durationMs: 150000, // 2.5 menit
  },
};

export const HOME_FURNITURE_DB = {
  furn_meja_jati: {
    id: 'furn_meja_jati',
    nameKey: 'home.furniture.furn_meja_jati',
    textureKey: 'px_furn_meja_jati',
    solid: true,
    costKeping: 0, // starter
  },
  furn_kursi_rotan: {
    id: 'furn_kursi_rotan',
    nameKey: 'home.furniture.furn_kursi_rotan',
    textureKey: 'px_furn_kursi_rotan',
    solid: true,
    costKeping: 0, // starter
  },
  furn_lentera_minyak: {
    id: 'furn_lentera_minyak',
    nameKey: 'home.furniture.furn_lentera_minyak',
    textureKey: 'px_furn_lentera_minyak',
    solid: false,
    costKeping: 10,
  },
  furn_tikar_pandan: {
    id: 'furn_tikar_pandan',
    nameKey: 'home.furniture.furn_tikar_pandan',
    textureKey: 'px_furn_tikar_pandan',
    solid: false,
    costKeping: 0, // starter
  },
  furn_pot_daya: {
    id: 'furn_pot_daya',
    nameKey: 'home.furniture.furn_pot_daya',
    textureKey: 'px_furn_pot_daya',
    solid: true,
    costKeping: 15,
  },
  furn_rak_kitab: {
    id: 'furn_rak_kitab',
    nameKey: 'home.furniture.furn_rak_kitab',
    textureKey: 'px_furn_rak_kitab',
    solid: true,
    costKeping: 20,
  },
};

/**
 * Area grid interior rumah yang legal untuk menempatkan furnitur (koordinat tile di rumah-pemain.json).
 */
export const HOME_DECOR_GRID_BOUNDS = {
  minX: 7,
  maxX: 18,
  minY: 5,
  maxY: 9,
  blockedTiles: [
    // Pintu tengah interior -> halaman (12..13, 9)
    '12,9',
    '13,9',
    // Tempat tidur, Peti, Tungku, Altar Pajangan berada di luar/pinggir area ini
    '7,5',
    '8,5',
    '17,5',
    '18,5',
  ],
};

export const TROPHY_DISPLAY_LIST = [
  {
    id: 'trophy_maheswara_watu',
    kind: 'trophy',
    nameKey: 'home.trophies.trophy_maheswara_watu',
    descKey: 'home.trophies.trophy_maheswara_watu_desc',
    color: 0xf4c96b,
  },
  {
    id: 'relik_embun',
    kind: 'relic',
    nameKey: 'items.relik_embun.name',
    descKey: 'items.relik_embun.desc',
    color: 0x4de1c1,
  },
  {
    id: 'relik_angin',
    kind: 'relic',
    nameKey: 'items.relik_angin.name',
    descKey: 'items.relik_angin.desc',
    color: 0xb67cff,
  },
  {
    id: 'relik_watu_bobot',
    kind: 'relic',
    nameKey: 'items.relik_watu_bobot.name',
    descKey: 'items.relik_watu_bobot.desc',
    color: 0xf4c96b,
  },
  {
    id: 'relik_samudra',
    kind: 'relic',
    nameKey: 'items.relik_samudra.name',
    descKey: 'items.relik_samudra.desc',
    color: 0x3aa8c4,
  },
];

export function rollFishCatch(regionId, weather = 'clear', rng = Math.random) {
  const table = FISHING_TABLES[regionId] || FISHING_TABLES.desa_awal;
  const isRainy = weather === 'light_rain' || weather === 'heavy_rain';
  const weighted = table.map((entry) => ({
    ...entry,
    effWeight: entry.weight + (isRainy ? entry.rainBonus : 0),
  }));
  const total = weighted.reduce((sum, e) => sum + e.effWeight, 0);
  let roll = rng() * total;
  for (const entry of weighted) {
    roll -= entry.effWeight;
    if (roll <= 0) return entry;
  }
  return weighted[0];
}
