import { BALANCE_CONFIG } from '../../config/balanceConfig.js';
import { EVENTS } from '../../config/constants.js';
import { eventBus } from '../../core/EventBus.js';
import { DEFAULT_ACTIVE_SKILL_IDS, getSkillById } from '../../data/skills.js';
import { getWeaponById } from '../../data/weapons.js';
import { StatusEffectSystem } from '../../systems/StatusEffectSystem.js';

export function getExpForNextLevel(level) {
  return Math.round(50 + (level - 1) * 35 + Math.pow(level - 1, 1.45) * 18);
}

export function getMasteryExpForNextLevel(masteryLevel) {
  return 40 + (masteryLevel - 1) * 35;
}

/**
 * PlayerStats: mengelola Level (1-30), EXP, 5 Atribut Inti (VIT, STR, AGI, SPR, END),
 * Weapon Mastery, integrasi bonus 7 slot EquipmentSystem, 3 Resource Bar, dan 3 Skill Aktif.
 */
export class PlayerStats {
  /**
   * @param {object|null} saveData
   * @param {import('../../systems/EquipmentSystem.js').EquipmentSystem|null} [equipmentSystem]
   */
  constructor(saveData = null, equipmentSystem = null) {
    this.equipmentSystem = equipmentSystem;
    const p = saveData?.player || {};

    this.level = Math.max(1, Math.min(BALANCE_CONFIG.LEVELING.MAX_LEVEL, p.level ?? 1));
    this.exp = Math.max(0, p.exp ?? 0);
    this.unspentStatPoints = Math.max(0, p.unspentStatPoints ?? 0);

    this.attributes = {
      vit: p.stats?.vit ?? 5,
      str: p.stats?.str ?? 5,
      agi: p.stats?.agi ?? 5,
      spr: p.stats?.spr ?? 5,
      end: p.stats?.end ?? 5,
    };

    const defaultMastery = {
      sword: { level: 1, exp: 0 },
      keris: { level: 1, exp: 0 },
      spear: { level: 1, exp: 0 },
      bow: { level: 1, exp: 0 },
    };
    this.weaponMastery = {};
    for (const type of Object.keys(defaultMastery)) {
      this.weaponMastery[type] = {
        level: p.weaponMastery?.[type]?.level ?? 1,
        exp: p.weaponMastery?.[type]?.exp ?? 0,
      };
    }

    this.activeWeaponSlot = p.activeWeaponSlot === 1 ? 1 : 0;
    this.activeSkillIds = [...DEFAULT_ACTIVE_SKILL_IDS];
    this.skillCooldowns = [0, 0, 0];

    this.statusEffects = new StatusEffectSystem(() => this.emitSnapshot());
    this.activeBuffs = [];

    this._staminaRegenDelayMs = 0;
    this._emitAccumMs = 0;

    // Hitung stat turunan awal lalu isi resource tersimpan
    this.derived = {
      atk: 16,
      def: 2,
      critChance: 0.12,
      moveSpeed: 108,
      skillPower: 0,
      staggerBonus: 0,
      dayaRegenMult: 1,
    };
    this.maxHp = 100;
    this.maxStamina = 100;
    this.maxDaya = 60;

    this.recalculateDerived({ preserveRatio: false });

    const savedRes = p.resources;
    this.hp = Math.min(this.maxHp, savedRes?.hp ?? this.maxHp);
    this.stamina = Math.min(this.maxStamina, savedRes?.stamina ?? this.maxStamina);
    this.daya = Math.min(this.maxDaya, savedRes?.daya ?? this.maxDaya);
  }

