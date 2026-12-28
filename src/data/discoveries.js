import { RARITIES } from '../config/constants.js';

/**
 * Database Jurnal Penemuan (Discovery Journal) — 16 entri lintas 5 kategori.
 * Entri yang belum ditemukan tampil sebagai siluet (???) dengan petunjuk naratif saja.
 */
export const DISCOVERY_CATEGORIES = ['all', 'flora', 'fauna', 'artifacts', 'locations', 'lore'];

export const DISCOVERY_DATABASE = {
  // --- FLORA & ALAM ---
  disc_bunga_daya: {
    id: 'disc_bunga_daya',
    category: 'flora',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_bunga_daya.name',
    clueKey: 'journal.entries.disc_bunga_daya.clue',
    descKey: 'journal.entries.disc_bunga_daya.desc',
    trigger: { type: 'item', itemId: 'bunga_daya' },
  },
  disc_daun_sambiloto: {
    id: 'disc_daun_sambiloto',
    category: 'flora',
    rarity: RARITIES.COMMON,
    nameKey: 'journal.entries.disc_daun_sambiloto.name',
    clueKey: 'journal.entries.disc_daun_sambiloto.clue',
    descKey: 'journal.entries.disc_daun_sambiloto.desc',
    trigger: { type: 'item', itemId: 'daun_sambiloto' },
  },
  disc_bijih_besi: {
    id: 'disc_bijih_besi',
    category: 'flora',
    rarity: RARITIES.COMMON,
    nameKey: 'journal.entries.disc_bijih_besi.name',
    clueKey: 'journal.entries.disc_bijih_besi.clue',
    descKey: 'journal.entries.disc_bijih_besi.desc',
    trigger: { type: 'item', itemId: 'bijih_besi' },
  },

  // --- MAKHLUK (FAUNA / ENEMIES) ---
  disc_celeng_rimba: {
    id: 'disc_celeng_rimba',
    category: 'fauna',
    rarity: RARITIES.COMMON,
    nameKey: 'journal.entries.disc_celeng_rimba.name',
    clueKey: 'journal.entries.disc_celeng_rimba.clue',
    descKey: 'journal.entries.disc_celeng_rimba.desc',
    trigger: { type: 'enemy', enemyId: 'wild_boar' },
  },
  disc_lendir_noda: {
    id: 'disc_lendir_noda',
    category: 'fauna',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_lendir_noda.name',
    clueKey: 'journal.entries.disc_lendir_noda.clue',
    descKey: 'journal.entries.disc_lendir_noda.desc',
    trigger: { type: 'enemy', enemyId: 'tainted_slime' },
  },
  disc_arwah_ranting: {
    id: 'disc_arwah_ranting',
    category: 'fauna',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_arwah_ranting.name',
    clueKey: 'journal.entries.disc_arwah_ranting.clue',
    descKey: 'journal.entries.disc_arwah_ranting.desc',
    trigger: { type: 'enemy', enemyId: 'bramble_wisp' },
  },
  disc_penjaga_akar: {
    id: 'disc_penjaga_akar',
    category: 'fauna',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_penjaga_akar.name',
    clueKey: 'journal.entries.disc_penjaga_akar.clue',
    descKey: 'journal.entries.disc_penjaga_akar.desc',
    trigger: { type: 'enemy', enemyId: 'root_guardian' },
  },

  // --- ARTEFAK & RELIC ---
  disc_relik_embun: {
    id: 'disc_relik_embun',
    category: 'artifacts',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_relik_embun.name',
    clueKey: 'journal.entries.disc_relik_embun.clue',
    descKey: 'journal.entries.disc_relik_embun.desc',
    trigger: { type: 'item', itemId: 'relik_embun' },
  },
  disc_relik_angin: {
    id: 'disc_relik_angin',
    category: 'artifacts',
    rarity: RARITIES.EPIC,
    nameKey: 'journal.entries.disc_relik_angin.name',
    clueKey: 'journal.entries.disc_relik_angin.clue',
    descKey: 'journal.entries.disc_relik_angin.desc',
    trigger: { type: 'item', itemId: 'relik_angin' },
  },
  disc_relik_watu_bobot: {
    id: 'disc_relik_watu_bobot',
    category: 'artifacts',
    rarity: RARITIES.LEGENDARY,
    nameKey: 'journal.entries.disc_relik_watu_bobot.name',
    clueKey: 'journal.entries.disc_relik_watu_bobot.clue',
    descKey: 'journal.entries.disc_relik_watu_bobot.desc',
    trigger: { type: 'item', itemId: 'relik_watu_bobot' },
  },
  disc_boss_maheswara: {
    id: 'disc_boss_maheswara',
    category: 'fauna',
    rarity: RARITIES.LEGENDARY,
    nameKey: 'journal.entries.disc_boss_maheswara.name',
    clueKey: 'journal.entries.disc_boss_maheswara.clue',
    descKey: 'journal.entries.disc_boss_maheswara.desc',
    trigger: { type: 'boss', bossId: 'boss_maheswara_watu' },
  },

  // --- LOKASI ---
  disc_desa_awal: {
    id: 'disc_desa_awal',
    category: 'locations',
    rarity: RARITIES.COMMON,
    nameKey: 'journal.entries.disc_desa_awal.name',
    clueKey: 'journal.entries.disc_desa_awal.clue',
    descKey: 'journal.entries.disc_desa_awal.desc',
    trigger: { type: 'region', regionId: 'desa_awal' },
  },
  disc_hutan_purba: {
    id: 'disc_hutan_purba',
    category: 'locations',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_hutan_purba.name',
    clueKey: 'journal.entries.disc_hutan_purba.clue',
    descKey: 'journal.entries.disc_hutan_purba.desc',
    trigger: { type: 'region', regionId: 'hutan_purba' },
  },
  disc_gua_purba: {
    id: 'disc_gua_purba',
    category: 'locations',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_gua_purba.name',
    clueKey: 'journal.entries.disc_gua_purba.clue',
    descKey: 'journal.entries.disc_gua_purba.desc',
    trigger: { type: 'dungeon_gate', gateId: 'dungeon_gate_hutan' },
  },

  // --- ARSIP LORE (Adaptasi Motif Folklor Nusantara) ---
  disc_lore_banyu_urip: {
    id: 'disc_lore_banyu_urip',
    category: 'lore',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_lore_banyu_urip.name',
    clueKey: 'journal.entries.disc_lore_banyu_urip.clue',
    descKey: 'journal.entries.disc_lore_banyu_urip.desc',
    trigger: { type: 'manual' },
  },
  disc_lore_genta_bende: {
    id: 'disc_lore_genta_bende',
    category: 'lore',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_lore_genta_bende.name',
    clueKey: 'journal.entries.disc_lore_genta_bende.clue',
    descKey: 'journal.entries.disc_lore_genta_bende.desc',
    trigger: { type: 'manual' },
  },
  disc_lore_penjaga_lugu: {
    id: 'disc_lore_penjaga_lugu',
    category: 'lore',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_lore_penjaga_lugu.name',
    clueKey: 'journal.entries.disc_lore_penjaga_lugu.clue',
    descKey: 'journal.entries.disc_lore_penjaga_lugu.desc',
    trigger: { type: 'manual' },
  },
  disc_lore_watu_layar: {
    id: 'disc_lore_watu_layar',
    category: 'lore',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_lore_watu_layar.name',
    clueKey: 'journal.entries.disc_lore_watu_layar.clue',
    descKey: 'journal.entries.disc_lore_watu_layar.desc',
    trigger: { type: 'manual' },
  },
  // --- PENEMUAN FASE 8 (MEMANCING & RUMAH PRIBADI) ---
  disc_ikan_wader: {
    id: 'disc_ikan_wader',
    category: 'fauna',
    rarity: RARITIES.COMMON,
    nameKey: 'journal.entries.disc_ikan_wader.name',
    clueKey: 'journal.entries.disc_ikan_wader.clue',
    descKey: 'journal.entries.disc_ikan_wader.desc',
    trigger: { type: 'item', itemId: 'ikan_wader' },
  },
  disc_ikan_baung_daya: {
    id: 'disc_ikan_baung_daya',
    category: 'fauna',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_ikan_baung_daya.name',
    clueKey: 'journal.entries.disc_ikan_baung_daya.clue',
    descKey: 'journal.entries.disc_ikan_baung_daya.desc',
    trigger: { type: 'item', itemId: 'ikan_baung_daya' },
  },
  disc_rumah_raka: {
    id: 'disc_rumah_raka',
    category: 'locations',
    rarity: RARITIES.COMMON,
    nameKey: 'journal.entries.disc_rumah_raka.name',
    clueKey: 'journal.entries.disc_rumah_raka.clue',
    descKey: 'journal.entries.disc_rumah_raka.desc',
    trigger: { type: 'manual' },
  },
  // --- PENEMUAN EKSPANSI WILAYAH KE-3: PESISIR SELATAN ---
  disc_pesisir_selatan: {
    id: 'disc_pesisir_selatan',
    category: 'locations',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_pesisir_selatan.name',
    clueKey: 'journal.entries.disc_pesisir_selatan.clue',
    descKey: 'journal.entries.disc_pesisir_selatan.desc',
    trigger: { type: 'region', regionId: 'pesisir_selatan' },
  },
  disc_kepiting_karang: {
    id: 'disc_kepiting_karang',
    category: 'fauna',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_kepiting_karang.name',
    clueKey: 'journal.entries.disc_kepiting_karang.clue',
    descKey: 'journal.entries.disc_kepiting_karang.desc',
    trigger: { type: 'enemy', enemyId: 'coral_crab' },
  },
  disc_ubur_noda: {
    id: 'disc_ubur_noda',
    category: 'fauna',
    rarity: RARITIES.UNCOMMON,
    nameKey: 'journal.entries.disc_ubur_noda.name',
    clueKey: 'journal.entries.disc_ubur_noda.clue',
    descKey: 'journal.entries.disc_ubur_noda.desc',
    trigger: { type: 'enemy', enemyId: 'tainted_jelly' },
  },
  disc_penjaga_watu_layar: {
    id: 'disc_penjaga_watu_layar',
    category: 'fauna',
    rarity: RARITIES.EPIC,
    nameKey: 'journal.entries.disc_penjaga_watu_layar.name',
    clueKey: 'journal.entries.disc_penjaga_watu_layar.clue',
    descKey: 'journal.entries.disc_penjaga_watu_layar.desc',
    trigger: { type: 'enemy', enemyId: 'watu_layar_sentinel' },
  },
  disc_ikan_kakap: {
    id: 'disc_ikan_kakap',
    category: 'fauna',
    rarity: RARITIES.RARE,
    nameKey: 'journal.entries.disc_ikan_kakap.name',
    clueKey: 'journal.entries.disc_ikan_kakap.clue',
    descKey: 'journal.entries.disc_ikan_kakap.desc',
    trigger: { type: 'item', itemId: 'ikan_kakap_karang' },
  },
  disc_relik_samudra: {
    id: 'disc_relik_samudra',
    category: 'artifacts',
    rarity: RARITIES.EPIC,
    nameKey: 'journal.entries.disc_relik_samudra.name',
    clueKey: 'journal.entries.disc_relik_samudra.clue',
    descKey: 'journal.entries.disc_relik_samudra.desc',
    trigger: { type: 'item', itemId: 'relik_samudra' },
  },
};

export const DISCOVERY_LIST = Object.values(DISCOVERY_DATABASE);

export function getDiscoveryDef(id) {
  return DISCOVERY_DATABASE[id] || null;
}
