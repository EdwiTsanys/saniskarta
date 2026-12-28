/**
 * RegionDatabase (Keputusan #01 & #18): 6 Wilayah Semi-Open World SANISKARA.
 * - 2 Wilayah dapat dimainkan di Fase 5: Desa Awal (Lv 1-3) & Hutan Purba (Lv 3-8).
 * - 4 Wilayah berikutnya terdaftar terpusat siap ekspansi tanpa peta palsu.
 */
export const REGION_DATABASE = {
  desa_awal: {
    id: 'desa_awal',
    order: 1,
    playable: true,
    nameKey: 'regions.desa_awal',
    descKey: 'regionDesc.desa_awal',
    levelRange: 'Lv 1–3',
    mapKey: 'map_desa_awal',
    tilesetName: 'tileset_desa_awal',
    tilesetKey: 'tileset_desa_awal',
    prasastiId: 'prasasti_desa_awal',
    atmosphereTheme: 'tropical_warm',
    mapCoords: { x: 180, y: 265 },
    connections: ['hutan_purba', 'pesisir_selatan'],
    defaultSpawn: 'player_spawn',
    spawns: {
      player_spawn: { x: 10 * 16, y: 11.5 * 16 },
      from_home: { x: 10 * 16, y: 11.2 * 16 },
      prasasti: { x: 27.5 * 16, y: 14 * 16 },
      from_hutan_purba: { x: 22.5 * 16, y: 4.5 * 16 },
    },
    exits: [
      {
        id: 'exit_to_hutan_purba',
        x: 22.5 * 16,
        y: 1.9 * 16,
        width: 52,
        height: 24,
        targetRegionId: 'hutan_purba',
        targetSpawn: 'from_desa_awal',
      },
    ],
    unlockCondition: null,
  },
  hutan_purba: {
    id: 'hutan_purba',
    order: 2,
    playable: true,
    nameKey: 'regions.hutan_purba',
    descKey: 'regionDesc.hutan_purba',
    levelRange: 'Lv 3–8',
    mapKey: 'map_hutan_purba',
    tilesetName: 'tileset_hutan_purba',
    tilesetKey: 'tileset_hutan_purba',
    prasastiId: 'prasasti_hutan_purba',
    atmosphereTheme: 'emerald_mystic',
    mapCoords: { x: 265, y: 165 },
    connections: ['desa_awal', 'pegunungan_kabut', 'reruntuhan_kuno'],
    defaultSpawn: 'from_desa_awal',
    spawns: {
      from_desa_awal: { x: 23.5 * 16, y: 29.5 * 16 },
      prasasti: { x: 24 * 16, y: 18 * 16 },
      from_dungeon: { x: 11 * 16, y: 7.4 * 16 },
    },
    exits: [
      {
        id: 'exit_to_desa_awal',
        x: 23.5 * 16,
        y: 32.2 * 16,
        width: 60,
        height: 24,
        targetRegionId: 'desa_awal',
        targetSpawn: 'from_hutan_purba',
      },
    ],
    unlockCondition: {
      type: 'prasasti_or_level',
      requiredPrasastiId: 'prasasti_desa_awal',
      requiredLevel: 2,
      hintKey: 'worldMap.unlockHintHutan',
    },
  },
  pesisir_selatan: {
    id: 'pesisir_selatan',
    order: 3,
    playable: false,
    nameKey: 'regions.pesisir_selatan',
    descKey: 'regionDesc.pesisir_selatan',
    levelRange: 'Lv 8–14',
    mapCoords: { x: 140, y: 348 },
    connections: ['desa_awal'],
    unlockCondition: { type: 'upcoming', hintKey: 'worldMap.upcomingHint' },
  },
  pegunungan_kabut: {
    id: 'pegunungan_kabut',
    order: 4,
    playable: false,
    nameKey: 'regions.pegunungan_kabut',
    descKey: 'regionDesc.pegunungan_kabut',
    levelRange: 'Lv 10–17',
    mapCoords: { x: 375, y: 120 },
    connections: ['hutan_purba', 'reruntuhan_kuno'],
    unlockCondition: { type: 'upcoming', hintKey: 'worldMap.upcomingHint' },
  },
  reruntuhan_kuno: {
    id: 'reruntuhan_kuno',
    order: 5,
    playable: false,
    nameKey: 'regions.reruntuhan_kuno',
    descKey: 'regionDesc.reruntuhan_kuno',
    levelRange: 'Lv 17–23',
    mapCoords: { x: 460, y: 215 },
    connections: ['hutan_purba', 'pegunungan_kabut', 'tanah_terkutuk'],
    unlockCondition: { type: 'upcoming', hintKey: 'worldMap.upcomingHint' },
  },
  tanah_terkutuk: {
    id: 'tanah_terkutuk',
    order: 6,
    playable: false,
    nameKey: 'regions.tanah_terkutuk',
    descKey: 'regionDesc.tanah_terkutuk',
    levelRange: 'Lv 23–30',
    mapCoords: { x: 540, y: 310 },
    connections: ['reruntuhan_kuno'],
    unlockCondition: { type: 'upcoming', hintKey: 'worldMap.upcomingHint' },
  },
};

export const REGION_ORDER = [
  'desa_awal',
  'hutan_purba',
  'pesisir_selatan',
  'pegunungan_kabut',
  'reruntuhan_kuno',
  'tanah_terkutuk',
];

export function getRegionDef(regionId) {
  return REGION_DATABASE[regionId] || REGION_DATABASE.desa_awal;
}