  recalculateDerived({ preserveRatio = true } = {}) {
    const prevHpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    const prevStaRatio = this.maxStamina > 0 ? this.stamina / this.maxStamina : 1;
    const prevDayaRatio = this.maxDaya > 0 ? this.daya / this.maxDaya : 1;

    const eq = this.equipmentSystem
      ? this.equipmentSystem.getComputedBonuses(this.activeWeaponSlot)
      : { atk: 16, def: 0, hp: 0, stamina: 0, daya: 0, crit: 0, speed: 0, str: 0, dayaRegenBonus: 0 };

    const totalStr = this.attributes.str + (eq.str || 0);
    const activeWeapon = this.getActiveWeapon();
    const masteryLevel = this.weaponMastery[activeWeapon.type]?.level ?? 1;
    const masteryMult = 1 + (masteryLevel - 1) * 0.04;

    this.maxHp = 50 + this.attributes.vit * 10 + (eq.hp || 0);
    this.maxStamina = 60 + this.attributes.end * 8 + (eq.stamina || 0);
    this.maxDaya = 30 + this.attributes.spr * 6 + (eq.daya || 0);

    const baseWeaponAtk = activeWeapon.damage;
    let buffAtkMult = 1;
    let buffDef = 0;
    let buffSpeed = 0;
    let buffCrit = 0;
    for (const b of this.activeBuffs) {
      if (b.stat === 'atkMult') buffAtkMult += b.amount;
      if (b.stat === 'def') buffDef += b.amount;
      if (b.stat === 'speed') buffSpeed += b.amount;
      if (b.critBonus) buffCrit += b.critBonus;
    }

    this.derived = {
      atk: Math.round(
        (baseWeaponAtk + (totalStr - 5) * 2.2 + Math.max(0, (eq.atk || 0) - baseWeaponAtk)) *
          masteryMult *
          buffAtkMult,
      ),
      def: Math.floor((this.attributes.vit - 5) * 0.6) + (eq.def || 0) + buffDef,
      critChance: Math.min(
        0.65,
        activeWeapon.critChance + (this.attributes.agi - 5) * 0.012 + (eq.crit || 0) + buffCrit,
      ),
      moveSpeed: Math.min(165, 104 + (this.attributes.agi - 5) * 2 + (eq.speed || 0) + buffSpeed),
      skillPower: Math.round((this.attributes.spr - 5) * 2.5),
      staggerBonus: Math.round((totalStr - 5) * 2),
      dayaRegenMult: 1 + (this.attributes.spr - 5) * 0.05 + (eq.dayaRegenBonus || 0),
      staminaRegenRate: 26 + (this.attributes.end - 5) * 1.8,
    };

    if (preserveRatio) {
      this.hp = Math.min(this.maxHp, Math.max(1, Math.round(this.maxHp * prevHpRatio)));
      this.stamina = Math.min(this.maxStamina, Math.round(this.maxStamina * prevStaRatio));
      this.daya = Math.min(this.maxDaya, Math.round(this.maxDaya * prevDayaRatio));
    }

    this.emitSnapshot();
  }

  getActiveWeapon() {
    if (this.equipmentSystem) {
      const equipped = this.equipmentSystem.getWeaponForSlotIndex(this.activeWeaponSlot);
      if (equipped) return equipped;
      const fallback = this.equipmentSystem.getWeaponForSlotIndex(this.activeWeaponSlot === 0 ? 1 : 0);
      if (fallback) return fallback;
    }
    return getWeaponById(this.activeWeaponSlot === 1 ? 'busur_bambu' : 'pedang_kayu_besi');
  }

  swapWeaponSlot() {
    this.activeWeaponSlot = this.activeWeaponSlot === 0 ? 1 : 0;
    this.recalculateDerived({ preserveRatio: true });
    const weapon = this.getActiveWeapon();
    eventBus.emit(EVENTS.PLAYER_WEAPON_SWAPPED, {
      slot: this.activeWeaponSlot,
      weapon,
    });
    return weapon;
  }

  gainExp(amount) {
    if (amount <= 0 || this.level >= BALANCE_CONFIG.LEVELING.MAX_LEVEL) {
      return { leveledUp: false, levelsGained: 0 };
    }

    this.exp += Math.floor(amount);
    let levelsGained = 0;

    while (this.level < BALANCE_CONFIG.LEVELING.MAX_LEVEL) {
      const needed = getExpForNextLevel(this.level);
      if (this.exp < needed) break;
      this.exp -= needed;
      this.level += 1;
      this.unspentStatPoints += BALANCE_CONFIG.LEVELING.STAT_POINTS_PER_LEVEL;
      levelsGained += 1;
    }

    if (levelsGained > 0) {
      this.recalculateDerived({ preserveRatio: false });
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      this.daya = this.maxDaya;
      eventBus.emit(EVENTS.PLAYER_LEVELED_UP, {
        level: this.level,
        unspentStatPoints: this.unspentStatPoints,
      });
    }

    this.emitSnapshot();
    return { leveledUp: levelsGained > 0, levelsGained, level: this.level };
  }

  allocateStat(statKey) {
    if (this.unspentStatPoints <= 0) return false;
    if (this.attributes[statKey] === undefined) return false;

    this.attributes[statKey] += 1;
    this.unspentStatPoints -= 1;
    this.recalculateDerived({ preserveRatio: true });
    return true;
  }

