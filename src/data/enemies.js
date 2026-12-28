import { STATUS_TYPES } from '../config/constants.js';

/**
 * Database musuh dasar Desa Awal lengkap dengan EXP, Keping, dan tabel loot magnetik.
 */
export const ENEMY_DATABASE = {
  wild_boar: {
    id: 'wild_boar',
    nameKey: 'combat.enemies.wild_boar',
    textureKey: 'px_enemy_boar',
    level: 2,
    maxHp: 68,
    maxStagger: 65,
    moveSpeed: 54,
    chargeSpeed: 138,
    damage: 13,
    aggroRange: 92,
    attackRange: 38,
    leashRange: 140,
    telegraphMs: 560,
    attackDurationMs: 260,
    recoverMs: 760,
    attackKind: 'charge',
    telegraphColor: 0xf26449,
    statusOnHit: null,
    respawnMs: 12000,
    expReward: 26,
    kepingMin: 8,
    kepingMax: 14,
    drops: [
      { itemId: 'taring_celeng', chance: 0.85, qty: 1 },
      { itemId: 'bijih_besi', chance: 0.45, qty: 1 },
    ],
  },
  tainted_slime: {
    id: 'tainted_slime',
    nameKey: 'combat.enemies.tainted_slime',
    textureKey: 'px_enemy_slime',
    level: 2,
    maxHp: 56,
    maxStagger: 50,
    moveSpeed: 40,
    damage: 11,
    aggroRange: 86,
    attackRange: 30,
    leashRange: 130,
    telegraphMs: 650,
    attackDurationMs: 220,
    recoverMs: 880,
    attackKind: 'aoe_pulse',
    aoeRadius: 34,
    telegraphColor: 0x9b5de5,
    statusOnHit: {
      type: STATUS_TYPES.NODA,
      durationMs: 5000,
    },
    respawnMs: 12000,
    expReward: 24,
    kepingMin: 7,
    kepingMax: 12,
    serpihanChance: 0.25,
    drops: [
      { itemId: 'inti_noda', chance: 0.8, qty: 1 },
      { itemId: 'jamu_kunyit', chance: 0.25, qty: 1 },
    ],
  },
  bramble_wisp: {
    id: 'bramble_wisp',
    nameKey: 'combat.enemies.bramble_wisp',
    textureKey: 'px_enemy_wisp',
    level: 3,
    maxHp: 48,
    maxStagger: 45,
    moveSpeed: 46,
    damage: 10,
    aggroRange: 118,
    attackRange: 88,
    leashRange: 150,
    telegraphMs: 620,
    attackDurationMs: 180,
    recoverMs: 1100,
    attackKind: 'ranged_bolt',
    projectileSpeed: 135,
    telegraphColor: 0x67d156,
    statusOnHit: {
      type: STATUS_TYPES.POISON,
      durationMs: 4500,
      dps: 3,
    },
    respawnMs: 13000,
    expReward: 30,
    kepingMin: 10,
    kepingMax: 16,
    serpihanChance: 0.3,
    drops: [
      { itemId: 'ranting_mistis', chance: 0.85, qty: 1 },
      { itemId: 'bunga_daya', chance: 0.4, qty: 1 },
    ],
  },
  root_guardian: {
    id: 'root_guardian',
    nameKey: 'combat.enemies.root_guardian',
    textureKey: 'px_enemy_root_guardian',
    level: 6,
    maxHp: 135,
    maxStagger: 95,
    moveSpeed: 38,
    damage: 19,
    aggroRange: 100,
    attackRange: 40,
    leashRange: 145,
    telegraphMs: 740,
    attackDurationMs: 260,
    recoverMs: 920,
    attackKind: 'aoe_pulse',
    aoeRadius: 44,
    telegraphColor: 0x8b4bc9,
    statusOnHit: {
      type: STATUS_TYPES.NODA,
      durationMs: 6000,
    },
    respawnMs: 18000,
    expReward: 68,
    kepingMin: 24,
    kepingMax: 36,
    serpihanChance: 0.85,
    drops: [
      { itemId: 'inti_noda', chance: 1.0, qty: 2 },
      { itemId: 'bunga_daya', chance: 0.75, qty: 1 },
      { itemId: 'bijih_besi', chance: 0.65, qty: 2 },
    ],
  },
};

export const REGION_ENEMY_SPAWNS = {
  desa_awal: [
    { enemyId: 'tainted_slime', x: 37.5 * 16, y: 21 * 16 },
    { enemyId: 'bramble_wisp', x: 39.5 * 16, y: 15.5 * 16 },
    { enemyId: 'wild_boar', x: 38.5 * 16, y: 26 * 16 },
    { enemyId: 'wild_boar', x: 18.5 * 16, y: 6.5 * 16 },
    { enemyId: 'tainted_slime', x: 25.5 * 16, y: 5.5 * 16 },
  ],
  hutan_purba: [
    { enemyId: 'bramble_wisp', x: 14 * 16, y: 24 * 16 },
    { enemyId: 'tainted_slime', x: 32 * 16, y: 24 * 16 },
    { enemyId: 'wild_boar', x: 35 * 16, y: 17 * 16 },
    { enemyId: 'bramble_wisp', x: 16 * 16, y: 7.5 * 16 },
    { enemyId: 'tainted_slime', x: 29 * 16, y: 8 * 16 },
    { enemyId: 'root_guardian', x: 39 * 16, y: 7.5 * 16 },
  ],
};

export const DESA_AWAL_ENEMY_SPAWNS = REGION_ENEMY_SPAWNS.desa_awal;

export function getEnemySpawnsForRegion(regionId) {
  return REGION_ENEMY_SPAWNS[regionId] || [];
}

export function getEnemyDef(enemyId) {
  return ENEMY_DATABASE[enemyId] || ENEMY_DATABASE.wild_boar;
}
