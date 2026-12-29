import Phaser from 'phaser';
import { EVENTS, PALETTE, STATUS_TYPES } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { gameState } from '../core/GameState.js';
import { i18n } from '../core/LocalizationManager.js';
import { CombatFeedback } from './CombatFeedback.js';

const CHARGE_THRESHOLD_MS = 420;
const PERFECT_DODGE_DAYA_GAIN = 22;

const STATUS_COLORS = {
  [STATUS_TYPES.POISON]: '#67d156',
  [STATUS_TYPES.BURN]: '#f27d3b',
  [STATUS_TYPES.STAGGER]: '#f7d154',
  [STATUS_TYPES.NODA]: '#b67cff',
};

/**
 * CombatSystem Fase 4: terintegrasi penuh dengan 5 Atribut, EquipmentSystem (+1..+5),
 * Weapon Mastery, EXP & Level Up, Quick-Use Consumables (1-4), dan Magnetic Loot Drops.
 */
export class CombatSystem {
  constructor(scene, player, enemies, config) {
    this.scene = scene;
    this.player = player;
    this.enemies = enemies;
    this.respawnPoint = config.respawnPoint;
    this.safeZonePoint = config.safeZonePoint || null;
    this.safeZoneRadius = config.safeZoneRadius ?? 78;
    this.collisionLayer = config.collisionLayer || null;
    this.waterLayer = config.waterLayer || null;
    this.inventory = config.inventory || null;
    this.lootDrops = config.lootDrops || null;
    this.feedback = config.feedback || new CombatFeedback(scene);
    this.onPlayerProjectileCheck = config.onPlayerProjectileCheck || null;
    this.onPlayerRespawn = config.onPlayerRespawn || null;
    this.respawnToastKey = config.respawnToastKey || 'combat.respawnToast';

    this.attackCooldownMs = 0;
    this.chargeHoldMs = 0;
    this._wasAttackHeld = false;
    this.hitstopTimerMs = 0;
    this._combatInteractLockMs = 0;
    this._respawnGraceMs = 0;
    this._isRespawning = false;

    this.projectiles = [];

    this._unsubQuickSlot = eventBus.on(EVENTS.PLAYER_USE_QUICK_SLOT, ({ slotIndex }) => {
      this.useQuickSlot(slotIndex);
    });
  }

  consumeHitstop(deltaMs) {
    if (this.hitstopTimerMs > 0) {
      this.hitstopTimerMs = Math.max(0, this.hitstopTimerMs - deltaMs);
      return true;
    }
    return false;
  }

  triggerHitstop(durationMs = 45) {
    this.hitstopTimerMs = Math.max(this.hitstopTimerMs, durationMs);
  }

  update(deltaMs) {
    if (this._isRespawning) return;

    if (this.attackCooldownMs > 0) {
      this.attackCooldownMs = Math.max(0, this.attackCooldownMs - deltaMs);
    }
    if (this._combatInteractLockMs > 0) {
      this._combatInteractLockMs = Math.max(0, this._combatInteractLockMs - deltaMs);
    }
    if (this._respawnGraceMs > 0) {
      this._respawnGraceMs = Math.max(0, this._respawnGraceMs - deltaMs);
    }

    this._handlePlayerInputs(deltaMs);
    this._updateProjectiles(deltaMs);
  }

  isPlayerRespawnProtected() {
    return this._isRespawning || this._respawnGraceMs > 0;
  }