  /**
   * Reset 5 Atribut Inti kembali ke dasar 5 dan mengembalikan seluruh poin ke unspentStatPoints
   * (layanan Penjaga Tradisi — Mbah Darin, Keputusan #06).
   */
  resetAllocatedStats() {
    let refunded = 0;
    for (const key of Object.keys(this.attributes)) {
      const extra = Math.max(0, this.attributes[key] - 5);
      refunded += extra;
      this.attributes[key] = 5;
    }
    if (refunded === 0) return 0;
    this.unspentStatPoints += refunded;
    this.recalculateDerived({ preserveRatio: true });
    return refunded;
  }

  gainWeaponMastery(weaponType, amount) {
    const entry = this.weaponMastery[weaponType];
    if (!entry || amount <= 0 || entry.level >= 10) return false;

    entry.exp += amount;
    let leveled = false;
    while (entry.level < 10) {
      const needed = getMasteryExpForNextLevel(entry.level);
      if (entry.exp < needed) break;
      entry.exp -= needed;
      entry.level += 1;
      leveled = true;
    }
    if (leveled) {
      this.recalculateDerived({ preserveRatio: true });
    }
    return leveled;
  }

  applyConsumableEffect(effect) {
    if (!effect) return false;
    if (effect.healHp) {
      this.hp = Math.min(this.maxHp, this.hp + effect.healHp);
    }
    if (effect.restoreStamina) {
      this.stamina = Math.min(this.maxStamina, this.stamina + effect.restoreStamina);
    }
    if (effect.restoreDaya) {
      this.daya = Math.min(this.maxDaya, this.daya + effect.restoreDaya);
    }
    if (Array.isArray(effect.clearStatuses)) {
      for (const st of effect.clearStatuses) {
        if (this.statusEffects.has(st)) {
          this.statusEffects._effects.delete(st);
        }
      }
      this.statusEffects._notify();
    }
    if (effect.buff) {
      this.applyBuff(effect.buff);
      return true;
    }
    this.emitSnapshot();
    return true;
  }

  applyBuff(buffDef) {
    if (!buffDef || !buffDef.id) return;
    this.activeBuffs = this.activeBuffs.filter((b) => b.id !== buffDef.id);
    this.activeBuffs.push({
      id: buffDef.id,
      stat: buffDef.stat,
      amount: buffDef.amount || 0,
      critBonus: buffDef.critBonus || 0,
      remainingMs: buffDef.durationMs || 60000,
    });
    this.recalculateDerived({ preserveRatio: true });
  }

  hasStamina(cost) {
    return this.stamina >= cost;
  }

  consumeStamina(cost) {
    if (this.stamina < cost) return false;
    this.stamina = Math.max(0, this.stamina - cost);
    this._staminaRegenDelayMs = 550;
    this.emitSnapshot();
    return true;
  }

  hasDaya(cost) {
    return this.daya >= cost;
  }

  consumeDaya(cost) {
    if (this.daya < cost) return false;
    this.daya = Math.max(0, this.daya - cost);
    this.emitSnapshot();
    return true;
  }

  gainDaya(amount) {
    if (amount <= 0) return;
    const mult = this.statusEffects.getDayaRegenMultiplier() * this.derived.dayaRegenMult;
    this.daya = Math.min(this.maxDaya, this.daya + amount * mult);
    this.emitSnapshot();
  }

  canUseSkill(slotIndex) {
    const skillId = this.activeSkillIds[slotIndex];
    const skill = getSkillById(skillId);
    if (!skill) return { ok: false, reason: 'missing' };
    if (this.skillCooldowns[slotIndex] > 0) return { ok: false, reason: 'cooldown' };
    if (!this.hasDaya(skill.dayaCost)) return { ok: false, reason: 'daya' };
    return { ok: true, skill };
  }

  markSkillUsed(slotIndex, skill) {
    this.consumeDaya(skill.dayaCost);
    this.skillCooldowns[slotIndex] = skill.cooldownMs;
    eventBus.emit(EVENTS.PLAYER_SKILL_USED, { slotIndex, skill });
    this.emitSnapshot();
  }

