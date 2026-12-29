/**
 * Database 4 NPC orisinal SANISKARA di Desa Awal dengan jadwal 4 periode hari yang aman.
 * Terinspirasi motif folklor Nusantara (lihat docs/FOLKLORE_STORY_MAP.md).
 */
export const NPC_DATABASE = {
  tetua_wira: {
    id: 'tetua_wira',
    regionId: 'desa_awal',
    nameKey: 'npcs.tetua_wira.name',
    roleKey: 'npcs.tetua_wira.role',
    textureKey: 'px_npc_wira',
    accentColor: '#f4c96b',
    interactRange: 34,
    schedule: {
      morning: { x: 20 * 16, y: 17.5 * 16 },
      noon: { x: 22 * 16, y: 17.5 * 16 },
      evening: { x: 24 * 16, y: 17.5 * 16 },
      night: { x: 22 * 16, y: 16.5 * 16 },
    },
  },
  penjaga_darin: {
    id: 'penjaga_darin',
    regionId: 'desa_awal',
    nameKey: 'npcs.penjaga_darin.name',
    roleKey: 'npcs.penjaga_darin.role',
    textureKey: 'px_npc_darin',
    accentColor: '#4de1c1',
    interactRange: 34,
    schedule: {
      morning: { x: 26 * 16, y: 13.5 * 16 },
      noon: { x: 26.5 * 16, y: 15.5 * 16 },
      evening: { x: 28.5 * 16, y: 18.5 * 16 },
      night: { x: 26 * 16, y: 13.5 * 16 },
    },
  },
  empu_bima: {
    id: 'empu_bima',
    regionId: 'desa_awal',
    nameKey: 'npcs.empu_bima.name',
    roleKey: 'npcs.empu_bima.role',
    textureKey: 'px_npc_bima',
    accentColor: '#f27d3b',
    interactRange: 34,
    schedule: {
      morning: { x: 24 * 16, y: 10.5 * 16 },
      noon: { x: 24 * 16, y: 10.5 * 16 },
      evening: { x: 24 * 16, y: 10.5 * 16 },
      night: { x: 26.5 * 16, y: 9 * 16 },
    },
  },
  penjelajah_sari: {
    id: 'penjelajah_sari',
    regionId: 'desa_awal',
    nameKey: 'npcs.penjelajah_sari.name',
    roleKey: 'npcs.penjelajah_sari.role',
    textureKey: 'px_npc_sari',
    accentColor: '#8fd14f',
    interactRange: 34,
    schedule: {
      morning: { x: 22 * 16, y: 7.5 * 16 },
      noon: { x: 22.5 * 16, y: 5.5 * 16 },
      evening: { x: 19 * 16, y: 14.5 * 16 },
      night: { x: 17 * 16, y: 14.5 * 16 },
    },
  },
  juragan_bahari: {
    id: 'juragan_bahari',
    regionId: 'pesisir_selatan',
    nameKey: 'npcs.juragan_bahari.name',
    roleKey: 'npcs.juragan_bahari.role',
    textureKey: 'px_npc_bahari',
    accentColor: '#4dc4d9',
    interactRange: 36,
    schedule: {
      // Tetap berjaga di sekitar Dermaga Nelayan sepanjang hari & malam
      morning: { x: 16.5 * 16, y: 22.5 * 16 },
      noon: { x: 17.3 * 16, y: 23.2 * 16 },
      evening: { x: 16.5 * 16, y: 24.0 * 16 },
      night: { x: 16.2 * 16, y: 21.8 * 16 },
    },
  },
};

export function getNpcsForRegion(regionId) {
  return Object.values(NPC_DATABASE).filter((npc) => npc.regionId === regionId);
}

export function getNpcDef(npcId) {
  return NPC_DATABASE[npcId] || null;
}