  /**
   * Zona Suci di sekeliling Batu Prasasti pemulihan: monster tidak boleh mengincar,
   * mengejar, maupun melukai pemain di dalam radius ini.
   */
  isPlayerInSafeZone() {
    if (!this.safeZonePoint || !this.player) return false;
    return (
      Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.safeZonePoint.x,
        this.safeZonePoint.y,
      ) <= this.safeZoneRadius
    );
  }

  isPlayerSafeFromAggro() {
    return this.isPlayerRespawnProtected() || this.isPlayerInSafeZone();
  }

  _clearEnemyProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      if (p.owner === 'enemy') {
        if (p.sprite && p.sprite.scene) p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  /**
   * Mencegah interaksi [E] (NPC, warung, peti, pintu, dll.) terpicu di SEMUA map saat pemain:
   * - sedang menahan/mengayun serangan atau cooldown serangan,
   * - baru bertarung melawan monster di dekatnya, atau
   * - sedang berhadapan/dikejar/diserang monster maupun Boss hidup di dekatnya.
   */
  isCombatInteractionLocked() {
    if (this._isRespawning) return true;
    if (this._wasAttackHeld || this.chargeHoldMs > 0 || this.attackCooldownMs > 0) {
      return true;
    }
    // Di dalam Zona Suci Batu Prasasti, interaksi pemulihan/Prasasti selalu terbuka bebas
    if (this.isPlayerInSafeZone()) return false;
    if (this.player && Array.isArray(this.enemies)) {
      for (const e of this.enemies) {
        if (!e?.isAlive?.()) continue;
        // Boss aktif di Dungeon mengunci interaksi non-combat
        if (e.engaged) return true;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y);
        // Monster sedang berhadapan / aggro (mengejar, telegraph, menyerang, recover)
        const aiState = e.ai?.state;
        const isHostile =
          aiState === 'chase' ||
          aiState === 'telegraph' ||
          aiState === 'attack' ||
          aiState === 'recover';
        if (isHostile && dist <= 170) return true;
        // Monster hidup tepat berhadapan di depan pemain pada jarak dekat
        if (dist <= 82 && !this.isPlayerRespawnProtected()) return true;
        if (this._combatInteractLockMs > 0 && dist <= 175) return true;
      }
    }
    return false;
  }

  _handlePlayerInputs(deltaMs) {
    const input = this.player.input;

    // 1. Tukar 2 Slot Senjata (Tab)
    if (input.isSwapWeaponJustPressed()) {
      const active = this.player.stats.swapWeaponSlot();
      this.player.syncEquipmentVisuals();
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('combat.weaponSwapped', { weapon: i18n.t(active.nameKey) }),
        duration: 1500,
      });
    }

    // 2. Quick-Use Consumable (1-4)
    const quickIdx = input.getQuickSlotJustPressedIndex();
    if (quickIdx >= 0) {
      this.useQuickSlot(quickIdx);
    }

    // 3. Dodge Roll (Space / Shift)
    if (input.isDodgeJustPressed()) {
      this._cancelCharge();
      const res = this.player.controller.tryStartDodge();
      if (res === true) {
        this.feedback.showRingBurst(this.player.x, this.player.y, 12, 0xf3ead3, 180);
      } else if (res === 'no_stamina') {
        this.feedback.showFloatingText(this.player.x, this.player.y - 18, i18n.t('combat.notEnoughStamina'), {
          color: '#f7d154',
          fontSize: '9px',
        });
      }
    }

    // 4. 3 Skill Aktif (Q / R / F)
    const skillIdx = input.getSkillJustPressedIndex();
    if (skillIdx >= 0 && !this.player.controller.isDodging()) {
      this._cancelCharge();
      this._tryUseActiveSkill(skillIdx);
    }

    // 5. Serangan Dasar & Charged Attack
    const held = input.isAttackHeld() && !this.player.controller.isDodging();
    if (held) {
      this.chargeHoldMs += deltaMs;
      const isChargingVisual = this.chargeHoldMs >= 160;
      const isChargeReady = this.chargeHoldMs >= CHARGE_THRESHOLD_MS;
      this.player.controller.setCharging(isChargingVisual);
      this.player.visual.setChargeGlow(isChargingVisual, isChargeReady);
    } else if (this._wasAttackHeld) {
      const isCharged = this.chargeHoldMs >= CHARGE_THRESHOLD_MS;
      this._cancelCharge();
      this._tryExecuteWeaponAttack(isCharged);
    }

    this._wasAttackHeld = held;
  }

  useQuickSlot(slotIndex) {
    if (!this.inventory || this._isRespawning) return false;
    const entry = this.inventory.getQuickSlotItem(slotIndex);
    if (!entry || entry.qty <= 0 || !entry.def?.effect) {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('combat.quickSlotEmpty', { slot: slotIndex + 1 }),
        duration: 1400,
      });
      return false;
    }

    this.inventory.removeItem(entry.itemId, 1);
    this.player.stats.applyConsumableEffect(entry.def.effect);
    this.feedback.showRingBurst(this.player.x, this.player.y - 6, 18, PALETTE.STAMINA_GREEN, 240);
    this.feedback.showFloatingText(this.player.x, this.player.y - 22, i18n.t(entry.def.nameKey), {
      color: '#8fd14f',
      fontSize: '9px',
    });
    gameState.persistRuntime();
    return true;
  }

  _cancelCharge() {
    this.chargeHoldMs = 0;
    this.player.controller.setCharging(false);
    this.player.visual.setChargeGlow(false, false);
  }

  _tryExecuteWeaponAttack(isCharged) {
    if (this.attackCooldownMs > 0) return;
    const weapon = this.player.stats.getActiveWeapon();
    const staminaCost = isCharged ? weapon.chargedStaminaCost : weapon.staminaCost;

    if (!this.player.stats.consumeStamina(staminaCost)) {
      this.feedback.showFloatingText(this.player.x, this.player.y - 18, i18n.t('combat.notEnoughStamina'), {
        color: '#f7d154',
        fontSize: '9px',
      });
      return;
    }

    this.attackCooldownMs = isCharged ? Math.round(weapon.cooldownMs * 1.15) : weapon.cooldownMs;
    const facing = this.player.controller.facing;
    const dirVec = this.player.controller.getFacingVector();
    const derived = this.player.stats.derived;

    this._combatInteractLockMs = 1800;
    this.player.visual.triggerWeaponSwing(facing, weapon.type, isCharged);

    if (isCharged) {
      this.feedback.showFloatingText(this.player.x, this.player.y - 22, i18n.t('combat.charged'), {
        color: '#4de1c1',
        fontSize: '9px',
        rise: 12,
      });
    }

    const baseAtk = derived.atk;
    const critChance = derived.critChance + (isCharged ? 0.1 : 0);
    const staggerBase = weapon.staggerPower + derived.staggerBonus;

    if (weapon.isRanged) {
      const speed = isCharged ? weapon.chargedProjectileSpeed : weapon.projectileSpeed;
      const dmg = Math.round(baseAtk * (isCharged ? weapon.chargedMultiplier : 1));
      this.spawnProjectile({
        owner: 'player',
        weaponType: weapon.type,
        textureKey: 'px_proj_arrow',
        x: this.player.x + dirVec.x * 10,
        y: this.player.y - 4 + dirVec.y * 10,
        vx: dirVec.x * speed,
        vy: dirVec.y * speed,
        lifeMs: 750,
        damage: dmg,
        stagger: Math.round(staggerBase * (isCharged ? 1.5 : 1)),
        knockback: weapon.knockback,
        radius: isCharged ? 8 : 6,
        piercing: isCharged,
        dayaGain: isCharged ? weapon.dayaGain + 4 : weapon.dayaGain,
        critChance,
      });
      return;
    }

    const hitX = this.player.x + dirVec.x * (weapon.range * 0.72);
    const hitY = this.player.y - 4 + dirVec.y * (weapon.range * 0.72);
    const isHorizontal = Math.abs(dirVec.x) > Math.abs(dirVec.y);
    const boxW = isHorizontal ? weapon.hitHeight : weapon.hitWidth;
    const boxH = isHorizontal ? weapon.hitWidth : weapon.hitHeight;

    this.feedback.showSlashEffect(hitX, hitY, boxW, boxH, weapon.accentColor, isCharged);

    const hitRect = new Phaser.Geom.Rectangle(hitX - boxW / 2, hitY - boxH / 2, boxW, boxH);
    let landedAny = false;

    for (const enemy of this.enemies) {
      if (!enemy.isAlive()) continue;
      const eRect = enemy.getHitboxRect();
      if (!Phaser.Geom.Intersects.RectangleToRectangle(hitRect, eRect)) continue;

      const isCrit = Math.random() < critChance;
      const raw = Math.round(baseAtk * (isCharged ? weapon.chargedMultiplier : 1) * (isCrit ? 1.5 : 1));
      const staggerAmt = Math.round(staggerBase * (isCharged ? 1.6 : 1));

      this._damageEnemy(enemy, raw, {
        weaponType: weapon.type,
        stagger: staggerAmt,
        knockback: weapon.knockback * (isCharged ? 1.35 : 1),
        sourceX: this.player.x,
        sourceY: this.player.y,
        isCrit,
      });
      landedAny = true;
    }

    if (landedAny) {
      this.player.stats.gainDaya(isCharged ? weapon.dayaGain + 5 : weapon.dayaGain);
      this.player.stats.gainWeaponMastery(weapon.type, isCharged ? 6 : 3);
      this.triggerHitstop(isCharged ? 55 : 35);
    }
  }

  _tryUseActiveSkill(slotIndex) {
    const check = this.player.stats.canUseSkill(slotIndex);
    if (!check.ok) {
      if (check.reason === 'daya') {
        this.feedback.showFloatingText(this.player.x, this.player.y - 20, i18n.t('combat.notEnoughDaya'), {
          color: '#4de1c1',
          fontSize: '9px',
        });
      }
      return;
    }

    const { skill } = check;
    this._combatInteractLockMs = 1800;
    this.player.stats.markSkillUsed(slotIndex, skill);
    const skillBonus = this.player.stats.derived.skillPower || 0;
    const dirVec = this.player.controller.getFacingVector();
    this.player.visual.triggerWeaponSwing(this.player.controller.facing, this.player.stats.getActiveWeapon().type, true);

    if (skill.kind === 'wave') {
      this.spawnProjectile({
        owner: 'player',
        textureKey: 'px_proj_daya_wave',
        x: this.player.x + dirVec.x * 12,
        y: this.player.y - 4 + dirVec.y * 12,
        vx: dirVec.x * skill.speed,
        vy: dirVec.y * skill.speed,
        lifeMs: skill.lifetimeMs,
        damage: skill.damage + skillBonus,
        stagger: skill.staggerPower,
        knockback: skill.knockback,
        radius: 13,
        piercing: true,
        dayaGain: 0,
        statusEffect: skill.statusEffect,
      });
      this.feedback.showRingBurst(this.player.x, this.player.y - 4, 18, skill.color, 220);
    } else if (skill.kind === 'nova') {
      this.feedback.showRingBurst(this.player.x, this.player.y - 4, skill.radius, skill.color, 340);
      let hitCount = 0;
      for (const enemy of this.enemies) {
        if (!enemy.isAlive()) continue;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
        if (dist <= skill.radius + 10) {
          this._damageEnemy(enemy, skill.damage + skillBonus, {
            stagger: skill.staggerPower,
            knockback: skill.knockback,
            sourceX: this.player.x,
            sourceY: this.player.y,
            statusEffect: skill.statusEffect,
          });
          hitCount += 1;
        }
      }
      if (hitCount > 0) this.triggerHitstop(50);
    } else if (skill.kind === 'spread_bolts') {
      const baseAngle = Math.atan2(dirVec.y, dirVec.x);
      for (const deltaAngle of [-0.26, 0, 0.26]) {
        const angle = baseAngle + deltaAngle;
        this.spawnProjectile({
          owner: 'player',
          textureKey: 'px_proj_venom',
          x: this.player.x + Math.cos(angle) * 10,
          y: this.player.y - 4 + Math.sin(angle) * 10,
          vx: Math.cos(angle) * skill.speed,
          vy: Math.sin(angle) * skill.speed,
          lifeMs: skill.lifetimeMs,
          damage: skill.damage + Math.round(skillBonus * 0.6),
          stagger: skill.staggerPower,
          knockback: skill.knockback,
          radius: 7,
          piercing: false,
          dayaGain: 0,
          statusEffect: skill.statusEffect,
        });
      }
    }
  }

  spawnProjectile(opts) {
    const sprite = this.scene.add
      .image(opts.x, opts.y, opts.textureKey)
      .setDepth(900)
      .setRotation(Math.atan2(opts.vy, opts.vx));

    this.projectiles.push({
      sprite,
      owner: opts.owner,
      weaponType: opts.weaponType || null,
      vx: opts.vx,
      vy: opts.vy,
      lifeMs: opts.lifeMs ?? 900,
      damage: opts.damage ?? 10,
      stagger: opts.stagger ?? 0,
      knockback: opts.knockback ?? 60,
      radius: opts.radius ?? 6,
      statusEffect: opts.statusEffect || null,
      piercing: Boolean(opts.piercing),
      hitSet: new Set(),
      dayaGain: opts.dayaGain ?? 0,
      critChance: opts.critChance ?? 0,
    });
  }

  _updateProjectiles(deltaMs) {
    const dt = deltaMs / 1000;

    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.lifeMs -= deltaMs;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;

      let remove = p.lifeMs <= 0;

      // Proyektil berhenti di dinding/pagar padat, tetapi tetap melintas di atas air/sungai!
      if (!remove && this.collisionLayer) {
        const tile = this.collisionLayer.getTileAtWorldXY(p.sprite.x, p.sprite.y);
        const isWater = Boolean(
          this.waterLayer && this.waterLayer.getTileAtWorldXY(p.sprite.x, p.sprite.y)?.index > 0,
        );
        if (tile && tile.collides && !isWater) remove = true;
      }

      if (!remove && p.owner === 'player') {
        if (this.onPlayerProjectileCheck && this.onPlayerProjectileCheck(p)) {
          remove = !p.piercing;
        }
        for (const enemy of this.enemies) {
          if (!enemy.isAlive() || p.hitSet.has(enemy)) continue;
          const dist = Phaser.Math.Distance.Between(p.sprite.x, p.sprite.y, enemy.x, enemy.y - 4);
          if (dist <= p.radius + 11) {
            p.hitSet.add(enemy);
            const isCrit = Math.random() < p.critChance;
            const dmg = Math.round(p.damage * (isCrit ? 1.5 : 1));
            this._damageEnemy(enemy, dmg, {
              weaponType: p.weaponType,
              stagger: p.stagger,
              knockback: p.knockback,
              sourceX: p.sprite.x - p.vx * 0.05,
              sourceY: p.sprite.y - p.vy * 0.05,
              statusEffect: p.statusEffect,
              isCrit,
            });
            if (p.dayaGain > 0) this.player.stats.gainDaya(p.dayaGain);
            if (p.weaponType) this.player.stats.gainWeaponMastery(p.weaponType, 4);
            if (!p.piercing) {
              remove = true;
              break;
            }
          }
        }
      } else if (!remove && p.owner === 'enemy') {
        const dist = Phaser.Math.Distance.Between(p.sprite.x, p.sprite.y, this.player.x, this.player.y - 4);
        if (dist <= p.radius + 9) {
          const resolved = this.resolveEnemyAttackOnPlayer({
            damage: p.damage,
            sourceX: p.sprite.x,
            sourceY: p.sprite.y,
            knockback: p.knockback,
            statusEffect: p.statusEffect,
          });
          if (resolved !== 'ignored') remove = true;
        }
      }

      if (remove) {
        if (p.sprite && p.sprite.scene) p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  _damageEnemy(enemy, rawDamage, opts = {}) {
    const result = enemy.receiveDamage(rawDamage, opts);
    if (!result) return;
    this._combatInteractLockMs = 1800;

    this.feedback.showHitSparks(
      enemy.x,
      enemy.y - 8,
      opts.isCrit ? PALETTE.TROPICAL_SUN : 0xf3ead3,
      opts.isCrit ? 7 : 4,
    );
    if (opts.isCrit) {
      this.feedback.triggerCameraShake(0.0045, 95);
    }

    this.feedback.showFloatingText(
      enemy.x,
      enemy.y - 22,
      opts.isCrit ? `${result.damage}!` : `${result.damage}`,
      {
        color: opts.isCrit ? '#f4c96b' : '#ffffff',
        fontSize: opts.isCrit ? '12px' : '10px',
      },
    );

    if (result.justStaggered) {
      this.feedback.triggerCameraShake(0.006, 140);
      this.feedback.showFloatingText(enemy.x, enemy.y - 32, i18n.t('combat.staggered'), {
        color: '#f7d154',
        fontSize: '10px',
      });
      this.feedback.showRingBurst(enemy.x, enemy.y - 6, 18, PALETTE.STAGGER_GOLD, 240);
    }

    if (opts.statusEffect) {
      enemy.applyStatus(opts.statusEffect);
    }

    eventBus.emit(EVENTS.ENEMY_DAMAGED, { enemyId: enemy.def.id, damage: result.damage });

    if (result.defeated) {
      this._handleEnemyDefeatedRewards(enemy, opts.weaponType);
    }
  }

  _handleEnemyDefeatedRewards(enemy, weaponType = null) {
    const def = enemy.def;
    const expGain = def.expReward ?? 20;

    this.feedback.showRingBurst(enemy.x, enemy.y - 4, 22, PALETTE.DAYA_CYAN, 300);

    // 1. EXP & Weapon Mastery
    const lvlRes = this.player.stats.gainExp(expGain);
    if (weaponType) {
      this.player.stats.gainWeaponMastery(weaponType, 10);
    }

    if (lvlRes.leveledUp) {
      this.feedback.showRingBurst(this.player.x, this.player.y - 8, 36, PALETTE.TROPICAL_SUN, 420);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('combat.levelUp', { level: lvlRes.level }),
        duration: 3400,
      });
    } else {
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t('combat.enemyDefeated', { enemy: i18n.t(def.nameKey), exp: expGain }),
        duration: 1800,
      });
    }

    // 2. Spawn Hybrid Auto-Pickup Magnet Drops (Keping, Material, & peluang Serpihan Daya)
    if (this.lootDrops) {
      const keping = Phaser.Math.Between(def.kepingMin ?? 6, def.kepingMax ?? 12);
      this.lootDrops.spawnDrop({ x: enemy.x, y: enemy.y, kind: 'keping', qty: keping });

      if (def.serpihanChance && Math.random() < def.serpihanChance) {
        this.lootDrops.spawnDrop({ x: enemy.x, y: enemy.y, kind: 'serpihan_daya', qty: 1 });
      }

      for (const entry of def.drops || []) {
        if (Math.random() < entry.chance) {
          this.lootDrops.spawnDrop({
            x: enemy.x,
            y: enemy.y,
            kind: 'item',
            itemId: entry.itemId,
            qty: entry.qty ?? 1,
          });
        }
      }
    }

    eventBus.emit(EVENTS.ENEMY_DEFEATED, { enemyId: def.id, x: enemy.x, y: enemy.y, exp: expGain });
    gameState.persistRuntime();
  }

  resolveEnemyAttackOnPlayer({ damage, sourceX, sourceY, knockback = 120, statusEffect = null }) {
    if (
      this._isRespawning ||
      this._respawnGraceMs > 0 ||
      this.isPlayerInSafeZone() ||
      this.player.stats.isDead()
    ) {
      return 'ignored';
    }
    this._combatInteractLockMs = 1500;

    if (this.player.controller.canTriggerPerfectDodge()) {
      this.player.controller.consumePerfectDodge();
      this.player.stats.gainDaya(PERFECT_DODGE_DAYA_GAIN);
      this.triggerHitstop(55);
      this.feedback.showRingBurst(this.player.x, this.player.y - 6, 26, PALETTE.DAYA_CYAN, 320);
      this.feedback.showFloatingText(
        this.player.x,
        this.player.y - 24,
        i18n.t('combat.perfectDodge'),
        { color: '#4de1c1', fontSize: '10px', rise: 22 },
      );
      eventBus.emit(EVENTS.PLAYER_PERFECT_DODGE, { dayaGained: PERFECT_DODGE_DAYA_GAIN });
      return 'perfect_dodge';
    }

    if (this.player.controller.isInvulnerable()) return 'ignored';

    const dealt = this.player.stats.takeDamage(damage);
    this.player.controller.grantBriefInvulnerability(520);
    this.player.visual.flashHit(0xff7777);

    const angle = Math.atan2(this.player.y - sourceY, this.player.x - sourceX);
    this.player.controller.applyKnockback(Math.cos(angle) * knockback, Math.sin(angle) * knockback, 150);

    this.feedback.showFloatingText(this.player.x, this.player.y - 20, `-${dealt}`, {
      color: '#ff6b6b',
      fontSize: '11px',
    });

    if (statusEffect) {
      this.player.stats.statusEffects.apply(statusEffect);
      this.feedback.showFloatingText(
        this.player.x,
        this.player.y - 30,
        i18n.t(`combat.statuses.${statusEffect.type}`),
        { color: STATUS_COLORS[statusEffect.type] || '#f3ead3', fontSize: '9px' },
      );
    }

    this.triggerHitstop(35);
    if (this.player.stats.isDead()) {
      this._triggerNonPunitiveRespawn();
    }
    return 'hit';
  }

  handlePlayerStatusTick(amount, statusType) {
    if (this._isRespawning) return;
    this.feedback.showFloatingText(this.player.x, this.player.y - 18, `-${amount}`, {
      color: STATUS_COLORS[statusType] || '#ff6b6b',
      fontSize: '9px',
    });
    if (this.player.stats.isDead()) {
      this._triggerNonPunitiveRespawn();
    }
  }

  _triggerNonPunitiveRespawn() {
    this._isRespawning = true;
    this._cancelCharge();
    this._combatInteractLockMs = 0;
    this._clearEnemyProjectiles();
    for (const enemy of this.enemies || []) {
      enemy.resetAfterPlayerDefeat?.();
    }
    this.player.input.setLocked(true);
    eventBus.emit(EVENTS.PLAYER_DEFEATED, {});

    this.scene.cameras.main.fadeOut(380, 10, 18, 17);
    this.scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (!this.scene?.sys?.isActive()) return;
      this._clearEnemyProjectiles();
      for (const enemy of this.enemies || []) {
        enemy.resetAfterPlayerDefeat?.();
      }
      this.player.teleportAndRestore(this.respawnPoint.x, this.respawnPoint.y);
      this._respawnGraceMs = 3000;
      this.player.controller.grantBriefInvulnerability(3000);
      this.player.input.setLocked(false);
      this._isRespawning = false;
      if (this.onPlayerRespawn) this.onPlayerRespawn();
      this.scene.cameras.main.fadeIn(360, 10, 18, 17);
      eventBus.emit(EVENTS.UI_TOAST, {
        message: i18n.t(this.respawnToastKey),
        duration: 3600,
      });
    });
  }

  destroy() {
    if (this._unsubQuickSlot) {
      this._unsubQuickSlot();
      this._unsubQuickSlot = null;
    }
    for (const p of this.projectiles) {
      if (p.sprite && p.sprite.scene) p.sprite.destroy();
    }
    this.projectiles = [];
  }
}