  takeDamage(rawAmount, { ignoreMultiplier = false } = {}) {
    if (rawAmount <= 0 || this.hp <= 0) return 0;
    const mitigated = ignoreMultiplier ? rawAmount : Math.max(1, rawAmount - Math.floor(this.derived.def * 0.5));
    const mult = ignoreMultiplier ? 1 : this.statusEffects.getDamageTakenMultiplier();
    const finalDamage = Math.max(1, Math.round(mitigated * mult));
    this.hp = Math.max(0, this.hp - finalDamage);
    this.emitSnapshot();
    return finalDamage;
  }

  restoreAll() {
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.daya = this.maxDaya;
    this.skillCooldowns = [0, 0, 0];
    this.statusEffects.clearAll();
    this.emitSnapshot();
  }

  isDead() {
    return this.hp <= 0;
  }

  update(deltaMs, onStatusDamage = null) {
    const dt = deltaMs / 1000;

    // 1. Regenerasi Stamina setelah jeda singkat
    let regenMs = deltaMs;
    if (this._staminaRegenDelayMs > 0) {
      const consumedDelay = Math.min(this._staminaRegenDelayMs, regenMs);
      this._staminaRegenDelayMs -= consumedDelay;
      regenMs -= consumedDelay;
    }
    if (regenMs > 0 && this.stamina < this.maxStamina) {
      const rate = this.derived.staminaRegenRate ?? 28;
      this.stamina = Math.min(this.maxStamina, this.stamina + rate * (regenMs / 1000));
    }

    // 2. Regenerasi pasif Energi Daya (dipengaruhi SPR, Relic, & status Noda)
    if (this.daya < this.maxDaya) {
      const dayaRate = 1.8 * this.derived.dayaRegenMult * this.statusEffects.getDayaRegenMultiplier();
      this.daya = Math.min(this.maxDaya, this.daya + dayaRate * dt);
    }

    // 3. Cooldown 3 Skill Aktif
    for (let i = 0; i < this.skillCooldowns.length; i += 1) {
      if (this.skillCooldowns[i] > 0) {
        this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - deltaMs);
      }
    }

    // 4. Efek status berkala & buff makanan/jamu
    if (this.activeBuffs.length > 0) {
      let expired = false;
      for (const b of this.activeBuffs) {
        b.remainingMs -= deltaMs;
        if (b.remainingMs <= 0) expired = true;
      }
      if (expired) {
        this.activeBuffs = this.activeBuffs.filter((b) => b.remainingMs > 0);
        this.recalculateDerived({ preserveRatio: true });
      }
    }

    this.statusEffects.update(deltaMs, (amount, statusType) => {
      const dealt = this.takeDamage(amount, { ignoreMultiplier: true });
      if (onStatusDamage && dealt > 0) {
        onStatusDamage(dealt, statusType);
      }
    });

    this._emitAccumMs += deltaMs;
    if (this._emitAccumMs >= 65) {
      this._emitAccumMs = 0;
      this.emitSnapshot();
    }
  }

  getSnapshot() {
    const primary = this.equipmentSystem?.getSlot('weaponPrimary');
    const secondary = this.equipmentSystem?.getSlot('weaponSecondary');
    return {
      level: this.level,
      exp: this.exp,
      expNext: getExpForNextLevel(this.level),
      unspentStatPoints: this.unspentStatPoints,
      attributes: { ...this.attributes },
      derived: { ...this.derived },
      weaponMastery: JSON.parse(JSON.stringify(this.weaponMastery)),
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      daya: Math.round(this.daya),
      maxDaya: this.maxDaya,
      activeWeaponSlot: this.activeWeaponSlot,
      weaponEntries: [primary, secondary],
      activeSkillIds: [...this.activeSkillIds],
      skillCooldowns: [...this.skillCooldowns],
      statuses: this.statusEffects.getActiveList(),
    };
  }

  serialize() {
    return {
      level: this.level,
      exp: this.exp,
      unspentStatPoints: this.unspentStatPoints,
      stats: { ...this.attributes },
      weaponMastery: JSON.parse(JSON.stringify(this.weaponMastery)),
      resources: {
        hp: Math.ceil(this.hp),
        maxHp: this.maxHp,
        stamina: Math.round(this.stamina),
        maxStamina: this.maxStamina,
        daya: Math.round(this.daya),
        maxDaya: this.maxDaya,
      },
      activeWeaponSlot: this.activeWeaponSlot,
    };
  }

  emitSnapshot() {
    eventBus.emit(EVENTS.PLAYER_STATS_UPDATED, this.getSnapshot());
  }
}
