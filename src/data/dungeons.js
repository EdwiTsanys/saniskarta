/**
 * Database Dungeon Handcrafted (Keputusan #13):
 * Gua Tirta Purba — Dungeon pertama di barat laut Hutan Purba.
 */
export const DUNGEON_DATABASE = {
  gua_tirta_purba: {
    id: 'gua_tirta_purba',
    regionId: 'hutan_purba',
    nameKey: 'dungeon.gua_tirta_purba.name',
    subtitleKey: 'dungeon.gua_tirta_purba.subtitle',
    levelRange: 'Lv 5–8',
    mapKey: 'map_gua_tirta_purba',
    tilesetName: 'tileset_gua_tirta',
    tilesetKey: 'tileset_gua_tirta',
    entranceSpawn: { x: 22 * 16, y: 31.5 * 16 },
    exitReturnRegion: 'hutan_purba',
    exitReturnCoords: { x: 11 * 16, y: 7.4 * 16 },
    bossId: 'boss_maheswara_watu',
    trophyId: 'trophy_maheswara_watu',
    rewards: {
      exp: 180,
      keping: 120,
      serpihanDaya: 5,
      items: [{ itemId: 'relik_watu_bobot', qty: 1 }],
    },
  },
};

export const BOSS_DATABASE = {
  boss_maheswara_watu: {
    id: 'boss_maheswara_watu',
    dungeonId: 'gua_tirta_purba',
    nameKey: 'dungeon.bosses.maheswara_watu.name',
    titleKey: 'dungeon.bosses.maheswara_watu.title',
    textureKey: 'px_boss_maheswara',
    level: 7,
    maxHp: 340,
    maxStagger: 130,
    moveSpeed: 44,
    phase2MoveSpeed: 58,
    chargeSpeed: 175,
    damage: 20,
    phase2Damage: 25,
    phase2Threshold: 0.5,
  },
};

export function getDungeonDef(dungeonId) {
  return DUNGEON_DATABASE[dungeonId] || DUNGEON_DATABASE.gua_tirta_purba;
}

export function getBossDef(bossId) {
  return BOSS_DATABASE[bossId] || BOSS_DATABASE.boss_maheswara_watu;
}
