/**
 * Database kustomisasi karakter SANISKARA (Keputusan #05 — Layered Pixel Art).
 * Menggunakan ID stabil agar aman lintas bahasa dan kompatibel dengan SaveManager.
 */

export const SKIN_TONES = [
  {
    id: 'warm_tan',
    labelKey: 'characterCreate.skins.warm_tan',
    base: '#c98e62',
    shade: '#a16841',
    highlight: '#dfa87d',
  },
  {
    id: 'golden_sand',
    labelKey: 'characterCreate.skins.golden_sand',
    base: '#dfae7c',
    shade: '#ba8556',
    highlight: '#f1c79a',
  },
  {
    id: 'fair_cream',
    labelKey: 'characterCreate.skins.fair_cream',
    base: '#ecc5a4',
    shade: '#c79a79',
    highlight: '#f8dac0',
  },
  {
    id: 'deep_bronze',
    labelKey: 'characterCreate.skins.deep_bronze',
    base: '#8d5b3c',
    shade: '#693f27',
    highlight: '#a97352',
  },
];

export const HAIR_STYLES = [
  { id: 'short_wave', labelKey: 'characterCreate.hairStyles.short_wave' },
  { id: 'ponytail', labelKey: 'characterCreate.hairStyles.ponytail' },
  { id: 'bob_cut', labelKey: 'characterCreate.hairStyles.bob_cut' },
  { id: 'spiky_wanderer', labelKey: 'characterCreate.hairStyles.spiky_wanderer' },
];

export const HAIR_COLORS = [
  {
    id: 'obsidian',
    labelKey: 'characterCreate.hairColors.obsidian',
    base: '#24222b',
    shade: '#141218',
    highlight: '#413e4f',
  },
  {
    id: 'chestnut',
    labelKey: 'characterCreate.hairColors.chestnut',
    base: '#5c3824',
    shade: '#3d2315',
    highlight: '#825236',
  },
  {
    id: 'auburn',
    labelKey: 'characterCreate.hairColors.auburn',
    base: '#8a3929',
    shade: '#5e2318',
    highlight: '#b35542',
  },
  {
    id: 'indigo_mist',
    labelKey: 'characterCreate.hairColors.indigo_mist',
    base: '#2f4569',
    shade: '#1d2c45',
    highlight: '#4b6b9c',
  },
  {
    id: 'silver_daya',
    labelKey: 'characterCreate.hairColors.silver_daya',
    base: '#b7c7c4',
    shade: '#7e9490',
    highlight: '#e0f0ed',
  },
];

export const STARTER_OUTFITS = [
  {
    id: 'desa_tunic',
    labelKey: 'characterCreate.outfits.desa_tunic',
    tunic: '#4a7c59',
    tunicShade: '#31573c',
    trim: '#e2b857',
    pants: '#4a3525',
    sash: '#b84a39',
  },
  {
    id: 'batik_vest',
    labelKey: 'characterCreate.outfits.batik_vest',
    tunic: '#8a4f2d',
    tunicShade: '#61341b',
    trim: '#f2cb6b',
    pants: '#2e2a35',
    sash: '#3b8c7c',
  },
  {
    id: 'forest_cloak',
    labelKey: 'characterCreate.outfits.forest_cloak',
    tunic: '#2d5c52',
    tunicShade: '#1c3d36',
    trim: '#7cd9c0',
    pants: '#3b2e26',
    sash: '#c9a152',
  },
  {
    id: 'coastal_weave',
    labelKey: 'characterCreate.outfits.coastal_weave',
    tunic: '#356a8c',
    tunicShade: '#214761',
    trim: '#f3ead3',
    pants: '#574231',
    sash: '#d97a41',
  },
];

export const RANDOM_NUSANTARA_NAMES = [
  'Raka',
  'Laras',
  'Bima',
  'Sari',
  'Damar',
  'Kirana',
  'Bayu',
  'Nadia',
  'Sena',
  'Tala',
  'Wira',
  'Sekar',
];

export function getSkinTone(id) {
  return SKIN_TONES.find((item) => item.id === id) || SKIN_TONES[0];
}

export function getHairStyle(id) {
  return HAIR_STYLES.find((item) => item.id === id) || HAIR_STYLES[0];
}

export function getHairColor(id) {
  return HAIR_COLORS.find((item) => item.id === id) || HAIR_COLORS[0];
}

export function getStarterOutfit(id) {
  return STARTER_OUTFITS.find((item) => item.id === id) || STARTER_OUTFITS[0];
}
