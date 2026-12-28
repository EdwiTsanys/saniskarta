import { RARITIES } from '../config/constants.js';

/**
 * Database Pencapaian (Achievement) & Gelar Pengembara SANISKARA.
 * Seluruh kondisi terhubung langsung ke fitur game yang sudah aktif.
 */
export const ACHIEVEMENT_DATABASE = {
  ach_langkah_pertama: {
    id: 'ach_langkah_pertama',
    category: 'exploration',
    rarity: RARITIES.COMMON,
    target: 1,
    nameKey: 'achievements.entries.ach_langkah_pertama.name',
    descKey: 'achievements.entries.ach_langkah_pertama.desc',
    titleKey: 'achievements.titles.ach_langkah_pertama',
    reward: { keping: 25, serpihanDaya: 0 },
  },
  ach_menembus_rimba: {
    id: 'ach_menembus_rimba',
    category: 'exploration',
    rarity: RARITIES.UNCOMMON,
    target: 1,
    nameKey: 'achievements.entries.ach_menembus_rimba.name',
    descKey: 'achievements.entries.ach_menembus_rimba.desc',
    titleKey: 'achievements.titles.ach_menembus_rimba',
    reward: { keping: 40, serpihanDaya: 0 },
  },
  ach_pembasmi_noda: {
    id: 'ach_pembasmi_noda',
    category: 'combat',
    rarity: RARITIES.COMMON,
    target: 5,
    nameKey: 'achievements.entries.ach_pembasmi_noda.name',
    descKey: 'achievements.entries.ach_pembasmi_noda.desc',
    titleKey: 'achievements.titles.ach_pembasmi_noda',
    reward: { keping: 35, serpihanDaya: 1 },
  },
  ach_dodge_lincah: {
    id: 'ach_dodge_lincah',
    category: 'combat',
    rarity: RARITIES.UNCOMMON,
    target: 3,
    nameKey: 'achievements.entries.ach_dodge_lincah.name',
    descKey: 'achievements.entries.ach_dodge_lincah.desc',
    titleKey: 'achievements.titles.ach_dodge_lincah',
    reward: { keping: 30, serpihanDaya: 1 },
  },
  ach_penakluk_maheswara: {
    id: 'ach_penakluk_maheswara',
    category: 'combat',
    rarity: RARITIES.EPIC,
    target: 1,
    nameKey: 'achievements.entries.ach_penakluk_maheswara.name',
    descKey: 'achievements.entries.ach_penakluk_maheswara.desc',
    titleKey: 'achievements.titles.ach_penakluk_maheswara',
    reward: { keping: 80, serpihanDaya: 3 },
  },
  ach_tantangan_ulang: {
    id: 'ach_tantangan_ulang',
    category: 'combat',
    rarity: RARITIES.LEGENDARY,
    target: 2,
    nameKey: 'achievements.entries.ach_tantangan_ulang.name',
    descKey: 'achievements.entries.ach_tantangan_ulang.desc',
    titleKey: 'achievements.titles.ach_tantangan_ulang',
    reward: { keping: 100, serpihanDaya: 3 },
  },
  ach_empu_muda: {
    id: 'ach_empu_muda',
    category: 'crafting',
    rarity: RARITIES.UNCOMMON,
    target: 3,
    nameKey: 'achievements.entries.ach_empu_muda.name',
    descKey: 'achievements.entries.ach_empu_muda.desc',
    titleKey: 'achievements.titles.ach_empu_muda',
    reward: { keping: 35, serpihanDaya: 0 },
  },
  ach_pemancing_sungai: {
    id: 'ach_pemancing_sungai',
    category: 'life',
    rarity: RARITIES.COMMON,
    target: 3,
    nameKey: 'achievements.entries.ach_pemancing_sungai.name',
    descKey: 'achievements.entries.ach_pemancing_sungai.desc',
    titleKey: 'achievements.titles.ach_pemancing_sungai',
    reward: { keping: 30, serpihanDaya: 0 },
  },
  ach_juru_jamu: {
    id: 'ach_juru_jamu',
    category: 'life',
    rarity: RARITIES.COMMON,
    target: 3,
    nameKey: 'achievements.entries.ach_juru_jamu.name',
    descKey: 'achievements.entries.ach_juru_jamu.desc',
    titleKey: 'achievements.titles.ach_juru_jamu',
    reward: { keping: 30, serpihanDaya: 0 },
  },
  ach_penghuni_nyaman: {
    id: 'ach_penghuni_nyaman',
    category: 'life',
    rarity: RARITIES.UNCOMMON,
    target: 3,
    nameKey: 'achievements.entries.ach_penghuni_nyaman.name',
    descKey: 'achievements.entries.ach_penghuni_nyaman.desc',
    titleKey: 'achievements.titles.ach_penghuni_nyaman',
    reward: { keping: 35, serpihanDaya: 0 },
  },
  ach_pencatat_alam: {
    id: 'ach_pencatat_alam',
    category: 'mastery',
    rarity: RARITIES.RARE,
    target: 10,
    nameKey: 'achievements.entries.ach_pencatat_alam.name',
    descKey: 'achievements.entries.ach_pencatat_alam.desc',
    titleKey: 'achievements.titles.ach_pencatat_alam',
    reward: { keping: 50, serpihanDaya: 2 },
  },
  ach_sahabat_desa: {
    id: 'ach_sahabat_desa',
    category: 'mastery',
    rarity: RARITIES.RARE,
    target: 2,
    nameKey: 'achievements.entries.ach_sahabat_desa.name',
    descKey: 'achievements.entries.ach_sahabat_desa.desc',
    titleKey: 'achievements.titles.ach_sahabat_desa',
    reward: { keping: 45, serpihanDaya: 1 },
  },
};

export const ACHIEVEMENT_LIST = Object.values(ACHIEVEMENT_DATABASE);

export function getAchievementDef(id) {
  return ACHIEVEMENT_DATABASE[id] || null;
}
