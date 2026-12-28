/**
 * Konfigurasi keseimbangan & aturan global SANISKARA sesuai Master GDD.
 */
export const BALANCE_CONFIG = {
  LEVELING: {
    MIN_LEVEL: 1,
    MAX_LEVEL: 30,
    STAT_POINTS_PER_LEVEL: 3,
  },
  INVENTORY: {
    INITIAL_SLOTS: 24,
    MAX_SLOTS: 60,
    STACK_LIMITS: {
      equipment: 1,
      consumable: 20,
      material: 99,
      key_item: 99,
    },
    QUICK_USE_SLOTS: 4,
  },
  EQUIPMENT: {
    WEAPON_SLOTS: 2,
    MAX_FORGE_LEVEL: 5,
    FORGE_SUCCESS_RATE: 1.0,
  },
  SKILLS: {
    MAX_ACTIVE_SLOTS: 3,
    MAX_PASSIVE_SLOTS: 3,
  },
  TIME: {
    REAL_MS_PER_GAME_DAY: 24 * 60 * 1000, // 24 menit waktu nyata = 1 hari game
    MAX_OFFLINE_MS: 24 * 60 * 60 * 1000, // Batas akumulasi offline 24 jam
    PERIODS: {
      MORNING_START: 6,
      NOON_START: 10,
      EVENING_START: 16,
      NIGHT_START: 18,
    },
  },
};
