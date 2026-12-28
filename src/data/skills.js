import { STATUS_TYPES } from '../config/constants.js';

/**
 * Database 3 Skill Aktif awal berbasis Energi Daya (Keputusan #06 & #08).
 */
export const ACTIVE_SKILLS = {
  daya_slash: {
    id: 'daya_slash',
    hotkey: 'Q',
    nameKey: 'combat.skills.daya_slash',
    dayaCost: 18,
    cooldownMs: 4000,
    damage: 28,
    staggerPower: 65,
    knockback: 170,
    color: 0x4de1c1,
    kind: 'wave',
    speed: 195,
    lifetimeMs: 650,
    statusEffect: null,
  },
  ember_pulse: {
    id: 'ember_pulse',
    hotkey: 'R',
    nameKey: 'combat.skills.ember_pulse',
    dayaCost: 22,
    cooldownMs: 6000,
    damage: 24,
    staggerPower: 40,
    knockback: 140,
    radius: 56,
    color: 0xf27d3b,
    kind: 'nova',
    statusEffect: {
      type: STATUS_TYPES.BURN,
      durationMs: 4500,
      dps: 5,
    },
  },
  venom_dart: {
    id: 'venom_dart',
    hotkey: 'F',
    nameKey: 'combat.skills.venom_dart',
    dayaCost: 16,
    cooldownMs: 5000,
    damage: 14,
    staggerPower: 18,
    knockback: 60,
    color: 0x67d156,
    kind: 'spread_bolts',
    boltCount: 3,
    speed: 220,
    lifetimeMs: 850,
    statusEffect: {
      type: STATUS_TYPES.POISON,
      durationMs: 5000,
      dps: 4,
    },
  },
};

export const DEFAULT_ACTIVE_SKILL_IDS = ['daya_slash', 'ember_pulse', 'venom_dart'];

export function getSkillById(skillId) {
  return ACTIVE_SKILLS[skillId] || null;
}
